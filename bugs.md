# Bugs

Found during Phase 3 frontend testing. All fixed.

---

## 1. Admin — option count in step list doesn't update without page refresh ✅

**Where:** `components/admin/CompatibilityEditor.tsx`
**Root cause:** After saving compatibility rules, `router.refresh()` was not called, so the `Compatibility (N)` count in the option list stayed stale.
**Fix:** Added `router.refresh()` after a successful save in `CompatibilityEditor`.

---

## 2. Admin — reorder PATCH sends wrong payload key ✅

**Where:** `components/admin/StepList.tsx`, `handleDragEnd`
**Root cause:** Frontend sent `{ ids: [...] }` but `/api/admin/steps/reorder` expects `{ order: [...] }`.
**Fix:** Changed `ids` → `order` in the `JSON.stringify` call.

---

## 3. Admin — step rename and delete confirmations use native `prompt()` / `confirm()` ✅

**Where:** `components/admin/StepList.tsx`, `components/admin/OptionList.tsx`
**Fix:** Replaced `prompt()` with an inline editable input (Save / Cancel), and `confirm()` with an inline "Delete [name]? Cancel | Delete" confirmation. No native dialogs anywhere.

---

## 4. Admin — no logout button ✅

**Where:** All admin pages
**Fix:** Created `components/admin/LogoutButton.tsx` (client component calling `signOut({ callbackUrl: '/admin/login' })`). Added it to the headers of `/admin/steps`, `/admin/steps/[id]`, and `/admin/submissions`.

---
