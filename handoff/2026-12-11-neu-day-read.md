## 2026-12-11 · neu-day-read (The Day reads at a glance; one place for the eve; New plan leads)

Owner screenshots 12/11 04:38–04:40, light theme, `?neu=1`. Branch built on `neu-day-dial-clock`.

| Note | Change |
|---|---|
| Dial centre "can't read it" | `neu-dial.css`: the glass uses `--neu-d-sh-deep`/`--neu-d-page` in both themes (light's deep shadow is pale grey under white words). |
| "Does host know what this is?" (9:45 AM) | `DayPage.jsx`: label "This step starts" on `#ros-cue-time`; meta line centred. |
| Weather wraps | `neuMode.wxShort` trims `forecastLine` ("36–50° · Dry", "80% rain"); full line kept as `title`. Nothing added. |
| "Need more of screen off options" | The screen: Clock now · Clock when idle (on/off, the 2-min switch) · Keep screen on (Screen Wake Lock; disabled where the browser can't). Choices kept in localStorage on this phone. |
| "Can this minimize?" (9 of 9) | Caret fold key on the finished Before-guests list; folds to the existing one-line form. |
| Day-before block on Your plan | In the depth look it and the vendor sweep line render on Next step only. |
| "Should new plan be at bottom?" | Plans sheet (depth look): + New plan under the open plan; own plans soonest first, past after. |

Test: `hostv2/test/theDayReadsAtAGlance.test.mjs` (run with a vitest shim here; no node_modules). esbuild bundles of DayPage, HostShellV2, PlanSwitcherSheet pass.
Not checked on screen: no local server; preview render pending.
