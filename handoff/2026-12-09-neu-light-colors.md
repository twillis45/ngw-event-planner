## 2026-12-09 · neu-light-colors — every colour of the light theme on the canvas (?neu=1)

Owner 12/9 1:37 PM: "Check all colors of light theme" (after a run of screenshots where amber words read brown).

Audit: of the neu light tokens, only warn (#AD3F00, hue 22, L .34) sat in the brown range; everything else is graphite, blue, green or red. But theme.js paints light as warm linen, and under the flag only --bg/--card/--ink/--muted/--steel/--ok/--warn/--danger/--line were re-pointed. Still linen: --bg-band, --sheet-ground, --carbon*, --field, --seg-track, --bar-track, --seg-open/now, --panel-shadow (brown), --sel-bg (cream) / --sel-line / --sel-ink, the honey/mint/blue/brick/progress tints, --badge-ink, --count-badge, --on-ok/--on-danger, --danger-text/-solid, --toast-bg/-ink (green), --scrim/--scrim-deep (brown).

- `neu.css` [data-neu]: every one of those now takes the canvas (plate, well, line, ink; a tint is a faint graphite wash, never a hue).
- `neuTokens.json`: light warn text is ink2 (#2E3238). Amber lives only in lights (warnLight #F0A12E, LEDs).
- Owner screenshot 13:37: the rename key sits level with the search key (absolute, top:0, right:56px).
- Tests: `theDepthLookHeaderReads.test.mjs`.
- Owner 1:41 PM ("yes"): with every plan part done, the strip shows one green LED and "All N done" instead of N LEDs (HoldToConfirm.jsx PlanLights; test allDoneIsOneLight.test.mjs).
