# Security self-test addendum: December 3, 2026 (SEC-4 C5)

**What this is:** the 11/17/2026 self-test (`2026-11-17_SECURITY_SELF_TEST.md`) restated on the code to be handed to the independent tester, as SEC-4 condition C5 requires (11/19/2026 SEC-4 minutes, E4). It re-reads everything that changed since the self-test and records whether any High or Critical finding is open.

**What it is not:** independent. The same author wrote most of this code and ran this review. The independent check (SEC-4 part 2) is still required.

## The commit

| | |
|---|---|
| Self-test baseline | `3a7c2f6d9` (11/17/2026, the second self-test merge, #161) |
| Delta reviewed | `3a7c2f6d9` → `origin/main` @ `6eb0018a5`, plus branch `api-hsts` @ `c7d0ee45e` (Stage 9 K13) and branch `tester-packet` (C4, these fixes, this file) |
| **Commit handed to the tester** | **[engineering: the `main` merge commit that contains `api-hsts` and `tester-packet`, recorded here when merged. Nothing else may merge before it is recorded, or its delta must be read too.]** |

## Method

The delta since the baseline is:
- 46 files in `backend/app` and `supabase/migrations`, about 5,400 lines added: email pictures, host alerts and reminders, push notifications, per-guest links, the email stop links, migrations 031–039;
- the `hostv2/src` client changes.

It was read in three parallel slices, the self-test's method, each against the self-test's severity scale:

1. **Public code-gated routes:** RSVP, helper, family, calendar, invite and email cards, host photos, vendor brief, guest links, migrations 034, 036 and 039.
2. **Every email send path:** messages, co-host invites, host email, alerts and reminders, the invite email, guest notices, the email card and frame, the stop links, migrations 031, 032, 037 and 038, and the reminder job.
3. **The rest:**
   - payments and push;
   - account, Kroger, weather and the analytics relay;
   - `main.py` and `config.py`;
   - RLS and SECURITY DEFINER in every new migration;
   - the `hostv2/src` delta: XSS sinks, `postMessage`, bundled secrets, `javascript:` URLs.

Each finding below was checked by reading the code path end to end. The two Mediums were also reproduced locally and fixed with tests that fail on the old code. Nothing was sent to production.

## Result: no open High or Critical

No High or Critical finding was found in the delta. The two Mediums found are fixed on `tester-packet`.

### Fixed on `tester-packet`

| ID | Severity | Finding | Fix | Proof |
|---|---|---|---|---|
| D-M1 | Medium | **Another host's invitation picture could be overwritten.** `invite_cards.card_path` stripped characters outside `[A-Za-z0-9_-]`, so `ev1.` and `ev1` shared a file. Event ids are chosen by the browser and every guest sees the host's id. So a stranger could create `<id>.` in her own studio, pass the studio check, and replace the picture the victim's sent invite emails show, under her name and our sending domain. (Arguably High, as a write to another studio's event, so it is fixed rather than argued) | A plain id keeps its file. Any other id is stored under a hash of the exact id, in a folder a plain id cannot name | `test_the_invitation_is_a_picture.py`: 8 new tests, all failing on the old code |
| D-M2 | Medium | **A long event name could exhaust the API's memory.** There was no cap on the name, the email card grew with its text, and the paper scaled in both directions. A 12,000-character name drew a 2.95 GB card. One co-host invite from any signed-in account triggered it, and the 4-second timeout does not stop the worker thread | Each line is cut to 200 characters, fixed blocks to 2,000, and the card to 2,000 CSS px | `test_every_email_is_a_picture.py`: with the caps lifted, the draw was killed by the OOM killer. With them, it stays under 200 MB |

### Also closed for the tester (Stage 9 K13, `api-hsts`)

- **HSTS:** the API sends `strict-transport-security: max-age=2592000` on every response.
- **CORS:** a development origin gets no `Access-Control-Allow-Origin`. Live check 12/3: production already refused them.

### Open: new Lows (not blocking)

| ID | Severity | Finding | Proposed fix |
|---|---|---|---|
| D-L1 | Low | `GET /api/public/invite-card/{code}` and `GET /api/public/host-photo/{code}` skip the per-route rate limit the other code-gated routes use | `_enforce` as on the other public routes |
| D-L2 | Low | The host-photo and invite-card uploads read the whole body before the size check (`request.body()`). The guest photo upload checks `content-length` first | Check `content-length` first, as `guest_photos` does |
| D-L3 | Low | Code-gated images are served `Cache-Control: public, max-age=86400`, so a shared cache can keep a removed host photo for a day | `private`, or a shorter age |
| D-L4 | Low | The PostHog relay forwards to any path on PostHog's ingestion host, not only capture, and forwards the first `X-Forwarded-For` entry, which a client can set | Allow only the capture paths and `static/`; take the visitor IP from the last proxy hop |
| D-L5 | Low | With `RESEND_WEBHOOK_SECRET` unset, a forged delivery callback can also write `email_delivery` analytics events (adds to O3) | Closed with O3: refuse unsigned requests once the secret is confirmed |
| D-L6 | Low | The daily plan reminders send at most 50 per run in event-id order. One account with 50+ qualifying events can starve every other host's reminder | A per-studio cap before the global one |
| D-L7 | Low | Approval-request emails skip the email stop list | Apply `_email_stop_token` to approval sends |
| D-L8 | Low | The 40-a-day message cap counts and inserts outside one transaction, so parallel requests can pass it. Recipients must still be saved on the event, so this is not a relay. Present at the baseline too | An atomic counter, as `rate_counter.bump` in `cohosts.py` |
| D-L9 | Low | The co-host invite subject uses `name[:80]` without collapsing line breaks. Resend's JSON API likely neutralizes them; unverified | `_one_line`, as every other subject |

Informational:
- **Co-hosts see addresses:** co-hosts can see co-host invite addresses in the Sent list.
- **Price test:** a buyer can pick their price group in the price test, which is intended. It matters only if `PASS_PRICE_TEST_CENTS` is ever set below the floor.
- **Migration 033:** does not revoke `UPDATE`/`TRUNCATE` from `authenticated`. RLS already blocks updates.

### The self-test's own open items, on this code

- **L10 (route-auth tests could be fooled):** fixed by C4 on `tester-packet`. `test_protected_routes_sweep.py` reads the app's live route table, which has full paths and every mounted object. It is red-proofed against `public_router` and `@app` routes being missed, and fails on stale entries both ways. It also generates `docs/security/ROUTE_INVENTORY.md` for the tester. The older decorator-path allowlist in `test_route_auth_coverage.py` still exists. The sweep does not depend on it.
- **Owner items:**
  - **O1:** partly closed. Turnstile CAPTCHA has been enforced since 12/2. The raised sign-in email quota isn't recorded here.
  - **O2:** partly closed. The app is on the custom domain, and a meta CSP is on branch `csp-meta`, not yet deployed.
  - **O3:** still to confirm.
- **L1–L9:** unchanged.

### Checked and sound in the delta

- **Public codes:** per-guest link tokens are 128-bit. Email-card tokens are 128-bit with an exact-shape check. Stop tokens are 192-bit and give the same answer for any token (no oracle). Guest replies still need the code plus the device key.
- **Email:** the H1 relay rule holds on every new send path: a saved event, a recipient stored on it, and the 40-a-day cap. The co-host cap is still 20 a day. Every subject is one line. From names are filtered. Every caller field is escaped in the email frame.
- **Payments:** a pass is granted only when paid, from a signature-verified event. Replays are harmless. Refunds and disputes block the pass permanently. The success URL grants nothing. Return URLs need an exact allowed origin.
- **Push:**
  - **Ownership:** subscriptions are keyed to the signed-in user.
  - **Endpoints:** push endpoints are restricted to the four push services, https and port 443 only, rechecked before every send, with no redirects.
  - **Payloads:** the service worker ignores addresses in payloads.
- **Database:** every new table in 031–039 has RLS on, with no anon or `using(true)` policy. Every new SECURITY DEFINER function pins `search_path` and is revoked from browser roles.
- **Browser:** no new `dangerouslySetInnerHTML`, `innerHTML` or `eval`. The only new message listener is on our own service worker. No secrets are bundled.
- **Tests:** the backend suite on `tester-packet` gives 1,344 passed, 17 skipped.
