# Freeze exceptions from the W7 live accessibility fixes (branch w7-fixes, 12/3/2026)

`docs/FLIP_TRIAGE.md` is not on main yet: it lives on the flip-triage branches (latest `flip-triage-vendors-board`). Adding it here would collide with that file when those branches merge. These lines are written to go under its **"Integrity exceptions to the freeze"** list, as they stand, when the two meet.

The source is `docs/audits/2026-12-03_W7_A11Y_LIVE.md` (branch `w7-a11y-live`). The guard is `hostv2/e2e/theLiveAccessibilityAuditIsClosed.spec.mjs`.

- **Stage 9 accessibility exceptions (W7 live audit, 12/3/2026; fixes in shared components, blocking Stage 9):**
  - **W7-2**, `hostv2/src/styles.css` strataFocus: in light, the scroll-in fade starts at opacity .85, not .5. The Guests and Budget tiles below the fold had read at 2.31–2.51:1 (axe serious); they now read at 5.07:1 or better. Dark is unchanged.
  - **W7-3**, `hostv2/src/SearchPalette.jsx`: closing Search (Escape, Done, scrim) returns focus to its opener instead of `<body>`.
  - **W7-4**, `hostv2/src/styles.css` `button.vc-pill::after`: the 44px hit-area expander is no longer turned off for fine pointers. The booking-status pill had a 24px-tall target at 390; its look is unchanged.
  - **W7-5**, `hostv2/src/HostShellV2.jsx` + `styles.css`: the one-time privacy notice no longer dims the page behind it (`.toast-dim` removed). The board under the dim still worked, and its text read at 2.88–4.24:1. The notice keeps its title and lit edge.
  - **W7-6**, `hostv2/src/styles.css` `.ivd-full` / `.ivd-help .ghost`: in dark, hovered, these take `--line` instead of the browser's lighter gray. "Show less" had read at 4.16:1.
  - (W7-1, `src/guestsKit/PartPage.jsx` EngineBlock: the engine's pick drops `aria-checked` from its `role="note"` (axe critical). This is on the new path only, so it is not a freeze exception.)
