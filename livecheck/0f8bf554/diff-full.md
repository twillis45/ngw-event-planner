# .15 (0f8bf554) standard set: diff vs .14 / .12

Run finished 2026-12-03 (EST). 51 logs; compared with norm() against the latest prior log (16993c45, else 890dc528).

## Regressions
None.

## Differences (all expected)
| Log | Change | Why |
|---|---|---|
| _l2 | 390-dark now passes 10/10 checks | .14 failure was a goto timeout from the container restart, not the app |
| _wn | Version line .14 → .15; first entry "The Invite page's colors sit by its preview too" (9:07 PM EST); 57 → 58 entries | the .15 release note. The BAD flag is the same as on .14 (unchanged check status) |
| _calics | Reminder dates shifted one day later (1212→1213 … 0101→0102); counts, 9:00 AM alarms, max 2 per day all unchanged | the run crossed midnight, and the sample plan's dates are relative to today |

## No change
48 other logs match .14 (or .12 for the ones .14 didn't finish): hostv2/hostv4 work flows, shortcuts, rulings, panes, locks, couples, invites, keys, swipe, signed-out, send401, risks403, parts, e2e, e2e4, calendar flows.
