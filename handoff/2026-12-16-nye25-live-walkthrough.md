## 2026-12-16 - New Year's Eve party for 25, driven live on iPad (review pass, no code changed)

**What moved.** A full host walkthrough, creation to After, on the deployed preview (events.noguessworksystems.com, signed in) in the iPad Pro 13-inch (M5) simulator. Plan: New Year's Eve Party, 25 guests, Dec 31, 6:00 PM, a restaurant private room. Nothing in `src/` or `hostv2/` changed; the output is a findings log.

- **Log.** `hostv2/review-artifacts/walkthrough-nye25/ISSUES.md` (gitignored review artifact). iPhone #1-#53, iPad #54-#102, reskin parity #91-#95, all-green passes #103-#131, live passes #132-#178. Screenshots in `ipad/` numbered to 382.
- **Real round trips verified.** Invite email delivered to the demo alias and the guest RSVP worked; one vendor-confirm link worked. A vendor-confirm email to the owner's address was sent; its arrival was NOT verified.
- **End state: 4 of 12 sections done** (Date, Hiring, Seats, Make it yours). Held by real-world gates, not defects: Venue 3/4 (no way to mark a restaurant room booked, #154), Guests 3/5 (the count opens after Dec 24, #155), Food 3/4 (Bought needs real purchases), Money (last step needs a logged payment, #170), Checklist 3/20 (dated real tasks), Risks 13 open ("I've covered this" has no evidence behind it, so none tapped).
- **Never done, by rule.** No payments (including the $39 pass), no credentials or accounts, no sends beyond the demo alias, no deletions, no faked purchases or payments.

**Findings worth a fix first.**
1. #172 - "Plan for this" on the drink-and-drive safety risk dead-ends on a "nobody's coordinating travel" page with no action.
2. #153 - a vendor confirming does not move that vendor's status.
3. #166 - "Deposit paid" is a one-tap false record.
4. #175 - Space & helpers says "All covered" but its tile dot stays gray.
5. #176 - Make it yours full form shows "Who is it for?" empty after saving it; the first hashtag suggestion uses the host's first name.
6. #159-#163 - Money: what-if picks apply nothing; a vendor price re-opened the over-budget gate; "Skip" beside the low-end choice wipes the whole line.

**Traps.**
- Simulator tap mapping on the iPad in landscape: tool x = 952 - 0.976*Y, tool y = 0.976*X from the displayed screenshot. The frame can also arrive rotated; re-screenshot before tapping if the tool says the user touched the device.
- A section's tile turns green only when every step is done, so a "done" panel can sit under a gray tile.
- Leftover scratch: `privacy-note/hostv2/e2e/zz-walk.spec.mjs` in the scratchpad worktree is an untracked probe spec. Delete it before any commit there.

**Next.** Triage the six findings above; the dead-end (#172) and the false "Deposit paid" record (#166) are the host-visible ones. Re-run the walkthrough after Dec 24 to see The count, Replies and After populate.
