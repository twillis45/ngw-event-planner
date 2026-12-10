## 2026-12-10 · neu-status-sweep · Every status word carries its light (?neu=1)

- Owner 12/10 5:54 AM ("sweep the app for where dots and status indicators [are missing]"). A script read every screen for status words with no light beside them. Fixed by state, not by screen: a kit row value with a tone (`.val.ok` / `.next` / `.warn` / `.warnv`) is ink words with its light (done green, moving blue, needs-you amber, ringed in light); vendors now carry a tone (locked in or deposit paid: done; agreed: moving); a risk pill's "Needs you — N pending" note has the amber light.
- `PartRows` takes `r.tone`. Test in `stateIsALightShapeIsDepth.test.mjs`. Built on #609.
