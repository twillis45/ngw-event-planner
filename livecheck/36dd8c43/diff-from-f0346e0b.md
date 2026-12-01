# Live 36dd8c43 / 95c7da3a vs f0346e0b — main set at 390/1194 (Dec 1, EST)

Covers #406 (f5e0c8ea), #404 (36dd8c43) and #409 (95c7da3a). The pass started on 36dd8c43 at 3:45 PM; probes after
4:51 PM ran on 95c7da3a (#409 touches only the open-card hold). Read-only, signed out, writes aborted.
The 1440/1920 set was cut at the 2h limit after 4 Guests probes; it reruns on the .15 build (#401).

## Regressions
None.

## Expected changes
- **What's new:** newest entry "Your plans, Search and All sections look like the rest of the app" (v2026.12.01.13).
  The 2 BADs are the probe having no expected heading.
- **Parts:** Date & time at 390 under ?shell=new now opens from the Your plan tab (the probe now matches
  [data-yp-part] rows); the earlier miss was the probe's.
- **Old Guests (hostv2):** one press also caught the "An update is ready. Close the app and open it again." note: the
  app noticing #409 deploy mid-run. Correct behavior.

## No change
Every other probe in the main set at 390/1194 on both shells. Noise only: Calendar "Add a date" at 1194 passed this
time (it was the f0346e0b flake); one fewer aborted Sentry POST on the hostv4 "Your invite" press.

## Known defects carried
- Part-page vendor row opens the card off screen at 390 (95c7da3a/summary-409.md; fix on v2-sheet-frame).
- "Feeling stuck?" unreachable on the phone under ?shell=new (fix in #411).
