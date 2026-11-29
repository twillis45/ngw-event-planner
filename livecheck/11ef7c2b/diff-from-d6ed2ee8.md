# Live 11ef7c2b (#349 + #352, calendar), finishing on 24d7ffa9 (+ #359 reply times), compared with d6ed2ee8

- **11ef7c2b** went live at 8:55 AM EST and **24d7ffa9** at 9:45 AM EST, Nov 29.
- The pass started on 11ef7c2b. Everything from sc-hostv4 onward ran on 24d7ffa9: pane, workflow, rulings, What's new, old sheet, leave-kit, perguest, friends, Calendar and e2e.
- Read-only and signed out; every write aborted.

## Regressions
None.

## Expected changes
- **What's new:** the version line moved on; the first entry is still "A new Guests screen".
- **Calendar (new checks this build), hostv2 at 390 and 1194, dark and light:**
  - press-everything reported 0 errors and no floor problems;
  - the workflow is a condensed view, 0 questions.
- **hostv4 has no Calendar plan row on live either.** So the "no plan row matches" seen in the #358 and #353 pre-merge checks isn't new.
- **#359 on live (24d7ffa9), all identical to d6ed2ee8:** perguest 12/12, friends 4/4, leave-kit 5/5, e2e.

## No change
Every other probe is identical to d6ed2ee8, including run.cjs (guests=old), with 0 failing steps. sheets-esc still has the same 13 known BAD lines.
