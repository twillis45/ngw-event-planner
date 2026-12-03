# External security test kit (SEC-4)

**For:** a freelance tester or an invite-only bug bounty program, before paid promotion.
**Prepared:** 12/2/2026, from the repo at `main` 3185dfe. Owner to fill in the bracketed items before sending.

SEC-4 as amended (E2, the 11/19/2026 SEC-4 amendment minutes, exact wording):

> **SEC-4.** Both parts are required.
>
> **(1)** The security self-test of 11/17/2026 (`docs/audits/2026-11-17_SECURITY_SELF_TEST.md`) is restated on the commit given to the independent tester, covering every route and migration on that commit, with no open High or Critical finding.
>
> **(2)** One independent check is completed with a written report and no open High or Critical finding. The tester must not have written the code.
> - **Form:** a freelance tester engaged for 2–3 working days, or an invite-only bug bounty.
> - **Scope:** the scope recorded in the 11/19/2026 SEC-4 minutes.
> - **Booked** by 11/20/2026, with a start date no later than 12/18/2026.
> - **Completed** before paid promotion starts, and in any case by 12/31/2026.
> - **A bounty counts as completed** only when its fixed window has closed, at least one invited researcher has actually tested, and every report received has been triaged.
>
> **If the booking is missed on 11/20, or no report is in hand by 12/31, selling stops** (`PASS_SALES_PAUSED`).

**Dates now in force (Stage 9 re-sit, 12/2/2026, D3 and W6).** The 11/20 booking was missed. The board set one final date with no further extension:

- **Booked** (confirmation recorded) by **11:59 PM EST 12/9/2026**.
- **Start** no later than **12/18/2026**.
- **Report** by **11:59 PM EST 12/31/2026**.
- **Backstop:**
  - If there is no booking confirmation by 12/9, `PASS_SALES_PAUSED=1` is set at **9:00 AM EST 12/10/2026**. It stays on until a confirmation is recorded.
  - If there is no report by 12/31, it is set at **9:00 AM EST 1/1/2027**.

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

- Volumetric denial of service and load testing, including floods of sign-in emails.

**In scope, though it takes volume (SEC-4 E3, 11/19/2026):** abuse of the product's own caps by volume. Send past the message email cap (40 per event per day), the co-host invite cap (20 per event per day) and the AI daily cap (200 per account) to show whether each cap holds. Use only your own test accounts and addresses you control (§3), and stop at the first request past the cap that is refused or succeeds.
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
| F1 | A deleted event's id could be recreated and its guests' answers read | Migration 029 retires deleted ids. **Live since 12/2** (owner applied 029; confirmed live, §9). A takeover that still works is in scope |
| M1 | The pass charge could be skipped by editing the event | Migration 030: the stamp survives edits |
| M2 | AI cost abuse (per-minute limit only) | Daily caps per user and overall |
| M3 | Anonymous overwrite of price records | Insert-if-absent; lists capped |
| M4 | Repeated co-host invite emails | 20 per event per day |
| M5 | Adding someone to a studio as owner without consent | Invitations only as planner or assistant (030) |
| D1 | Backend dependency advisories | Upgraded; `pip-audit` clean on 11/17 |
| S9-1 | The RSVP purge function was callable by the anon key | Migration 019 revokes it; attested in production 11/11; rechecked live 12/2 |

**Open and accepted (Low), known:** L1 DocuSign OAuth state (legacy shell only); L2 webhook relay DNS-rebinding probe and raw error text; L3 no unique index on family and calendar codes; L4 cached sign-ins outlive expiry by up to 5 minutes; L5 guest email opt-in not verified; L6 weak client-portal approval token (legacy); L7 `safe_fetch` lets 100.64.0.0/10 and Teredo through; L8 bookmarklet host match by substring; L9 root build-tool npm advisories (not shipped); L10 route-auth test gaps; M5 remainder (legacy shell sign-in join).

**Owner actions, known:** O1 CAPTCHA on sign-in (closed 12/2 by owner attestation: Turnstile enforced; the higher sign-in email quota is not attested); O2 token in localStorage and no CSP (the move to the custom domain was the first step); O3 the Resend webhook secret; O4 the retention ruling on a deleted event's RSVPs.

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

Done by the development assistant on 12/2/2026. Like the self-test, it is **not independent**: it does not close SEC-4.

**From the repo (static), done:**

| Item | Result |
|---|---|
| S9-1: RSVP purge revoked from anon | **Holds in the repo.** Migration 019 revokes `purge_old_rsvp_submissions(integer)` from public, anon and authenticated, grants it to service_role only, and pins `search_path`. The owner's 11/11 production attestation read anon false, authenticated false, service_role true. No later migration redefines it |
| SECURITY DEFINER functions added since (021–037) | Every one has an explicit revoke from public/anon/authenticated |
| Tables added since the self-test (031–037) | All have RLS on. `push_subscriptions` is owner-scoped (`user_id = auth.uid()`) for signed-in users; `email_stops`, `host_reminders_sent`, `guest_links` and `held_host_alerts` have no browser policy or grant (server only) |
| CORS (repo config) | `ALLOWED_ORIGINS` on Render lists the old github.io origin, the custom domain, `http://localhost:3000` and `capacitor://localhost`, and the default regex admits localhost and LAN origins. Credentials are off and auth is a bearer token, so this is Low/informational; trimming the development origins from production is a tidy-up |

**Live, black-box, 12/2/2026, with the owner's go-ahead.** Read-only requests only. Nothing was written, no email was sent, and no real row was read: the table checks asked for a row *count* only (`HEAD` with `Prefer: count=exact`), and the function checks used an argument proven harmless first (below). TLS certificates could not be inspected from this environment, whose outbound proxy terminates TLS; an outside tester should check them.

| Severity | Finding | Evidence | Next step |
|---|---|---|---|
| Closed 12/2 (was High, to confirm) | **Migration 029 was not applied in production**, so the 11/17 fix for F1 (a deleted event's id could be recreated and its guests' answers read) was not live | Before: `public.retired_event_ids` answered `PGRST205` (no such table). The owner applied 029 on 12/2; their read-only check shows the table present, 10 retired ids (the backfill) and both triggers (`events_retire_id`, `events_refuse_retired_id`). Re-probe as anon, read-only: `GET`, `HEAD` count, and `DELETE`/`PATCH` filtered to a made-up id all answer `401 42501 permission denied for table retired_event_ids`. The trigger functions are not callable over RPC (`PGRST202`) | **Closed.** Not tested live: (a) the `authenticated` role, which needs a signed-in account and so a sign-up write; 029 revokes all from `anon` and `authenticated` alike, the same statement the anon probe just confirmed. (b) The refusal of a retired id on insert or rename, which needs a write. It is verified by both triggers being present plus 029's own test (`test_retired_event_ids.py` on PostgreSQL 16: 11 of 11; without 029 the insert and the rename succeed) |
| Closed 12/2 (retention) | **Migration 038: a deleted event's email-stop rows now go with it.** Before, `email_stops` rows keyed to a deleted event stayed behind | Owner attestation, 12/2 about 7:35 PM EST: 038 applied in production, 9 orphan rows removed, the `events_drop_email_stops` AFTER DELETE trigger is on, the definer function and the table are closed to anon and authenticated, and 0 orphans remain. Re-probe as anon, read-only, 12/3 00:3x UTC: `GET email_stops` answers `401 42501`; `rpc/events_drop_email_stops` answers `PGRST202` (not exposed) | **Closed.** The delete path itself needs a write, so it rests on the owner's count of 0 orphans and 038's own text (`supabase/migrations/038_email_stops_go_with_event.sql`, branch `email-stops-retention`) |
| Recorded 12/2 (retention) | **Scheduled data retention is running.** RSVPs and guest activity are purged on a schedule in the database, and guest photos and host reminders by Render cron jobs | Owner attestation, 12/2 about 8:25 PM EST: `pg_cron` enabled; migration 039 (date-safe RSVP purge) applied; two jobs scheduled, both as `postgres` and active: `purge-rsvps` at `0 4 * * *` and `purge-guest-activity` at `15 4 * * *` (UTC). The first catch-up run deleted 2 RSVPs. On Render, the cron jobs `ngw-guest-photo-purge` and `ngw-host-reminders` exist and their last runs succeeded | **Attestation only, not tested live.** Running a purge is a delete, so it was not called; the anon key stays refused on the purge functions (§9, S9-1 recheck, 12/2). Migration 039 is on branch `purge-schedule` (`supabase/migrations/039_rsvp_purge_date_safe.sql`, with `docs/retention/`) and 038 on `email-stops-retention`; both reach main in the next batch release |
| Medium (O2, still open) | **The web app sends no security headers**: no CSP, no HSTS, no X-Frame-Options or frame-ancestors, no X-Content-Type-Options, no Referrer-Policy. GitHub Pages cannot set response headers, and HSTS is not sent for a custom domain even with Enforce HTTPS on. The sign-in token is in localStorage, so with no CSP any script injection could read it; the app can also be framed (clickjacking) | Response headers of `/`, `/hostv2/` and `/hostv4/` show only `server: GitHub.com` and `cache-control`. No `<meta>` CSP in `/hostv2/` | A meta CSP for hostv2 and hostv4 is on branch `csp-meta` (12/2, not yet deployed). A meta tag **cannot** carry `frame-ancestors`, HSTS or the other headers, so clickjacking and HSTS stay open until a layer in front of Pages sets response headers (§10). Cloudflare's Web Analytics beacon (`static.cloudflareinsights.com`, injected at the edge) is deliberately not allowed: the policy refuses it as a console CSP report and the app runs normally (tested). **Beacon closed 12/2:** the owner set Cloudflare Web Analytics (RUM) to Disable (attestation, 6:57 PM EST). Live check at 23:57 UTC: `/hostv2/` no longer contains `cloudflareinsights` |
| Low | The production API accepts development origins in CORS: `http://localhost:3000`, LAN addresses (`http://192.168.1.50:5173` was allowed) and `capacitor://localhost` | Preflight responses echo those origins. Credentials are off and auth is a bearer token, so this is not a data path on its own | Drop the localhost and LAN entries from the production `ALLOWED_ORIGINS` and regex, keeping the app origins |
| Low | The API's responses observed carry no HSTS header | `GET /` on the API: `server: cloudflare`, `x-render-origin-server: uvicorn`, no `strict-transport-security` | Add HSTS at the API (a response middleware) or at the edge |
| Closed (O1), owner attestation 12/2 | CAPTCHA on sign-in is enforced. Owner's dashboard, 12/2/2026 6:08 PM EST: Supabase → Authentication → Attack Protection, "Enable Captcha protection" on, provider Turnstile by Cloudflare, captcha secret set. The client sends `captchaToken` with every sign-in email | The client side was confirmed live (bundle). The server side is the owner's attestation: checking it live would mean a real sign-in, which sends an email | None. **Leaked-password caveat closed 12/2** (owner attestation, 6:57 PM EST, screenshot of Supabase → Authentication → Attack Protection): "Prevent use of leaked passwords" is now **enabled**, so the caveat below no longer leaves a gap. Background: the setting is **not applicable to the app**: the apps sign in only by email link or 6-digit email code (`signInWithOtp`, `verifyOtp`) and Google (`signInWithOAuth`), with no password sign-up or sign-in anywhere in hostv2, hostv4, the legacy shell or the backend (code search, 12/2). Caveat: Supabase's email provider may still accept a password sign-up sent straight to its auth API, outside the app. Checking that creates an account, so it is left to the outside tester or a test project; turning the setting on costs nothing either way. It is now on |

**Checked and sound (live):**
- **S9-1:** the anon key calling `purge_old_rsvp_submissions` gets `42501 permission denied for function`. So do the two other server-only cleanup functions, `purge_old_guest_activity` and `guest_photos_due_for_purge`. The permission check fails before the function runs.
- **Row-level security:** every one of the 34 tables that exist answers the anon key with either no grant (401, 21 tables) or **zero visible rows** (13 tables).
- **Schema listing locked:** `/rest/v1/` (the schema listing) refuses the anon key: "Only the service_role API key can be used for this endpoint".
- **Redirects:** `http://` on the custom domain redirects 301 to `https://`. Every `twillis45.github.io/ngw-event-planner/…` path, over http or https, redirects 301 to the https custom domain, so the old http holdout is gone.
- **No mixed content:** the page and all 23 script chunks call HTTPS hosts only.
- **Only the publishable key ships:** the bundle holds one Supabase key, role `anon`; no service-role key.
- **CORS on the API:** the https app origin is allowed; the http twin, an unrelated origin and `null` are refused (400).

How the function argument was proven harmless before use: `older_than_days = 2147483647` pushes the cutoff past PostgreSQL's timestamp range, so the delete statement itself fails with `timestamp out of range` and removes nothing. Checked on a local PostgreSQL 16 with the function's own body: all seeded rows survived, including one dated 500 BC, and a revoked role got `permission denied`. Each call also asked PostgREST to roll back (`Prefer: tx=rollback`).

## 10. Owner option: response headers through Cloudflare

GitHub Pages cannot send response headers. The meta CSP (§9) covers what a page can declare itself; it cannot set HSTS, and browsers ignore `frame-ancestors` in a meta tag, so the app can still be framed. Putting Cloudflare's proxy in front of the `events` record lets the edge add those headers. Steps only; Cloudflare renames dashboard items from time to time, so follow the current names.

1. **DNS on Cloudflare.** The `noguessworksystems.com` zone must use Cloudflare's nameservers. If it already does, skip this.
2. **Keep the GitHub record.** `events` stays a CNAME to `twillis45.github.io`. Before proxying it, confirm in GitHub → Settings → Pages that the custom domain's certificate is issued and "Enforce HTTPS" is on.
3. **Proxy it.** Set the `events` record's proxy status to Proxied (orange cloud).
4. **TLS mode.** SSL/TLS → Overview → **Full (strict)**: GitHub serves a valid certificate for the custom domain, so strict works and nothing is sent in clear between Cloudflare and GitHub.
5. **HSTS.** SSL/TLS → Edge Certificates → HTTP Strict Transport Security: enable it with a short max-age first (for example 300 seconds) and without includeSubDomains or preload. After a few days with no problems, raise it (for example to one year). Add includeSubDomains only once every subdomain is on HTTPS, and preload only as a deliberate, hard-to-undo decision.
6. **Anti-framing and the rest (as set live on 12/2).** Rules → Transform Rules → Modify Response Header, one rule:
   - **Expression (narrowed 12/2 evening):** `(http.host eq "events.noguessworksystems.com" and not (http.request.uri.query contains "intake=" and http.request.uri.query contains "embed=1" and not starts_with(http.request.uri.path, "/hostv")))`. First set as `... and not http.request.uri.query contains "embed=1"`, which exempted every path (closed below). The exclusion keeps the studio intake-form embed working: the legacy shell's "Shareable intake form" gives studios an `<iframe>` snippet for `?intake=TOKEN&embed=1` to put on their own sites (`src/App.js`, the embed code near line 19190).
   - `X-Frame-Options: SAMEORIGIN`, **not** `DENY`. `DENY` broke the same-origin invite preview iframe; it was live for about 10 minutes on 12/2 before being changed. For the same reason, a header `Content-Security-Policy: frame-ancestors` must be `'self'`, not `'none'`.
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`. Geolocation stays allowed for the site itself: the guest invite's arrival assist calls `navigator.geolocation.watchPosition` (`hostv2/src/InviteV2.jsx`). Guest photo upload uses a file input, which `camera=()` does not block.
   - `X-Content-Type-Options: nosniff` is recommended and harmless. It is not in the rule as reported on 12/2; add it when the rule is next edited.

   **Live check, 12/2 23:57 UTC** (`curl -sI`, cache-busted): `/hostv2/` returns `X-Frame-Options: SAMEORIGIN` and `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`, matching this rule. (At 23:46 UTC the earlier version was still being served: `DENY` and `geolocation=()`.)

   **Closed 12/3 (was Low, confirmed live): the `embed=1` exclusion was wider than the embed.** At 12/2 23:57 UTC, `/hostv2/?embed=1` came back with neither header. The owner narrowed the expression to the one below (attestation, 12/2 about 7:35 PM EST). Re-checked 12/3 00:3x UTC with `curl -sI`: `/hostv2/?embed=1` and `/hostv2/` return `X-Frame-Options: SAMEORIGIN` and `Permissions-Policy`; `/?intake=x&embed=1` returns neither, so the studio intake embed stays framable. Before, the rule matched `embed=1` anywhere on the host, so the signed-in host app at `/hostv2/?embed=1` could be framed by any site. Now only the legacy shell's public intake form is exempt: it renders nothing else when `?intake=` is present (`src/App.js`, the "Public Intake Form route"), and hostv2 and hostv4 ignore that parameter. A tester can check: `curl -sI "https://events.noguessworksystems.com/hostv2/?embed=1"` must show `X-Frame-Options: SAMEORIGIN`.
7. **Verify.** `curl -sI https://events.noguessworksystems.com/hostv2/` should show the new headers. Open a host's invite preview (the same-origin iframe) and a studio intake embed from another site; both must still render. Sign in (the Turnstile check), open an invite link, upload a guest photo and complete a test-mode pass checkout, and check the browser console for CSP errors.
8. **Watch the certificate.** GitHub renews the Pages certificate on its own. If a renewal ever fails while the record is proxied, GitHub's Pages settings show it. Pause the proxy (grey cloud) to let it renew, then turn it back on.

Rollback at any step: set the record back to DNS only (grey cloud). The site is then served by GitHub directly, as today.

