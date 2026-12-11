## 12/10/2026 — neu-calls-ck: Calls (CL) and Your checklist (CK) in the depth look

Branch `neu-calls-ck`. Behind `?neu=1` only; the non-neu pages are unchanged.

- **Calls** (`NeuCalls.jsx`, from `CallsPartPage.jsx`): the call in front of you is a card with its answers as keys, our pick lit (the radio list is gone under the flag); the calls are a row of keys (the lit one is in front, a decided one is pressed with a green light, an overdue one wears the amber light). Tapping an open call's key brings it forward; tapping a decided one reopens it where it already reopened. "Was due N days ago. · costly to change" reads from the row's own `status` / `daysOut` / `reversibility`. "7 open" / "None open"; "Every call is made." when nothing is open and the engine has no lead.
- **Checklist** (`NeuChecklist.jsx`, from `ChecklistPartPage.jsx`): the phases are keys with their light (green done, amber late, blue now, a ring for the rest) and the path's own "N late · M more"; the open phase's steps stand under it as rows with a light each (late steps carry `data-late`, the one up next is raised). `checklistModel` now gives each row a `late` flag by the same rule that gave the phase its `late`.
- Fix: `.neu-light.is-now` had a lens and socket but no colour; set to `--neu-status-now` (neu-calls-ck.css), so the blue light reads blue everywhere.
- CSS: `hostv2/src/neu-calls-ck.css` (imported in neu.css). Test: `hostv2/test/callsAndChecklistAreKeysAndLights.test.mjs` (node --test).

Left out (no data in the app): "Give a step to someone" sheet on this page (it lives on the step), CK5 "..." key sheet (the page's own more-sheet stays), short call names for the chips (the row label, ellipsised), the not-drafted card text (CK6) beyond the headline and bottom key.

Trap: the sample's engine leads with `food_style` ("How is the food handled?") while the board lists it as settled (a caterer is contracted); the page shows both, as the old page did.
