# CLAUDE.md

Custom candle configurator — a request-for-quote (RFQ) MVP. Customers build a candle step-by-step and submit a quote request; the shop owner receives an email and manages options via an admin panel. Full spec in `requirements.md`, API/component map in `architecture.md`, service choices in `stack.md`.

**Stack:** Next.js 14 App Router · TypeScript 5 · Tailwind CSS 3 · Supabase (PostgreSQL) · Cloudinary (images) · Resend (email) · NextAuth.js (admin auth) · Vercel (hosting)

## Project Status

- **Phases 1–4 (Done):** scaffold, services wired (Cloudinary, Resend, Supabase), manual QA, and all Phase 4 feature ideas (1–6) — admin compatibility revamp, unavailable-step messaging, show-all-options-with-disabled-state, copy rules from another option, forward-only rules + rewinding back nav, and persist configurator state on refresh. See `IDEAS.md` for the historical design notes.
- **Phase 5 — Styling & Polish:**
  - [ ] Walk full customer configurator on mobile (375px) and desktop (1280px) — note rough edges
  - [ ] Walk full admin panel — note rough edges
  - [ ] Implement styling changes (Tailwind only, mobile-first)
  - [ ] Submission management — delete + mark-as-handled (archive flag) on `/admin/submissions`
- **Phase 6 — Deploy:**
  - [ ] Connect repo to Vercel, set all env vars in Vercel dashboard
  - [ ] Update `NEXTAUTH_URL` to production URL
  - [ ] Smoke-test production build
- **Phase 7 (optional) — Draft/Publish workflow + Admin Preview:** stage admin edits behind a published snapshot, with preview-as-customer and revert. Also: "Preview as customer" link in admin header → `/`. Pending owner confirmation during the demo. Full design in `draft-publish.md`.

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

No tests yet. TypeScript strict mode is on — `npm run build` is the fastest type-check.

## Architecture

### Two user-facing surfaces

- **Customer configurator** (`/`) — stateful React client component (`Configurator.tsx`) that calls `/api/steps` once on load, then computes everything locally using `lib/compatibility.ts`.
- **Admin panel** (`/admin/*`) — server components that query Supabase directly with the service-role client; interactive sub-components (reorder, compatibility editor, image uploader) are client components that call admin API routes.

### Key invariants

- `supabase` (anon key) is for public/client-safe reads only. `supabaseAdmin` (service role) is used only in API routes and server components — never exposed to the browser.
- All `/admin/*` routes and pages are protected by `middleware.ts`, which delegates entirely to `next-auth/middleware`. No per-route auth checks are needed inside those routes.
- Images never touch the Next.js server. The browser POSTs to `/api/cloudinary/sign` to get a signed URL, then uploads directly to Cloudinary.
- Admin credentials are not stored in the database. `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` (bcrypt) live in env vars only.
- **Compatibility rules are forward-only** — a rule on `(source_option, target_step)` is only meaningful when the source's step has a strictly smaller `position`. The admin editor surfaces only later steps; `lib/compatibility.ts` defensively filters violators; the step-reorder route surgically prunes rules that break the invariant under new positions.
- **`'none'` wins** in conflict resolution — when multiple preceding selections produce different modes for the same target step, `'none'` (block whole step) is strictly stronger than `'choose'` (whitelist).
- **Call `resetInvalidSelections` after every selection change**, not just on step navigation — it walks subsequent steps and clears any selection no longer visible. Skipping this leaves stale invalid selections silently.

See `lib/compatibility.ts` for the implementation (`getVisibleOptions`, `getOptionsWithStatus`, `getUnavailableStepIds`, `resetInvalidSelections`).

### Database (Supabase)

Full DDL in `supabase/schema.sql`; existing deployments migrate via `supabase/migrations/phase4_unified_rules.sql`. Tables: `steps`, `options`, `rules` (per `(source_option, target_step)` with `mode ∈ 'all'|'none'|'choose'`; `'all'` is the absence-of-rule default and not persisted), `rule_allowed_options` (whitelist child for `mode='choose'`, FK-cascaded), `submissions`, `submission_selections`. Row Level Security is **disabled** — single admin, no customer accounts.

### Shared types & path alias

Import shared types (`Step`, `Option`, `Rule`, `RuleMode`, `Submission`, `SubmissionSelection`, `Selections`) from `@/types`. `@/` maps to the repo root (configured in `tsconfig.json`).

## Environment variables

All required vars are listed in `.env.local` (gitignored) with empty slots. Key ones:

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
