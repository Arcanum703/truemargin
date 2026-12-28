# TrueMargin

[![CI](https://github.com/Arcanum703/truemargin/actions/workflows/ci.yml/badge.svg)](https://github.com/Arcanum703/truemargin/actions/workflows/ci.yml)

**Live: https://truemargin-phi.vercel.app**

- **[Etsy fee calculator](https://truemargin-phi.vercel.app/tools/etsy-fee-calculator)** and the
  **[seller guides](https://truemargin-phi.vercel.app/guides)** are public, no account needed.
- **[Demo shop](https://truemargin-phi.vercel.app/demo)**: the dashboard on sample data, also without an account.
- For the full workspace, sign up for the free trial and click **Load demo shop** on the import
  page (or in the onboarding checklist). It loads a sample shop so you can click around without
  finding an Etsy export first, and you can clear it later from the account page.

![The public Etsy fee calculator: a $25 sale broken into listing, transaction, processing and shipping costs](docs/fee-calculator.png)

TrueMargin turns Etsy Orders and Order Items exports into a small, understandable profit workspace.
It shows revenue (item sales plus the shipping buyers paid), every marketplace fee, shipping, material cost, labor, and net margin by product.
Import the CSVs Etsy already provides; no 12-tab spreadsheets.
Products have editable cost and stock fields, with alerts for missing costs, low margins, and reorder points.
The demo shop loads 202 realistic orders across 15 products from `public/demo/`.
CSV parsing uses PapaParse with case-insensitive header matching and missing-column tolerance.
If Orders includes Card Processing Fees, TrueMargin uses that actual value; otherwise it computes the fee.
Offsite ads can be flagged per order or estimated at a settings-level fallback when no rows are flagged.

## Run locally

Requires Node 22 and a Postgres 16 database (Docker is the quickest way):

```bash
docker run -d --name tm-pg -e POSTGRES_PASSWORD=tm -e POSTGRES_DB=truemargin -p 5432:5432 postgres:16
cp .env.example .env            # then set SESSION_SECRET (openssl rand -base64 48)
npm install
npm run db:migrate:dev          # applies prisma/migrations to the local database
npm run seed                    # demo user demo@truemargin.local / demo-passphrase-123
npm run dev                     # http://localhost:3003
```

Without `RESEND_API_KEY`, verification and reset emails are printed to the server log and new sign-ups are auto-verified.

## Environment

See `.env.example` for every variable. Required in production: `DATABASE_URL`, `APP_URL` (https), `SESSION_SECRET` (>= 32 chars).
Optional: `RESEND_API_KEY` + `EMAIL_FROM` (email), `SUPPORT_EMAIL` (support inbox; without it the Support link opens GitHub issues), `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` + `STRIPE_PRICE_ID` (paid plans; optional `STRIPE_PRICE_ID_YEARLY` for an annual option), `TRIAL_DAYS`, `DEMO_MODE`, `CRON_SECRET` (enables the daily onboarding/trial email cron at `/api/cron/lifecycle`, scheduled in `vercel.json`).

## Deploy (Vercel)

1. Create a Postgres database (Neon, Supabase, or Vercel Postgres) and set `DATABASE_URL`.
2. Set `APP_URL`, `SESSION_SECRET`, and the email/Stripe variables in the Vercel project.
3. Build command: `npm run build` (runs `prisma generate`). Add `npm run db:migrate` to the build command or run it from CI before deploying.
4. Point a Stripe webhook at `https://<your-domain>/api/stripe/webhook` with events `checkout.session.completed`, `customer.subscription.*`, `invoice.payment_failed`.
5. Health check: `GET /api/health`.

## Checks

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run audit:prod
```

CI (`.github/workflows/ci.yml`) runs all of the above against a Postgres service.

## Security model

Email/password accounts (Argon2id), HTTP-only session cookies with hashed tokens, per-workspace authorisation on every query, rate limiting and login lockout, Zod input validation, bounded CSV uploads, formula-safe CSV exports, strict CSP and security headers, signature-verified idempotent Stripe webhooks, and an audit log. Details for users are on `/security`.
