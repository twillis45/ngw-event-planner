## 2026-12-09 · neu-stage-dark · The carbon stage is dark in both themes (?neu=1)

- Owner screenshot 10:25 PM (light theme, the creation reveal): light-plate keys with white halos on the fixed dark stage; the lit key's words vanished.
- theme.js always sets the dark canvas as `--neu-d-*`; neu.css points `.reveal-stage` and `.content.welcome`'s `--neu-c-*` at them and re-reads the canvas block there, so keys, words and shadows on the stage are the dark plate's in both themes.
- Built on #590. Test: `hostv2/test/theCarbonStageIsDarkInBothThemes.test.mjs`.
