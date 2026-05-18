# Deploying ImmigrationVisible to Vercel

End-to-end production deployment, step by step. Plan ~30 minutes.

## 1. Prepare the Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and paste/run each file from `supabase/migrations/` in numeric order.
3. (Optional) Disable email confirmation while testing: **Authentication → Providers → Email → "Confirm email" off**. With confirmation enabled, the signup flow redirects new users to `/auth/login?notice=check_email` until they verify.
4. From **Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

## 2. Get API keys

| Provider | Where | Env var |
|---|---|---|
| Anthropic | [console.anthropic.com](https://console.anthropic.com) → API Keys | `ANTHROPIC_API_KEY` |
| OpenAI | [platform.openai.com](https://platform.openai.com/api-keys) | `OPENAI_API_KEY` |
| Resend | [resend.com](https://resend.com) → API Keys (also verify your sending domain under **Domains**) | `RESEND_API_KEY` |
| Stripe | See section 4 below | `STRIPE_*` |

Pick a random string for `CRON_SECRET` (e.g. `openssl rand -hex 24`).

## 3. Push to GitHub and import to Vercel

```bash
gh repo create immigrationvisible --private --source . --push   # or use the GitHub web UI
```

1. In [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
2. Framework preset: **Next.js**. No build-command overrides needed.
3. Don't deploy yet — add env vars first.

## 4. Set up Stripe products

1. In the Stripe dashboard, switch to **Test mode** for first deploy.
2. **Products → + Create product**:
   - **Starter** — recurring, $99/month
   - **Agency** — recurring, $299/month
3. For each product, copy the **price ID** (starts with `price_…`, *not* `prod_…`). The price ID lives under the product's **Pricing** section.
   - Starter price ID → `STRIPE_STARTER_PRICE_ID`
   - Agency price ID → `STRIPE_AGENCY_PRICE_ID`
4. **Developers → API keys**: copy the secret (`sk_test_…`) → `STRIPE_SECRET_KEY` and publishable (`pk_test_…`) → `STRIPE_PUBLISHABLE_KEY`.

## 5. Configure all env vars in Vercel

**Settings → Environment Variables** (apply to *Production*, *Preview*, and *Development* unless noted):

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (Production only is fine) |
| `ANTHROPIC_API_KEY` | from §2 |
| `OPENAI_API_KEY` | from §2 |
| `RESEND_API_KEY` | from §2 |
| `ALERT_FROM_EMAIL` | e.g. `reports@yourdomain.com` (must be verified in Resend) |
| `STRIPE_SECRET_KEY` | from §4 |
| `STRIPE_PUBLISHABLE_KEY` | from §4 |
| `STRIPE_STARTER_PRICE_ID` | from §4 (`price_…`) |
| `STRIPE_AGENCY_PRICE_ID` | from §4 (`price_…`) |
| `STRIPE_WEBHOOK_SECRET` | **leave blank for now** — filled in §7 |
| `CRON_SECRET` | random string |
| `NEXT_PUBLIC_APP_URL` | the Vercel URL, e.g. `https://immigrationvisible.vercel.app` (update after first deploy) |

Click **Deploy**.

## 6. Verify the deployment

- Visit your Vercel URL — landing page renders.
- Sign up → land on `/dashboard/setup` (or `/auth/login?notice=check_email` if confirmation is on).
- Click **Generate My Monitoring Prompts** — 20 prompts appear.
- Click **Run Check Now** on `/dashboard` — wait ~30s, then the stats refresh.
- `/dashboard/settings` → **Send Test Email** — check your inbox.

If `NEXT_PUBLIC_APP_URL` doesn't match the Vercel URL, update it and redeploy. Stripe success/cancel redirects depend on it.

## 7. Register the Stripe webhook

1. In Stripe → **Developers → Webhooks → + Add endpoint**.
2. **Endpoint URL:** `https://<your-vercel-url>/api/stripe/webhook`
3. **Events to send:** select these two:
   - `checkout.session.completed`
   - `customer.subscription.deleted`
4. Click **Add endpoint**.
5. On the endpoint detail page, click **Reveal signing secret** → copy `whsec_…`.
6. Back in **Vercel → Settings → Environment Variables**, paste it as `STRIPE_WEBHOOK_SECRET` and redeploy (so the new env propagates).

### Test the webhook

```bash
stripe trigger checkout.session.completed
```

In Vercel **Logs**, you should see `POST /api/stripe/webhook 200`. The firm row in Supabase should update with `stripe_customer_id` and `plan` set.

## 8. Confirm the weekly cron

`vercel.json` already declares:

```json
{ "path": "/api/cron/weekly-monitor", "schedule": "0 8 * * 1" }
```

So Vercel will hit the endpoint every Monday at 08:00 UTC. Vercel auto-injects `Authorization: Bearer <CRON_SECRET>`, which the route validates.

You can trigger a manual run:

```bash
curl -X GET https://<your-vercel-url>/api/cron/weekly-monitor \
  -H "Authorization: Bearer <CRON_SECRET>"
```

A 200 response with a `results` array means it ran.

## 9. Go live

When you're ready to take real payments:

1. In Stripe, switch to **Live mode** and recreate the two products (or use the live versions of existing ones). New `price_…` IDs.
2. Generate live API keys.
3. Create a live webhook pointing at the same `/api/stripe/webhook` path with the two events above.
4. Update all the `STRIPE_*` env vars in Vercel with the live values, then redeploy.

## Common gotchas

- **`column ... does not exist`** after running a migration — run `NOTIFY pgrst, 'reload schema';` in the Supabase SQL editor.
- **"No such price: prod_..."** — you put a product ID in the price env var. Copy the `price_…` ID instead.
- **Webhook 400** — signature header mismatch. Make sure `STRIPE_WEBHOOK_SECRET` in Vercel matches the secret shown on the webhook endpoint in Stripe.
- **Email sends fail** — your `ALERT_FROM_EMAIL` domain isn't verified in Resend, or it's using `@resend.dev` from a free account that doesn't accept outbound to arbitrary addresses.
- **Cron returns 401** — `CRON_SECRET` mismatch between Vercel env and the bearer token in the request.
