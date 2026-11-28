# Candle Creator

A custom scented-candle configurator. It is a request-for-quote MVP for a small candle shop, built with Next.js and TypeScript.

Customers build a candle step by step (container → color → lid → scent → label → package) and send a quote request. The shop owner gets an email and manages every step, option and compatibility rule in an admin panel, with no code changes.

> **Status:** core features are done (phases 1–4). Styling polish and deployment to Vercel are next.

---

## Features

### Customer configurator
- A step-by-step flow with a live selection summary.
- **Dependency-aware filtering.** Options in later steps are filtered by earlier choices. For example, container A only allows two lid types, and container C has no lid at all.
- Unavailable steps are explained to the customer, who can skip them. Incompatible options are shown as disabled, with the reason.
- Going back clears later selections, after a confirmation dialog.
- Configurator state survives a page refresh.
- A quote form sends two emails: a notification to the owner and a confirmation to the customer.

### Admin panel
- Login (NextAuth credentials, bcrypt, JWT session). Every `/admin/*` route is protected by middleware.
- Add, rename, reorder (drag-and-drop) and delete steps.
- Add, edit, hide, reorder and delete options, with direct-to-Cloudinary image upload.
- A **compatibility editor**: for each later step, choose `All / None / Choose` (a whitelist). Rules can be copied from another option.
- A history of submitted quote requests.

## Business rules (the interesting part)

Compatibility is stored per `(source_option, target_step)` with a mode of `all | none | choose`.

| Rule | Behaviour |
|---|---|
| `all` (default, not stored) | no restriction |
| `none` | the whole target step is unavailable |
| `choose` | only the whitelisted options are visible |
| several preceding selections | `choose` whitelists are **intersected**; `none` always wins |
| forward-only | a rule can only target a *later* step; reordering steps prunes the rules that would point backwards |
| an earlier choice changes | later selections that are no longer valid are reset automatically |

The logic lives in `lib/compatibility.ts`. The full spec is in [`requirements.md`](requirements.md).

## Tech stack

Next.js 14 (App Router, API routes) · React 18 · TypeScript (strict) · Tailwind CSS · Supabase (PostgreSQL) · Cloudinary · Resend · NextAuth.js

## How I worked with AI

I built this project to practise working with an AI coding assistant (Claude Code) in a structured way, instead of just prompting for snippets:

- **Spec first.** I wrote and iterated on [`requirements.md`](requirements.md), [`architecture.md`](architecture.md) and [`stack.md`](stack.md) before writing code.
- **Phased roadmap** in [`CLAUDE.md`](CLAUDE.md): small phases with checkboxes, so every session started from an accurate status.
- **Design discussions before implementation.** [`IDEAS.md`](IDEAS.md) and [`draft-publish.md`](draft-publish.md) record trade-offs and decisions.
- **I did the verification myself.** I tested every API endpoint manually in Postman and walked through the UI. The bugs I found are documented in [`bugs.md`](bugs.md).
- **Knowledge base of surprises.** [`GOTCHAS.md`](GOTCHAS.md) covers Next.js fetch caching, stale route responses and `$` expansion in env files.

## API overview

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/steps` | steps + available options + rules (public) |
| POST | `/api/submissions` | save quote request, send emails |
| POST | `/api/cloudinary/sign` | signed upload params |
| GET/POST | `/api/admin/steps` | list / create steps |
| PUT/DELETE | `/api/admin/steps/[id]` | rename / delete step |
| PATCH | `/api/admin/steps/reorder` | persist step order |
| GET/POST | `/api/admin/steps/[id]/options` | list / add options |
| PUT/DELETE | `/api/admin/options/[id]` | edit / delete option |
| PUT | `/api/admin/options/[id]/compatibility` | replace an option's rules |
| GET | `/api/admin/submissions` | submission history |

## Running locally

```bash
npm install
# create .env.local with the variables listed in stack.md
# run supabase/schema.sql in your Supabase project
npm run dev   # http://localhost:3000
```

Generate the admin password hash with:

```bash
node -e "require('bcryptjs').hash('your-password', 12).then(console.log)"
```

Escape every `$` in the hash as `\$` in `.env.local` (see [`GOTCHAS.md`](GOTCHAS.md#3-bcrypt-hash-in-envlocal-is-silently-truncated)).
