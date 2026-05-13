# Stack — Candle Creator

## Hosting
- **Vercel** (free tier) — auto-deploys from GitHub push

## Frontend
- **Next.js 14** (App Router) — API routes serve as the backend
- **React 18** + **TypeScript 5**
- **Tailwind CSS 3**

## Database
- **Supabase** (free tier) — PostgreSQL
- Access via `@supabase/supabase-js` client (no ORM)
- Row Level Security disabled — single admin, no customer accounts

## Image Storage
- **Cloudinary** (free tier) — 25 GB storage + CDN
- Upload flow: frontend requests a signed URL from a Next.js API route → browser uploads directly to Cloudinary (file never hits the Next.js server)

## Email
- **Resend** (free tier) — 3,000 emails/month
- Sent from a Next.js API route using the `resend` npm package
- Two emails per submission: owner notification + customer confirmation

## Authentication (Admin)
- **NextAuth.js** with the Credentials provider
- Single admin account; username + password hash stored in env vars
- Session via HTTP-only cookie (JWT strategy)
- All `/admin` routes protected via Next.js middleware

---

## Packages to Add

| Package | Purpose |
|---------|---------|
| `@supabase/supabase-js` | Supabase DB client |
| `next-auth` | Admin session / credentials auth |
| `resend` | Email sending |
| `cloudinary` | Sign Cloudinary upload URLs (server-side only) |

---

## Environment Variables

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Resend
RESEND_API_KEY=
RESEND_FROM_EMAIL=

# Admin credentials
ADMIN_USERNAME=
ADMIN_PASSWORD_HASH=   # bcrypt hash
NEXTAUTH_SECRET=
NEXTAUTH_URL=

# Owner contact
OWNER_EMAIL=
```
