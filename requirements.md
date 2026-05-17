# Candle Creator — Requirements Document (Draft v0.2)

---

## 1. Overview

A standalone web application linked from an existing scented candle e-commerce shop. It serves as a **custom candle configurator** — a request-for-quote (RFQ) tool — where users build their ideal candle step by step and submit the configuration to the shop owner. The owner then contacts the customer manually with pricing and availability details.

The app is a **minimum viable product (MVP)** — fully deployed and accessible on the web. The goal is to present a working, live product to the shop owner as a basis for adopting the concept, before investing in a full production build.

---

## 2. Target Users

| User | Description |
|------|-------------|
| **Customer** | Companies, event organizers, or individuals looking to order customized candles in quantity |
| **Shop Owner (Admin)** | The single operator who manages available options and receives quote requests |

---

## 3. Candle Creator (Customer-Facing)

### 3.1 Flow

A linear, step-by-step configurator. The customer moves through each step sequentially and can go back to change previous choices.

**Default steps (in order):**
1. Container
2. Container Color
3. Lid
4. Scent
5. Label
6. Package

Each step is **independent and extensible** — the admin can add, rename, reorder, or remove steps without code changes.

**Dependency-aware filtering:**
Each option carries a per-target-step **rule** with one of three modes:

- **All** — no restriction on the target step (the default; not persisted).
- **None** — blocks the entire target step. When the customer reaches it, they see an explanation that the step has no options for their current selections and are allowed to continue without selecting.
- **Choose** — whitelists specific options on the target step.

**Rules are forward-only.** An option in step A can only carry rules targeting steps with a strictly larger `position`. The compatibility editor only surfaces later steps, and the customer-facing filter ignores any rule that violates this — so reordering steps or migrating data can never produce a backwards-pointing rule that silently affects display.

When the customer makes a selection, subsequent steps filter their options accordingly:

- For each later step, the visible items are the **intersection** of all `Choose` whitelists set by the currently selected items in preceding steps.
- A selected item whose rule is `All` (or absent) for a given later step contributes no restriction.
- **`None` is strictly stronger than `Choose`** — if any preceding selection sets `None` for a target step, the step is unavailable regardless of other selections' whitelists.

**Backward navigation rewinds the trail.** Pressing Back, or clicking an earlier step in the progress bar, clears every selection from `targetIndex + 1` forward — after a confirmation dialog naming how many selections will be lost. This prevents stale-but-technically-valid downstream picks from surviving a deliberate rewind and protects against misclicks on the progress bar.

If the customer instead **changes** an earlier selection in place (without navigating away), any later step whose visible option set changes will **reset** its current selection automatically (`resetInvalidSelections`).

Example:
- Container A → Lid step: `Choose` {Twisted Lid, Flat Lid}
- Container B → Lid step: `All` (no rule stored)
- Container C → Lid step: `None`
- → Selecting Container A shows only Twisted Lid and Flat Lid; selecting Container B shows all lids; selecting Container C marks the Lid step unavailable and lets the customer pass through.

### 3.1.1 Display Logic: How Options Are Filtered Per Step

When a customer reaches any step, the visible options are computed as follows:

1. **Gather all currently selected options** from all preceding steps.
2. **For each preceding selection**, look up its rule for the current step.
   - Missing rule or `mode = 'all'` → contributes no restriction.
   - `mode = 'none'` → the entire step is **unavailable**; show the explanation message and let the customer continue without selecting. (Short-circuits the rest of the computation.)
   - `mode = 'choose'` → collect the allowed-option set it specifies.
3. **Intersect** all `Choose` allowed-option sets. Only options that appear in every set are shown.
4. **Options marked unavailable** by the admin are always hidden, regardless of compatibility.
5. If the customer **goes back and changes** a selection in an earlier step, re-run this logic for all subsequent steps. Any step whose visible option set changes has its current selection **cleared** to prevent an invalid state from persisting.

**Illustrated example:**

| Selected | Rule for Lid step | Contributes |
|----------|-------------------|-------------|
| Container A | `choose` {Twisted Lid, Flat Lid} | restrict to {Twisted, Flat} |
| Container Color: Black | `all` (no rule) | no restriction |

→ Visible lids = {Twisted, Flat} ∩ {all} = **Twisted Lid, Flat Lid**

If Container A is swapped for Container B (also `all` for the Lid step):

→ Visible lids = {all} ∩ {all} = **all lids**

If any preceding selection has `mode = 'none'` for the Lid step:

→ Lid step is unavailable; customer sees the explanation message and presses Next.

---

### 3.2 Option Display

Each selectable option within a step shows:
- **Thumbnail image**
- **Name / label**

Options marked as **unavailable** by the admin are hidden from the customer view.

### 3.3 Selection Summary

A persistent summary panel (or sidebar/bottom bar) shows the customer's choices across steps, updating in real time as they make selections. Steps that have become **unavailable** due to compatibility are listed with a "Not available" label rather than being hidden, so the customer can see the full shape of their configuration.

No assembled 3D/composite preview is required in v1.

### 3.4 Quote Request Form

After completing all steps, the customer fills in a contact form before submitting:

| Field | Required |
|-------|----------|
| Full Name | Yes |
| Email Address | Yes |
| Phone Number | Yes |
| Quantity | Yes |
| Message / Additional Notes | No |

### 3.5 Submission

On submit:
- An email is sent to the **shop owner** containing:
  - All selected options (name + image or image link per step)
  - Customer contact details
  - Quantity
  - Notes (if provided)
- A **confirmation email** is sent to the customer acknowledging their request and informing them the owner will be in touch.
- The customer sees a **confirmation screen** with the same message.
- The submission is saved to the database for the admin's submission history.

---

## 4. Admin Panel (Owner-Facing)

### 4.1 Authentication

- Single admin account (username + password)
- Protected login page; all admin routes require authentication
- No user management UI needed (credentials stored in config/env)

### 4.2 Managing Steps

The admin can:
- View all configurator steps
- Edit step names (e.g. rename "Package" to "Gift Wrapping")
- Reorder steps (drag-and-drop or up/down controls)

### 4.3 Managing Options Within a Step

For each step, the admin can:
- **Add** a new option (name + image upload)
- **Edit** an existing option (name, image)
- **Define compatibility**: when editing an option, choose for each *later* step (steps with a larger `position` than this option's step) whether this option allows **All** options (no restriction), blocks the step entirely (**None**), or restricts to specific options (**Choose**). The default is **All**. Earlier steps are not listed — rules are forward-only.
- **Mark as unavailable** (hides from customers without deleting)
- **Delete** an option permanently
- **Reorder** options within the step

**Reordering steps** preserves all rules that still satisfy the forward-only invariant under the new ordering. Only rules whose `source_step.position >= target_step.position` after the move are deleted; the rest are left intact.

### 4.3.1 Workflow: Defining a New Step and Its Options

**Step 1 — Create the step**

In the Steps section the admin clicks "Add Step", gives it a name (e.g. "Lid"), and saves. The step appears at the end of the sequence and can be repositioned at any time via drag-and-drop or up/down controls.

**Step 2 — Add options to the step**

Inside the new step the admin adds each selectable option:
- **Name** — e.g. "Twisted Lid"
- **Image** — uploaded thumbnail shown to customers

Repeat for every option in the step (e.g. Flat Lid, Round Lid).

**Step 3 — Define compatibility (linking earlier options to this step)**

Compatibility is set on **options in preceding steps**, not on the new step itself. The admin opens any earlier option (e.g. "Container A" in the Container step) for editing. A compatibility panel lists all later steps, each with a three-mode selector — **All / None / Choose** — and a checkbox list that appears only in `Choose` mode:

```
Lid step:    [ All | None | Choose ]
  (when Choose is active)
  [x] Twisted Lid
  [x] Flat Lid
  [ ] Round Lid

Scent step:  [ All | None | Choose ]
  (All — no checkboxes shown)
```

- **All** — this option imposes no restriction on that step (default; no rule stored).
- **None** — this option blocks the entire step for the customer.
- **Choose** — this option restricts the step to only the checked items.

The admin repeats this for every earlier option that should constrain the new step. Options with mode `All` (or no rule row) contribute no filtering at all.

**Compatibility is stored as two tables:** `rules (source_option_id, target_step_id, mode)` keyed per `(source_option, target_step)` pair, and `rule_allowed_options (source_option_id, target_step_id, option_id)` — populated only when the rule's mode is `choose`. The child table cascades on option/step delete so no ghost IDs remain. No code changes are needed when new steps or options are added.

---

### 4.4 Order / Submission History

- A simple list of all submitted quote requests
- Shows: date, customer name, email, quantity, selected options
- No status management or reply workflow needed in v1

---

## 5. Non-Functional Requirements

| Requirement | Notes |
|-------------|-------|
| **Scope** | MVP — functional and live, optimized for zero cost |
| **Pricing** | Not shown anywhere; fully quote-based |
| **Mobile** | Responsive design; configurator must work on mobile |
| **Branding** | Independent design using the same color palette as the existing shop |
| **Stack** | Next.js (React frontend + API routes as backend) |
| **Hosting** | Vercel free tier — zero cost, auto-deploys from Git |
| **Database** | Supabase free tier — PostgreSQL, stores steps, options, and submissions |
| **Images** | Cloudinary free tier — 25 GB storage + CDN (required; Vercel has no persistent filesystem) |
| **Email** | Resend free tier — 3,000 emails/month; sent to both owner and customer |
| **Extensibility** | Data model supports adding new steps and options without code changes; compatibility is stored as a per-`(source_option, target_step)` rule with `mode ∈ ('all','none','choose')` plus a child table of allowed options for `choose` |

---

## 6. Out of Scope (v1 / MVP)

- Payment processing
- Customer accounts / login
- Real-time 3D candle preview
- Inventory management
- Automated pricing engine
- Multi-language / i18n
- Multiple admin users

---

## 7. Deployment & Infrastructure

All services used are on **free tiers** — no credit card required for the MVP.

| Layer | Service | Free Tier |
|-------|---------|-----------|
| Hosting | [Vercel](https://vercel.com) | Unlimited deployments, 100 GB bandwidth/month |
| Database | [Supabase](https://supabase.com) | 500 MB PostgreSQL, 2 free projects |
| Image storage | [Cloudinary](https://cloudinary.com) | 25 GB storage, 25 GB bandwidth/month |
| Email | [Resend](https://resend.com) | 3,000 emails/month, 100/day |

**Deployment flow:** push to GitHub → Vercel auto-deploys. No manual server management.

---

## 8. Demo Implementation Summary

This is a first working demo — client-side only, no backend or persistence.

**Stack:** Next.js 14, React 18, TypeScript, Tailwind CSS. No API routes, no database. State lives in memory for the session.

### Data Models (`types.ts`)

| Model | Key Fields |
|-------|-----------|
| `Step` | `id`, `name`, `position` |
| `Option` | `id`, `step_id`, `name`, `image_url`, `available`, `position` |
| `Rule` | `source_option_id`, `target_step_id`, `mode` (`'all' \| 'none' \| 'choose'`), `allowed_option_ids[]` |
| `Submission` | `id`, `submitted_at`, customer fields, `selections[]` |

Images are not yet real — each option has an `imageDescription` string (placeholder text) instead of an actual upload.

### State Management

Global state is held in a React `useReducer` + Context pair (`AppStateContext` / `AppDispatchContext`). The reducer handles all mutations immutably. Seed data in `data/seed.ts` initializes 6 steps, 21 options, and 3 sample compatibility rules on load.

### Step & Option Dependency Logic

Compatibility is stored as a per-`(source_option, target_step)` rule with `mode ∈ ('all','none','choose')` plus a child table of allowed option IDs for `choose`. When a customer reaches a step, `getVisibleOptions()` computes visible options:

1. For each preceding selected option, look up its rule for the current step.
2. Missing rule or `mode = 'all'` → no restriction.
3. `mode = 'none'` → step is **unavailable**; return `[]` immediately (`'none'` is strictly stronger than `'choose'`).
4. `mode = 'choose'` → intersect the allowed-option set with the running intersection.
5. After any selection change, `resetInvalidSelections()` scans subsequent steps and clears any selection that is no longer in the visible set. `getUnavailableStepIds()` separately flags steps that have available options but zero pass compatibility, so the configurator can render an explanation and let the customer pass through.

### What's Missing vs. Full Spec

- No real image uploads (placeholder text only)
- No email sending (submissions stored in memory only)
- No Supabase persistence (state resets on page refresh)
- No admin authentication
