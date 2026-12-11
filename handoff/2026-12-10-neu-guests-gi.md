## 2026-12-10 · neu-guests-gi · Guests part page in the depth look (canvas GI, GA)

**Branch** `neu-guests-gi`. Behind `?neu=1` only; the page without the flag renders exactly as before.

**What shipped**
- `hostv2/src/NeuGuests.jsx` (new): step lights over a counts header; the five questions as one sentence of keys (GI1; answered keys carved, the one left raised and lit, a tap on any key reopens its question); the count as two number keys and a typeable carved number; the reply-by as the suggestion card + "Another date"; the room of tokens (GI2/GI3), households as trays when two or more share a `group`, an empty ring per open seat; replies as tokens (GI7: raised coming, sunken no reply, outline can't make it, amber light maybe); one carved add field (a pasted list works).
- `src/guestsKit/GuestsPage.jsx`: `NeuBody` (from `host.neuGuests`, phone only) replaces the old body blocks; the bottom key, sheets, same-person / replied-as asks, turnout line, seating and photos rows are the old ones. `GuestDetail` has a `neu` branch (GA1): reply as three keys, rows that open in place (meal and needs, their +1, children), phone and email side by side, group, name, quiet acts.
- `hostv2/src/GuestsKitV2.jsx`: hands `neuGuests` to the kit host. `hostv2/src/neu-guests.css` (imported from `neu.css`).
- Test: `hostv2/test/neuGuests.test.js` (node:test).

**Not touched** the invite, sending, hold-to-send, nudge sheet (NeuInviteDesign, NeuInviteStep, InviteV2, SendSheet, NudgeSheet) or shopping.

**Left out, no data or owned elsewhere**: GI4 next-step card and GI5/GI7 hold-to-nudge ring (sending); GI8 refilling rings (needs a nudge time per guest as a ring, not read here); GI9 hourly replies / lock-screen; GI10/GI11 lock-the-count two number keys (LockSheet is the old sheet); Tokens | Households toggle and GI3b households-by-last-name cards (the app has no auto households, only the guest's own `group`); the "Who's coming?" page title (the shell's title is "Guests"); GA7/GA9 same-person and import keep their old rows.
**Trap** the sample plan's guests have department groups, so trays show those names.
