# The splash on wide screens and desktops

Builder record, branch `neu-splash-wide`, 12/15/2026. Owner request (10:06): "also adjust the splash screen for wide screens and desktops." No detail was given, so the defects were measured first. Not scored here; a board scores it.

## What the splash is

`ngw-v2-splash-seen` gates the boot splash in `HostShellV2.jsx` (`.splash`, `.sp-*` in `styles.css`): the wordmark ("No Guesswork" / "Events" and the bead), a caps line, a two-line tagline. It has no button: a tap, a click or a key skips it, and it is a named, focusable "Skip intro" control. The screen that follows is the welcome ("Start my event" / "Explore a sample first"). Both were captured and measured.

## What was wrong (measured, first run, nothing seeded, 1440x900 = a 1280x840 frame)

| Measure | Before |
|---|---|
| Wordmark left edge | 16px from the frame edge (the phone gutter, ruled 9/26), at 1440, 1920 and 2560 alike |
| Caps and tagline | centered on the frame (x = 640 of 1280) |
| Axes in one frame | three: wordmark on the left edge, caps and tagline on the center, glow in the right half |
| Wordmark size | stops at 100px (line one) and 124px (line two) in a 1280 frame: about 49% of the frame, from the left |
| Caps / tagline | 11px / 21px on a 1280 frame |
| Glow | centered at 78% across: an empty light in the right half |
| Fit | no scroll, nothing clipped, group centered up and down (these held) |
| Welcome | centered column, "Start my event" 216x48 above the fold (held; not changed) |

Opened: `review-artifacts/splash-wide/before-*-1440x900-splash.png`, `before-neu-light-1920x1080-splash.png`, `before-default-820x1180-splash.png`. The 820x1180 iPad portrait has the same split. The phone is fine: the left edge is the owner's 9/26 ruling.

## Board and leaders

No canvas board exists for the splash or for a desktop welcome. The index (393 boards) has only WL1 "Welcome · the first screen", 390x844, which the welcome already follows. **Owner call: there is no desktop board; the wide splash below is designed from the phone's own grammar (same lockup, same tagline, same light) and the shell's measures, and needs a ruling or a board.**

Leaders, one Mobbin query (web, "desktop web app welcome screen with product preview and sign in"; Superhuman Docs, Figma, Productboard, Luma, Subframe, Base44, Voicenotes, Gentle Monster), images opened. Four structural properties:
1. One axis: a single centered focal column, or a two-pane split with the copy and action on one side and the preview on the other. None pins a block to a frame edge with the other half empty.
2. The headline is large against the surface (a third to a half of the width) and stands clear of the supporting tiers.
3. One primary action, at least 44px, in the first fold, with a quiet second way on (a "Sign up" or "Explore" link).
4. Supporting light or art attaches to the content, not to a corner.

## What changed

- `.sp-group` wraps the lockup. Below 700 wide it is `display:contents`, so the phone's absolute seats are untouched. From 700 wide (and at least 561 tall) it is one centered column: one axis.
- Type from tokens, added to the `:root` type scale in `styles.css`: `--t-splash-mark` (`clamp(96px, 12cqw, 160px)`, cqw of the splash frame, so it grows to the frame's own 1280 cap and stops) and `--t-splash-mark-2` (1.24x, the phone's 124/100 ratio). Caps is `--t-label` (15px), tagline `--t-title` (28px). The bead is em-sized to the wordmark. The light is centered behind the lockup.
- A wide but short frame (a phone held sideways, under 561 tall) keeps its tight vh seats and only moves the axis to the center.
- Single source: the tagline was typed in `HostShellV2.jsx` and again in `public/hostv2-manifest.json`. It is now `BRAND.tagline` in `src/lib/brand.js`, the splash reads it, and `hostv2/test/theSplashTaglineHasOneSource.test.mjs` holds the manifest to the same words and the splash to no copy of its own. The name and caps already read from `BRAND`.
- No new hex. No px outside the `:root` token block. (neuTokens.json's type section is only emitted under `?neu=1`; the splash also shows in the default look, so the `--t-*` scale is its home.)

## Checks

`hostv2/e2e/theSplashFitsWideScreens.spec.mjs`, 33 cells: five sizes (820x1180, 1180x820, 1440x900, 1920x1080, 2560x1440) x depth dark, depth light, default look, each as a fit/center/type/hierarchy cell and a "leads on" cell (Skip intro control, key press, welcome CTA at least 44px, above the fold, centered, a way on, no scroll), plus the phone's three cells (16px left edge, centered caps, vw sizes).

- Red, on the build before the fix: 15 failed, 18 passed. The 15 wide fit cells fail on exactly: wordmark centered sideways, Events row centered sideways, group centered sideways, and the four token sizes. Fit, measure (at least 45% of the frame, at most 1180), vertical centering, hierarchy (at least 1.6x) and every "leads on" cell already held, so those assertions are guards, not fixes.
- Green, after: 33 passed.
- Phone pixels: 390x844 splash and welcome, depth dark, depth light, default look, reduced motion, before vs after: 6 of 6 byte-identical (`phone-before-*.png` vs `phone-after-*.png`, same SHA).
- Screenshots opened after: `after-neu-dark-1440x900-splash.png`, `after-neu-light-1920x1080-splash.png` (also dark 1920, light 1440 and the rest are in `review-artifacts/splash-wide/`).

## Not verified / open

- Not scored; not run on a real touch device or a real desktop browser other than Chromium. The motion film (non-reduced) was captured held at 4.6s only; the entrance animation at wide sizes was not watched.
- The bead's held-aloft position (`translateY(-240px)`) is a fixed px value in the phone's keyframes and was left alone; at 160px type the fall is shorter relative to the mark than on the phone. Not measured as a defect.
- The welcome at wide sizes is a 360px column with 216px buttons in a 1280 frame: centered and above the fold, so it passes the measured bar, but it is phone-scale. Not changed (no board; the owner said "splash"). Owner call if the welcome should go two-pane.

## Follow-up, 12/15 11:59: "period is splash no longer dropping"

Reproduced first, on the merged preview code (origin/neu-preview at 701c9f29b merged into this branch, `npm run e2e:build`, motion ON, `getBoundingClientRect().top` of `.sp-dot` sampled every animation frame from navigation, `theSplashPeriodDrops.spec.mjs`):

- **The full film still drops.** 390x844 and 820x1180, 1180x820, 1440x900, 1920x1080, 2560x1440, depth dark and light: 24 of 24 pass. The bead starts 244 to 247px above its seat (transform `matrix(1.3,0,0,1.3,0,-240)`), holds with a small drift to about 2.4s, falls from about 2.7s (top 216 to 245 to 320 to 462 at 390), squashes at 3.2s and rests at its seat by 4.0s, only moving down during the fall. Opened frames at 1440 (`frame-1440-2200.png`, `frame-1440-2950.png`): the bead is visible at the top right of "Guesswork", then mid-fall beside "Events".
- **WebKit too** (a standalone sampler, first run): 390x844 drop 244px, 1440x900 drop 247px.
- **A returning visitor never sees a drop, by design.** `splashSeenRecently` (the last full film within 21 days, stored in `ngw-v2-splash-seen`) selects `.splash-quick`, which pins the bead to its seat (`transform:none`) for a 1s hold. WebKit, 1440x900 with the key seeded: drop 0px. That path is unchanged by this branch: `git diff bc50b7b82..HEAD` touches `.sp-dot` only inside `@media(min-width:700px) and (min-height:561px)` (width, height, margin) and the `HostShellV2.jsx` diff for the splash is the wrapper and the tagline.
- Cause: **not reproduced as a regression of the film.** The most likely thing a returning owner sees is the quick cut. Not proven: his browser's stored timestamp was not inspected, and the pre-change build (bc50b7b82) was not rebuilt and sampled, so "it dropped for him before" is unverified. Candidates ruled out with evidence: selector change under the wrapper (the keyframes run), -240px clipped (start top 216 to 220, inside the frame), `display:contents` breaking animation (it runs), cqw or em sizing overriding animation (sizes only), reduced-motion path (it is off in the context). Not ruled out: another engine or device, or an owner-side stored timestamp.
- Guard: `theSplashPeriodDrops.spec.mjs`. Its red-proof is the quick path, which fails its assertion by the same measure (drop 0 against at least 200); a fault was not reintroduced in source.
- Owner call: if the period should still fall on a return visit, that is a change to the quick-cut policy (the 1s hold, 12/9 leaders audit), not a fix of this branch.
