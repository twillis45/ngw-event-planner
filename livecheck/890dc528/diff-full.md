# Standard set on v2026.12.02.12 / 890dc528: diff against earlier builds

The run went from 3:20 to about 5:00 PM EST, Dec 2, against live stamp 890dc528 (19:13 UTC), which stayed live for the whole run. It was signed out, with made-up plans, and every non-GET request was aborted. Each of the 51 standard logs was compared, after normalising, with the latest earlier log of the same name: from .11 (61157f4e) where one exists, otherwise from .9 (b34107b1).

**Regressions: none.** 48 of the 51 logs are identical.

| Log | Lines | What changed | Verdict |
|---|---|---|---|
| `_risks403` | 32 | Risk count on the test plan is 9 → 11, in both the parts kit ("11 open") and the old panel ("11 to know about"). The two panels still agree. Tiers, the docked lead card and the single lit action are unchanged. | Expected: #445 "Common problems read the same in every plan" adds the shared rows. |
| `_send401` | 18 | The Design path was 52/60 on .9 and is now 60/60. All 8 `design` cases that used to time out now open "Design this page". | Fixed since .9. There is no .11 log, so I can't say whether .10, .11 or .12 fixed it. |
| `_wn` | 4 | Version line .10 → .12. The top entry is now the .12 headline, and there are 55 entries, up from 47. | Expected. BAD only reflects the probe's old default headline. |

FAIL or BAD lines in the other logs (`_esc`, `_header`, `_reach`, `_run`, `_signedout`, `_v2kit`) are word for word the same as before, so they are long-standing probe flags, not new faults.
