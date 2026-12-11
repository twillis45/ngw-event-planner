## 2026-12-11 · neu-day-dial-clock — The Day dial is a clock

- Owner 12/11: "add a dial and degree"; "frosted inlay with message on top, inlay coloured by the type of step".
- `neuMode.dialClock`: each moment at its time (first→last over 330°), hour ticks on the same mapping, untimed moments between neighbours, same-time moments 6° apart. Phase = dayPhases' rule (setup / doors / the event / send-off) — the only type the plan carries; no Vendor/Guests types invented.
- `NeuDayDial`: ring turns to the moment's angle; drag settles on the nearest moment; ticks with upright hour labels outside the rim; dots shaped by phase (square / diamond / circle / bar), state colours unchanged; inlay frosted and tinted 14% by the lit phase, phase tag on top; "N of M" moved to the turn line (fixes the wrap); owner line one line (fixes the avatar collision).
- Tokens: `--neu-phase-{setup,doors,program,wrap}` in theme.js, both themes. CSS: new `neu-dial.css`.
- Tests: `theDayDialIsAClock` 5/5.
