# Architecture — Candle Creator

## System Overview

```
Browser
  │
  ├── Customer pages  (/, /success)
  ├── Admin pages     (/admin/*)
  │
  └── Next.js 14 App Router (Vercel)
        │
        ├── API routes  (/api/*)
        │     ├── Supabase  (PostgreSQL)
        │     ├── Cloudinary (image CDN)
        │     └── Resend     (email)
        │
        └── NextAuth.js middleware (admin session)
```

---

## Directory Layout

```
src/
├── app/
│   ├── page.tsx                        # Configurator (customer)
│   ├── success/page.tsx                # Post-submission confirmation
│   ├── admin/
│   │   ├── login/page.tsx
│   │   ├── page.tsx                    # Dashboard / redirect
│   │   ├── steps/page.tsx             # Manage steps
│   │   ├── steps/[id]/page.tsx        # Edit step options + compatibility
│   │   └── submissions/page.tsx       # Submission history
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── steps/route.ts             # GET — public step+option data
│       ├── submissions/route.ts       # POST — submit quote
│       ├── cloudinary/sign/route.ts   # POST — signed upload URL
│       └── admin/
│           ├── steps/
│           │   ├── route.ts           # GET, POST
│           │   ├── reorder/route.ts   # PATCH
│           │   └── [id]/
│           │       ├── route.ts       # PUT, DELETE
│           │       └── options/route.ts  # GET, POST
│           ├── options/
│           │   └── [id]/
│           │       ├── route.ts          # PUT, DELETE
│           │       └── compatibility/route.ts  # PUT
│           └── submissions/route.ts   # GET
├── components/
│   ├── configurator/
│   │   ├── Configurator.tsx           # Top-level stateful orchestrator
│   │   ├── StepNav.tsx                # Step indicator bar
│   │   ├── OptionGrid.tsx             # Displays visible options for current step
│   │   ├── OptionCard.tsx             # Single selectable option tile
│   │   ├── SelectionSummary.tsx       # Persistent sidebar/bottom bar
│   │   └── QuoteForm.tsx              # Final contact + quantity form
│   ├── admin/
│   │   ├── StepList.tsx               # Reorderable list of steps
│   │   ├── OptionList.tsx             # Options within a step
│   │   ├── OptionEditor.tsx           # Add/edit option (name + image)
│   │   ├── CompatibilityEditor.tsx    # All / None / Choose mode selector per target step
│   │   ├── ImageUploader.tsx          # Direct-to-Cloudinary upload widget
│   │   └── SubmissionList.tsx         # Quote request history table
│   └── ui/
│       └── ConfirmDialog.tsx          # Tailwind-only modal primitive (Cancel / Confirm, Esc + backdrop = Cancel)
├── lib/
│   ├── supabase.ts                    # Supabase client (anon + service role)
│   ├── auth.ts                        # NextAuth config
│   ├── cloudinary.ts                  # Sign upload URL helper
│   ├── resend.ts                      # Email templates + send helpers
│   └── compatibility.ts              # getVisibleOptions() / resetInvalidSelections() / getUnavailableStepIds() / getOptionsWithStatus() — enforces the forward-only invariant on read
├── middleware.ts                       # Protect /admin/* routes via NextAuth
└── types.ts                           # Shared TypeScript types
```

---

## Database Schema (Supabase / PostgreSQL)

```sql
steps
  id          uuid  PK
  name        text
  position    int       -- display order

options
  id          uuid  PK
  step_id     uuid  FK → steps.id
  name        text
  image_url   text      -- Cloudinary URL
  available   bool  default true
  position    int

rules
  source_option_id  uuid  FK → options.id  ON DELETE CASCADE
  target_step_id    uuid  FK → steps.id    ON DELETE CASCADE
  mode              text  CHECK (mode IN ('all','none','choose'))
  PRIMARY KEY (source_option_id, target_step_id)
  -- 'all' is the default (no row); only 'none' and 'choose' are persisted

rule_allowed_options
  source_option_id  uuid
  target_step_id    uuid
  option_id         uuid  FK → options.id  ON DELETE CASCADE
  PRIMARY KEY (source_option_id, target_step_id, option_id)
  FOREIGN KEY (source_option_id, target_step_id)
    REFERENCES rules(source_option_id, target_step_id) ON DELETE CASCADE
  -- Only populated when the parent rule has mode='choose'

submissions
  id            uuid  PK
  submitted_at  timestamptz  default now()
  customer_name text
  email         text
  phone         text
  quantity      int
  notes         text

submission_selections
  submission_id  uuid  FK → submissions.id
  step_id        uuid  FK → steps.id
  option_id      uuid  FK → options.id
```

---

## API Routes

### Public (customer-facing)

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/steps` | All steps + available options (for configurator) |
| POST | `/api/submissions` | Save quote, send both emails |
| POST | `/api/cloudinary/sign` | Signed Cloudinary upload URL |

### Admin (require NextAuth session)

| Method | Route | Purpose |
|--------|-------|---------|
| GET/POST | `/api/admin/steps` | List / create steps |
| PUT/DELETE | `/api/admin/steps/[id]` | Rename / delete step |
| PATCH | `/api/admin/steps/reorder` | Persist new step order |
| GET/POST | `/api/admin/steps/[id]/options` | List / add options for a step |
| PUT/DELETE | `/api/admin/options/[id]` | Edit / delete option |
| PUT | `/api/admin/options/[id]/compatibility` | Replace compatibility rules for an option |
| GET | `/api/admin/submissions` | Submission history |

---

## Component Communication

### Configurator (customer flow)

```
Configurator.tsx   -- holds: currentStep, selections[], steps[] from API
  │  passes props + callbacks
  ├── StepNav          ← currentStep index, onClick → setCurrentStep
  ├── OptionGrid       ← visibleOptions (computed), selectedId, onSelect
  │     └── OptionCard
  ├── SelectionSummary ← selections[] (all steps)
  └── QuoteForm        ← onSubmit → POST /api/submissions → /success
```

`getVisibleOptions(step, selections, rules, allSteps)`,
`resetInvalidSelections(selections, steps, rules)`,
`getUnavailableStepIds(steps, selections, rules)`, and
`getOptionsWithStatus(step, selections, rules, allSteps)` live in
`lib/compatibility.ts` and are called inside `Configurator.tsx` on every
selection change — no global state library needed. Rules are resolved per
`(source_option, target_step)` with conflict policy `'none'` > `'choose'`,
and rules whose source step does not have a strictly smaller `position`
than the target step are ignored.

**Backward navigation** (Back button or jumping to an earlier step in the
progress bar) routes through `requestBackwardNav`, which prompts the user
via `components/ui/ConfirmDialog.tsx` before clearing every selection from
`targetIndex + 1` forward and navigating.

### Admin panel

Each admin page is a server component that fetches data directly from
Supabase via the service-role client. Interactive sub-components
(reorder, compatibility checkboxes, image upload) are client components
that call the admin API routes via `fetch`.

```
/admin/steps/[id]/page.tsx  (server)
  │  fetches step + options + all later steps/options
  ├── OptionList.tsx       (client) → PUT/DELETE /api/admin/options/[id]
  ├── OptionEditor.tsx     (client)
  │     └── ImageUploader  → POST /api/cloudinary/sign → upload to Cloudinary
  └── CompatibilityEditor  (client) → PUT /api/admin/options/[id]/compatibility
```

### Image upload flow

```
ImageUploader (browser)
  1. POST /api/cloudinary/sign   → server signs params with CLOUDINARY_API_SECRET
  2. PUT  https://api.cloudinary.com/...  (direct browser → Cloudinary, no Next.js server)
  3. Store returned image_url in option record via admin API route
```

### Email flow (on quote submission)

```
POST /api/submissions
  1. INSERT into submissions + submission_selections (Supabase)
  2. resend.send(ownerEmail, "New quote request", ownerTemplate)
  3. resend.send(customerEmail, "We received your request", customerTemplate)
  4. Return 200 → browser navigates to /success
```

---

## Authentication Flow

```
/admin/* request
  → middleware.ts checks NextAuth session cookie
  → no session: redirect to /admin/login
  → valid session: allow through

/admin/login
  → NextAuthCredentialsProvider
  → compares entered password against ADMIN_PASSWORD_HASH (bcrypt)
  → on success: sets HTTP-only JWT session cookie
```

---

## External Services Summary

| Service | Used by | How |
|---------|---------|-----|
| Supabase | API routes (server-side) | `@supabase/supabase-js` with service role key |
| Cloudinary | `/api/cloudinary/sign` + browser | Server signs; browser uploads directly |
| Resend | `/api/submissions` | `resend` npm package, server-side only |
| NextAuth | `middleware.ts` + `/api/auth/*` | JWT in HTTP-only cookie |
| Vercel | CI/CD | Auto-deploy on `git push` to main |
