# Wide set (1440/1920 + 390/1194 flag runs) e6dc1165 vs 0c3734ce (the last complete wide set)

All 19 probes exited 0. Same normalization as the main set.

**Regressions: none.** Two probe groups flag BAD, and both are probe misses caused by part pages that landed after 0c3734ce:

- **`riskfold` BAD 4/4 under `?shell=new&parts=new`.** The probe looks for the old sheet's folded tier groups. Under `?parts=new`, What could go wrong now opens #403's part page, where the tiers are rows and the Start to finish steps. With no flag it is still ok 4/4, with the folds intact. #403's own check (`../risks403.log`) is 44/44.
- **`toast` BAD 4/4 under `?shell=new&parts=new`.** The probe clicks Draft my checklist and looks for a `.toast`. On the checklist part page, the confirmation is the page's own saved line instead: "15 steps drafted, timed back from your date and shaped by what you’ve decided. Undo". It appears at 1440, under both shells, and at 390. Re-checked by hand in `toast-dbg/`, and the timeline gets 15 steps. With no flag the toast is unchanged, ok 4/4.

Expected changes:
- `sc-v2-flags`: Who sits where opens the seating part page, not the old sheet. That's a page, not a dialog, so there's no focus trap.
- `parts-wide`: new rows for checklist, date, seating and space at 1440/1920 in both shells, all ok.
- `type-flags`: the checklist page has one more 20/700 section head. All roles are still on scale.
- `calics` and `headline`: dates moved by one day (the plans are dated relative to today).
- `nextpanel`: at 390 the home question card is 19px taller. Nothing overlaps.
