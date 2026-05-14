# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

### Done
- [x] Project docs (`requirements.md`, `architecture.md`, `stack.md`)
- [x] GitHub repo — `Krzysztof-Gatka/candle-creator` (private)
- [x] Next.js 14 scaffold — TypeScript, Tailwind, App Router
- [x] All packages installed (`@supabase/supabase-js`, `next-auth`, `resend`, `cloudinary`, `bcryptjs`)
- [x] `lib/` utilities — `supabase.ts`, `auth.ts`, `cloudinary.ts`, `resend.ts`, `compatibility.ts`
- [x] `types.ts` — shared TypeScript types
- [x] `middleware.ts` — NextAuth guard on `/admin/*`
- [x] `.env.local` template with all variable slots

### Phase 1 — Supabase setup
- [x] Create Supabase project, run schema SQL, fill env vars

### Phase 2 — API routes
- [x] `GET /api/steps` — public steps + options for configurator
- [x] `POST /api/submissions` — save quote, trigger emails
- [x] `POST /api/cloudinary/sign` — signed upload URL
- [x] `GET|POST /api/admin/steps` — list / create steps
- [x] `PUT|DELETE /api/admin/steps/[id]` — rename / delete step
- [x] `PATCH /api/admin/steps/reorder` — persist new step order
- [x] `GET|POST /api/admin/steps/[id]/options` — list / add options
- [ ] `PUT|DELETE /api/admin/options/[id]` — edit / delete option
- [ ] `PUT /api/admin/options/[id]/compatibility` — replace compatibility rules
- [ ] `GET /api/admin/submissions` — submission history

### Phase 3 — Customer configurator UI
- [ ] `Configurator.tsx` — top-level stateful orchestrator
- [ ] `StepNav.tsx` — step indicator bar
- [ ] `OptionGrid.tsx` + `OptionCard.tsx` — option display
- [ ] `SelectionSummary.tsx` — persistent selection sidebar/bar
- [ ] `QuoteForm.tsx` — contact + quantity form
- [ ] `app/page.tsx` — wire up configurator
- [ ] `app/success/page.tsx` — post-submission confirmation

### Phase 4 — Admin panel UI
- [ ] `app/admin/login/page.tsx` — login form
- [ ] `app/admin/page.tsx` — dashboard / redirect
- [ ] `app/admin/steps/page.tsx` + `StepList.tsx` — reorderable steps
- [ ] `app/admin/steps/[id]/page.tsx` — step detail with options
- [ ] `OptionList.tsx`, `OptionEditor.tsx`, `ImageUploader.tsx`
- [ ] `CompatibilityEditor.tsx` — checkbox panel for compatibility rules
- [ ] `app/admin/submissions/page.tsx` + `SubmissionList.tsx`

### Phase 5 — Deploy
- [ ] Connect repo to Vercel, set env vars in Vercel dashboard
- [ ] Smoke-test production build

**Starting prompt for any new session:**
> We're building a custom candle configurator MVP. Read `CLAUDE.md` for full context and current status, then continue from where we left off.

**Last session ended:** Phase 2 in progress — `PATCH /api/admin/steps/reorder` done. Next endpoint to build: `GET|POST /api/admin/steps/[id]/options`.

When a phase is complete, tick its boxes and commit so the next session starts with accurate status.

## Verification

Implemented endpoints are tested by the user with Postman. Claude does not run verification — just implement and hand off.

## Gotchas

Surprising issues and their fixes are documented in `GOTCHAS.md`. Check it first when something behaves unexpectedly.

## UI conventions

- **Tailwind CSS only** — no component library (no shadcn, no MUI, no Radix). Build primitives in `components/ui/` as needed.
- Mobile-first responsive design — the customer configurator must work on phones.
- No CSS modules, no styled-components.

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

The core domain logic. `getVisibleOptions(step, selections, allRules)` computes which options to show on a given step:

1. For each already-selected option, collect any compatibility rules that target the current step → a "restriction set."
2. A selected option with **no rules** for this step contributes no restriction (allow-all — don't add it to restriction sets).
3. Intersect all restriction sets. Options absent from any set are hidden.

`resetInvalidSelections(selections, steps, allRules)` must be called after **every** selection change, not just on step navigation — it walks subsequent steps and clears any selection no longer in the visible set. Skipping this causes stale invalid selections to persist silently.

### Database shape (Supabase)

Full DDL is in `supabase/schema.sql` — run it in the Supabase SQL editor to create all tables.

```
steps              (id, name, position)
options            (id, step_id, name, image_url, available, position)
compatibility_rules(source_option_id → target_option_id)  -- join table, no extra columns
submissions        (id, submitted_at, customer_name, email, phone, quantity, notes)
submission_selections(submission_id, step_id, option_id)  -- PK is (submission_id, step_id)
```

Row Level Security is **disabled** — single admin, no customer accounts.

### Shared types (`types.ts`)

`Step`, `Option`, `CompatibilityRule`, `Submission`, `SubmissionSelection`, and `Selections` (`Record<string, string>` — stepId → optionId). Import from `@/types` everywhere.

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
