# 80f05575 (v2026.12.02.1) wide set (1440 / 1920 plus the wide probes) vs e6dc1165

Finished about 4:30 AM EST on Dec 2. Signed out, with made-up plans only.

**Regressions: none.**

**Probe fixes confirmed (these were not app changes):**
- **riskfold:** under `?shell=new&parts=new` at 390, 1194, 1440 and 1920 it now reads the Risks part page. It sees 6 open rows, the tiers with one lit "now", and the folds "Keep an eye on it" and "Minor", each 44px tall. These were BAD on e6dc1165 because the probe missed the part page.
- **toast:** under `?shell=new&parts=new` the checklist confirms with its saved line, "15 steps drafted, …", which the probe now records as `kind: saved-line`, at every width. The default toast is unchanged.

**No change:** every other wide log is the same once timings and hashes are stripped out.
