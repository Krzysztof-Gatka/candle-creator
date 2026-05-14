# Gotchas

Surprising issues encountered during development — what happened, why, and how it was fixed.

---

## 1. Supabase queries returning empty data in API routes

**Symptom:** API route returns `[]` for a table that has rows. No error. Direct Node.js script querying the same table returns data correctly.

**Why:** Next.js 14 App Router patches the global `fetch` function to add its own data cache. The Supabase JS client uses `fetch` internally for all DB requests. On the first call (when the DB was empty), Next.js cached the empty response at the fetch level. All subsequent requests served that cached response — even after rows were inserted.

`export const dynamic = 'force-dynamic'` prevents caching the route's HTTP *response* but does **not** prevent Next.js from caching the `fetch` calls made *inside* the handler. These are two separate caches.

**Fix:** Configure `supabaseAdmin` in `lib/supabase.ts` to pass `cache: 'no-store'` to every fetch call it makes:

```ts
export const supabaseAdmin = createClient(url, serviceKey, {
  global: {
    fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
  },
});
```

This bypasses Next.js's data cache for all Supabase requests. The fix is in one place and applies to every route that imports `supabaseAdmin`.

---

## 2. GET route returns stale data after a write (route response cache)

**Symptom:** After a PUT/POST/DELETE, a subsequent GET still returns the old value in Postman — but Supabase shows the updated data.

**Why:** Separate from the fetch-level cache above, Next.js also caches the route's HTTP response. The `cache: 'no-store'` fix on `supabaseAdmin` handles the fetch cache but not the response cache.

**Fix:** Add `export const dynamic = 'force-dynamic'` to every route file that exports a GET handler. This is required on all GET routes, including admin ones.

---

## 3. bcrypt hash in `.env.local` is silently truncated

**Symptom:** `bcrypt.compare()` always returns `false` even though the password is correct. Logging `process.env.ADMIN_PASSWORD_HASH` shows only the tail of the hash — the `$2b$10$...` prefix is missing.

**Why:** Next.js expands `$VAR` references inside `.env.local` values — in both double-quoted and single-quoted strings. A bcrypt hash like `$2b$10$abc...` contains multiple `$` signs, which get interpreted as variable expansions. Since those variables are undefined, they expand to an empty string, silently corrupting the hash.

**Fix:** Escape every `$` in the hash with a backslash — no quotes:

```
ADMIN_PASSWORD_HASH=\$2b\$10\$vBrBygrjrPknIN1MYPpr7e/SMl8Ti7DnBwzcJq4gjcsghNxl1a4Je
```
