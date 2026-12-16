## Splash edges on a desktop (branch neu-splash-edges, builder record, 12/16/2026)

Owner report 12/16 02:54: "edges of splash are rounded on desktop. check widest screens too."

**What was wrong (measured, docs/audits/2026-12-16_SPLASH_EDGES.md):** with a mouse the rail-less welcome splash kept the 48px phone bezel and filled a 1280x840 inset card (80px of page each side at 1440, 1280px each side at 3840). The rail-up depth-look splash was 1680 wide with bands beside it above 1680 and 20px corners.

**What changed (hostv2/src/styles.css only):**
- `.stagewrap[data-rail="1"] > .splash` takes the frame's corner (`inherit`), one source.
- Depth look, from 1024: the rail-up splash is `position:fixed`, square, so the 1680 cap leaves no bands.
- `.stagewrap--responsive-command[data-rail="0"]` welcome: the touch full-bleed rules now apply to a mouse (splash and app square from 1024; frame `width:auto; height:100dvh; margin:0` from 1280). `?stage=phone` has no such class and keeps its bezel.

**Proof:** `hostv2/e2e/theSplashIsFullBleedOnDesktop.spec.mjs`, 106 cells. Red on preview 86 failed / 4 passed; green 106 passed. Red-proof: the 48px rule reintroduced with `!important` fails the first-run and fade cells (result in the final report). The spec is registered in SELF_PINNED.

**Neighbors run once:** wideCanvasEdges 56 passed. theSplashPeriodDrops, wideCanvas passed. theWelcomeIsFullBleedOnATablet and aSignedInWelcomeCanSignOut passed on every project. Known reds unchanged: theShellAtIpadAndDesktopWidths:88, railSelectedIsClear, nothingIsUnreadableInLight.

**New red caused by this change, OWNER CALL:** `theSplashFitsWideScreens` at 2560x1440 (three looks) now fails "the group fills the frame" (0.39 vs 0.45). Its frame used to be the 1280 card; the frame is now the screen. The wordmark size at 1920+ is the owner's open call and was NOT changed; the spec's 45% rule was NOT edited.

**Not verified:**
- A rail-up splash on screen. The fixture reaches the main shell, the splash is opaque and fixed and square by computed style, but the screenshot shows the calm entry, not the splash (probably the calm entry paints over it; not confirmed). So the rail-up cells prove geometry and radius, not pixels. The rail-up 1680+ bands were not seen on screen after the fix.
- 700 to 1023 wide with a mouse: the 48px rule still applies there (outside the 1024 ask).
- Non-depth look (no ?neu=1) at 1024+: the plain look's rail card keeps its frame corner via `inherit`; not measured.
- Safari/WebKit not run.

**Owner decisions:** the returning-visitor splash now matches the first run (square, full-bleed); the 700 to 1023 mouse case; the splash mark size at 1920+; whether `theSplashFitsWideScreens` should measure the group against the Content band instead of 45% of the frame.
