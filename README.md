# Avsar-X V2 — Verified Startup Marketplace & Protected Pre-Booking Platform

**Tagline:** Invest in Verified Opportunities — Where Ideas Prove Demand.  
**Customer-facing positioning:** Discover and Pre-Book Verified Products.

Avsar-X V2 is a full-stack Indian startup product pre-booking and demand-validation marketplace (strictly **not** an equity, securities, or investment-return platform).

> **Important Notice:** Payments and escrow/partner custody workflows run in **SANDBOX MODE** during development. No real money is charged. All legal policies in `/legal` are working drafts requiring review by qualified Indian legal counsel and chartered accountants before production launch.

---

## Key Features Implemented

- **Hybrid Editorial-Fintech Marketplace + Role-Based App Shell**
  - Dark-first design system with CSS variables (`--bg`, `--ink`, `--accent`, `--cta`, `--glow`) + **Light Mode toggle**
  - Expressive typography via `next/font/google`: `Space Grotesk` (display), `Inter` (body), `JetBrains Mono` (HUD/financial metrics)
  - Lightweight 2D `<canvas>` constellation backdrop (`HeroCanvas`) with `prefers-reduced-motion` and tab-visibility pause
  - Fluid `clamp()` display typography & `overflow-x: clip`
  - **Bilingual English & Hinglish (`EN` / `HING`)** switcher across nav, hero, catalog, forms, and key UI states
- **Marketplace & Split-Pane Campaign Detail (`/explore`, `/products/[slug]`)**
  - 6 category filters (`Smart Technology`, `Home & Kitchen`, `Eco & Solar`, `Daily Utility`, `Electronics`, `Lifestyle`)
  - 5 sort modes (`Most Popular`, `Ending Soon`, `Lowest Price`, `Highest Booking Progress`, `Recently Added`)
  - Sticky pre-booking action rail with sandbox UPI/Card/NetBanking simulator + idempotency keys
  - Dedicated **Avsar-X Trust Profile** (transparent status & dates — no fake numerical trust scores!)
  - **7-stage Manufacturing Milestone** timeline with evidence notes and tracking info
  - Verified-booking-only reviews & founder replies
- **3 Separate Role-Based Dashboards**
  - **Customer (`/dashboard`):** Pre-bookings, receipts, refund status/cancellation, milestone progress, notifications, saved items, support tickets
  - **Founder (`/founder`):** Multi-stage encrypted KYC & business onboarding (optional GST for exempt entities, explicit DPDP consent, zero biometrics), private encrypted document vault (`.storage/kyc/`), product submission, commission breakdown calculator, milestone publisher
  - **Admin & Superadmin (`/admin`):** 6-digit MFA session verification (sandbox helper in dev), KYC/Business/Product review queue, manual issuance/revocation of all **5 verification badges**, payment & refund reconciliation, human-reviewed fraud alert queue (never auto-bans), dispute resolution, configurable commission (`5.0%–8.0%`, default `6.5%`), immutable audit logs
- **Superadmin Authority (`arnavaashu7@gmail.com`)**
  - Configured via `SUPERADMIN_EMAIL` (default `arnavaashu7@gmail.com`)
  - Can **promote/demote accounts to/from `ADMIN`**
  - Can **override-edit any product or campaign post** across any account with full before/after `AdminAction`, `AuditLog`, and customer-visible edit disclosure

---

## Sandbox Test Accounts (Change Before Production!)

| Role | Email | Password |
| :--- | :--- | :--- |
| **SUPERADMIN** | `arnavaashu7@gmail.com` | `AvsarX@Super2027!` |
| **ADMIN** | `admin@avsarx.demo` | `Admin@Avsar2027!` |
| **FOUNDER** | `founder@avsarx.demo` | `Founder@2027!` |
| **CUSTOMER** | `customer@avsarx.demo` | `Customer@2027!` |

---

## Local Setup & Commands

```bash
npm install
npm run db:setup     # prisma generate + prisma db push + seed
npm run test         # runs core crypto, commission, webhook, and DB integrity checks
npm run typecheck    # TypeScript strict check
npm run build        # production Next.js build
npm run dev          # start local dev server at http://localhost:3000
```

---

## Security Controls Implemented

- `scrypt` password hashing with per-user random salt + timing-safe compare (`src/lib/crypto.ts`)
- HTTP-only `SameSite=Lax` sessions backed by SHA-256 hashed tokens in DB (`src/lib/auth.ts`)
- AES-256-GCM encryption for sensitive KYC references & PAN (`src/lib/crypto.ts`)
- Private non-public file storage under `.storage/kyc/` served strictly via RBAC-gated `/api/files/[id]`
- Server-side Zod validation, rate limiting, idempotency keys, and atomic Prisma `$transaction` booking increments
- HMAC-SHA256 webhook signature verification (`/api/payments/webhook`)
- CSP & security headers (`next.config.ts`)
- Fraud signals routed to human review (never auto-banning or accusing users)

---

## Production PostgreSQL Migration Path

Local dev uses SQLite (`file:./dev.db`) for zero-config stability. To move to PostgreSQL:
1. Change `provider = "sqlite"` to `provider = "postgresql"` in `prisma/schema.prisma`.
2. Set `DATABASE_URL="postgresql://user:pass@host:5432/avsarx?schema=public"` in your environment.
3. Generate a 64-hex `ENCRYPTION_KEY`, strong `PAYMENT_WEBHOOK_SECRET`, and set `APP_MODE="production"`.
4. Run `npx prisma migrate dev --name init` (or `npx prisma migrate deploy` in CI/CD).
5. Replace the sandbox payment/MFA/SMS/email adapters with approved partner credentials after legal review.
6. Upgrade Next.js to the latest patched release in production (see npm audit output).
