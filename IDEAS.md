# Feature Ideas — Discussion Notes

Discussed on 2026-05-16. No code written yet. These are design explorations.

---

## Idea 1 — Admin: All / None / Choose per step in compatibility editor

**What:** Replace the flat checkbox list in the compatibility editor with a three-mode selector per target step:
- **All** — no restrictions on that step (current default; no rules stored)
- **None** — all options on that step are blocked (step skipped for customer)
- **Choose** — explicit whitelist; checkboxes only appear in this mode

**Status:** Strong idea. Approved direction.

### Why it matters
The current flat-checkbox UI becomes unmanageable with many steps/options. The three-mode selector is immediately scannable.

### Logic impact
Current model is whitelist-based: no rules = allow all; rules exist = only those options visible.
- "All" and "Choose" map cleanly onto the new unified schema (via the `mode` column).
- "None" (block entire step) cannot be expressed by the current `compatibility_rules` table — empty rule sets collapse to "allow all."

### Data model change needed
Replace the current `compatibility_rules` table with a unified rule model:

```
rules (
  source_option_id UUID,
  target_step_id   UUID,
  mode             TEXT,  -- 'all' | 'none' | 'choose'
  PRIMARY KEY (source_option_id, target_step_id)
)

rule_allowed_options (
  source_option_id UUID,
  target_step_id   UUID,
  option_id        UUID REFERENCES options(id) ON DELETE CASCADE,
  PRIMARY KEY (source_option_id, target_step_id, option_id),
  FOREIGN KEY (source_option_id, target_step_id) REFERENCES rules ON DELETE CASCADE
)
```

- One row per `(source_option, target_step)` in `rules`, carrying the `mode`.
- `rule_allowed_options` is the child join table for `mode = 'choose'` — empty for `'all'` and `'none'`.
- FK with `ON DELETE CASCADE` on `option_id` keeps data clean when options are deleted (no ghost IDs).
- This replaces `compatibility_rules` entirely — not added alongside it.

`lib/compatibility.ts` must be updated to read the unified rules table (and its child) and resolve modes per `(source_option, target_step)`.

### Conflict policy
When multiple prior selections produce conflicting rules on the same target step, **`'none'` is strictly stronger than `'choose'`**. If any selected option has `mode = 'none'` for a target step, the step is unavailable for the customer — regardless of other selections' `'choose'` allowances. Matches the intersection mental model: every prior selection's restriction must permit the customer in; `'none'` permits nothing.

### UI behaviour
- Default mode for a `(source_option, target_step)` pair with no existing record: **All**
- Default mode for a pair with `mode = 'choose'` and rows in `rule_allowed_options`: **Choose** (checkboxes pre-populated)
- Default mode for a pair with `mode = 'none'`: **None**
- Switching to "All" deletes the rule row for that `(source_option, target_step)` (cascade removes any child rows)
- Switching to "None" sets `mode = 'none'` and removes any child rows
- Switching to "Choose" sets `mode = 'choose'` and shows the checkboxes

---

## Idea 2 — Steps unavailable due to compatibility (revised)

**What:** All steps are always shown in the progress bar — nothing is auto-skipped or removed. When the customer arrives at a step where their prior selections have made all options unavailable, instead of an empty grid the app shows an explicit message: *"This step has no options available for your current selections."* The user still presses Next to continue; no selection is required for that step.

**Status:** Revised from original auto-skip concept. All steps always visible and visitable.

**Dependency:** Useful with or without Idea 1. Idea 1's "None" mode is one way a step becomes unavailable; compatibility intersection zeroing a step is another.

### Progress bar visual treatment
- Flat bar — all steps render at the same size.
- Current step is highlighted via active-state styling (color/weight). Other steps stay at uniform size.
- Exact visual treatment for "unavailable" steps (neutral vs. distinctly marked) — **deferred, decide during implementation.**

### Customer-facing flow changes
- After every selection, compute visible options for all future steps.
- Steps with 0 visible options → flagged as "unavailable" (not skipped).
- When the user navigates to an unavailable step: show a clear explanation message instead of the option grid.
- `canAdvance` is `true` even with no selection if the step is unavailable (passthrough).
- Unavailable steps appear in the selection summary as **"Not available"**.

### Edge case — back-navigation re-availability
If a customer reaches an unavailable step, navigates back, and changes an earlier selection so the step becomes available again, the step now has no selection — `canAdvance` flips from `true` (passthrough) to `false` (must select). Behaviour is correct (falls out of existing logic), but worth a deliberate test.

### State change
`Configurator.tsx` needs a derived `unavailableStepIds: Set<string>` computed on every selection change. `handleNext` does not skip steps — it advances normally. `canAdvance` logic must account for unavailable steps.

---

## Idea 3 — Show all options; disable incompatible ones with "why" explanation

**What:** Instead of hiding options filtered by compatibility, always show all options. Options that are incompatible with prior selections appear greyed out and non-selectable. On hover or click (desktop) or tap (mobile), an explanation appears: "Blocked by: [Wax Type A, Vessel B]."

A toggle ("Show / Hide unavailable options") lets users collapse the disabled cards. Default: shown.

**Status:** Strong UX idea. Recommended for production. Independent of Ideas 1 & 2.

### Relationship to Ideas 1 & 2
- Idea 3 handles *partial* restriction (some options on a step are blocked).
- Idea 2 handles *full* restriction (all options on a step are blocked → step messaging).
- They're complementary, not conflicting. Idea 3 only renders when a step has at least one visible option; fully blocked steps fall through to Idea 2's "no options available" messaging.

### Implementation notes

**Compatibility logic change:**
`getVisibleOptions` currently returns only visible options. New function needed:
```
getOptionsWithStatus(step, selections, rules) → { option, disabled: boolean, blockedBy: string[] }[]
```
`blockedBy` lists the names of **all** prior selections that block this option (not just the first one found). The tooltip shows the full list.

**OptionCard changes:**
- Accept `disabled: boolean` and `blockedBy: string[]` props.
- Greyed-out styling when disabled (e.g., `opacity-40`, `cursor-not-allowed`).
- **Desktop:** tooltip/popover appears on **hover OR click/focus** — supports keyboard navigation and touch-on-desktop, not just mouse hover.
- **Mobile:** tapping a disabled card shows an inline reason banner below the card; banner has an explicit **× close button** to dismiss. No reliance on outside-tap detection.

**Toggle:**
A small "Hide unavailable" / "Show unavailable" link or checkbox above the grid. **State is per-session** — a single setting held in `Configurator.tsx` state that applies to all steps in the current configuration. Once Idea 4 lands, this can be persisted to localStorage so it survives refresh.

---

## Idea 4 — Preserve configurator state on refresh

**What:** Save the customer's in-progress selections and current step to `localStorage`. On page load, restore the state after the steps/options are fetched. Clear on successful submission.

**Status:** Necessary before production. Low effort, high value.

### Implementation notes
- After every `setSelections` or `setCurrentStepIndex` call, write `{ version, selections, currentStepIndex }` to `localStorage`.
- `version` = a hash (or join) of step IDs in order. Used to detect when the admin has changed the step structure.
- On mount, after `setSteps` / `setRules`, read from localStorage → validate version → validate each saved optionId exists → restore if valid.
- After restoring selections, call `resetInvalidSelections` so any cascading invalidations propagate (a saved selection may still exist, but downstream selections may no longer be valid in its presence).
- Clamp `currentStepIndex` to `Math.min(saved, steps.length - 1)` on restore — admin may have removed steps the user hadn't reached.
- On version mismatch: clear the saved state and show a small dismissible banner — *"Your previous progress is no longer valid"* — so the customer understands why their progress is gone.
- On successful quote submission: clear the localStorage key.

### Edge cases
- Admin deletes an option the user had selected → that selection is dropped on restore (treat as if never selected); `resetInvalidSelections` cleans up downstream.
- Admin reorders or removes steps → version mismatch → fresh start + banner.

---

## Idea 5 — Copy compatibility rules from another option

**What:** When configuring compatibility for an option, allow copying an existing option's rule set as a starting point.

**Status:** Approved.

### How it works
In the compatibility editor, when in **"Choose" mode** for a target step, a "Copy rules from…" dropdown lists other options that already have rules for that target step. Selecting one pre-populates the checkboxes with that option's rules — which you can then modify before saving.

Available whenever the editor is in Choose mode, regardless of whether the current `(source_option, target_step)` pair already has rules saved. Acts both as a fresh-start helper for new rules and as a quick-replace helper when editing.

No schema change. Rules are only persisted on Save, so applying a copy is non-destructive until you commit it.

---

## Idea 6 — Forward-only rules + rewinding back nav

**What:** Tighten the wizard model in two related ways:

1. **Admin:** the compatibility editor only lets you target steps that come *after* the source option's step. Backward rules can't be created.
2. **Customer:** any backward navigation (Back button or jumping to an earlier step in the progress bar) clears every selection from `targetIndex + 1` forward, after a confirmation dialog mentioning how many selections will be cleared. Forward navigation and same-step changes are unaffected — `resetInvalidSelections` still cascades when an earlier pick is changed in place.

**Status:** Approved. Implements alongside a defensive lib-level filter (`source_step.position < target_step.position`) and a reorder-route cleanup that surgically deletes rules now violating the invariant after a step reorder.

### Why
- Bidirectional rules don't fit a linear wizard — a later option can't meaningfully constrain an already-passed earlier step.
- Silent downstream invalidation after walking back several steps feels confusing; a confirmation makes the rewind explicit and protects against progress-bar misclicks.

### Reorder cascade
Reordering doesn't blanket-delete rules touching moved steps. The route walks every existing rule and only drops the ones where `new_position[source_step] >= new_position[target_step]`. Untouched rules survive.

---

## Priority / order recommendation

1. **Idea 1 + 2** — Implement together (1 adds the unified rule model and "None" mode, 2 handles the resulting unavailable steps). Schema migration required. **(Done)**
2. **Idea 3** — Show disabled options with reasons. Works well after 1 & 2 are in place. **(Done)**
3. **Idea 6** — Forward-only rules + rewinding back nav. Tightens the wizard model end-to-end.
4. **Idea 5** — Copy-from helper in compatibility editor.
5. **Idea 4** — State preservation on refresh. No-brainer, well understood.

### Cross-cutting note
`lib/compatibility.ts` is about to grow significantly. After Ideas 1+2+3 land it owns: option visibility, option disabledness, blocked-by reasons, and step-availability. Plan to split it into focused functions (`getOptionsWithStatus`, `getStepAvailability`, alongside the existing `resetInvalidSelections`) rather than letting one function grow tentacles.
