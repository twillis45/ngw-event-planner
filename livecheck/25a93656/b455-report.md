# #455 live check — 25a93656 (v2026.12.03.4)

Live on hostv2 (stamp 12:21:19Z) and hostv4 (12:21:36Z); seen 7:24 AM EST. Checked 7:25–7:27 AM EST at 390 and 1194, hostv2, `livecheck/batch-455.cjs`.

**Read-only.** A fake session (made-up user, dana.lane@example.com) sits in localStorage. Every request to the account host is answered or aborted inside the browser and never continued, so nothing reached the real account. The guarded PATCH is "refused" by the mock (200 []), and the mock account copy differs from this device's. The fake token was kept off the API host too. Every other non-GET was aborted; share, clipboard and window.open were stubbed.

| # | Item | Result |
|---|---|---|
| 1 | Title, no Retry | PASS. "This plan was changed on another device"; the old "Changed somewhere else" is gone; 0 "Retry now" buttons (a queued write for another plan is seeded, which used to light it); no "couldn't reach your account". |
| 2 | Choice lines before the tap | PASS. "Pick which version to keep. You can undo it right after." / "Keep this version: Replaces the other device's changes with what's here." [Keep this] / "Use the other device's version: What you changed here is set aside." [Use that]. |
| 3 | What's different | PASS. "What's different: the checklist." At that point this device already held the account's date and guest name, and its checklist had 16 tasks against 1 in the account copy, so the checklist is the part that really differed. The PR's own e2e asserts only the line's shape. |
| 4 | Refused-choice reasons | PASS, all four, both widths. Changed again: "It changed again on the other device, so nothing was replaced. Choose again." Signed out (session removed before the tap): "Sign in to choose. Your plan comes with you. Nothing was changed." Gone (row missing): "The other copy is no longer in your account, so there's nothing to replace. Nothing was changed." Network (PATCH aborted): "Couldn't save your choice. Check your connection, then choose again. Nothing was changed." |
| 5 | What's New | PASS. "Version 2026.12.03.4 (25a9365)"; first entry "A changed plan tells you what's different", 7:21 AM EST; 72 entries (was 71). The log's BAD flag is the standing header flag from earlier builds. |

No page errors and no overflow in any run. Before (dry run on 8eb2680c): old title, Retry now present, no choice block.

The first run's signed-out mock (studio_members []) still reached the conflict path because the studio id is cached, so the script now removes the session from storage before the tap. That was a script fix, not an app change.
