## Splash edges on a desktop (branch neu-splash-edges, builder record, 12/16/2026)

Owner report 12/16 02:54: "edges of splash are rounded on desktop. check widest screens too."

**What was wrong (measured, docs/audits/2026-12-16_SPLASH_EDGES.md):** with a mouse the rail-less welcome splash kept the 48px phone bezel and filled a 1280x840 inset card (80px of page each side at 1440, 1280px each side at 3840). The rail-up depth-look splash was 1680 wide with bands beside it above 1680 and 20px corners.

**What changed (hostv2/src/styles.css only):**
- `.stagewrap[data-rail="1"] > .splash` takes the frame's corner (`inherit`), one source.
- Depth look, from 1024: the rail-up splash is `position:fixed`, square, so the 1680 cap leaves no bands.
- `.stagewrap--responsive-command[data-rail="0"]` welcome: the touch full-bleed rules now apply to a mouse (splash and app square from 1024; frame `width:auto; height:100dvh; margin:0` from 1280). `?stage=phone` has no such class and keeps its bezel.

**Proof:** `hostv2/e2e/theSplashIsFullBleedOnDesktop.spec.mjs`, 106 cells. Red on preview 86 failed / 4 passed; green 106 passed. Red-proof: the 48px rule reintroduced with `!important` fails the first-run and fade cells (result in the final report). The spec is registered in SELF_PINNED.

**Neighbors run once:** wideCanvasEdges 56 passed. theSplashPeriodDrops, wideCanvas passed. theWelcomeIsFullBleedOnATablet and aSignedInWelcomeCanSignOut passed on every project. Known reds unchanged: theShellAtIpadAndDesktopWidths:88, railSelectedIsClear, nothingIsUnreadableInLight.

**Owner rulings 12/16 06:01, done:** (1) the mark scales with the frame (`--t-splash-mark: max(clamp(96px,12cqw,160px), 7.3cqw)`); `theSplashFitsWideScreens` is green again at every width without editing its 45% floor (shares 0.456 at 2560/3440/3840); phone and `?stage=phone` marks unchanged and asserted. (2) the 700 to 1023 mouse 48px rule is an OPEN ITEM, unchanged. (3) the rail-up splash is now held on screen in the spec (calm entry marked seen) and the crops were opened: square, full viewport, no bands at 1440, 1920, 2560, 3840. Finding: the calm entry (z 90) covers the rail-up splash (z 80) in a real session; owner call.

**Not verified:**
- 700 to 1023 wide with a mouse: the 48px rule still applies there (open item, owner ruled no change).
- Non-depth look (no ?neu=1) at 1024+: the plain look's rail card keeps its frame corner via `inherit`; not measured.
- Safari/WebKit not run.

**Owner decisions still open:** whether the calm entry should cover the rail-up splash; the 700 to 1023 mouse case.
