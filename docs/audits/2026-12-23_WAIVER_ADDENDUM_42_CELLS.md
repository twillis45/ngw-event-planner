## Addendum, 12/23/2026: one-time changed-error exception, 42 cells

Owner (Todd Willis) decision, 12/23/2026 about 10:02 AM EST, answering the question "Grant the one-time exception for those 42 cells?" (recommendation: grant): "Go with recommendations".

Applies only to the commit that lands the stale-spec branch on neu-preview: the stale-spec commit as landed on neu-preview, d8027b1e3 ("zz hero honesty: guards that can fail, landing read from landingStage(), retreat seed reused"). The Mac measurement ran on Mac commit ada9b68ee, built from the same patch; tree equality of the two commits was not compared.

IDs: `zzHeroHonestyA.spec.mjs::<title>::<project>`, for each title below on desktop, landscape, mobile, tablet, tablet-land, tablet-tall and wide (6 x 7 = 42).

New error, all 42 (measured on the Mac, 196 cells, 154 pass, 42 fail): "H1 exactly one primary hero action is emphasized on Next step (a lit key, or the kind-of-place keys as one choice): expected 1, got N".

| Title | Old error (CI run 51288738467, c2c37cf97) | N |
|---|---|---|
| state cookout today 1440x900 | K0 calm entry + N0 | 3 |
| state cookout today 390x844 touch | K0 + N0 | 3 |
| state couples today D | K0 + N0 | 2 |
| state wedding today D | K0 + N0 | 2 |
| state retreat nodate 1440x900 | 120 s timeout | 0 |
| state retreat nodate 390x844 touch | 120 s timeout | 0 |

Evidence: all 42 failed in CI runs baseline, 51201121967, 51240248673 and 51288738467 (Opus, from ck4run files). On the Mac at the stale-spec commit, all 42 fail with H1 only; Mac base measured for 30 of 42 (12 NOT MEASURED).

Class: open findings, possible product defects, cause not established. Not ruled stale specs; not covered by D1.

Terms:
1. One-time. Sets no precedent and does not add to the 90 IDs. This list is remove-only.
2. Any other error, N, ID or commit stops landings.
3. The next full run must confirm all 42 with exactly these errors, or a pass. A missing or different cell stops landings. A cell that passes is removed.
4. Not a main pass: these 42 block any release candidate.
5. Expires 1/15/2027. Any cell still red then counts as a failure.
6. Fix owner: Todd Willis.
