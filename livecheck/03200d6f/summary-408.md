# #408 live check: 03200d6f (docked part card has one action, Escape goes inward, behind `?parts=new`)

Went live at 3:29 AM EST on Dec 2 and was checked by 3:45 AM EST. The check ran signed out, using the bundled made-up sample plan (`test-day-before-vendors`). Every non-GET request was aborted, and share, clipboard and window.open were stubbed. The probe is `livecheck/docked-408.cjs`.

**Result: 36/36.** That covers People you're hiring, Calls to make and Your checklist at 390, 1194, 1440 and 1920, each with `?parts=new`, with `?shell=new&parts=new`, and with no flag. There were no page errors and no requests went out.

| | Before (80f05575, 1440 `?parts=new`) | Now (03200d6f) |
|---|---|---|
| Your checklist with a step docked | "Check it off" shows **twice**: in the page's bar and in the card | It shows **once**, in the card only. When the card is closed, the page's own "Check it off" comes back |
| First Escape | Closes the card **and** the page | Closes the card only. The page stays, without the card beside it, and the card does not reopen by itself. History is unchanged |
| Second Escape | n/a | Closes the page |
| Tapping a row after closing the lead card | n/a | Docks that card again, and Escape closes it back to the page (People you're hiring) |
| 390 | Nothing docks. One Escape closes the page | Same |
| No flag | Old sheets | Same, unchanged |

Notes:
- People you're hiring and Calls to make keep their page action while a card is docked ("Get Fired Up BBQ’s insurance", "Go with family-style"). Each label is still seen only once. This matches the PR: only a docked *step* card takes over the action.
- The 1194 rail and shell-side layouts dock the card too, and they behave the same as 1440.
- Before screenshots: `80f05575/docked408-before/`. After screenshots: `03200d6f/docked408/`.
