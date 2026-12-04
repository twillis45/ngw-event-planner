# v2026.12.04.11 (f9bf1c37: #472 invite looks deck) live check, 12/4/2026 EST

Live on hostv2 at 5:38 PM EST (build 5:35 PM EST); tag v2026.12.04.11 points at f9bf1c37. hostv4 is retired (owner, 12/4) and no longer checked. Read-only, 0 sends.

## Regressions
None.

## #472 checklist (b472.cjs, dark, E2E_TEST_ December Thanksgiving): PASS, 11/11 at 390 and 1194
- Design opens on the deck: the card shows the guest page, "Match my event", "Match my event is on your invite. Anyone who has your link sees a change the next time they open it." Nothing is lit and Previous is off.
- › shows Cloud & Clay on the card (frame data-pal cloud-clay) while inviteStyle stays auto. One lit "Use Cloud & Clay" (52 px at 390, 44 px at 1194). Use saves cloud-clay, then "Your invite page is saved — your link shows it now. Undo".
- 390, real touch swipe: left goes to Cloud & Clay, a short drag springs back, right returns to Match my event. Nothing saved, no sideways scroll.
- 1194, keyboard: → → reaches Forest & Oxblood, ← returns to Cloud & Clay, and Enter saves cloud-clay.
- "See them all": dialog "All looks", 3 columns, 12 tiles, "Sage & Mauve, on your invite" marked, nothing lit. Tapping Teal & Burnt Orange closes it and the deck moves there with "Use Teal & Burnt Orange", while saved stays sage-mauve.
- Menus under the card: "Layout: Classic ⌄" with Classic ✓ / At a glance; picking At a glance saves "glance" and the card shows it. "Colors: As designed ⌄".
- 0 console or page errors, 0 sends.

## What's New at 390 and 1194
"Version 2026.12.04.11 (f9bf1c3)"; top "Try a look on your invite before you use it" (5:35 PM EST); 90 entries. No expected title was given; the log says BAD only because it ran without WANT_HEAD.

## New-shell flows at 390, 1194 and 1440 vs the .9 baseline
NO CHANGE: 30 of 30 the same. The invite flow stops on Your invite, one level above Design, so the deck is covered by b472, not the flows. 0 errors, no sideways scroll.

## Nit carried from .7
At 390 the preview frame still shows a dark strip about 15 px tall above the cream card (b472/tried-390.jpg).
