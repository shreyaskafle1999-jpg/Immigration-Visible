# ImmigrationVisible

AI visibility monitoring for immigration attorneys. ImmigrationVisible queries ChatGPT with the search prompts your prospective clients are using, tracks how often your firm gets recommended, identifies the competitors AI surfaces instead of you, and emails you a weekly report.

## What it does

- Generates 20 realistic search prompts for your city using Claude
- Runs each prompt through ChatGPT (`gpt-4o-mini`) on demand or on a weekly cron
- Detects whether your firm name is mentioned and extracts competitor firm names from responses
- Stores per-prompt results and a rolling weekly report in Supabase
- Sends a polished weekly email via Resend
- Supports Stripe Checkout + Customer Portal for Starter ($99/mo) and Agency ($299/mo) plans, with a 14-day trial

## Tech stack

- **Next.js 14** (App Router) + TypeScript + Tailwind CSS
- **Supabase** for auth and Postgres (with Row-Level Security)
- **Claude API** (`claude-sonnet-4-5`) for prompt generation
- **OpenAI API** (`gpt-4o-mini`) for monitoring
- **Resend** for transactional email
- **Stripe** for subscriptions
- **Vercel** for hosting + cron

## Local development

### Prerequisites

- Node 18+ (Node 24 LTS recommended)
- A Supabase project
- API keys for: OpenAI, Anthropic, Resend, Stripe

### Install and run

```bash
npm install
cp .env.local.example .env.local   # then fill in values
npm run dev
```

The app will be available at `http://localhost:3000`.

### Database

Apply the migrations from `supabase/migrations/` to your Supabase project (paste into the SQL editor, in numbered order):

1. `001_initial.sql` — creates `firms`, `prompts`, `monitoring_results`, `weekly_reports`, plus RLS policies
2. `002_add_prompts_created_at.sql` — adds `created_at` if the original table omitted it

If you get `column ... does not exist` errors after applying a migration, run `NOTIFY pgrst, 'reload schema';` in the SQL editor to refresh the PostgREST cache.

## Environment variables

All keys live in `.env.local` (local dev) or your Vercel project settings (production). Leading/trailing whitespace on values is trimmed in code, but try to avoid it.

| Variable | Required for | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | All | Your Supabase project URL (e.g. `https://xxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | All | Supabase anon/public key — exposed to the browser |
| `SUPABASE_SERVICE_ROLE_KEY` | Signup, cron, webhooks | Supabase service-role key — **server-only, bypasses RLS** |
| `ANTHROPIC_API_KEY` | Prompt generation | Claude API key (uses `claude-sonnet-4-5`) |
| `OPENAI_API_KEY` | Monitoring | OpenAI API key (uses `gpt-4o-mini`) |
| `RESEND_API_KEY` | Emails | Resend API key |
| `ALERT_FROM_EMAIL` | Emails | Verified `From` address in Resend (e.g. `reports@immigrationvisible.com`) |
| `STRIPE_SECRET_KEY` | Billing | `sk_test_...` or `sk_live_...` |
| `STRIPE_PUBLISHABLE_KEY` | Billing | `pk_test_...` or `pk_live_...` (currently unused at runtime — Checkout URL redirect only) |
| `STRIPE_WEBHOOK_SECRET` | Billing | `whsec_...` from the Stripe webhook endpoint |
| `STRIPE_STARTER_PRICE_ID` | Billing | The `price_...` ID for the $99/mo Starter recurring price |
| `STRIPE_AGENCY_PRICE_ID` | Billing | The `price_...` ID for the $299/mo Agency recurring price |
| `CRON_SECRET` | Weekly cron | Random string — Vercel sends it as `Authorization: Bearer <secret>` |
| `NEXT_PUBLIC_APP_URL` | Emails, Stripe redirects | Base URL of the deployed app (e.g. `https://immigrationvisible.vercel.app`) |

> **Important:** Stripe price IDs start with `price_`, not `prod_`. If your env var begins with `prod_`, you have a product ID, not a price ID — copy the price ID from the *Pricing* tab of the product in Stripe.

## Scripts

```bash
npm run dev     # local dev server
npm run build   # production build (typechecks too)
npm run start   # serve production build
npm run lint    # next lint
```

## Project structure

```
app/
  api/
    cron/weekly-monitor/    # weekly cron entry (Vercel)
    email/send-test/        # manual test email
    monitor/run/            # on-demand monitoring
    prompts/generate/       # Claude prompt generation
    stripe/                 # checkout, portal, webhook
  auth/                     # login + signup
  dashboard/
    settings/               # firm details + billing + test email
    setup/                  # generate + edit monitoring prompts
  pricing/                  # public pricing page
components/                 # Spinner, Toaster
lib/
  billing/access.ts         # trial / paid / expired state machine
  email/                    # Resend wrapper + HTML template
  monitoring/               # ChatGPT run loop + helpers
  stripe/                   # Stripe SDK + plan ↔ price mapping
  supabase/                 # browser / server / admin clients + middleware
supabase/migrations/        # SQL schema
```

## Deployment

See `DEPLOY.md` for the full Vercel + Stripe webhook walkthrough.
