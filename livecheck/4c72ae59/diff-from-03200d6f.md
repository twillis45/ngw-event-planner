# Main set: 4c72ae59 (v2026.12.02.3, #431) compared with 03200d6f (v2026.12.02.2)

**Partial run.** 33 of 51 probes finished, through `wn`, before the background job hit its 2-hour limit at 6:20 AM EST, during `old-hostv2`. By then v2026.12.02.4 (a3c6e2a6, #428) had been live since 5:27 AM EST, so the remaining probes were not rerun on .3. The next full pass covers them.

**Result for the 33 that ran: no change.**
- What's new head is the .3 entry, as in the 03200d6f run.
- `_esc.log` BAD lines are the same pre-existing ones.
- `_old-hostv2.log` was cut off by the time limit (Node stack trace at teardown). That is the job stopping, not an app fault.
