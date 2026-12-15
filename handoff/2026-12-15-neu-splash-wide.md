## 12/15/2026: The splash on wide screens (branch `neu-splash-wide`, from origin/neu-preview)

Owner: "also adjust the splash screen for wide screens and desktops." Measured first: from 700 wide the wordmark sat 16px from the frame's left edge while the caps, tagline and glow were on other axes, and type stopped at 100px in a 1280 frame. Fix: `.sp-group` (display:contents on the phone, one centered column from 700), `--t-splash-mark` / `--t-splash-mark-2` in the `:root` type scale, caps `--t-label`, tagline `--t-title`. The tagline now lives in `BRAND.tagline` (`src/lib/brand.js`); `hostv2/test/theSplashTaglineHasOneSource.test.mjs` holds the manifest to it.

- Spec: `hostv2/e2e/theSplashFitsWideScreens.spec.mjs` (33 cells). Red 15 failed / 18 passed before; green 33 after. Registered in SELF_PINNED.
- Phone 390x844 splash and welcome, three looks: byte-identical before and after.
- No desktop board exists (canvas has only phone WL1); the wide design is from the phone's grammar. Owner call, and whether the welcome should go two-pane at wide sizes.
- Full record: `docs/audits/2026-12-15_SPLASH_WIDE.md`.
- Trap: `hostv2/src/lib`-style `brand.js` is ES syntax in a package with no "type": Playwright cannot import it, so the spec reads its fields from the source text.
- Trap: `pwslot` slot 0 collides with a stray server on 5233 when slots 1 and 2 are busy; retry.
