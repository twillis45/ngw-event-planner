# Test-mode copy for the security tester

**For:** the owner. **Chosen:** 12/3/2026, a test-mode copy (option A). It doubles as load-test staging.

**What it is:** a second, throwaway copy of the product for the independent tester (SEC-4). It has:
- its own Supabase project (no production data);
- its own API service on Render, with Stripe **test** keys;
- its own front end built against that API;
- a demo studio of made-up data.

**What it is not:** production. Nothing below touches the production Supabase project, the production Render service, the production Stripe account, or GitHub Pages.

The steps take about an hour. Do them in order. Dashboard names change from time to time, so follow the current labels. Write each URL and key into the blanks at the end (§7). Keys go into dashboards only, never into this file or a chat.

---

## 1. A new Supabase project (about 10 minutes)

1. Supabase → **New project**. Name it `ngw-events-test`. Use a strong database password and save it in your password manager.
2. **Free tier is enough for a 2–3 day test.** What to know, honestly:
   - Supabase may cap how many free projects one account can have, and pauses a free project after a period of inactivity. Check the current limits on its pricing page.
   - A paused project is resumed from the dashboard.
   - For the load-test use later, check the free tier's database size and connection limits against the planned load first. If they are too small, upgrade only this project.
3. From **Settings**, copy into your password manager:
   - the **project ref** (General);
   - the **Project URL** and the **anon** and **service_role** keys (API);
   - the **connection string**, pooler, session mode (Database).
4. **Authentication → URL configuration:** set the Site URL and the redirect URL to the test front end's address. You will know it after step 4, so come back to this.
5. **Authentication → Attack protection:** turn on CAPTCHA (Turnstile), as in production, so the tester tests what production runs.
   - Create a **new** Turnstile widget in Cloudflare for the test front end's hostname. Don't reuse the production widget.
   - Put its secret key here.
   - Its site key goes in step 4.
6. **Sign-in email:** leave Supabase's built-in email sender on. It sends only the sign-in links, and only to the addresses the tester signs up with, which are their own (§3 of the packet). Its hourly limit is low; for a few test accounts that's enough.

## 2. Apply the schema and the demo data (about 5 minutes, from a laptop)

From a checkout of the commit under test, in `backend/` with its Python requirements installed:

```
export TEST_DATABASE_URL='<the test project connection string>'
python scripts/test_env/migrate.py --project-ref <test project ref>

export TEST_SUPABASE_URL='<the test Project URL>'
export TEST_SUPABASE_SERVICE_ROLE_KEY='<the test service_role key>'
python scripts/test_env/seed_demo_studio.py --project-ref <test project ref>
```

**`migrate.py` applies every migration in the repo:**
- `supabase/migrations` first;
- then `backend/migrations` (0001, 0002, 0003b, 0004 onward), the fresh-database order in `backend/MIGRATIONS.md`.

It records each file and skips it on a re-run.

**`seed_demo_studio.py` creates the demo studio:**
- a demo host, `e2e-demo-host@example.com`, created with the email confirmed so no email is sent;
- two events, with five made-up guests (`@example.com`, phones 555-0101 to 0105);
- made-up RSVPs, a vendor brief link and a helper link.

It prints the invite, brief and helper codes. Give those to the tester as the targets they do not own.

**Both scripts refuse to run** unless:
- `TEST_DATABASE_URL` is set (they never read `DATABASE_URL`, the production variable);
- the project ref you type appears in that URL;
- the database holds no event the seed did not create.

So pointed at production by mistake, they stop and change nothing. Tested: `backend/tests/test_the_test_env_never_touches_production.py`.

**Storage bucket:** migration 025 creates `guest-photos` (private) itself. Create the one it doesn't: Storage → **New bucket** → `event-files`, **private**. Migration 022 sets its policies.

## 3. A second Render web service: the test API (about 15 minutes)

Render → **New → Web Service** → this repository. Create it **by hand, not from the Blueprint**, so `render.yaml` stays production's only.

| Setting | Value |
|---|---|
| Name | `ngw-events-api-test` |
| Branch | the branch or commit under test (§4 of the packet) |
| Root directory | `backend` |
| Build command | `pip install -r requirements.txt` |
| Start command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Health check path | `/health` |
| Instance | Starter matches production. Free sleeps when idle, so the tester sees slow first requests, and it's too small for load tests |
| Auto-deploy | **Off**, so the commit under test stays put |

**Environment, test values only:**

| Key | Value |
|---|---|
| `DATABASE_URL` | the **test** project's connection string |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | the **test** project's |
| `STRIPE_SECRET_KEY` | your Stripe **test** secret key (`sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | from step 5 |
| `ALLOWED_ORIGINS` | **only** the test front end's origin, for example `https://ngw-events-test-web.onrender.com`. Not the production origins, not `localhost` |
| `APP_BASE_URL` | the test front end's address, so links in the app point there |
| `PYTHON_VERSION` | `3.12.7`, as production |
| `ANTHROPIC_API_KEY` | **Your choice.** The AI daily cap (200 per account) is in scope, and the AI routes answer only with a key. To include it, create a **separate** Anthropic key for the test copy, with a monthly spend limit you're comfortable with, and keep `AI_DAILY_PER_USER` and `AI_DAILY_ALL` unset so the caps match production. Without a key, the AI routes refuse and the cap goes untested: record that in the packet |

**Leave unset:**

| Key | Why |
|---|---|
| `RESEND_API_KEY`, `COMMUNICATION_EMAIL_FROM` | Email off. The product sends **no** email from the test copy. Every send is still recorded (with the error `email_not_configured`), and the 40-a-day and 20-a-day caps still count it, so the tester can test the caps by volume |
| `RESEND_WEBHOOK_SECRET` | With no email, there's no delivery webhook. The tester can still probe `/api/resend-webhook` unsigned, as in production's recorded state |
| `PASS_SALES_PAUSED` | So the pass can be bought, in test mode |
| `PASS_PRICE_TEST_CENTS`, `PASS_PRICE_TEST_SHARE` | Unless you want the price test in scope |
| `SENTRY_DSN`, `POSTHOG_*` | So the tester's traffic doesn't land in production's error tracking or analytics |
| `ALLOW_DEV_TOKEN`, `PLANNER_DEV_TOKEN`, `NGW_DEV_ORIGINS` | Development only |
| `VAPID_*` | Push off, unless you want it in scope. If so, generate a **new** pair (`npx web-push generate-vapid-keys`); never production's |

Deploy, then check `https://<test API>/health` answers `ok: true`.

## 4. The test front end (about 15 minutes)

**How the front end finds its API:** the address is read **at build time**, from `REACT_APP_API_BASE_URL` and the `REACT_APP_SUPABASE_*` variables. There is no `?api=` switch at run time, and GitHub Pages serves only production. So the test front end is a separate static site, built from the same commit with the test values.

Render → **New → Static Site** → this repository:

| Setting | Value |
|---|---|
| Name | `ngw-events-test-web` |
| Branch | the same as the test API |
| Build command | `npm ci && npm --prefix hostv2 ci && npm --prefix hostv4 ci && npm run release` |
| Publish directory | `build` |
| Auto-deploy | **Off** |

**Environment:**

| Key | Value |
|---|---|
| `REACT_APP_API_BASE_URL` | the test API's address from step 3 |
| `REACT_APP_SUPABASE_URL`, `REACT_APP_SUPABASE_ANON_KEY` | the **test** project's (the anon key only, never the service key: these are baked into the public files) |
| `REACT_APP_AUTH_REDIRECT` | the test front end's address |
| `REACT_APP_TURNSTILE_SITE_KEY` | the **test** Turnstile widget's site key |
| `REACT_APP_BILLING_LIVE` | `1`, so checkout is reachable (in Stripe test mode) |

Leave `REACT_APP_POSTHOG_*`, `REACT_APP_SENTRY_DSN` and the Google and OpenWeather keys unset.

**Checked 12/3/2026:** that build command, with test values, produces a site whose host apps call only the test API. The production API's address appears nowhere in it. The host apps are at `/hostv2/` and `/hostv4/`.

Then go back to step 1.4 and set Supabase's Site URL and redirect URL to this site's address.

## 5. Stripe test mode (about 5 minutes)

1. Stripe → switch to **Test mode**.
2. Developers → **Webhooks → Add endpoint**:
   - URL: `https://<test API>/api/stripe/webhook`;
   - events: the same ones as production's endpoint.
3. Copy its signing secret into the test API's `STRIPE_WEBHOOK_SECRET` (step 3) and redeploy.

## 6. Check it before the tester starts (about 5 minutes)

- [ ] The test front end loads. Signing in with your own address emails you a link (Supabase), and the CAPTCHA shows.
- [ ] `/api/public/invite/<a demo invite code>` on the test API answers with "Demo Birthday Dinner".
- [ ] A preflight from `https://events.noguessworksystems.com` to the test API gets **no** `Access-Control-Allow-Origin`.
- [ ] A test-card checkout completes, and the pass appears on the event.
- [ ] Nothing in Resend, production Sentry or production PostHog shows the test traffic.

**After the test:** pause or delete the test Supabase project and both Render services, or keep them for load testing. Delete the Stripe test webhook endpoint if you won't reuse it.

## 7. The blanks (for packet §3 and §4)

| What | Value |
|---|---|
| Test front end | [owner: `https://…`] |
| Test API | [owner: `https://…`] |
| Test Supabase project URL | [owner: `https://<ref>.supabase.co`] |
| Commit deployed on both | [engineering: the handover SHA] |
| Demo targets | [owner: the codes `seed_demo_studio.py` printed] |
