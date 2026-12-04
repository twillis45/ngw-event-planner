# v2026.12.04.7 (9b7a3900: #469 + #473 backend pin) live check, 12/4/2026 EST

Live on hostv2 and hostv4 at 2:15 PM EST (build 2:12 PM EST); tag v2026.12.04.7 points at 9b7a3900. Read-only: every non-GET request aborted, no sends.

## Regressions
None.

## #469 checklist (b469.cjs): PASS, 11/11
- Your invite starts on the guest-page preview: frame at y 102 (390) / 117 (1440), 240 px tall; rows message, rules, design below it.
- Each row opens its own page (Message / Rules / Design this page), with no sheet; Back returns to Your invite. Passes at 390 and 1440.
- Suggested start time: "Not confirmed"; "We suggested 6:00 PM. Guests won't see an hour until you say it's right."; Send off with "1 thing above before it can go out."; the only lit button is "That's right". One tap → startTimeSource host, "Time confirmed: 6:00 PM. Undo". (Local storage only.)
- "Austin TX 78701" typed into the place row → venueZip 78701, venueState TX, venueCity Austin.
- 0 console or page errors.

## What's New (whatsnew-338): ok at 390 and 1194
"Version 2026.12.04.7 (9b7a390)". The top entry is "Your invite opens on the page guests see" (Dec 4, 2:11 PM EST); 86 entries.

## New-shell flows at 390, 1194 and 1440 vs the .5 baseline
27 of 30 are the same. invite@390/1194/1440 differ, by design: the old message-tone chips (Tighter / Warmer / Playful / Formal), the inline Rules group, and the "Design this page" door are gone; the rows "Message As written", "Rules …", "Design …" and "Change how it looks" are added. 0 errors and no sideways scroll at any size. New baseline: baseline-new-v2026.12.04.7.

## Nit (not a fail)
At 390, the preview frame shows a dark strip about 15 px tall above the cream card (invite-390.jpg).
