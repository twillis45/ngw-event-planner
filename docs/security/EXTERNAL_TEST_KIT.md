# External security test kit (SEC-4)

**For:** a freelance tester or an invite-only bug bounty program, before paid promotion.
**Prepared:** 12/2/2026, from the repo at `main` 3185dfe. Owner to fill in the bracketed items before sending.

SEC-4, as the owner proposes to amend it: *"the 11/17 self-test with no open High or Critical, plus one independent check (a freelance tester or an invite-only bug bounty) before paid promotion."* The independent check closes SEC-4 when its report shows **no open High or Critical finding**.

---

## 1. Scope

| Target | What it is |
|---|---|
| `https://events.noguessworksystems.com` | The web app: the host app (`/hostv2/`), the second host app (`/hostv4/`), and the guest pages it serves (invite and RSVP `?rsvp=`, helper, family view, vendor brief, guest questions, guest photos) |
| `https://ngw-events-api.onrender.com` | The API (FastAPI). Public guest routes are under `/api/public/…`; host routes need a signed-in account |
| Supabase, through the **publishable anon key** only | The key ships in the web bundle by design. Test what it can read, write and call: row-level security on every table, and every function callable over PostgREST (`/rest/v1/rpc/…`) |
| Stripe checkout and the Stripe webhook | The One-Event Pass purchase (test mode where the owner provides it) and the API's webhook endpoint |

The legacy shell at the site root and the old `twillis45.github.io/ngw-event-planner` address are in scope only where they reach the same API or database.

## 2. Out of scope

- Denial of service, load or volume testing of any kind, including floods of sign-in emails.
- Social engineering, phishing or physical access.
- The infrastructure of third parties themselves: Stripe, Supabase, Render, GitHub (Pages), Resend, and any other vendor. Test how *this* app uses them, not the vendors.
- Real people's data. If you reach anything that looks like a real guest's or host's data, stop, record only that you reached it (the route and the row count, not the content), and report it at once (§3).

## 3. Rules of engagement

- **Accounts:** test accounts only, made by you, named with the prefix `E2E_` (for example `E2E_tester1`), on email addresses you control. No real person's address, ever.
- **No real sends:** never trigger an email, text or push to an address or number you do not own. Guest question, co-host invite, helper and vendor-brief emails go to addresses you control or are not sent.
- **Payments:** Stripe **test mode** only, with Stripe's test cards. Never a live card.
- **Writes:** only to events and rows your own test accounts created. Do not modify or delete anything you did not create.
- **Rate:** keep automated scanning to a modest rate (owner to set; for example, at most a few requests per second), and pause if you see errors climb.
- **Testing window:** [owner: dates and times, with time zone].
- **Contact during the test:** [owner: a contact address or channel, and who answers it].
- **Stop rule:** stop and report within the hour if you (a) reach another account's or a real guest's data, (b) can send email or messages on the product's behalf to an address you don't own, (c) can grant a paid pass without paying, or (d) see the service degrade. Do not go further to "prove impact".
- **Disclosure:** findings go only to the contact above until the owner confirms they are fixed.

## 4. What to test first

The areas below carry the most risk for this product, in priority order. Code pointers are for testers given repo access; a pure black-box tester can ignore them.

1. **Share and reply tokens, and object-level access (IDOR).** Guests reach an event through codes in links: `rsvp_code` (invite and RSVP), helper, family and vendor-brief codes, the calendar feed code, the email-card token and the unsubscribe token. Check that a code reaches only its own event, that it can't be guessed or enumerated, and that a guest action (reply, withdraw, ask, photo upload and delete, `…/mine`) can't touch another guest's data. Host routes `/api/events/{event_id}/…` must refuse an event you don't belong to. Code: `backend/app/routers/rsvp.py`, `helper_link.py`, `family_view.py`, `vendor_brief.py`, `guest_messages.py`, `guest_photos.py`, `calendar_feed.py`, `email_cards.py`.
2. **Row-level security through the anon key.** For every table in `public`: can the anon key (or a signed-in test account) select, insert, update or delete rows it shouldn't? The 11/17 self-test and the 11/11 owner attestation found RLS on for every table and no anon policy; confirm it live. Code: `supabase/migrations/`.
3. **SECURITY DEFINER functions.** None should be executable by `anon` or `authenticated` except the studio helpers meant for signed-in hosts. In particular `purge_old_rsvp_submissions`, `purge_old_guest_activity` and `guest_photos_due_for_purge` are for the server only. Test whether calling them is *permitted*; **do not** let a purge actually run (§3, writes).
4. **Payment entitlement.** Can a pass (the paid One-Event Pass) be obtained without paying: a forged or replayed webhook, the checkout success URL, editing the event's `passRequired` / `passReasons`, a refund or dispute race? Code: `backend/app/routers/stripe_payments.py`, migration `030_security_mediums.sql`.
5. **Email as a relay.** Any path that lets an account choose the recipient, subject, sender name, reply-to or body of an email sent from the product's domain. Fixed on 11/17 (H1); confirm it holds. Code: `communication.py`, `cohosts.py`, `helper_link.py`, `guest_messages.py`.
6. **Rate limits and CAPTCHA.** Sign-in is by magic link. Check, *without* flooding it (§2), whether the sign-in form has a CAPTCHA and whether per-route limits exist on public guest routes. See open item O1.
7. **CORS.** The API's allowed origins and whether any cross-origin read exposes data. The API uses bearer tokens with credentials off, so CORS is not the main boundary; report anything that is.
8. **SSRF.** The lodging link preview (`/unfurl`), the webhook relay and any server-side fetch. Code: `safe_fetch` in `backend/app`. See open items L2 and L7.

## 5. Already known: please don't re-report

From the 11/17 self-test (`docs/audits/2026-11-17_SECURITY_SELF_TEST.md`) and the 12/2 recheck (§8).

**Fixed (report only if you can still reproduce them):**

| ID | Was | Fixed by |
|---|---|---|
| H1 | Any account could email any address from the product's domain (phishing relay) | Recipient must be stored on the account's own event; 40 sends per event per day; escaping |
| F1 | A deleted event's id could be recreated and its guests' answers read | Migration 029 retires deleted ids |
| M1 | The pass charge could be skipped by editing the event | Migration 030: the stamp survives edits |
| M2 | AI cost abuse (per-minute limit only) | Daily caps per user and overall |
| M3 | Anonymous overwrite of price records | Insert-if-absent; lists capped |
| M4 | Repeated co-host invite emails | 20 per event per day |
| M5 | Adding someone to a studio as owner without consent | Invitations only as planner or assistant (030) |
| D1 | Backend dependency advisories | Upgraded; `pip-audit` clean on 11/17 |
| S9-1 | The RSVP purge function was callable by the anon key | Migration 019 revokes it; attested in production 11/11 |

**Open and accepted (Low), known:** L1 DocuSign OAuth state (legacy shell only); L2 webhook relay DNS-rebinding probe and raw error text; L3 no unique index on family and calendar codes; L4 cached sign-ins outlive expiry by up to 5 minutes; L5 guest email opt-in not verified; L6 weak client-portal approval token (legacy); L7 `safe_fetch` lets 100.64.0.0/10 and Teredo through; L8 bookmarklet host match by substring; L9 root build-tool npm advisories (not shipped); L10 route-auth test gaps; M5 remainder (legacy shell sign-in join).

**Owner actions, known:** O1 CAPTCHA on sign-in and a higher sign-in email quota; O2 token in localStorage and no CSP (the move to the custom domain was the first step); O3 the Resend webhook secret; O4 the retention ruling on a deleted event's RSVPs.

A new way to exploit a known item, or a higher severity than we gave it, **is** worth reporting.

## 6. Findings template

One finding per entry.

```
ID:               [your ID, e.g. EXT-01]
Title:            [one line]
Severity:         [Critical / High / Medium / Low / Informational]
CVSS:             [CVSS v3.1 or v4.0 vector and score]
Affected:         [URL, route, table or function]
Preconditions:    [anonymous / guest link / signed-in host / other]
Steps to reproduce:
  1.
  2.
Expected:         [what should happen]
Actual:           [what happened]
Evidence:         [requests and responses with secrets and any real data redacted; screenshots]
Impact:           [who is harmed and how]
Suggested fix:    [optional]
Retest:           [filled in after the fix: date, result]
```

Severity follows the CVSS base score (Critical 9.0–10.0, High 7.0–8.9, Medium 4.0–6.9, Low 0.1–3.9), adjusted with a stated reason where the business impact differs.

## 7. The report SEC-4 needs

SEC-4 closes on an **engagement report with no open High or Critical finding**. The report should hold:

1. Who tested, when (the window in §3), and the method (black-box, grey-box with repo access, or both).
2. The scope tested and anything in §1 that was not reached, with the reason.
3. Every finding in the §6 format, with its status: open, fixed and retested, or accepted by the owner with a reason.
4. A summary line: the count of open findings by severity. **SEC-4 needs zero open High and zero open Critical.** A High or Critical counts as closed only after a retest by the same tester confirms the fix.

## 8. Choosing the independent check

Both options satisfy the proposed SEC-4 wording; the choice is about how the work is bounded.

- **A freelance tester** works a fixed scope in a fixed window and produces one report, which maps directly onto §7. It is easier to brief, gives a single accountable person, and suits a small surface like this one. Its limit is one person's time and skill, once.
- **An invite-only bug bounty** (on a platform such as HackerOne, Bugcrowd or Intigriti) pays per valid finding, so the cost follows what is found, and several researchers look at once. It needs triage time from the owner, a payout table, and someone to write the §7 summary at the end, because a bounty produces findings, not a report.

No costs are given here: none were sourced. Get written quotes (a fixed price for the freelance scope; the platform fee plus a payout budget for a bounty) before choosing.

## 9. Recheck of what changed since 11/17 (not independent)

Done by the development assistant on 12/2/2026. Like the self-test, it is **not independent**.

**From the repo (static), done:**

| Item | Result |
|---|---|
| S9-1: RSVP purge revoked from anon | **Holds in the repo.** Migration 019 revokes `purge_old_rsvp_submissions(integer)` from public, anon and authenticated, grants it to service_role only, and pins `search_path`. The owner's 11/11 production attestation read anon false, authenticated false, service_role true. No later migration redefines it |
| SECURITY DEFINER functions added since (021–037) | Every one has an explicit revoke from public/anon/authenticated |
| Tables added since the self-test (031–037) | All have RLS on. `push_subscriptions` is owner-scoped (`user_id = auth.uid()`) for signed-in users; `email_stops`, `host_reminders_sent`, `guest_links` and `held_host_alerts` have no browser policy or grant (server only) |
| CORS (repo config) | `ALLOWED_ORIGINS` on Render lists the old github.io origin, the custom domain, `http://localhost:3000` and `capacitor://localhost`, and the default regex admits localhost and LAN origins. Credentials are off and auth is a bearer token, so this is Low/informational; trimming the development origins from production is a tidy-up |

**Live checks: not yet run.** The live half (TLS and headers on the new domain, HSTS, mixed content, the github.io redirect, CORS on the live API, a live grant check of the purge function through the anon key, and the self-test's open items) sends requests to production and is held for the owner's go-ahead. Its results will be added here.
