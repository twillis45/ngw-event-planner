# #358 re-check (9b996036): Back fix — PASS

- **calback-358, hostv2 at 390 and 1194:** with "Add a date" open over Calendar, Back closes only "Add a date" and stays in Calendar (2 sheets → 1).
- **section:Calendar hostv2:** Back on "+ Add a date" closes the sheet and the section stays. Escape does the same. Pressing every control reported no errors.
- **Unchanged since 77bf5612:** hostv4 still has no Calendar plan row, the same as live.
- **Probe gap:** the "step" case in calback can't find a step-row selector, so Back from a step sheet isn't covered here. The PR's own spec covers it.
