# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

### Phase 1 — Development (Done)
- [x] Project scaffold — Next.js 14, TypeScript, Tailwind, App Router
- [x] Supabase schema — `steps`, `options`, `rules` + `rule_allowed_options`, `submissions`, `submission_selections`
- [x] All API routes — public (`/api/steps`, `/api/submissions`, `/api/cloudinary/sign`) and admin CRUD
- [x] `lib/` utilities — `supabase.ts`, `auth.ts`, `cloudinary.ts`, `resend.ts`, `compatibility.ts`
- [x] Customer configurator UI — `Configurator.tsx`, `StepNav.tsx`, `OptionGrid.tsx`, `OptionCard.tsx`, `SelectionSummary.tsx`, `QuoteForm.tsx`
- [x] Admin panel UI — steps/options CRUD, image uploader, compatibility editor, submission history, login

### Phase 2 — Services Setup (Done)
- [x] Create Cloudinary account → fill `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `.env.local`
- [x] Create Resend account → verify sender domain/email → fill `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `OWNER_EMAIL` in `.env.local`
- [x] Smoke-test image upload via admin panel (option image)
- [x] Smoke-test quote submission — confirm both owner and customer emails arrive

### Phase 3 — Testing (Done)
**Backend:**
- [x] `GET /api/steps` — returns steps + options
- [x] `POST /api/submissions` — saves to DB, triggers both emails
- [x] `POST /api/cloudinary/sign` — returns valid signed params
- [x] All `/api/admin/*` CRUD routes (steps, options, reorder, compatibility, submissions)

**Frontend:**
- [x] Full customer journey: pick options → submit quote → see success page
- [x] Compatibility filtering hides incompatible options on subsequent steps
- [x] Admin: step and option CRUD, drag-to-reorder, image upload
- [x] Admin: compatibility rules via checkbox panel
- [x] Admin: submission history
- [x] Login / logout flow

### Phase 4 — Feature Ideas (Current)

See `IDEAS.md` for full design notes and implementation details.

**Idea 1 + 2 — Admin compatibility revamp + unavailable steps (Done)**
- [x] Migrate Supabase schema — replaced `compatibility_rules` with unified `rules` (mode column) + `rule_allowed_options` child table (FK cascade to `options`)
- [x] Update `lib/compatibility.ts` — reads unified rules, resolves per `(source_option, target_step)` mode, applies `'none' wins` conflict policy, exposes `getUnavailableStepIds`
- [x] Update compatibility editor UI — All / None / Choose mode selector per target step
- [x] Update customer configurator — flat progress bar with current-step highlight, unavailable-step messaging, "Not available" in selection summary

**Idea 3 — Show all options, disable incompatible ones (Done)**
- [x] Add `getOptionsWithStatus` to compatibility logic — returns `{ option, disabled, blockedBy[] }` listing **all** blocking prior selections
- [x] Update `OptionCard` — disabled styling; desktop hover + click/focus reveal; mobile pinned banner with explicit × close button
- [x] Add per-session show/hide unavailable toggle (single setting in `Configurator.tsx`)

**Idea 6 — Forward-only rules + rewinding back nav (Done)**
- [x] Compatibility editor lists only later steps (`target_step.position > source_step.position`)
- [x] `lib/compatibility.ts` defensively ignores any rule violating the forward invariant
- [x] Customer back-nav (Back button + progress-bar jumps) clears selections from `targetIndex + 1` forward, after a `ConfirmDialog` confirmation
- [x] Step reorder route surgically deletes only rules whose new ordering breaks the forward invariant

**Idea 5 — Copy compatibility rules from another option (Done)**
- [x] Add "Copy rules from…" dropdown in compatibility editor when in Choose mode (no schema change)

**Idea 4 — Preserve configurator state on refresh (Done)**
- [x] Persist selections + step index to localStorage with version stamp (hash of step IDs in order)
- [x] Restore on mount; call `resetInvalidSelections` after restore; clamp `currentStepIndex` to `steps.length - 1`
- [x] Show dismissible banner on version mismatch; clear key on successful submission

### Phase 5 — Styling & Polish
- [ ] Walk full customer configurator on mobile (375px) and desktop (1280px) — note rough edges
- [ ] Walk full admin panel — note rough edges
- [ ] Implement styling changes (Tailwind only, mobile-first)

### Phase 6 — Deploy
- [ ] Connect repo to Vercel, set all env vars in Vercel dashboard
- [ ] Update `NEXTAUTH_URL` to production URL
- [ ] Smoke-test production build

**Starting prompt for any new session:**
> We're building a custom candle configurator MVP. Read `CLAUDE.md` for full context and current status, then continue from where we left off.

When a phase is complete, tick its boxes and commit so the next session starts with accurate status.

## Verification

Implemented endpoints are tested by the user with Postman. Claude does not run verification — just implement and hand off.

## Gotchas

Surprising issues and their fixes are documented in `GOTCHAS.md`. Check it first when something behaves unexpectedly.

## UI conventions

- **Tailwind CSS only** — no component library (no shadcn, no MUI, no Radix). Build primitives in `components/ui/` as needed.
- Mobile-first responsive design — the customer configurator must work on phones.
- No CSS modules, no styled-components.
- **Never use `prompt()` or `confirm()`** — replace with inline UI: editable inputs for rename actions, styled inline confirmation for destructive actions.

## Commands

```bash
npm run dev      # start dev server on localhost:3000
npm run build    # production build (type-checks + compiles)
npm run lint     # ESLint via next lint
```

There are no tests yet. TypeScript strict mode is on — `npm run build` is the fastest type-check.

## Project Overview

Custom candle configurator — a request-for-quote (RFQ) MVP. Customers build a candle step-by-step and submit a quote request; the shop owner receives an email and manages options via an admin panel. Full spec in `requirements.md`, API/component map in `architecture.md`, service choices in `stack.md`.

**Stack:** Next.js 14 App Router · TypeScript 5 · Tailwind CSS 3 · Supabase (PostgreSQL) · Cloudinary (images) · Resend (email) · NextAuth.js (admin auth) · Vercel (hosting)

## Architecture

### Two user-facing surfaces

- **Customer configurator** (`/`) — stateful React client component (`Configurator.tsx`) that calls `/api/steps` once on load, then computes everything locally using `lib/compatibility.ts`.
- **Admin panel** (`/admin/*`) — server components that query Supabase directly with the service-role client; interactive sub-components (reorder, compatibility editor, image uploader) are client components that call admin API routes.

### Key invariants

- `supabase` (anon key) is for public/client-safe reads only. `supabaseAdmin` (service role) is used only in API routes and server components — never exposed to the browser.
- All `/admin/*` routes and pages are protected by `middleware.ts`, which delegates entirely to `next-auth/middleware`. No per-route auth checks are needed inside those routes.
- Images never touch the Next.js server. The browser POSTs to `/api/cloudinary/sign` to get a signed URL, then uploads directly to Cloudinary.
- Admin credentials are not stored in the database. `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` (bcrypt) live in env vars only.

### Compatibility filtering logic (`lib/compatibility.ts`)

The core domain logic. Rules are stored per `(source_option, target_step)` pair with a `mode` of `'all'`, `'none'`, or `'choose'`. `'all'` is the absence-of-rule default and is not persisted (no row in `rules`). `'none'` blocks the entire target step. `'choose'` whitelists option IDs via the `rule_allowed_options` child table.

**Forward-only invariant:** rules are only meaningful when the source option's step has a strictly smaller `position` than the target step. The admin compatibility editor only surfaces later steps; `getVisibleOptions` / `getOptionsWithStatus` defensively filter out any rule violating this, and the step-reorder route surgically deletes rules whose ordering breaks under the new positions (see `app/api/admin/steps/reorder/route.ts`). See memory `project-forward-only-rules` for details.

`getVisibleOptions(step, selections, rules, allSteps)` computes which options to show on a given step:

1. Walk every preceding selection (i.e. selection on a step with smaller `position`) and look up its rule for the current step.
2. Missing rule or `mode === 'all'` → no restriction (skip).
3. `mode === 'none'` → return `[]` immediately. **`'none'` is strictly stronger than `'choose'`** (conflict policy).
4. `mode === 'choose'` → intersect the allowed-option set with the running intersection.
5. Final set is intersected with the step's `available` options.

`getUnavailableStepIds(steps, selections, rules)` returns the set of step IDs that have at least one `available` option but for which `getVisibleOptions` returns `[]`. Used by `Configurator.tsx` to render "unavailable step" messaging, flag the step in the progress bar, and let the customer pass through without selecting.

`resetInvalidSelections(selections, steps, rules)` must be called after **every** selection change, not just on step navigation — it walks subsequent steps and clears any selection no longer in the visible set. Skipping this causes stale invalid selections to persist silently.

### Database shape (Supabase)

Full DDL is in `supabase/schema.sql` — run it in the Supabase SQL editor to create all tables. Existing deployments migrate via `supabase/migrations/phase4_unified_rules.sql` (replaces the old `compatibility_rules` table).

```
steps                (id, name, position)
options              (id, step_id, name, image_url, available, position)
rules                (source_option_id, target_step_id, mode)          -- PK (source_option_id, target_step_id); mode ∈ ('all','none','choose'); 'all' is not persisted
rule_allowed_options (source_option_id, target_step_id, option_id)     -- PK all three; FK to rules cascade; FK to options.id cascade — only populated for mode='choose'
submissions          (id, submitted_at, customer_name, email, phone, quantity, notes)
submission_selections(submission_id, step_id, option_id)               -- PK is (submission_id, step_id)
```

Row Level Security is **disabled** — single admin, no customer accounts.

### Shared types (`types.ts`)

`Step`, `Option`, `Rule`, `RuleMode` (`'all' | 'none' | 'choose'`), `Submission`, `SubmissionSelection`, and `Selections` (`Record<string, string>` — stepId → optionId). `Rule` carries `source_option_id`, `target_step_id`, `mode`, and `allowed_option_ids: string[]` (merged from the child table at the API layer). Import from `@/types` everywhere.

### Path alias

`@/` maps to the repo root (configured in `tsconfig.json`). Use it for all internal imports.

## Environment variables

All required vars are listed in `.env.local` (gitignored). The file is pre-populated with empty slots — fill them in before running. Key ones:

| Variable | Used by |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public Supabase client |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only admin client |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | `lib/cloudinary.ts` sign helper |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | `lib/resend.ts` email sends |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD_HASH` | NextAuth credentials provider |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL` | NextAuth session |
| `OWNER_EMAIL` | destination for quote notification emails |

Generate `ADMIN_PASSWORD_HASH` with: `node -e "const b=require('bcryptjs');b.hash('yourpassword',10).then(console.log)"`
