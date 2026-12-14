# One-Event Pass copy fixes (audit items 4-9 and 14), December 14, 2026

Builder's record, not a score. Branch `neu-pass-copy` from `origin/neu-preview` @ `50c19cdfe`. Spec: `docs/audits/2026-12-13_ONE_EVENT_PASS_READINESS_AUDIT.md` (tracker P4-P10). Owner ruled GO on these code items on 12/14/2026; pass sales were not paused and no env or billing setting was touched. Nothing here called Stripe, entered a card, created an account or clicked a purchase control; every request in every run was answered by Playwright against a bundle whose API host cannot resolve.

## What changed

| Item | Change | Where |
|---|---|---|
| P4 held is a dead end | The held panel now reads "Bought {date} for {amount}. Refund window ends {date}.", a Stripe-receipt line, an Email link and a Refund policy link. `purchased_at` and `amount_cents` (already returned by `/api/stripe/pass`) are kept in memory by `passEntitlement.serverPassDetails`. No purchase date, no line: it falls back to the old held wording. While held, the three "what the pass sells" blocks are hidden so the receipt is not below the fold at 360x780 | `src/lib/passEntitlement.js`, `passGate.js` (`passReceipt`), `HostShellV2.jsx` |
| P5 refund sentence is a link | The whole refund sentence is one link to the Refund policy, 46px high. Wording unchanged. The policy links (Privacy, Terms, Refunds, Security) moved directly under the button | `HostShellV2.jsx` |
| P6 due today | "$39 today. No tax added." under the button, from `passSheetCopy(...).dueToday`, so it follows the device price (`$49 today.` in the test arm, `No tax added.` while the price is unknown) | `passGate.js`, `HostShellV2.jsx` |
| P7 signed out | Where an account is configured and the host has no session, the button reads "Sign in to get the pass" and opens You & settings. No checkout request is made | `HostShellV2.jsx` |
| P8 preview wording | New panel "Checkout isn't available right now" for billing live, not paused, server cannot honor. "Free while ... in preview / When we launch" is left only for a build with billing off | `HostShellV2.jsx` |
| P9 cancel door | `cancel_url` is `?pass_cancel=1&event_id=<id>`. On return the shell switches to that event if it is the host's own and reopens the pass sheet once. An id that is not theirs opens nothing. Older links without an id keep the toast only | `stripeApi.js`, `HostShellV2.jsx` |
| P10 desktop links | `.sheet .policy-links a` is a 46px target on every pointer. The sheet at 1440x900 still fits (838px of 900, no sideways scroll) | `styles.css` |

Supporting: `.env.passsignin` and a fifth harness bundle (port 5288) because "signed out" needs an account configured and billing live at once, and neither existing harness has both (passgate must not gain an account, its specs click "Get the pass" signed out; rsvpsync has no billing). `publicLinksHaveAWebDestination.test.js` pinned the old cancel address, so its one expected string changed to the new address. `2026-12-13_FIELD_JUMP_SWEEP.md` regenerated (`FIELD_JUMP_WRITE=1`): it records source line numbers and the shell moved. `scripts/passCopyShots.mjs` renders and measures the states below.

Not changed: the refund policy wording, the $39 price, Terms text, the backend, every env and billing setting.

## Checks and red-proofs

Each item's spec was written first and run on plain `origin/neu-preview` (separate worktree): 9 of the 12 new browser specs failed there, the other 3 are negative controls that are meant to pass on both (held with no `purchased_at`, signed-in still sees the buy button, a foreign event id opens nothing). Jest: 10 of 10 failed before the change.

| Item | Check | Red-proof (fault reintroduced, watched red, restored) |
|---|---|---|
| P4 | e2e `P4` (date and amount, refund window, receipt, Email and Refund policy links, both in the first viewport at 360x780); jest `passReceipt` and the entitlement details | `receipt = null` turned `P4` red; `putDetails` made a no-op turned the jest entitlement test red |
| P5 | e2e `P5` at 360x780, 820x1180 and 1440x900: link href, link height >= 44, link and all four policy links inside the viewport (computed geometry), buy button uncovered | link removed: all three `P5` red |
| P6 | e2e `P6` text and position under the button; jest ties the line to the server's `PASS_AMOUNT_CENTS` and to `PASS_PRICE_CENTS` | line emptied: e2e and the jest "sheet renders it" red; `PASS_PRICE_CENTS` set to 4900: both jest price tests red |
| P7 | e2e `aSignedOutHostIsToldBeforeTheyTap` (account configured, billing live): signed out reads "Sign in to get the pass" and the create-pass-session POST count stays 0; signed in still buys and POSTs once | `signedOut = false`: red |
| P8 | e2e with billing live and `stripe_can_honour_purchases:false`: the sheet text never matches /preview/ or /when we launch/, shows the unavailable panel, no buy button | branch disabled: red |
| P9 | e2e: `?pass_cancel=1&event_id=` reopens the sheet, one toast, both params removed, a reload opens nothing; jest `cancel_url` | reopen removed: red; `event_id` dropped from `cancel_url`: jest red |
| P10 | e2e at 1440x900: four links >= 44px high, sheet inside the viewport, no horizontal scroll | rule removed: red |

The seven browser faults were run together in one build (9 failures, one per positive spec, 3 controls green), not one build per fault.

## Baseline against after

| Suite | Plain `origin/neu-preview` | This branch |
|---|---|---|
| Playwright, 17 existing pass-related specs (`--project=desktop --project=mobile --workers=3 --retries=0`) | 304 passed, 3 failed, 72 skipped | 316 passed, 3 failed, 72 skipped, with the 12 new tests included in the passes |
| The 3 failures | `everySheetKeepsTheCohesionRules:160` (mobile), `noForecastBeatsAWrongOne:105` and `:133` | the same three. `everyCtaLandsOnItsFieldWithTheHalo:87` and `:199` print a cross in the list in both runs and are not counted as failed in either |
| Jest, `--testPathPattern 'pass|Pass|billing|capabilit'` | 26 suites / 37 tests failing (the pattern also matches the worktree path, so it ran 1,229 suites) | the same 26 / 37; 10 more passing tests (the new file) |
| hostv2 vitest | 39 files / 47 tests failing on this machine in my run (the brief's 38 / 43 differs, noise between runs) | 40 / 48 in my run; the one real addition was `fieldJumpInventory` (line numbers), fixed by regenerating the doc; the others in the diff, `fivePagesWearTheCanvas` and `theDepthLookHeaderReads`, fail on plain preview too when run alone |

The new specs are self-pinned (own viewports), so they run in the `desktop` project only, as the config does for every self-pinned spec. The port edit used for local runs was undone each time and is not in the commit.

## Rendered and read

`hostv2/review-artifacts/pass-copy/` holds held, signed-out, cancel-return and on-sale screenshots at 360x780, 820x1180 and 1440x900 plus `measurements.json`. At 360x780 the last policy link ends at 772 of 780 (8px of slack), the refund link 51px high, the button 46px. Held at 360x780 shows date, amount, refund window, receipt line, Email and Refund policy with no scrolling.

## Not verified, and what was not fixed

- A real payment, refund, receipt email, the Stripe-hosted page, an expired session, real iPad Safari: not run (safety rule). The held panel's "Stripe emailed your receipt when you paid" repeats the owner attestation in the audit (no `receipt_email` is set; delivery depends on the Stripe Dashboard); it is not checked here.
- P7: after a signed-out host signs in, the pass sheet is not reopened; they reopen it from the board pill or menu. Signed out is only detectable where an account is configured; on a build without one the button is unchanged.
- P9 reopens the sheet even for an event that already holds the pass (it then shows the held panel). The cancel return for an event on another device opens nothing.
- P4 shows the 14-day window by date only. Whether a new vendor brief has been sent since (which ends refund eligibility) is not known to the client, so the panel does not say whether a refund is still available, only where the window ends and who to ask.
- The held sheet still opens with "Planning stays free. Pay $39 once ..." above the panel. Not changed.
- The `?neu=1` pass sheet was not rendered. The "in preview" copy for a build with billing off has no browser test (no bundle has billing off with an API base).
- 8px of vertical slack at 360x780 is thin; a larger system font or a longer support address could push the policy links below the first viewport.
- Not in scope and untouched: items 1-3, 11-13 (owner, real money, attorney), 9 (long hero titles), and the X2 contradiction (the $49 test is still off).
