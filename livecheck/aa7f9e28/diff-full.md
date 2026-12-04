# aa7f9e28 (v2026.12.03.9) vs a1c4f66b (v2026.12.03.8): standard diff

Full run: read-only, signed out, hostv2 and hostv4, all 51 steps, from 11:40 PM to ALLDONE with no timeouts. Baselines: a1c4f66b, except inv4 (a1c4f66b/rerun5) and v2kit/replies (a1c4f66b/fix).

## Regressions
None.

## Expected changes
- _wn: .8 with 80 entries became .9 with 82 entries. The new first entries are "Your guests see who reads their questions" (3 bullets) and "Pescatarian guests get a fish main when they're the only ones".

## Same
49 logs identical after norm(). This includes v2kit and replies with the fallbacks dropped, and inv4 at 1440, which timed out in the .8 full run.
