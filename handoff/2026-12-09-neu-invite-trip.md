## 2026-12-09 · neu-invite-trip · The invite carries the trip

- Owner 11:11 PM: "Missing invite with destination info. Look in code for previous build." The RSVP page has carried the Trip Brief (Stay, Fly into) since e142adda9 and the airfare window since 102eb734f, but the invite words that go out (doItForMe.draftInvite, every voice) carried none of it.
- `tripLines(event)`: for a destination event only, "Staying at …" once the stay is held (lodgingIsHeld), "Fly into …" from airportOptions, and when to book flights from AIR_BOOKING (cited). Added to the as-written draft and every voice's facts.
- Test: `src/lib/__tests__/theInviteCarriesTheTrip.test.js`.
