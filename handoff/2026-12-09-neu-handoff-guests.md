## 2026-12-09 · neu-handoff-guests · Guests hand over (canvas HO2, ?neu=1)

- Owner's list item 1 of 7 ("the four remaining hand-offs"); Guests first, then Hiring, Space, Seats.
- `partDone.guestsDoneCopy`: "That's the count.", "Locked at N. Food and seats plan for N now.", the first two who said yes by first name, "and N more said yes", the plan's next step (queue[0]).
- Shown only when the count is locked (`guestPathState().locked`, which is only true when she locked it), on the Guests page, behind ?neu=1. Passed in from HostShellV2 → GuestsKitV2 → GuestsPage `handoff` prop (shared page renders nothing without it). `DoneCard` is now exported from PartsKitV2.
- Test: `hostv2/test/guestsHandOver.test.mjs`.
