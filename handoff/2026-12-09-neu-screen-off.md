## 2026-12-09 · neu-screen-off — screen off on The Day (?neu=1)

Owner 12/9 2:20 PM: "Keep installing screens". Canvas 07 Screensaver (the lock-screen board the owner liked) / FB3.

- `NeuScreenOff.jsx`: black in both themes (dark canvas tokens via theme.js `--neu-c-off*`), the date, the clock large and light (moves once a minute), "Next up · time" and the moment's own words, a thin line filling toward it, "N minutes · tap anywhere to wake". Before the day it shows the day's first moment ("On the day, first"), no countdown. Holds the screen awake (Wake Lock) where the browser allows.
- `DayPage.jsx`: a "Screen off" key under the dial; on the day itself it comes on after 2 minutes with no touch. Any touch or key wakes it.
- Not yet: the event photo behind it (FB3) and the minute's lit-key breath.
- Test: `hostv2/test/theScreenOff.test.mjs`.
