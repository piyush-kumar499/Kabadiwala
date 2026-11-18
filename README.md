# Kabadiwala ♻️

A marketplace where households sell their scrap online and verified **kabadiwalas** bid for it.
Sellers get the best price, buyers get a steady supply of material, and every rupee moves through
a transparent wallet.

Built with **Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Turso (libSQL)**.

---

## What's included

| Area | What you get |
| --- | --- |
| **Sellers** | Post scrap with photo, weight, expected price and pickup address. Compare bids side by side, accept one, confirm pickup, money lands in the wallet. |
| **Kabadiwalas** | Verified-shop gate, marketplace with search + city + material filters, place/update/withdraw bids, see full address + seller phone only after winning. |
| **Wallet** | Ledger-backed balance (`transactions` table), withdrawal requests to UPI/bank, admin approval flow. |
| **Admin** | Platform stats, payout queue (mark paid / reject), material rate card editor, user list with kabadiwala verification toggle. |
| **Auth** | Email + password (bcrypt), signed JWT session in an HTTP-only cookie, edge middleware route protection, role-based access. |

### Money flow

```
listing completed  ->  transactions(kind='sale',  amount=+price, status='completed')
withdrawal request ->  transactions(kind='withdrawal', amount=-amount, status='pending')
  admin marks paid ->  transaction status 'completed'
  admin rejects    ->  transaction status 'rejected'  (money returns to balance)
```

Balance is always `SUM(amount) WHERE status <> 'rejected'`, so it can never drift out of sync.

---

## Getting started

```bash
npm install
cp .env.example .env.local     # then fill it in
npm run db:seed                # creates tables + demo accounts + rate card
npm run dev
```

Open http://localhost:3000.

### Connect Turso

1. Create a database in the [Turso dashboard](https://turso.tech) (or `turso db create kabadiwala`).
2. Copy the **libSQL URL** and an **auth token** (`turso db tokens create kabadiwala`).
3. Put them in `.env.local`:

```env
TURSO_DATABASE_URL="libsql://kabadiwala-<org>.turso.io"
TURSO_AUTH_TOKEN="eyJhbGciOi..."
AUTH_SECRET="<64 hex chars>"
```

4. Run `npm run db:seed` — it applies the schema and demo data to that database.

> **No Turso yet?** Leave both variables blank and the app uses a local `local.db` SQLite file.
> Same code path, so you can switch later without touching a line of code.

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Demo accounts (created by `db:seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@kabadiwala.test` | `admin12345` |
| Seller | `seller@kabadiwala.test` | `seller12345` |
| Kabadiwala | `kabadiwala@kabadiwala.test` | `kabadi12345` |

Change these in `.env.local` before seeding a real database.

---

## Project layout

```
scripts/db.mjs              schema + seed runner (talks to Turso or local file)
src/lib/db.ts               libsql client, `one()` / `many()` helpers
src/lib/session.ts          JWT sign/verify (edge-safe, used by middleware)
src/lib/auth.ts             password hashing, cookie session, requireUser/requireRole
src/middleware.ts           route protection + redirects for logged-in users

src/app/actions/*           server actions (auth, listings, bids, wallet, admin)
src/app/(app)/*             authenticated shell: dashboard, my-listings, market, bids, wallet, admin
src/app/page.tsx            public landing page with live rate card
src/app/login|register      auth pages
src/components/*            UI primitives, forms, image picker
```

## Notes & decisions

- **Intro banner**: `src/components/announcement-banner.tsx` renders a full-screen Hindi
  announcement over the landing page. It closes with the small ✕ button or the Escape key, locks
  body scroll while open, and remembers the dismissal in `sessionStorage` for that browser session.
  Delete the `<AnnouncementBanner />` line in `src/app/page.tsx` to remove it entirely.
- **Photos** are downscaled in the browser to a ~900px JPEG and stored as a data URL in the
  `listings.image` column. That keeps the app dependency-free, but if you expect high volume, move
  uploads to object storage (S3/R2/Vercel Blob) and store only the URL.
- **Verification**: new kabadiwala accounts cannot bid until an admin verifies them. Sellers are
  open to everyone.
- **Address privacy**: the marketplace shows only the city until a bid is accepted.
- **Bids** are one-per-kabadiwala-per-listing (`UNIQUE(listing_id, buyer_id)`); placing again updates
  the existing bid.
- **Money is credited when the seller confirms pickup** — matching how cash pickup works in the real
  world: the kabadiwala pays on the spot, the seller confirms, and the record is written.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run db:migrate` | Apply schema only |
| `npm run db:rates` | Insert/refresh just the material rate card |
| `npm run db:seed` | Apply schema + demo accounts, rates and listings |
