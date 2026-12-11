## 2026-12-11 · neu-light-surface — light surfaces, dock and lit key to the canvas (Light-NV1, Light-YP1)

- Rims are tokens: `neuTokens.json` `rim.{dark,light}` → `--neu-c-rim-raise` / `--neu-c-rim-carve` (theme.js). Light gets the canvas's two-edge rim (shade line bottom-right, white top-left); dark output unchanged.
- The dock: `.shell-tabs` in neu mode is a floating raised capsule (72px, r26, 20px in from the edges); the current tab is a small pressed well around its icon and an ink label at 600, not the accent.
- The lit key's face: `--neu-c-key-face` (145deg keyTop→keyBottom) on every lit key (shell CTA, hold, big CTA, calm go, picked option, handoff go, guests primary).
- Checked by screenshot in light and dark against `cv-NV1`. Still open vs canvas: the small "Event · date" header, done tiles pressed in instead of dots.
