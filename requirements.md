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
Items in a step can be linked to items in later steps as "compatible." When the customer makes a selection, subsequent steps filter their options accordingly:

- For each later step, the visible items are the **intersection** of all constraints set by the currently selected items in all preceding steps.
- A selected item that has **no compatibility rules** for a given later step contributes no restriction — all items in that step remain visible from its perspective.
- Items with no rules pointing to them from current selections are always shown (**open by default**).
- If the customer goes back and changes a choice, any later step whose visible option set changes will **reset** its current selection to avoid showing an invalid state.

Example:
- Container A is compatible with: Twisted Lid, Flat Lid
- Container B has no compatibility rules for the Lid step
- → Selecting Container A shows only Twisted Lid and Flat Lid; selecting Container B shows all lids

### 3.1.1 Display Logic: How Options Are Filtered Per Step

When a customer reaches any step, the visible options are computed as follows:

1. **Gather all currently selected options** from all preceding steps.
2. **For each preceding selection**, check whether it has any compatibility rules targeting the current step.
   - If it has rules → collect the set of allowed options it specifies.
   - If it has no rules for this step → it contributes no restriction (treat as "allow all").
3. **Intersect** all collected restriction sets. Only options that appear in every restriction set are shown.
   - Options from steps with no rules are excluded from the intersection calculation (they don't narrow anything).
4. **Options marked unavailable** by the admin are always hidden, regardless of compatibility.
5. If the customer **goes back and changes** a selection in an earlier step, re-run this logic for all subsequent steps. Any step whose visible option set changes has its current selection **cleared** to prevent an invalid state from persisting.

**Illustrated example:**

| Selected | Rules for Lid step | Contributes |
|----------|--------------------|-------------|
| Container A | Twisted Lid, Flat Lid | restrict to {Twisted, Flat} |
| Container Color: Black | (no rules for Lid) | no restriction |

→ Visible lids = {Twisted, Flat} ∩ {all} = **Twisted Lid, Flat Lid**

If Container A is swapped for Container B (which also has no Lid rules):

→ Visible lids = {all} ∩ {all} = **all lids**

---

### 3.2 Option Display

Each selectable option within a step shows:
- **Thumbnail image**
- **Name / label**

Options marked as **unavailable** by the admin are hidden from the customer view.

### 3.3 Selection Summary

A persistent summary panel (or sidebar/bottom bar) shows thumbnails of all currently selected options across steps, updating in real time as the user makes choices.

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
- **Define compatibility**: when editing an item, select which items in *later* steps it is compatible with (grouped by step). Leaving all items unchecked for a given step means no restriction — all items in that step remain visible.
- **Mark as unavailable** (hides from customers without deleting)
- **Delete** an option permanently
- **Reorder** options within the step

### 4.3.1 Workflow: Defining a New Step and Its Options

**Step 1 — Create the step**

In the Steps section the admin clicks "Add Step", gives it a name (e.g. "Lid"), and saves. The step appears at the end of the sequence and can be repositioned at any time via drag-and-drop or up/down controls.

**Step 2 — Add options to the step**

Inside the new step the admin adds each selectable option:
- **Name** — e.g. "Twisted Lid"
- **Image** — uploaded thumbnail shown to customers

Repeat for every option in the step (e.g. Flat Lid, Round Lid).

**Step 3 — Define compatibility (linking earlier options to this step)**

Compatibility is set on **options in preceding steps**, not on the new step itself. The admin opens any earlier option (e.g. "Container A" in the Container step) for editing. A compatibility panel lists all later steps and their options as checkboxes:

```
Lid step:
  [x] Twisted Lid
  [x] Flat Lid
  [ ] Round Lid

Scent step:
  [ ] Vanilla
  [ ] Lavender
  ...
```

- **Checking items** for a step means: this option restricts that step to only the checked items.
- **Leaving all items unchecked** for a step means: this option imposes no restriction — all items in that step remain visible when this option is selected.

The admin repeats this for every earlier option that should constrain the new step. Options with no rules defined contribute no filtering at all.

**Compatibility is stored as a join table** — each row is a pair (source option → target option). No code changes are needed when new steps or options are added.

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
| **Extensibility** | Data model supports adding new steps and options without code changes; item-level compatibility links between steps are stored as a join table |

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

### Data Models (`context/types.ts`)

| Model | Key Fields |
|-------|-----------|
| `Step` | `id`, `name`, `order` |
| `Option` | `id`, `stepId`, `name`, `imageDescription`, `available`, `order` |
| `CompatibilityRule` | `sourceOptionId`, `targetOptionId` |
| `Submission` | `id`, `submittedAt`, customer fields, `selections[]` |

Images are not yet real — each option has an `imageDescription` string (placeholder text) instead of an actual upload.

### State Management

Global state is held in a React `useReducer` + Context pair (`AppStateContext` / `AppDispatchContext`). The reducer handles all mutations immutably. Seed data in `data/seed.ts` initializes 6 steps, 21 options, and 3 sample compatibility rules on load.

### Step & Option Dependency Logic

Compatibility is stored as a flat join table of `(sourceOptionId → targetOptionId)` pairs. When a customer reaches a step, `getVisibleOptions()` computes visible options:

1. For each preceding selected option, collect its target options that belong to the current step → these form a "restriction set."
2. Options from selections with **no rules** for this step contribute no restriction (allow-all).
3. **Intersect** all restriction sets — only options present in every set are shown.
4. After any selection change, `resetInvalidSelections()` scans subsequent steps and clears any selection that is no longer in the visible set.

### What's Missing vs. Full Spec

- No real image uploads (placeholder text only)
- No email sending (submissions stored in memory only)
- No Supabase persistence (state resets on page refresh)
- No admin authentication
