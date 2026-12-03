# Independent security tester: booking packet (SEC-4)

**For:** the owner, to book the independent check required by SEC-4 as amended (E2, the 11/19/2026 SEC-4 minutes). Stage 9 W6 deadlines (12/2/2026): booked by 11:59 PM EST 12/9/2026, start no later than 12/18/2026, report by 11:59 PM EST 12/31/2026.

**What goes to the tester:** sections 1 to 5, plus `docs/security/ROUTE_INVENTORY.md` from the commit under test. Section 6 is for the owner only.

Items in [brackets] are for the owner to fill in. This packet names no vendor and no price.

---

## 1. Job post

> **Web application penetration test, 2–3 days, fixed price**
>
> We're looking for an experienced web-application penetration tester for a 2–3 working-day test of a small event-planning product before launch.
>
> **The stack:**
> - a React single-page app (static, served from GitHub Pages behind Cloudflare);
> - a Python FastAPI API on Render;
> - Supabase (Postgres with row-level security, magic-link sign-in, storage);
> - Stripe Checkout and webhooks.
>
> **The focus:**
> - access control on guest links and codes (IDOR, enumeration);
> - row-level security reachable through the public anon key;
> - payment entitlement;
> - email paths that could be abused as a relay;
> - file uploads;
> - SSRF.
>
> **We provide:** a written scope, rules of engagement, a full API route inventory, and a test-mode copy of the product (its own database, made-up data, Stripe test mode) with a demo studio to attack.
>
> **We need from you:**
> - **A sample report** from a past web-app engagement. It can be redacted.
> - **Web-app experience:** a short description of your web-application penetration testing experience (APIs, auth, multi-tenant access control).
> - **A certification:** a current OSCP, OSWE or Burp Suite Certified Practitioner, or equivalent.
> - **Dates:** your availability to start **no later than 12/18/2026**.
> - **A fixed price** for the engagement, including one retest.
>
> **Deliverable:** a written report and a retest of any High or Critical finding within 7 days of our fix.

## 2. Scope

The minimum scope is E3 in the SEC-4 minutes of 11/19/2026. The complete list of API routes is `docs/security/ROUTE_INVENTORY.md`. It is generated from the code and is checked by a test against the routes the app serves, so it matches the commit under test (§4).

| Target | What it is |
|---|---|
| `https://events.noguessworksystems.com` | The web app: `/hostv2/` and `/hostv4/` (host apps) and the guest pages they serve: invite and RSVP, helper, family view, vendor brief, guest questions and photos |
| `https://ngw-events-api.onrender.com` | The API (FastAPI). Guest routes are under `/api/public/…`, each gated only by its own code or token. Host routes need a signed-in account |
| Supabase, through the **publishable anon key** | The key ships in the web bundle by design. Test what it can read, write and call: RLS on every public table and storage bucket (`guest-photos`, `invite-cards/`), and every function reachable over PostgREST |
| Stripe Checkout and the Stripe webhook | The One-Event Pass purchase, **in Stripe test mode only** (§3) |

**Priority areas** (from E3):

1. **Every public route:**
   - invite, RSVP, mine and withdraw;
   - guest questions, the invite-opened ping and unsubscribe;
   - guest photos, including upload;
   - helper links, vendor brief and confirm, family view, calendar feed and announcements;
   - the email stop links (`/api/public/email/stop/{token}`) and the invite card picture;
   - the anonymous wrappers (Kroger, Instacart, weather, `/unfurl`, `/results`).

   For each, check code entropy, enumeration, and whether any answer acts as an oracle.
2. **Auth:**
   - magic-link sign-in end to end, including the sign-in email quota, with Supabase CAPTCHA on;
   - token storage;
   - the sign-in cache outliving token expiry;
   - studio-membership and co-host checks on every host route;
   - the admin routes.
3. **RLS and the database:**
   - with the anon key, try to read or write every public table and bucket;
   - every SECURITY DEFINER function;
   - the triggers from migrations 029–031 (retired event ids, the pass stamp, invitation roles, `rate_counters`, `email_stops`).
4. **Stripe:**
   - checkout creation (signed-in only);
   - the webhook signature on the raw body, and replay;
   - the pass is granted only when paid, and refunds and disputes revoke it;
   - the success URL grants nothing;
   - the trip and multi-day pass stamp;
   - the sales-pause lever.
5. **Email-sending routes:**
   - the message email (the 40 per event per day cap);
   - the invite batch and one-guest send;
   - co-host invites (20 per event per day);
   - guest-question and reply notices, host alerts and approval email;
   - header and HTML injection in every caller-controlled field;
   - the List-Unsubscribe header and the stop token;
   - `/api/resend-webhook` with and without a signature.
6. **Uploads and outbound requests:**
   - the invite-card and guest-photo uploads, which decode untrusted images;
   - `safe_fetch` and the webhook relay;
   - the AI daily caps.
7. **Anything new:** anything in the route inventory not named above.

**Volume abuse of the caps is in scope.** That means sending past 40, 20 or 200 to confirm the cap holds, using your own test accounts and addresses you control.

**Out of scope:**
- volumetric denial of service and load testing;
- social engineering, phishing and physical access;
- the third parties' own infrastructure (Stripe, Supabase, Render, GitHub, Cloudflare, Resend). Test how this app uses them, not the vendors.

**Already known, so please don't re-report:** the open items in the 11/17 self-test (`docs/audits/2026-11-17_SECURITY_SELF_TEST.md`) and the external test kit's known list (`docs/security/EXTERNAL_TEST_KIT.md` §5). Report one only if you can show more impact than it records.

## 3. Rules of engagement

- **Demo studio only.** Work only in the studio and events your own test accounts create. Name test accounts with the prefix `E2E_` (for example `E2E_tester1`), on email addresses you control. Do not modify or delete anything you did not create.
- **No live guest data.** If you reach anything that looks like a real host's or guest's data, stop. Record only the route and the row count, not the content, and report it at once.
- **Test against the test-mode copy, not production** (§4). It has its own database with made-up data only, Stripe test keys, and email turned off. Use Stripe's test cards there; never a live card. Read-only checks of production's public surface (headers, CORS, TLS, the anon key's reach) are allowed; writes, sign-ups and payments on production are not.
- **No real sends.** Never cause an email, text or push to an address or number you do not own. That includes guest questions, co-host invites, helper and vendor-brief emails.
- **No denial of service and no social engineering.** Keep automated scanning to [owner: a rate, for example a few requests per second], and pause if errors climb. Volume tests of the send caps (§2) are allowed, against your own accounts and addresses.
- **Stop rule.** Stop and report within the hour if you do any of these:
  - reach another account's data or a real guest's data;
  - send email or messages on the product's behalf to an address you don't own;
  - grant a paid pass without paying;
  - see the service degrade.

  Don't go further to "prove impact".
- **Testing window:** [owner: start and end dates and times, with time zone; start no later than 12/18/2026].
- **Contact during the test:** [owner: name, email or channel, and the hours it is answered].
- **Disclosure:** findings go only to the contact above until the owner confirms they are fixed.

## 4. The commit under test

The tester tests a **test-mode copy** of one named commit: the same code as production, deployed separately (`docs/security/TEST_ENVIRONMENT_SETUP.md`).

| | |
|---|---|
| Commit (SHA) on `main` | [engineering: the SHA, recorded in the self-test addendum `docs/audits/2026-12-03_SECURITY_SELF_TEST_ADDENDUM.md`] |
| Test front end | [owner: `https://…`] (host apps at `/hostv2/` and `/hostv4/`) |
| Test API | [owner: `https://…`] |
| Test Supabase project (for the anon-key and RLS tests) | [owner: `https://<ref>.supabase.co`]; its anon key is in the test front end's files, as in production |
| Targets you don't own | [owner: the demo studio's invite, vendor-brief and helper codes, printed by the seed script] |
| Route inventory | `docs/security/ROUTE_INVENTORY.md` at that commit |
| Self-test restated on that commit | the addendum above: no open High or Critical |

If anything merges to `main` after the test starts, the tester is told. Engineering will name what changed.

## 5. Deliverables

1. **A written report** naming the commit SHA tested, with each finding's:
   - severity (CVSS or Critical/High/Medium/Low, stated);
   - affected route or component;
   - reproduction steps and evidence;
   - recommended fix.

   It also has a summary line: the count of Critical, High, Medium and Low.
2. **A retest** of every High or Critical within 7 days of our fix, with a short written retest note per finding: fixed or not fixed.
3. **No public disclosure** of findings without the owner's written agreement.

**Price:** fixed, for the test and one retest: [owner: amount, once quoted].

---

## 6. For the owner, not the tester

- **The test-mode copy (chosen 12/3/2026):** a separate Supabase project, API service and front end, with Stripe test keys, email off and made-up data. Set it up with `docs/security/TEST_ENVIRONMENT_SETUP.md` (about an hour), run its §6 checks, then fill in the URLs in §4 above.
  - **The AI cap:** choose whether the AI daily cap is tested (a separate Anthropic key with a spend limit) or recorded as untested. See the setup doc's §3.
  - **Afterwards:** pause, delete, or keep the copy for load testing.
- **Booking record (W6):** when booked, record the confirmation and the start date in HANDOFF. If it isn't booked by 11:59 PM EST 12/9/2026, `PASS_SALES_PAUSED=1` is set at 9:00 AM EST 12/10/2026 (Stage 9, D3).
- **Report deadline:** if there is no report by 11:59 PM EST 12/31/2026, `PASS_SALES_PAUSED=1` is set at 9:00 AM EST 1/1/2027.
- **No claims until the report is in:** nothing says the product is independently tested until the report is in hand (SEC-4 C7, Stage 9 K7).
- **Within 7 days of the report:** every High or Critical is fixed, with a test that fails on the old code, and retested by the same tester (C6, K6).
