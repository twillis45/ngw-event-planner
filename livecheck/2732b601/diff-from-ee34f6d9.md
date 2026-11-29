# 2732b601 vs ee34f6d9 (#339 Escape/Back closes the kit's sheet first; #332 Your invite), live 18:56 EST 2026-11-28

## Regressions
None. run.cjs: 0 failing steps. Unchanged vs ee34f6d9: batch, guests-e, guests-kit, guest-sheet, header, hostv4,
list2, reach, replies, swipe, list-tags (both apps), import-flow, kit-keys.

## Expected changes
- **#339 verified (hostv2).** sheets-esc failing rows 40 → 22: hostv2 16 → 0 real (the 2 left are the probe's guest-at-1194
  limit; a guest opens in the side panel there). import-esc: Escape on Import now leaves the kit on Guests.
  press-everything section check: Escape and Back keep Guests open on every sheet.
  hostv4 unchanged at 20 (Escape does nothing, Back leaves Guests); #339 is hostv2 only, as predicted pre-merge.
- **#332 verified, both apps.** invite-332: late guests named + "Invite 2 new guests", What went out (read only, Rosa
  "Replied yes", Marcus "Text, by you"), older gift "A donation" kept with its detail, Edit the words (Save off without
  the reply-link marker, edit kept), Copy signed out offers sign-in, page floors — 6/6 at 390/834/1194/1440 (hostv2) and
  390/1440 (hostv4). kit-floors: invite page 19 → 21 controls, floors still clean.
- v2kit: renamed steps (no-flag-default / guests-old-flag, prep for #338); default door still "old" at every size.

## Notes
- hostv4 Copy sheet says "Sign in in the current app" (double "in"). Wording only.
- hostv4 shows the late-guests line as a bar pinned to the bottom, outside the invite view (probe now looks page-wide).
- Signed-out More menu no longer lists an "Undo" from the earlier saved line; watch, not a finding.
- Signed-in real delivery on this build: see signedin/notes.md (6 findings).
