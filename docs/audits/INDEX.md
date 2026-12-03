# Audit Index

Every audit, and where it actually lives.

## Why this file exists

Most of the recent audits were authored as **published Claude artifacts** and never landed in the repo. A repo search could not find them, so they were invisible to any file-based review — including one done in this repo on 2026-07-14, which listed "the last 20 audits" and structurally could not see the most recent and most important ones.

The artifacts below were ported into `demo/docs/audits/` on **2026-07-14**. **The artifact remains the editable original.** If you change one, change the other, or this file starts lying too.

Note also: the repo-root `docs/` tree (including `docs/audits/`) is **outside the git repo** — the git root is `demo/`. Anything written there is unversioned. Audits belong here.

## Ported from artifacts (2026-07-14)

| Date | Doc | Artifact | Headline |
|---|---|---|---|
| 2026-07-13 | [Event Boss vs The Market Leaders](2026-07-13_EVENT_BOSS_VS_MARKET_LEADERS.md) | `a6a7f8b9` | **V2 268/420 (63.8%)** vs Legacy 198/420. Wave trail 210→226→237→238→246→249→**268** |
| 2026-07-13 | [Per-Screen Audit vs Leaders](2026-07-13_PER_SCREEN_AUDIT_VS_LEADERS.md) | `b6e8076d` | **6.5/10** across 30 screens; 5 cross-cutting defects (`--faint` ≈2.77:1 contrast, 22× missing `aria-modal`) |
| 2026-07-13 | [Copy + Layout Audit — V2](2026-07-13_COPY_AND_LAYOUT_AUDIT_V2.md) | `a923806a` | 2 P0 blockers; copy 7.6/10, layout 6.9/10 across ~32 surfaces |
| 2026-07-13 | [Launch-Gate Punch-List](2026-07-13_LAUNCH_GATE_PUNCH_LIST.md) | `a21d24f6` | 279/420 · 66.4%. Only 2 of 7 gated dimensions have a coding path today |
| 2026-07-13 | [Food Plan & Shopping — Friction Audit](2026-07-13_FOOD_PLAN_SHOPPING_FRICTION_AUDIT.md) | `105c09a8` | Price-gated check-off (fixed 07-12); "tune" label hiding 4 of 5 actions |
| 2026-07-12 | [Dark Carbon Splash — The 10+ Audit](2026-07-12_DARK_CARBON_SPLASH_10PLUS_AUDIT.md) | `0c052828` | **9.7/10**, 16/16 fixes verified. Score trail 4.8→6.0→7.5→6.5→9.7 |
| 2026-07-11 | [Parity Audit + Re-Audit Synthesis](2026-07-11_PARITY_AUDIT_REAUDIT_SYNTHESIS.md) | `fc607878` | Nine-audit synthesis; 10-item ranked master fix queue; HQ-1: 9 fixed / 6 partial / **8 open** |
| 2026-07-11 | [Event Boss — The Scorecard](2026-07-11_EVENT_BOSS_SCORECARD.md) | `44294497` | V2 **159/240** (B−) vs Legacy 155/240 (C+); 24 layers |
| 2026-07-11 | [Every Intelligence Layer, Rated](2026-07-11_EVERY_INTELLIGENCE_LAYER_RATED.md) | `480298a1` | 31 layers: 17 Good / 12 Could be better / **1 Bad / 1 Broken** |
| 2026-07-09 | [Agent Opportunity Audit](2026-07-09_AGENT_OPPORTUNITY_AUDIT.md) | `43d0c7b5` | Cognition + rails, **zero agentic tissue**; P0 = inbound vendor-reply parser |
| 2026-07-09 | [Engine Parity — Original vs V2](2026-07-09_ENGINE_PARITY_AUDIT_ORIGINAL_VS_V2.md) | `b76b62ad` | ~35 engines V2 never touches; "V2 consumes engines like a dashboard, not a command system" |
| 2026-07-08 | [Host Shell V2 — Engine & Doctrine Gap Audit](2026-07-08_HOSTV2_ENGINE_DOCTRINE_GAP_AUDIT.md) | `240f4b6a` | 4 confirmed live defects; 8-row doctrine-violation table |

## Ported from artifacts (2026-08-01)

| Date | Doc | Artifact | Headline |
|---|---|---|---|
| 2026-07-29 | [Mobbin Competitive Read — Gap Board](2026-07-29_MOBBIN_COMPETITIVE_READ.md) | `0582ce14` | 10 flow taxonomies, **922 flows**, 24 sections. **Keystone: per-day programme schema** — every engine assumes one day, one anchor, one cohort, so none of it works twice. Nothing in the library guides a host; the guidance leader is a road-trip planner (Wanderlog). Includes the Blink ExperienceOS enterprise mirror |
| 2026-08-01 | [Blink ExperienceOS — Addendum](2026-08-01_BLINK_AND_CONFIRMATION_PATTERNS.md) | `f7dfd4c1` | Knowledge-base extension of the board's Blink section. The operator completion loop in their own labels · **their AI auto-fill does not mark what it filled** and silently drops transits · the analytics inventory: they count inventory, never work owed |
| 2026-08-01 | [Lodging Listing UI Patterns](2026-08-01_LODGING_LISTING_UI_PATTERNS.md) | `2057dcd0` | 10 lodging apps, scoped to the return trip — we don't search, so only card anatomy, price semantics, comparison and missing-data transfer. **Adopt Zillow's transposed rail for the shortlist**; Agoda lets the user choose what a price *means*; reject the whole scarcity vocabulary |
| 2026-08-01 | [Multi-Option Mobile Patterns](2026-08-01_MULTI_OPTION_MOBILE_PATTERNS.md) | `e7d74073` | 18 apps, **zero wrap a pill row**. Container is a function of (count, axes): Binance stacked labelled rails for multi-axis, Hyundai `⌄` expander for overflow, komoot grouped sheet past 9. ⚠️ hostv2 has **2 images total** — every leader tile grid is photo-driven, so the mocks use data instead |
| 2026-08-01 | [CTA Inventory & Redesign](2026-08-01_CTA_INVENTORY_AND_REDESIGN.md) | `5efe3c4f` | 9 button styles → 6. **`cta stay` is a phantom** (3 sites, 0 rules) — 2nd occurrence after `cta big`, so gate it. `.confrow` **and its parent** are hero-only. Redesign: kill the 180° gradient, pill 750 is bolder than the primary 700, tap floor is on the wrong button. **⚠️ "no leader ships a gradient" was CORRECTED 2026-08-04** — Airbnb does; the real rule is no leader ships a *vertical* one. See the 08-04 read below |

## Authored in-repo

> ⚠️ **THIS TABLE IS 23 OF 87 AUDITS (measured 2026-10-13).** The porting rows
> above were completed; this table was never extended, so every audit authored
> in-repo from 2026-08-14 onward is in the tree, tracked by git, and missing
> from here. That is the 2026-07-14 failure this file was written about —
> "a repo search could not find them, so they were invisible to any file-based
> review" — reproducing by a different road.
>
> `src/lib/__tests__/theAuditIndexIsNotAStory.test.js` now holds the count down
> and prints every missing file, so the 65th cannot arrive quietly. The 64 rows
> are NOT backfilled: they are other people's findings across five months, and
> headlines invented from filenames would put guesses into the one document
> whose job is to be trustworthy. Each wants its author's own verdict.

| Date | Doc | Headline |
|---|---|---|
| 2026-12-03 | [Stage 4 W7 Live Re-measurement](2026-12-03_STAGE4_W7_LIVE.md) | Live build 492d83ed (v2026.12.03.1), 18 screens × light/dark × 390/1440 = 72 renders. **axe: 0 violations of any impact (pass).** **Contrast: fail** — the RSVP page footer grey rgb(109,109,120) measures 4.17–4.47:1 by pixel sample, because it sits on the invitation sheet's gradient and grain (1440) or its drop shadow (390), not on the 4.75:1 paper. Two tap targets under 44px at 390 (food "What's in the estimate" 118×14, settings offers checkbox 13×13). Overflow 0. Signed out, fake data, writes aborted |
| 2026-11-17 | [Security Self-Test](2026-11-17_SECURITY_SELF_TEST.md) | Owner chose a self-test over a pentest firm (SEC-4). Scans plus a route-by-route read of backend, payments, email, RLS and client: **2 High fixed** (open email relay from the product domain; a deleted event's id could be retaken to read its guests' RSVPs — migration 029), 1 Medium fixed (anonymous price-record overwrite), backend dependencies patched (Pillow, Starlette). Mediums M1, M2, M4, M5 fixed in a follow-up (migration 030). Open: 11 Low in code, 2 Medium owner actions (CAPTCHA on sign-in email; custom domain). Not independent — the board is asked to amend SEC-4 |
| 2026-11-11 | [Gate Re-measurement](2026-11-11_GATE_REMEASUREMENT.md) | Every stage and every P0/P1 re-measured against the live build: 27 of 42 P0/P1 closed in code, an independent red-proof found two guards that stayed green (both fixed), and the stage 4 instruments found 0 P0 / 3 P1 (headcount disagreement in roster mode, test fixtures in the public sample list, 9px reveal labels at 2:1). Production is ahead of its gates; stage 9 has no record |
| 2026-11-11 | [Stage 9 Board Packet Refresh](2026-11-11_STAGE_9_BOARD_PACKET_REFRESH.md) | **No verdict; the board has not sat** (the 11/9 sitting did not happen) while production has sold the $39 pass since 11/7. Public gates re-scored: 0 of 4 met; stage 5 (code met, production unattested, no pentest) and stage 7 (telemetry ships, arrival unproven, no alerting) partly met; stage 2 not met (no UAT); stage 4 pending its 11/11 run. Four decisions framed with options, not chosen: hold or keep selling without a pentest, the ungatable legacy brief URL (`S9-5`), selling without published policies (`LEGAL-1`), open conditions. Seats 2 and 6 still await the owner |
| 2026-11-05 | [Native Store Policy and Submission Packet](2026-11-05_NATIVE_STORE_POLICY_AND_SUBMISSION_PACKET.md) | Billing per store from official pages fetched 11/5. **Android: consumption-only** (Google: "any app" may be). **iOS: US link-out to Safari behind a flag**; Apple's text leaves in-app purchase ambiguous. Account deletion, privacy-label and Data safety drafts, reviewer notes, submission checklists. 8 new blockers, including that magic-link sign-in gives App Review no demo password |
| 2026-11-05 | [Three-Platform Execution Plan](2026-11-05_THREE_PLATFORM_EXECUTION_PLAN.md) | The target became paid web, iOS and Android by 11/9. **No native project exists** (one SwiftUI design study). Capacitor 8.6 thin shell with bundled assets and real native modules. Track A is C1–C9; Track B is 8 native items, about 62 h. Store approval by 11/9 is not controllable; submission is possible if a 7-point gate is green |
| 2026-11-03 | [Path-to-Production Command Run](2026-11-03_PTP_COMMAND_RUN.md) | The command run, distinct from the recertification. All three stage 4 instruments ran (measurement at 390/1440/1920, a fresh 10-heuristic pass, red-proof of 8 cited gates with **one escape**). 26 findings added, **1 new P0** (`S9-1`). It corrects the recertification's stage 4 definition. Gate records are drafted for the owner to post |
| 2026-11-03 | [Stage 9 Board Packet](2026-11-03_STAGE_9_BOARD_PACKET.md) | **No verdict; the board has not sat.** The spine's four public gates measured 0 of 4 passing. 11 seats, 2 new seats awaiting the owner's confirmation. `promote-surface` found a P0: the RSVP purge function is callable with the anon key (`S9-1`) |
| 2026-11-03 | [Owner Checklist, Week of 11/9](2026-11-03_OWNER_CHECKLIST_WEEK_OF_11-09.md) | Only Todd's parallel actions toward the paid web release candidate: RUNBOOK §A–D, legal, domain, live Stripe, UAT, pentest booking, stage 9 board, app-store accounts |
| 2026-11-03 | [One-Week Paid Web RC Plan](2026-11-03_ONE_WEEK_PAID_WEB_RC_PLAN.md) | The recertification's P0/P1 engineering findings collapsed into root-cause clusters across parallel lanes, with a pre-approved cut line and a deferral list, aimed at a stage 9 sitting on 11/9 |
| 2026-11-03 | [HostV2 Path-to-Production Recertification](2026-11-03_HOSTV2_PATH_TO_PRODUCTION_RECERTIFICATION.md) | **NO-GO** for promotion; 66 findings (6 P0) in the JSON matrix beside it. Erratum: its stage labels were not the spine's, and it did not run the command; the command run followed the same day |
| November 5, 2026 | [ATTN-2 implementation evidence](2026-11-05_ATTN2_IMPLEMENTATION_LOG.md) | Explicit catering answers now require the existing catering role without inventing a booking, price, or deadline; `eventPlan()` remains the ranker. Scoped tests and runtime evidence are recorded; production gate closure is not claimed. |
| 2026-10-03 | [Stripe Consumer-Checkout Readiness](2026-10-03_STRIPE_CONSUMER_CHECKOUT_READINESS.md) | Answered D-2 precondition #3. **"No. The Stripe integration is live, hardened and working — for a different job"**: it bills a host's client for an event fee and cannot sell the One-Event Pass. Five gaps, the load-bearing one being **no server-side entitlement** — "an anonymous purchase produces a charge and nothing the host can ever recover". ⚠️ **RE-MEASURED 2026-10-13: all five closed in code** (migration 017 + the webhook grant + `create-pass-session` + hostv2 wiring + `passGate.passHeld`). Gap #3 was worse than filed — the caller-supplied price was **shipped in the pass sheet**, not latent. Still open and none of it code: the live table and the Stripe webhook subscription are both **unattested**, and nobody has run a real card |
| 2026-08-18 | [Host Landing — Next Action Mobbin Read](2026-08-18_HOST_LANDING_NEXT_ACTION_MOBBIN_READ.md) | 18 screens, 3 intents. Consumer party apps (Partiful, Luma, LINE) ship **no next action at all** — roster + share link — so our NOW hero is real differentiation; Posh is the ops console we reject, verbatim. Two transferable changes: counts ride on the filter control, not a stat row (Partiful/LINE), and **every leader gives the caught-up state the full canvas** — ours is an eyebrow chip over more content. Negative finding from Whatnot: never co-render "all caught up" with a progress meter |
| 2026-08-07 | [Untested Router Security Sweep](2026-08-07_UNTESTED_ROUTER_SECURITY_SWEEP.md) | 8 of 16 backend routers had no tests; untested and unaudited correlated. **Two live holes FIXED**: `/api/webhooks/relay` was an unauthenticated SSRF (169.254.169.254 metadata reachable, guard already existed and was never wired), and a **missing `stripe-signature` header skipped Stripe verification entirely**. **Three FOUND-NOT-FIXED**, all product calls: create-checkout-session is anonymous, success_url/cancel_url are unvalidated (a real Stripe page on your account redirecting anywhere), verify-session is open. `communication` (584 LOC) still unswept |
| 2026-08-07 | [Mobile Tap-Target Sweep](2026-08-07_MOBILE_TAP_TARGET_SWEEP.md) | Isolated 393x852 sweep of every control, not a named class list. **Two real offenders the existing `tapTargets.spec.mjs` cannot see**: the `‹ Sections` back control is **67x16px on every sheet** (`HostShellV2.jsx:9658`) and `.navseg-b` is 37px (`styles.css:326`). Overflow 0 everywhere; home surface clean. **FOUND, NOT FIXED** — both files were held by a second session. Also records two false readings the harness had to correct (the front door is not the app; `cursor:pointer` inherits) and that **the dock is retired**, so mobile nav is the eyebrow |
| 2026-08-04 | [Buttons and CTA Language — Mobbin Read](2026-08-04_BUTTON_AND_CTA_LANGUAGE_MOBBIN_READ.md) | 27 screens, 27 apps, against 277 measured labels of ours. **Corrects two claims in the 08-01 CTA doc**: Airbnb ships a gradient primary (the rule is no *vertical* gradient), and "a sentence on a button" is 4 labels of 277. **Sentence case has won 179–14 and UX_06 is the holdout.** 11 of 13 leaders keep the number within one glance of the verb; we do it once. 7 bare `done`/`View` labels with file:line |
| 2026-07-17 | [Attention & Density Re-Audit](2026-07-17_ATTENTION_DENSITY_REAUDIT.md) | **The attention ENGINE is full; the PRESENTATION is not calm.** One ranked list re-expressed across 3–4 surfaces with 2–3 counters. The fix is subtraction at the presentation layer, not more engine |
| 2026-07-14 | [Claim Source-of-Truth Sweep](2026-07-14_CLAIM_SOURCE_OF_TRUTH_SWEEP.md) | The vendor over-claim was one instance of a **systemic class**. 4 critical findings, 2 worse than the original |

Older engine audits live in [`../product-os/engine-audit/`](../product-os/engine-audit/); sprint/architecture audits in [`../`](../).

## Artifacts deliberately NOT ported

Visual prototypes, where markdown would destroy the point: Splash Prototypes (`82ad7302`), Wordmark Options (`86abfe99`, `6aa220ee`), "hello" stroke-draw mockup (`c81d0111`), DIFM Magic motion demos (`adde9658`), Host Shell Concept (`bc64ccb0`). Specs and plans (Graduation Spec `81350b10`, The Working Doc `4cb20aa9`, First-Timer's North Star `87675bf8`) were left as artifacts — they are living documents, not point-in-time findings.

**Exception — ported on request (2026-07-16):** Execution Plan & Cost (`6ece90b7`) → [`../architecture/2026-07-11_EXECUTION_PLAN_AND_COST.md`](../architecture/2026-07-11_EXECUTION_PLAN_AND_COST.md). The genAI/genUI build sequence + cost model; the artifact remains the editable original.
