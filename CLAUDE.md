# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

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

`resetInvalidSelections(selections, steps, allRules)` must be called after every selection change — it walks subsequent steps and clears any selection no longer in the visible set.

### Database shape (Supabase)

```
steps              (id, name, position)
options            (id, step_id, name, image_url, available, position)
compatibility_rules(source_option_id → target_option_id)  -- join table, no extra columns
submissions        (id, submitted_at, customer_name, email, phone, quantity, notes)
submission_selections(submission_id, step_id, option_id)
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
