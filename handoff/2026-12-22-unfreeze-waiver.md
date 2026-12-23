## 12/22/2026 (9:11 PM EST): landing freeze lifted by owner-signed waiver

Owner signed the 90-ID waiver ("Sign, D1 yes") after the second full Checks run (51201121967 on neu-preview 6f59b21e3) showed 66 baseline-pass cells failing (65 of them already failing at 155cbf32a, before the 7 commits landed that day) and 78 baseline-red cells with a different first error (74 same error set, 4 contrast cells waived by ID, 20 genuinely different).

- Record: docs/audits/2026-12-22_UNFREEZE_WAIVER.md; IDs: docs/audits/2026-12-22_UNFREEZE_WAIVER_IDS.tsv (90 rows, expiry 1/15/2027).
- Landings reopen. CI is still red: 1,296 failing cells (1,080 unlisted), jest 33 suites, no baseline raise yet.
- First in line: the 9 possible defects (zzHeroHonestyA couples allDone counts, theDesktopNextStep "6 late"), then the shared hero test helper (lit key OR kind-key group, seed venueKind), the dark "Then"-row ink token (3.01:1 vs 4.5:1), the everyTapIsFortyFourSquare re-seed, then the stale specs and timing cells.
- Guards: compare each full run to 51201121967 as well as the baseline; the ID list is remove-only; no other hero or Next-step landings until the helper lands.
- Traps: a waived test that stops early hides later failures; the same-error rule is coarse (rules in the audit doc); CI cells for the splash timing spec fail under load.

### Exit criterion (owner, 12/22/2026, "Yes, record it")
The waivers and the old-baseline raise expire 1/15/2027. By then CI must be green, or every remaining red cell must be listed by ID with an owner. Required checks on branch protection stay off until then.
Order: (1) the 9 possible defects, shared hero helper, contrast token, everyTapIsFortyFourSquare re-seed, then one full run; (2) old-baseline raise (about 840 candidates, two Opus-reviewed commits); (3) spec families (splash timing, dinner `[data-space-days]`, the rest); (4) jest triage (33 suites, same set every run); (5) green or fully listed by 1/15/2027.
Not measured: the attribution of the roughly 240 unlisted failures left after the raise; size it after step 2 before promising a date.
