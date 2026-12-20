## Guests round 1, branch `neu-guests-r1` (12/15/2026)

Audit first, builds after. Full record: `docs/audits/2026-12-15_GUESTS_R1.md`. Builder record, not scored.

- Phase 1 audit: the key table (no surface lets the host add or edit a guest in place), a 13-workflow table, ranked findings F1-F8.
- Phase 2 builds are listed in the audit doc as they land (default Standard meal, the shared in-place guest panel, small fixes).
- Invite findings for the other builder are in the doc under "for invite".

## Resume point (12/16, frozen mid-run)

DONE (code on this branch; merged origin/neu-preview and origin/neu-next-through, shared hook/css/helpers taken from next-through):
- "+" and "..." fix (sheetsEl), default meal Standard (one reader), emoji initials, F1 roster under a waiting question, shared find query (NeuGuests now reads the kit's `find`, so next/previous walk the filtered list).
- Browser results on the merged build, this session: guestsNextThrough 3 of 3 green (swipe, walk to last, filtered list), theRosterStaysUnderAQuestion 4 of 4 green. The adoption stays; no revert needed.
- Before the merge, the 19.8 min neighbor run: 326 passed, 9 failed. Failures were guestsNextThrough (now fixed), theGuestsKitStaysInHostv2:49 (known red), theBoardPackageFollowUps:128 test 3 (not edited by me, NOT compared to baseline), and the panel specs.

NOT RUN / NOT GREEN (do not claim neighbor-clean):
- theGuestPanelIsInPlace (Seats x4, Food x2): RED. Cause found: the part pages (Seats, Food) draw as their own dialog layer; the panel's rows were hit-tested under them even at z-index 2000. The last edit (uncommitted before this freeze, now committed) portals the panel to document.body inside a data-neu wrapper; it has NOT been run. If the panel still sits under, or loses theme tokens, check where the part dialog mounts.
- Neighbor regression after the merge (everyAskHasADoor, draggingANameToATable, planListsMatch, everyStatusDotIsADome, theBoardPackageFollowUps x2, theIPadReviewTellsTheTruth, guest/food/seat specs) was NOT re-run on the merged build.
- Red-proof of the roster (F1), shared find and panel specs not done. Composites (BOARD) and the INDEX row update not done. F4 recorded as owner decision (b) only in the audit, not built.
- Local note: node_modules were rebuilt with npm ci in hostv2 (arm64). The old symlink target was deleted by disk cleanup.
