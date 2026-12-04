# a1c4f66b (v2026.12.03.8) vs 3f8bc7b5 (v2026.12.03.5): standard diff

This is the first complete full run since 3f8bc7b5. Builds .6 and .7 each went live before their run finished. The run was read-only and signed out, covering hostv2 and hostv4, all 51 steps. It started at 8:28 PM EST and finished at ALLDONE. The baselines for risks403, sc-hostv4 and send401 are 3f8bc7b5/rerun, and for v2kit and replies they are 3f8bc7b5/fix.

## Regressions
None.

## Expected changes
| Log | Change | Why |
|---|---|---|
| _e2e, _e2e4 | The nudge sheet title changed from "Nudge the 2 who haven't replied" to "Nudge the 2 you can reach" (390 and 1194, both hosts). | It now matches the button (#458). |
| _wn | .5 with 73 entries became .8 with 80 entries. | #457, #458 and #459 |
| _calics | The day rules all moved one day later (1213 to 1214, and so on). | The run crossed midnight, and the steps are counted from today. |
| _old-hostv4 | There is no "✓ Your invite Sent to 9" press line. | It has been the same since .6, so it isn't a .8 change. |
| _v2kit | Only the DONE marker is missing (a log-format difference). | none |

## Timeout in the full run, clean when rerun alone
- _inv4, 1440: page.goto timed out. Rerun alone (rerun5/_inv4.log), 12/12 passed at 390 and 1440, with 0 errors and nothing sent.

## Same
43 logs are identical after norm().

## Script fallbacks dropped (parent-approved once the diff was clean)
- v2kit-f3b6.cjs: the patterns `/^(Open|Review) your invite/` are now `/^Open your invite/` (3 places). The openInvite() row fallback for a step that is already done stays, because that is current behaviour.
- replies-3d03.cjs: shareOk now matches only "Sign in to send it." The "Sign in and it saves" pattern is removed.
- I re-verified both on live .8 (fix/): v2kit had 53 ok and 0 FAIL at all 6 sizes, and replies passed 9/9.
