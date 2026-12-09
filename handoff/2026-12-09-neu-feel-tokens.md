## 2026-12-09 · neu-feel-tokens

The depth look's token file now records the feel, not just the look (owner 12/9 10:31: "as we add the haptics and the
animation and sound … keep track of those"). `hostv2/src/neuTokens.json` gains `glyph` (stroke weights, sizes),
`motion` (durations, easing, the moment each glyph moves), `haptic` (Android vibrate patterns per moment) and `sound`
(what plays, when; on by default, the Sound setting turns it off). Data only: nothing reads these keys yet, so runtime is
unchanged. The canvas's FL2 "Standards" board is generated from the same file. Next: a small feel module that reads
these keys under `?neu=1`.
