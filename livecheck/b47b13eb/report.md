# v2026.12.04.8 (b47b13eb: #470 + #475 tests only) live check, 12/4/2026 EST

Live on hostv2 and hostv4 at 3:36 PM EST (build 3:34 PM EST); tag v2026.12.04.8 points at b47b13eb. Read-only, 0 sends.

## Regressions
None.

## #470 checklist (b470.cjs, mocked account): PASS, 17/17 at 390 and 1194
1. A guest replies through her own link as "Maggie A." · (555) 010-0142: the host sees ONE row (Margaret Test), and no Maggie row; the saved list is still [Margaret Test, Blake Test].
2. The row asks: "Replied as “Maggie A.” · (555) 010-0142" with "Use these details" / "Keep yours".
3. The host phone (555) 010-0111 is kept with no tap and after "Keep yours". "Use these details" sets Maggie A. / (555) 010-0142 and still leaves 2 rows. (Local storage only.)
   - Guest side (signed out): the link prefills Margaret Test, and her reply carries guest_token (the POST is captured, then aborted).
   - Sends counted: 0 in every case. Every write was aborted.
4. What's New: "Version 2026.12.04.8 (b47b13e)"; top "A guest who replies from their invite stays one guest" (3:34 PM EST); 87 entries; ok at 390 and 1194.
5. 0 console or page errors.

The same script on .7 reproduced the bug: the host phone was overwritten with hers, and there was no ask.

## New-shell flows at 390, 1194 and 1440 vs the .7 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
