# The One-Event Pass ($39): independent readiness audit, December 13, 2026

Examined: branch `neu-pass-audit` = `origin/neu-preview` @ `9605acdcd` (one commit behind `origin/main` @ `72682013e`, which only touches Duffel). Live build read from its meta tag: `068e13445` (PR #580), built 12/13/2026 20:33Z. Between that commit and `neu-preview`, `passPrice.js`, `refundRule.js`, `stripeApi.js`, `passEntitlement.js` and `stripe_payments.py` are byte-identical; `passGate.js` differs by one line of `passStatus` copy; `HostShellV2.jsx` differs by 2,897/791 lines, mostly behind `?neu=1` (NOT CHECKED line by line that the default-path pass sheet is identical).

Rule 10 applies. Every row names its check; anything not run says NOT CHECKED. Nothing here touched Stripe, a card, an account, or a payment endpoint. Renders used a local `passgate` build whose API host cannot resolve (`.env.passgate`) and answered every request in the script. The only live request was one unauthenticated `GET /api/capabilities` on the public API host.

## VERDICT

**Is the pass sellable as described right now? UNPROVEN, leaning yes on the code and no on the governance.** The code that takes and honors the money is sound on everything I could check: price is server-set, the 5 known paid-path findings are closed with passing, red-proofed tests, every screen's buy action is reachable at all five viewports, and every outcome of the buy tap says something true. What is not proven is (1) a real payment, a real refund and a real receipt, which I cannot and did not run (owner-reported only, 11/8-11/10); (2) the independent security check (SEC-4): the 12/2 board voted to block 6-5 as relayed in `HANDOFF.md:176-197`, set a booking deadline of 12/9 and an automatic sales pause at 9:00 AM EST 12/10 if unbooked, and the live API on 12/13 at 22:02Z still reports `pass_sales_paused:false`, with no booking record in this branch; (3) attorney review of the published refund and terms pages. The sheet itself scores 7-7.5/10 against the leaders, not 10: no "due today / tax" line, the refund sentence is not a link to the Refund Policy, a held pass shows no date, receipt or refund path, and no screen lets a host see what they bought.

Live facts measured 12/13/2026 22:02Z (`curl` on `/api/capabilities`): `stripe_configured:true, stripe_can_honour_purchases:true, pass_sales_paused:false, pass_price_test:null` (every host is charged $39; the $49 test is off).

## CONTRADICTIONS (first)

| # | Contradiction | Evidence | Verdict |
|---|---|---|---|
| X1 | Governance: board blocked 6-5 on 12/2; sales auto-pause was due 12/10 if the pentest was not booked; live is not paused | `HANDOFF.md:176-197`; live `/api/capabilities` 12/13 22:02Z | CONTRADICTED as a state, cause NOT CHECKED (booked? lever not pulled?) |
| X2 | Published Terms and Refund Policy say the price is $39 ("a single purchase of $39", "Today it is $39") while the shipped price test can charge a device $49 | `hostv2/public/legal/refunds.html` §1, `terms.html` §4; `stripe_payments.py:109-139`; render C-price-test-49 shows "$49" and "get all $49 back" | Latent: test is off now, so PROVEN consistent today; CONTRADICTED the moment it is armed |
| X3 | 11/11 board packet says no policy is published and "no refund terms" for buyers; policies have been live since 11/20 | `docs/audits/2026-11-11_STAGE_9_BOARD_PACKET_REFRESH.md` D4 vs `src/lib/brand.js:146-165`; live `refunds.html` returns 200 with "14 days" | Packet is stale; policies exist (attorney review still open, `LEGAL-1`) |
| X4 | Refund rule is worded three ways | Sheet `refundRule.js:27-28`: "If you haven't sent the details to another vendor yet"; Refund Policy §3: "as long as no new vendor brief has been sent from that event since you bought it"; code comment `refundRule.js:3-6`. A host who sent vendor 1 free before buying reads the sheet one way and the policy another | PARTLY consistent (same intent, different words) |
| X5 | The "airline cancellation / 24-hour refund" paragraph as a Next-step title is NOT a pass/flight copy cross-wire | See §3. Source is a playbook task label, `src/lib/playbooks/data/couplesTrip.js:335`; `refundRule.js` is imported once, `HostShellV2.jsx:383`, used once, `:22800` (grep) | Cross-wire CONTRADICTED (they are not mixed); the long-title defect is real |
| X6 | Sheet shows "Free while No Guesswork Events is in preview ... When we launch" whenever the server cannot honor purchases (`stripe_can_honour_purchases:false`), including on a build that has been selling since 11/7 | Render C-cannot-honour (phone 390, iPad 820); `HostShellV2.jsx:22811-22813` | PROVEN (in a degraded state, not today's live state) |

## RANKED FINDINGS

Tags: (a) code fix the team can do now, with machine check and red-proof fault; (b) owner decision; (c) needs real players, real money, the pentest (SEC-4) or the attorney (LEGAL-1).

| Rank | Tag | Finding | Fix and machine check; red-proof fault |
|---|---|---|---|
| 1 | b | X1: selling continues after a 6-5 block; SEC-4 booking status unknown | Owner states booked/not booked; if not booked, set `PASS_SALES_PAUSED=1` (RUNBOOK rollback layer). Check: `curl /api/capabilities` reads `pass_sales_paused:true` and `passSalesPausedSaysPaused.spec.mjs` |
| 2 | c | Real-money behavior unverified by this audit: Stripe live checkout, webhook grant, refund revoke, receipt email, payment sheet, real iPad Safari | Owner smoke test 11/8-11/10 stands as owner-reported (`PAY-1`); needs a fresh dated live run on the current SHA |
| 3 | c | SEC-4 independent check, S9-1 production privilege query still unreported (`PROMOTION-DEFERRED.md:80-84`; no later record found) | Owner runs `select has_function_privilege('anon','public.purge_old_rsvp_submissions(integer)','execute');` and records `false` |
| 4 | a | Held state is a dead end: "This event has the pass" with no purchase date, amount, receipt pointer, refund-window end or refund path. `/api/stripe/pass` already returns `purchased_at` and `amount_cents` (`stripe_payments.py:268-276`) and the UI drops them. No account/billing/receipt screen exists anywhere | Held panel: "Bought {date} for {amount}. Refund window ends {date}. Email {support}." Check: e2e on `[data-pass-panel]` with a stubbed `purchased_at`. Red-proof: stub returns no `purchased_at`, assert the line is absent and the text falls back to the current wording |
| 5 | a | Refund sentence is not a link to the Refund Policy at the point of purchase; policy links sit under the support block and are off-screen at 360x780 (support y755-789 and links y847-893 vs height 780) | Make "Refund policy" a link inside `[data-refund-rule]`. Check: measure link in first viewport at 360x780, height >= 44. Red-proof: remove the link, spec red |
| 6 | a | No "due today / no tax added" line, though Terms §4 says no sales tax is added | Add "$39 today. No tax added." under the button. Check: copy test tied to `passPrice` like `thePassPriceIsTheServersPrice.test.js` |
| 7 | a | A signed-out host sees the price and the buy button and learns only on tap (401 toast with a "Sign in" action). `plannerCanAsk()` exists and the brief flow already uses a pre-ask (`HostShellV2.jsx:5635-5636`) | Button reads "Sign in to get the pass" when signed out. Check: e2e asserts no `create-pass-session` POST when signed out. Red-proof: revert, POST appears |
| 8 | a | X6 wording ("in preview", "When we launch") is wrong on a selling build | Separate the preview copy from the "cannot honor right now" copy. Check: e2e with `REACT_APP_BILLING_LIVE=1` and `stripe_can_honour_purchases:false` never contains "preview" |
| 9 | a | Hero titles can be a whole paragraph: 273 playbook task labels have a title (lead) over 90 characters under `splitTask` (`HostShellV2.jsx:4165`), worst 382 characters (`couplesTrip.js:342`); the flight rule is 315 (`:335`) | Author a short `title` per long label, or cap the lead. Check: `hostv2/scripts/longTitleLabels.py` reports 0 over 90; red-proof: re-add the long label. NOT CHECKED: that the hero uses `splitTask`'s lead (not rendered) |
| 10 | a | After `?pass_cancel=1` the host lands on a toast only, with no door back to the pass; `cancel_url` carries no event id (`stripeApi.js:163`) | Add `event_id` to `cancel_url` and reopen the sheet. Check: e2e `E-cancel`. Low |
| 11 | b | Refund is "no questions asked" for 14 days while the destination toolkit's use is unmetered (`refundRule.js:9-11`); refund is manual by email (RUNBOOK "Refund check"); no in-app request | Owner ruled 11/12; decide if manual email is acceptable at volume |
| 12 | b | X2: arm the $49 test only after the Terms and Refund pages stop naming $39 | Owner decision; or drop the test |
| 13 | c | Attorney review (`LEGAL-1`): policies published 11/20 before review (owner ruling, `brand.js:149-151`) | Attorney |
| 14 | a | Desktop-only: footer policy links are 17px high at 1440x900 (iPad: 46px) | Cosmetic; pointer device |

## 1. Known P0/P1 paid-path findings

Checks run: backend suite (10 pass-related files) in a scratch venv: **178 passed, 1 failed** (the failure, `test_committed_inventory_matches_the_code`, is 145 routes here vs 147 committed; my venv runs FastAPI 0.162.5 because the pinned 0.163.1 will not install on this Mac's Python 3.10, so I treat it as an environment artifact, NOT a product finding). Jest (react-scripts): `thePassPriceIsTheServersPrice`, `passGate`, `passEntitlement`, `refundRule`, `passPrice` **98 passed**; `securityDefinersHaveCallers` 6 passed. Red-proofs I ran in a scratch copy of `backend/` (product code untouched): S9-3 fault (route reverted from `require_fee_planner` to `require_planner`) turned 9 tests red; S9-4 fault (refund branch of the webhook made a no-op) turned 4 tests red. Reverted copies green.

| Finding | Evidence | Verdict |
|---|---|---|
| S9-1 P0 (anon can run the RSVP purge) | `supabase/migrations/019_browser_privilege_boundaries.sql:29-31` (revoke from public, anon, authenticated; grant to service_role; search_path), restated in `039_rsvp_purge_date_safe.sql`; commit `c282bf764`; jest `securityDefinersHaveCallers` passes (checks the final grant set) | Code PROVEN closed. Production: NOT CHECKED (owner query unreported) |
| S9-2 (anon insert `with check (true)`) | `019:..` `drop policy if exists rsvp_anon_insert`; same jest asserts `rsvpClientPolicies == []` | Code PROVEN |
| S9-3 (any signed-in user mints any-amount checkout) | `stripe_payments.py` `create_checkout_session` now `require_fee_planner` (`auth.py:196-209`, role from `app_metadata`); pass route takes no amount; commit `3b32f96f4`; red-proof above | PROVEN |
| S9-4 (no revoke on refund/dispute; grant rowcount unchecked) | `stripe_payments.py` webhook handles `charge.refunded` (only when `refunded is True`, partial keeps access, matches Refund Policy §3) and `charge.dispute.created`; `_grant_pass` logs duplicates by `INSERT 0 1` check; commit `0d3c140f1`; red-proof above | PROVEN |
| RP-1 (sweep escape) | `test_protected_routes_sweep.py` passes (all but the inventory-count test, see above) | PROVEN for the gated-route tests; I did not red-proof it |
| S9-5 (pass enforced only in client) | `vendor_brief.py` `_billing_live()` / `_brief_blocked_reason` (`:367-372`); `test_vendor_brief_pass_gate.py` passes; client no longer falls back to a legacy URL on a failed mint (`HostShellV2.jsx:5666-5670`) | PROVEN in code. The old self-contained brief URL format still decodes if built by hand (D3 accepted risk) |
| Open P0 in the matrix | `2026-11-03_HOSTV2_RECERTIFICATION_MATRIX.json`: P0s are ATTN-6, S9-1 and native NAT-* items; I checked only the paid-path ones | Others NOT CHECKED |
| C9 "must merge before live" | Live has sold since 11/7; all five items are on `neu-preview`; stale claim of "owner's live check" unreported | Merged: PROVEN. Live RLS check: NOT CHECKED |

## 2. The pass flow, screen by screen

Doors found by reading `HostShellV2.jsx`, `ShellMenuSheet.jsx`, `CreatePage.jsx`, `LodgingCockpit.jsx`. All open one sheet, `kind:'pass'`, except the cockpit's, which reloads the plan with `?open=pass`.

| Door | What it says / costs | Check | Verdict |
|---|---|---|---|
| Board pill (destination events) "This event takes the One-Event Pass — $39" | One price from `passPriceLabel()`; null price drops the dash | Rendered at 5 viewports: in first viewport, 317x46 (desktop 26), hit-test passes (`F-board-door-*`) | PROVEN |
| Menu row "The One-Event Pass" (`ShellMenuSheet.jsx:51`, billing-live only; note `$39 · one event` / `this event needs it` / `this event has it`) | | Code read only | NOT CHECKED (rendered) |
| Settings > "Your plan" row (`:24306`, always shown, not billing-gated) | "$39 · one event, no subscription" | Code read only | NOT CHECKED (rendered) |
| Create page line under "Put my plan together" (`CreatePage.jsx:451-458`, `creationDisclosure`) | Names the pass and price, or none while price unknown | Render attempt failed (selector); the line sits below the create button | NOT CHECKED (position) |
| Toolkit doors: Days, Who pays, Stay, Getting around, Getting here (`:19835, 20001, 20074, 21550, 21764`) "See the One-Event Pass — $39" | | Code read only | NOT CHECKED (rendered) |
| Second-vendor brief (`shareVendorBrief`, `:5645-5654`; panel `:29693-29700`) | Toast then the sheet; "No link was made." | Code read; server 402 test passes | PARTLY |
| Cockpit locked lodging page (`LodgingCockpit.jsx:299-317`) | Full-page reload to `?open=pass` | Code read | NOT CHECKED (rendered) |

The sheet (`HostShellV2.jsx:22610-22815`), rendered with the local passgate build; table of states, phone 390x844 unless noted:

| State | Evidence (render + measurement) | Verdict |
|---|---|---|
| Sheet, destination event, billing live | Price 38px at y128-167; refund line y587-638; CTA "Get the pass — $39" 46px high, y646-692, hit-test lands on the button; sheet does not scroll (scrollHeight = clientHeight = 844) | PROVEN |
| Free local event | Same sheet without the "full destination toolkit" perk; CTA y533-579 (`B-free-event-sheet-*`). Matches `passSheetCopy` | PROVEN |
| Device price bucket ($49 test on, share 100) | Sheet, perk, refund line and button all read $49; checkout body carries `price_key` and no amount (existing spec `thePassShowsTheDevicesPrice.spec.mjs` not re-run; my render C-price-test-49) | PROVEN (render); server rule PROVEN by `test_pass_price_test.py` |
| Unknown price (capabilities never answer) | Price slot blank, perk says "A single price", button "Get the pass" with no price, refund "get your money back". The "unknown is not $39" rule holds. The button is live while the price is unknown | PROVEN |
| Held | "This event has the pass"; no CTA; no date or receipt | PROVEN (and see finding 4) |
| Paused | "Pass sales are paused right now", support email | PROVEN |
| Cannot honor / not live | "Free while ... in preview" (X6) | PROVEN |
| Sample event | "This is a sample event ... Start your own event" | PROVEN |
| Tap: success | Button becomes "Opening checkout…", disabled, aria-busy; navigates to the stub | PROVEN |
| Double-tap (2.5 s answer, `dblclick`) | One `create-pass-session` request; button disabled and "Opening checkout…" at 0.0, 0.4, 1.4 s | PROVEN |
| Signed out (401) | "You're not signed in on this browser — sign in, then get the pass. Nothing was charged." plus a Sign in action; the button stays enabled | PROVEN (see finding 7) |
| Already has a recorded purchase (409) | "...email events@... Nothing was charged." plus an Email action | PROVEN |
| Not synced (409) | "This event is still saving to your account. Give it a moment and try again." | PROVEN |
| Paused after open (503) | "Pass sales are paused right now. Nothing was charged." | PROVEN |
| Server error (500), offline (abort), no URL | "Checkout isn't available right now." / "Couldn't open checkout. Try again."; button re-enabled | PROVEN |
| Return paid, server says held | Sticky "The One-Event Pass is yours for this event — ... trip tools are unlocked." | PROVEN |
| Return paid, webhook late (held:false after retries) | After the 2s/4s backoff: "The pass hasn't reached this event yet ... Your Stripe receipt email has the details." | PROVEN |
| Return paid for an event not on this device / no session id | Same "hasn't reached this event yet" line; the URL is not cleaned | PROVEN as behavior; wording is wrong for another device's event (PARTLY) |
| Return canceled | "Checkout closed — nothing was charged." Nothing reopens | PROVEN |
| Expired Stripe session | NOT CHECKED (Stripe-hosted; I cannot simulate it). The app side only sees `pass_cancel` or no return |
| Real Stripe, declined card, payment sheet | NOT CHECKED (live behavior) |

What the pass actually unlocks (`passGate.js`): the server record is `public.event_passes`, one row per event id; held answer from the server beats the blob, a failed lookup records nothing; no expiry and nothing reads the event date (PROVEN by code read: never "how long" other than "this event"). It unlocks sending the details to vendors beyond the first (`briefAllowed`) and, only on an event stamped destination/multi-day at creation, the toolkit (`destinationLocked`). The stamp is set once at creation, so a free event later made multi-day stays free (grandfather rule, by owner ruling). A copied event gets a new stamp and `passPurchased:false` (`HostShellV2.jsx:4986, 5083`): a pass does not follow a copy. Per-event: a host whose entitlement belongs to another event or studio gets nothing (`_studio_for_event`, `/pass` is studio-scoped; backend tests pass). Server enforcement exists for the brief mint only; the toolkit is client-only gating by design (`passEntitlement.js:18-30`).

## 3. Refund and terms

| Claim | Evidence | Verdict |
|---|---|---|
| Rule: full refund within 14 days if no new vendor brief was sent since purchase | `refundRule.js:17-29`; Refund Policy §3; Terms §5 | Same rule, three wordings (X4) |
| UI states it before the money | `[data-refund-rule]` sits above the button at every viewport (rendered, y587-638 on phone, inside the first viewport) | PROVEN |
| Code enforces it | Nothing enforces 14 days or the brief condition: refunds are manual in Stripe (RUNBOOK "Refund check"); the webhook only revokes on a full refund or dispute | By design; manual. Not automated |
| Webhook matches the policy | Full refund revokes, partial keeps, dispute suspends and does not auto-restore, replay cannot downgrade a refund; `test_stripe_payment_blocks.py`, `test_stripe_pass_entitlement.py` pass; red-proof above | PROVEN |
| A refunded event cannot rebuy at checkout | Route 409 (`stripe_payments.py:222-229`), sheet toast with Email action | PROVEN |
| Pass vs flight refund copy mixed | The 24-hour airline paragraph is the playbook label `couplesTrip.js:335`; `splitTask` (`/^(.{3,58}?)(:| — |; | \()(.*)$/`) finds no separator in the first 58 characters, so the whole 315-character label is the lead. Measured by `hostv2/scripts/longTitleLabels.py`: 273 labels over 90 characters | Not mixed. Hero render of it NOT CHECKED |
| "Geo pricing" board applies to the pass | `2026-08-16_GEO_PRICING_BOARD.md` is about BLS food-price factors only; the pass price has no geography, only the device bucket | PROVEN (not applicable) |

## 4. Surfaces and viewports (measured, `hostv2/scripts/passAuditRun.mjs`; images in `hostv2/review-artifacts/pass-audit/`)

Action frame: does the purchase action exist, sit in the first viewport, measure at least 44px, sit uncovered (hit-test), and is the information in the viewport.

| Screen, viewport | CTA exists / in first viewport / height / hit | Price | Refund rule | Support and policy links | Contrast (lowest) |
|---|---|---|---|---|---|
| Trip sheet, phone 390x844 | yes / yes y646-692 / 46 / yes | yes y128 | yes | support yes; policy links y813-859 straddle the bottom (vh 844) | 9.91:1 body, 16:1 price and button |
| Trip sheet, phone 360x780 | yes / yes y663-709 / 46 / yes | yes | yes | support y755-789 and policy y847-893 below the first viewport; the CTA is reachable (scroll-into-view hit passes) | same |
| Trip sheet, iPad portrait 820x1180 (touch) | yes / yes y754-800 / 46 / yes | yes y338 | yes | all in view | same |
| Trip sheet, iPad landscape 1180x820 (touch) | yes / yes y453-499 / 46 / yes | yes y122 | yes | all in view | same |
| Trip sheet, desktop 1440x900 | yes / yes y490-536 / 46 / yes | yes | yes | in view; footer links 17px high | same |
| Free event sheet, 390 / 820 / 1440 | yes / yes (y533, y702, y428) / 46 / yes | yes | yes | in view | same |
| Rotation, sheet open, 820x1180 <-> 1180x820 (both directions, and back) | stays open, stays the same sheet; CTA moves y754 <-> y453 and stays in the first viewport and hit-test true; the refund line wraps 51px high at 390 and 17px at 1180 | | | | |

Horizontal overflow: none at any viewport. Tap targets under 44px inside the sheet: none on touch viewports. Real iPad Safari, the Stripe payment sheet and a real keyboard: NOT CHECKED.

## 5. Leaders (Mobbin; read the images)

- Luma, upgrade modal, price plus "Due Today" plus single pay button plus a one-line "non-refundable" note right under it: https://mobbin.com/screens/388f6f37-9341-4d7a-b9b6-bb635e72927d
- Apple, Place Your Order with "Sales and Refund Policy" linked directly under the button and receipt wording: https://mobbin.com/screens/9417d5b4-beff-4e51-b691-c3eee045d751
- Meetup, "Complete your RSVP" order summary plus refund policy note plus one button: https://mobbin.com/screens/f4dac79f-d1e7-4afd-aa07-6f64e6cd86d4
- Squarespace Review Order, "Due Today", tax line, lock marker: https://mobbin.com/screens/74fdbbc4-e844-4598-9c8c-9f2a0b462a94
- Hevy paywall (one-time "Lifetime, Pay once" next to the subscribe button), Splitwise ("Restore purchases"): https://mobbin.com/screens/63d360d1-fe60-4834-b349-832dab2a7d56 , https://mobbin.com/screens/7cf59476-400a-4cc7-b894-e4a354d04353
- No Eventbrite, Partiful Plus, Paperless Post or Evite one-time-pass screen came back from two Mobbin queries (the "event planning paywall" query on iOS returned nothing), so that comparison is NOT CHECKED.

Four structural properties: (P1) one price, what you get, one primary action, all in the first viewport; (P2) the refund or terms note sits directly under the action and links to the full policy; (P3) an order summary, "due today", tax stated; (P4) a trust and exit set: security marker, a way to reach a person, and a way to see or restore the purchase.

| Screen | P1 | P2 | P3 | P4 | Score /10 | Measured reasons |
|---|---|---|---|---|---|---|
| Sheet, phone 390 | 9 | 6 | 4 | 7 | **7.0** | Everything in one screen, CTA 46px, 9.9:1+; the price is shown five times (price, lead line, perk, refund, button); refund sentence is above the button and not a link; no due-today or tax line; policy links straddle the bottom |
| Sheet, phone 360 | 8 | 5 | 4 | 5 | **6.0** | Support and policy links below the first viewport |
| Sheet, iPad portrait / landscape | 9 | 6 | 4 | 8 | **7.0 / 7.0** | All in view; same missing P3 and linked refund; centered floating modal wastes the page |
| Sheet, desktop | 8 | 6 | 4 | 7 | **6.5** | Footer links 17px; same gaps |
| Held state | n/a | 2 | 1 | 2 | **4.0** | No date, amount, receipt, refund path |
| Paused / sample / unknown-price | 7 | 5 | 3 | 6 | **5.5-6.5** | Honest, no action to take; unknown-price button with no price |
| "Free in preview" (degraded) | 3 | 2 | 1 | 3 | **3.0** | Wrong claim on a selling build (X6) |
| Board pill | 9 | n/a | n/a | n/a | **7.5** | 46px, first viewport, price shown; one line |
| Create-page line, menu row, settings row, toolkit doors, cockpit door | | | | | NOT SCORED | Not rendered |

Nothing reaches the owner's bar of 10.

## 6. The other paid and trust pieces (brief)

| Piece | Action reachable where the user is? | Score | Check |
|---|---|---|---|
| Price/pricing surface | Only the sheet and the doors; no separate pricing page. The price comes from `passPriceLabel()` | 7 | Render and code |
| Sign-in gate before purchase | No gate before the buy tap; a signed-out host learns on tap (401 toast with "Sign in") | 5 | Render D-401; finding 7 |
| Account / billing / receipt | Does not exist in the app. No receipt screen, no list of purchases, no refund request, no cancel (nothing recurs). The receipt is Stripe's email; sessions set no `receipt_email`, so delivery depends on the Dashboard (commit `521d16381` records an owner attestation that no buyer went without one) | 2 | Code grep; email delivery NOT CHECKED |
| What's new / upgrade nudges | Not audited | n/a | NOT CHECKED |
| "Feeling stuck?" / support | Support is an email address and an Email button on the pass sheet; the support sheet itself was not rendered | 6 | Render of the sheet only |
| Settings > You | A "Your plan" row opens the pass sheet (`:24306`); not rendered | n/a | NOT CHECKED |
| Unaudited on the paid path | Vendor-brief second-vendor toast and panel; the create-page disclosure; the Stripe-hosted page and its receipt; the account-deletion path for a paid host (`NAT-2`); Duffel flight fares and the "vendors pay us nothing" promise vs the fares layer (commission model NOT CHECKED); the neu (`?neu=1`) pass sheet | | |

## 7. Claim ledger (copy that promises something)

| Sentence (where) | Check | Verdict |
|---|---|---|
| "$39", "One event · one price" (sheet) | Server `PASS_AMOUNT_CENTS=3900`; `thePassPriceIsTheServersPrice.test.js` and `test_pass_price_test.py` pass; live `pass_price_test:null` | PROVEN |
| "A single $39 for this event. No monthly fee, no auto-renew, nothing to cancel." | `mode="payment"` in `stripe_payments.py`; no subscription call in the pass path | PROVEN |
| "Planning stays free." | `passGate.js` gates only new-vendor briefs and the destination toolkit; no gate on budgets or guests | PROVEN (code); not exhaustive over every surface |
| "sending one vendor the details with a free account" | `briefAllowed` first-brief-free; server `_brief_blocked_reason` | PROVEN (code + test) |
| "Changed your mind? ... get all $39 back within 14 days." | Rule in `refundRule.js`; refund is manual; no automated 14-day check | PARTLY (promise honored by a person, not code) |
| "Secure checkout on Stripe. We never see your card." | No card field anywhere in the pass flow; hosted Checkout session (`stripe.checkout.Session.create`) | PROVEN by architecture; Stripe-side security NOT CHECKED |
| "Questions about the pass or a charge? events@noguessworksystems.com" | `brand.js:144`; inbox confirmed by owner (11/11 packet) | Owner-reported |
| "Your vendors pay us nothing — no lead fees, no pay-to-play placement, nothing baked into their quotes." | Pass path has no vendor fee; fares and any commission layer not audited | PARTLY |
| "Your Stripe receipt email has the details." (toast) and Refund Policy "Your receipt comes from Stripe" | No `receipt_email` set; relies on the Stripe Dashboard; owner attested | NOT CHECKED (owner-attested) |
| "Checkout closed — nothing was charged." | Cancel return performs no server call; Stripe charges only on completion | PROVEN (app side) |
| "The One-Event Pass is yours for this event" | Shown only after `serverPassHeld(event)===true`, i.e. the webhook-written row | PROVEN (render E-paid-held, with a stubbed server) |
| "No sales tax is added to the $39" (Terms §4) | No `automatic_tax` in the session (`grep`) | PROVEN (code); tax law NOT CHECKED (attorney) |
| "It usually lands within seconds" | Webhook latency never measured; 2s/4s retry cadence | NOT CHECKED |
| "A refunded event cannot buy the pass again at checkout" | 409 path | PROVEN |
| "Stripe typically posts a refund within 5-10 business days" | Stripe's behavior | NOT CHECKED |
| Refund Policy "$39 (USD)" | See X2 | PROVEN today, latent contradiction |

## What I could not verify

Real Stripe live behavior (checkout, decline, expired session, receipt email, payment sheet); real iPad Safari (all renders are Chromium at iPad sizes with touch emulation); a real refund; production database privileges (S9-1 query) and RLS; the independent check (SEC-4) and whether it was booked; attorney review (`LEGAL-1`); the 11/8-11/10 owner smoke test; the create-page disclosure, menu row, settings row, toolkit doors and cockpit door as rendered; the `?neu=1` pass sheet; that the live default shell is identical to what I rendered beyond the pass libraries. Test environment gaps: the backend ran on Python 3.10 with FastAPI 0.162.5 (pinned 0.163.1 will not install), `test_the_committed_inventory_matches_the_code` failed on a route count.

## Reproduce

```
cd hostv2 && npx vite build --mode passgate --outDir dist-passgate
E2E_BASE=1 npx vite preview --outDir dist-passgate --port 9417 --strictPort --host 127.0.0.1
../../pwlock.sh node scripts/passAuditRun.mjs 9417 review-artifacts/pass-audit   # results.json + images
python3 hostv2/scripts/longTitleLabels.py
```
Dependencies: none added to the repo. A throwaway Python venv outside the repo was used for the backend tests.
