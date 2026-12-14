# Path to 10+: one rollup of every area (12/14/2026)

The owner set the bar for the 12/13 go-round at 8 out of 10. Areas that cleared 8.0 shipped. This page records what stands between each area and 10+, who can move each item, and the check that proves it. The live tracker, with status dropdowns, is the Claude Sheet "Path to 10+ tracker": https://claude.ai/artifact/8tbJDDs4eWwk8f8xf65T4f (78 items, plus a Scores sheet and a Live now sheet).

Tags: **(a)** code a builder can do now, with a machine check and a red-proof fault; **(b)** an owner decision; **(c)** real people, real money, the pentest or the attorney.

## Where each area stands

| Area | Score | Bar | Status |
|---|---|---|---|
| Money graph, phone | 8.0 (7.0, 7.5, 8.0) | 8.0 | Shipped. Desktop and iPad parity not built. |
| Flights desktop boards | 8.6 (7.0, 8.0, 8.6) | 8.0 | Cleared. Used as the build spec. |
| Flights iPad boards | 7.0 | 8.0 | Below. Findings went into the build as requirements. |
| Flights built screens | not scored | 8.0 | On branch `neu-flights-build`. 22 regressions in existing specs being fixed. |
| One-Event Pass | about 7.0; held 4.0; preview 3.0 | 8.0 | Verdict: unproven. |
| Field jumps and hero titles | no score (measured) | n/a | Shipped. |
| Action and info in the viewport | no score (measured) | n/a | Partial triage, 12 reviews ranked. |

## Money (phone, shipped at 8.0)

- (a) Money desktop and iPad parity at 1440x900, 1180x820, 820x1180: a moneyDesktopParity spec red then green; six money specs 200 passed and 0 failed; phone 390 unchanged; rotation keeps state.
- (b) Budget label: rotated vertical text now; recommend above the well with a leader tick.
- (a) Red-proof the legend scroller guard.
- (c) Does "$623 left of your $2,000 budget" read as an estimate? Can a host on a 667pt phone find the bottom of the well?

## Flights

- (a) Fix the 22 regressions the branch caused in existing specs; the same files pass 142 of 142 on plain preview.
- (a) Dead-button scans must fail on an inert button (inert Compare Remove, inert Drafts Filters pill), then restore.
- (a) Phone 390 numeric pixel compare; Compare shows 3 of 4 prices at 1180x820 (shell header about 310px); travelers control far from the blocked row; the Filters pill `inert` attribute; the Searching state never resolves; typed fares for airlines with no logo; iPad scroll position across rotation.
- (a) Phone: "I booked it" 158px and "Add to my fares" 250px below the fold.
- (b) Multi-keep, Kept rows, ranking an "as listed" fare, where Use this one goes, one Undo or two, airline names in the empty summary, whether 3:1 applies to text chips, cards versus rows, the single-fare aside, iPad landscape sidebar, iPad inventions. Each shipped as a marked assumption.
- (c) First-timers on Keep and Use this one; real iPad Safari; a screen reader pass.

## One-Event Pass

- (b) Was the independent security check booked; pause sales if not (`PASS_SALES_PAUSED=1`). Refund wording, the manual-email refund, and the $49 test until Terms and Refund stop naming $39.
- (a) Held state with date, amount and receipt; refund sentence as a link; "$39 today. No tax added."; "Sign in to get the pass" when signed out; "in preview" wording on a selling build; a door back after canceling; desktop footer links.
- (c) A fresh live Stripe run; the S9-1 production privilege query; attorney review.

## Sweep and triage

- Shipped: field jumps land with a halo; hero titles are 90 characters or fewer.
- (b) Light-theme halo contrast (2.16:1 against 3:1); five plan parts with no door at iPad landscape; Share with family with no share control; whether a recommended "Our pick" is a second primary.
- (a) 124 checklist rows with no button; paragraph titles on checklist rows; the Next-step hero sideways on a phone; calendar offsets; the 40px overflow on the Day screen; the search palette's 18px rows; the invite design preview that never settles.
- (c) Guest RSVP, helper link and vendor brief on a real iPhone; about 26 part pages at iPad portrait.

## Infrastructure and open owner items

- (a) Silent data loss in `writeLocal` and orphan backups; an automated empty-file check after every deploy; triage of 43 failing vitest tests, 26 failing jest suites and the known browser failures on plain preview.
- (b) The parked load-failure screen; the Duffel cost question; where the EIN lives; whether a receipt remembers it was read from a photo; peer session [954ade]; closing C8; airline logo licensing.
- (c) Real iPhone and iPad Safari, real keyboards and screen readers across everything. None has been tested anywhere.
