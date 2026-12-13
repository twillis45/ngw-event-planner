## 2026-12-10 · neu-lodging-parity · Where everyone stays in the depth look (canvas LD1–LD3, ?neu=1)

- Owner screenshot 12/10 3:23 AM ("Needs parity update"). The lodging page is its own frame, so it now carries `data-neu` itself. The steps are five lights (done green, here blue) with "N of 5"; On the books leads with the engine's count of who still needs a room (only when there is a guest list); the money-safe dates are one raised card with a light per date; rooms are carved trays with raised names; who's booked is raised rows.
- Styles in `hostv2/src/neu-lodging.css`. Test: `hostv2/test/whereEveryoneStaysInTheDepthLook.test.mjs`. Built on #596 and #590.
