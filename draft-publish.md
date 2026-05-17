# Draft / Publish workflow for the admin panel

> **Status: deferred.** This is an optional Phase 7 idea — implement only if the shop owner confirms during the demo that they want a staged edit workflow. The current model (admin writes are immediately live) is workable for a single careful admin; this is a real chunk of work (~1–2 sessions) and should compete on equal footing with whatever else the owner surfaces.

## Context

Today, every admin edit (steps, options, rules, image swaps) writes straight to the live Supabase tables that `/api/steps` reads, so customers see partial work-in-progress the moment the admin hits save. The shop owner wants the opposite: edit freely, preview the result as a customer, then either **Publish** (promote everything at once) or **Revert** (throw it all away and snap back to the last published state).

Scope confirmed with the user: **all-or-nothing** publish/revert (no per-change picker), and **Cloudinary orphans on revert are accepted** (no asset cleanup).

## Architecture — single-row JSON snapshot

The live tables become the "draft" layer (no change to admin writes). A new `published_snapshots` table holds the snapshot the customer site reads.

```
admin UI ──writes──▶ live tables (steps, options, rules, rule_allowed_options)
                          │
                          ├── /api/steps?preview=1 (auth-gated) ──▶ admin preview
                          │
                  publish ▼                                       ▲ revert
                  published_snapshots (data JSONB, hash, is_current)
                          │
                          └── /api/steps (default) ──▶ customer
```

Why JSON snapshot over shadow tables: at this scale (handful of steps, dozens of options) the snapshot is a single row read; shadow tables would double the migration surface forever. Keeping an `is_current` flag instead of a hard single-row `CHECK(id=1)` lets us retain history for free if we later want "rollback to N publishes ago".

## Schema migration

New file: `supabase/migrations/phase7_draft_publish.sql`

```sql
CREATE TABLE published_snapshots (
  id              BIGSERIAL PRIMARY KEY,
  data            JSONB NOT NULL,
  data_hash       TEXT NOT NULL,
  schema_version  INT NOT NULL DEFAULT 1,
  published_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_current      BOOLEAN NOT NULL DEFAULT false
);
CREATE UNIQUE INDEX one_current_snapshot
  ON published_snapshots (is_current) WHERE is_current;

-- Seed the first snapshot from current live data (inline SELECT json_build_object…)
-- so customers don't see an empty configurator post-deploy.

-- Atomic revert as a plpgsql RPC. The Supabase JS client has no transactions;
-- doing 4 sequential calls leaves the DB hybrid on failure.
CREATE FUNCTION revert_to_current_snapshot() RETURNS void
LANGUAGE plpgsql AS $$
DECLARE snap JSONB;
BEGIN
  PERFORM pg_advisory_xact_lock(424242);
  SELECT data INTO snap FROM published_snapshots WHERE is_current;
  -- UPSERT parents first (steps → options → rules → rule_allowed_options),
  -- then DELETE live rows whose IDs aren't in snap, children first.
  -- Use explicit ON CONFLICT for composite-PK tables (rules, rule_allowed_options).
END $$;

-- Publish is also wrapped for advisory lock + CAS (expected_hash arg).
CREATE FUNCTION publish_snapshot(expected_hash TEXT) RETURNS BIGINT ...
```

Also (separate concern, but enables safe revert) — change `submission_selections.option_id` and `.step_id` to `ON DELETE SET NULL`. Today they have no ON DELETE clause and silently orphan on any delete. Revert makes this acute (it deletes draft-only options). UI for the submissions page handles nulls as "(removed)".

## New files

- `lib/snapshot.ts` — **load-bearing**. Single source of truth for serialization and hashing. Exports:
  - `serializeForSnapshot(steps, options, rules, ruleAllowedOptions)` — whitelisted columns; arrays sorted by ID (not position — positions are mutable); nullish normalized to `null`; returns a plain object.
  - `hashSnapshot(data)` — key-sorted `JSON.stringify` + SHA-256.
  - Used by publish, revert, draft-status, and the preview branch of `/api/steps`.
- `app/api/admin/publish/route.ts` — POST. Calls `serializeForSnapshot` over live, computes hash, calls `publish_snapshot(expected_hash)` RPC. CAS protects against "another tab saved between when this page loaded and when you clicked Publish".
- `app/api/admin/revert/route.ts` — POST. Calls `revert_to_current_snapshot()` RPC. Pre-flight check: count `submission_selections` rows whose `option_id` doesn't exist in the snapshot; if > 0, return 409 with a list ("3 submissions reference draft-only options — archive them before reverting"). Submission archive UI is already a Phase 5 todo, this is the forcing function.
- `app/api/admin/draft-status/route.ts` — GET. Serializes live, hashes, compares to current snapshot's `data_hash`. Returns `{dirty, lastPublishedAt, liveHash}`.
- `components/admin/DraftStatusBar.tsx` — top-of-page bar in admin: "Unpublished changes" badge, three buttons (Preview, Revert, Publish), confirmation dialogs reuse `components/ui/ConfirmDialog.tsx`.

## Modified files

- `app/api/steps/route.ts` — replace the four-table join with:
  - default: read `data` from `WHERE is_current = true`, filter options by `available` and sort by `position` at response time (snapshot stores everything, including unavailable, so a visibility toggle marks dirty).
  - `?preview=1` branch: gate on `getServerSession(authOptions)`; serialize live via `serializeForSnapshot` and shape the same response. Reuses the same shaping code — no duplicate `/api/admin/preview-steps` route.
  - Include the snapshot's `data_hash` in the response so the customer-side localStorage can use it as the cache key.
- `components/Configurator.tsx` — accept a `preview?: boolean` prop; when true, fetch `/api/steps?preview=1`. Show a thin "Previewing draft" banner so the owner can tell preview from real.
- `app/page.tsx` — read `?preview=1` from `searchParams`, server-check the session, pass `preview` through. Public visitors who manually add `?preview=1` get nothing extra.
- `lib/configuratorPersistence.ts` — pre-existing latent bug: `hashSteps()` only hashes step IDs, so option/name/rule changes don't invalidate stored selections. Replace with the snapshot `data_hash` returned by `/api/steps`. (Already has dismissible "configurator changed" banner — wiring is in place.)
- Admin layout (`app/admin/steps/page.tsx`, `app/admin/steps/[id]/page.tsx`, `app/admin/submissions/page.tsx`) — render `DraftStatusBar` at the top. Either lift into a shared `app/admin/layout.tsx` or include per-page; layout is the cleaner refactor.

## Edge cases & guards

| Risk | Guard |
|---|---|
| Two admin tabs publish racing | CAS: client sends `expected_hash`, RPC rejects if live hash drifted |
| Concurrent edit during publish/revert | `pg_advisory_xact_lock(424242)` inside both RPCs |
| Composite-PK upsert silently inserts duplicates | Explicit `ON CONFLICT (source_option_id, target_step_id)` for `rules`; three-col for `rule_allowed_options` |
| Revert deletes a draft-only option that a submission references | Pre-flight check returns 409 with affected submission IDs; combine with the `ON DELETE SET NULL` migration so historical data survives if the admin proceeds |
| Hash drifts because of array key ordering | `serializeForSnapshot` sorts arrays by primary key; `hashSnapshot` uses a key-sorting `JSON.stringify` replacer |
| Customer mid-session when publish lands | Snapshot stays internally consistent (atomic write); their localStorage version-hash mismatch will surface on next mount via the existing banner |
| Snapshot schema drift on future migrations | `schema_version` column on snapshot; reader validates and fails loud on mismatch |

## Reused existing pieces

- `getServerSession(authOptions)` from `lib/auth.ts` — gates the `?preview=1` branch.
- `components/ui/ConfirmDialog.tsx` — Publish and Revert confirmations.
- `lib/compatibility.ts` is untouched; it operates on the response from `/api/steps` and doesn't care whether that came from snapshot or live.
- `lib/configuratorPersistence.ts` "version mismatch" banner already exists — we just give it a better hash to compare against.

## Critical files

- `supabase/migrations/phase7_draft_publish.sql` (new)
- `lib/snapshot.ts` (new) — serializer + hash, single source of truth
- `app/api/steps/route.ts` (modify) — snapshot read + preview branch
- `app/api/admin/publish/route.ts` (new)
- `app/api/admin/revert/route.ts` (new) — with pre-flight submission check
- `app/api/admin/draft-status/route.ts` (new)
- `components/admin/DraftStatusBar.tsx` (new)
- `components/Configurator.tsx` (modify) — `preview` prop + banner
- `app/page.tsx` (modify) — searchParams → preview prop
- `lib/configuratorPersistence.ts` (modify) — switch to snapshot hash

## Verification (manual, by you)

1. Run the migration in Supabase SQL editor. Confirm `published_snapshots` has one row and `/api/steps` still returns the same configurator shape.
2. In admin: rename a step. Watch the "Unpublished changes" badge appear. Open `/` in a private window — old name. Click "Preview as customer" — new name (with banner). Click "Revert" — admin form snaps back; `/` and preview both show old name.
3. Edit again, click "Publish" — `/` now shows the new name, badge clears.
4. Open two admin tabs, edit each, publish from the first, try to publish from the second — should be rejected with a "draft changed" message (CAS).
5. Create a draft-only option, submit a quote referencing it (use preview), try to revert — should be blocked with "1 submission references draft items". Delete/archive the submission, retry — succeeds.
6. Refresh customer page after a publish that adds an option — the existing "configurator changed" banner appears (driven now by snapshot hash, not just step-ID hash).
7. `npm run build` clean.
