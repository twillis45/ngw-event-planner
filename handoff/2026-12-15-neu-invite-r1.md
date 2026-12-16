## December 15, 2026: invite round 1 (branch `neu-invite-r1`, builder and auditor; scoring is a separate agent)

**What this is:** the owner's 12/15 19:07 request, for the INVITE flow only: workflows and edge cases, "never can see or input the guests at the point a change needs to be made". The other builder (`neu-guests-r1`) owns host Guests, the shared guest panel and the default-meal function; nothing of theirs was edited.

**Read first:** `docs/audits/2026-12-15_INVITE_R1.md` (audit table, THE KEY TABLE, ranked findings, what was built, needs from guests).

**Built (each its own commit, red then green, pushed ff-only to `origin/neu-invite-r1`):**
- I1 the host's "Replies by" day reaches a real guest's invite (`rsvpDeadline` was never in the public whitelist). pytest, red-proofed.
- I2 a refused reply (422, 404, 410) is said, not held as "we'll retry when the connection returns". Jest, red-proofed.
- The two known-red groups were stale specs, not build defects (the 8 `theHostChoosesTheInvite` cells: the occasion table's Thanksgiving line; `theGuestsKitStaysInHostv2:49`: a town alone is a place).
- I7 the guest form preselects Standard and sends it untouched, through the guests builder's `guestMeal.js` (owner ruling 12/15 19:07 supersedes F-18; the F-18 spec was replaced with three 12/15 tests, red then green).
- I9 Your invite says who it goes to, by channel (one function, `routeLine`, now in `src/lib/inviteBatch.js`, shared with the Next step card).

**Open, not built:** I3 (deadline passed: soft or hard, owner), I4 (street address typed in place), I5 (nothing offers to tell guests the day moved), I6 (guests in view and editable at Send: the panel landed on `origin/neu-guests-r1` for Seats and Food, unmounted from the invite), I8 (household of 6, kids' meals), G2 (22px "Email me" row).

**Neighbor regression:** 417 passed, 47 skipped, 0 failed, so nothing new against known-red.

**Not verified:** the signed-in Send and Nudge sheets were read, not driven (no signed-in harness in the audit script); 300 guests, long names and unicode in the Send sheet; contrast and VoiceOver on the guest page; the Seats and Food nudge entry points.

**Machine notes:** pwslot slots 1 and 2 were held by other agents for most of the run, and slot 0 collides with an old server on 5233, so runs queued for minutes. The scratchpad is shared: another agent overwrote a `runpw.sh` I had put there, so this branch's runner is `invr1-run.sh`.
