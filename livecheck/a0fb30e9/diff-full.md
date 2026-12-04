# Old-path standard set, v2026.12.04.2 → .4 (a0fb30e9 → a8b0d702 → f437f2cf) vs aa7f9e28 (v2026.12.03.9)

This is the first run after the #417 default flip. Following the parent's option (a), every hostv2 page a script opened got &shell=old&parts=old through livecheck/oldpath-shim.cjs; the RSVP page was left alone, and a URL that already carried a flag kept it. The run was read-only, signed out, on hostv2 and hostv4, covering all 51 steps through to ALLDONE. The live build changed twice during the run (#462 changed tests only; #463 changed only What's New), so the app code was the same throughout apart from What's New.

## Regressions
None.

## Changes
| Log | Change | Why |
|---|---|---|
| _wn | .9 with 82 entries became .4 with 83 entries (85 on .2) | #417, #461, #463 |
| _parts (1194, Calls page, ?parts=new and ?parts=new&shell=new) | The lit action in the pane bar is wider and starts further left: actW 145 → 350 (old shell) and 145 → 326 (new shell); actL 430 → 225 and 466 → 285. The rest of the layout (fold, guide, pane, rows) is the same. | #417's "a long action leaves the page's ⋯" (aLongActionLeavesTheMore.spec): the action takes its own row so ⋯ keeps its own tap. By design. |

## Same
48 logs are identical after norm(), with the old-path flags stripped. That includes v2kit and replies, inv4, risks403 and send401.

## The new default
The default is covered separately:
- snap417: the default equals the old ?shell=new&parts=new.
- c417: 7-point checklist.
- flows-new: 10 flows, diffed against livecheck/baseline-new-v2026.12.04.2. No change on a8b0d702 or f437f2cf.
