## 2026-12-10 neu-polish: canvas polish on Risks, Calendar, Make it yours, Ask, Co-hosts (?neu=1)

- Risks (RK1-RK2): rows are tier keys (light, title, tier at the right; Safety raised highest, quiet two flat); lead card has inner padding (text no longer on the card edge); "I've covered this" is a key.
- Calendar (CA1-CA4): "+ N more" on its own muted line; coming days are raised empty rings; Months key 44px.
- Make it yours (MK1): step lights + "N to answer" (counted from the page's four steps).
- Ask (AK1): suggestions are a 2 x 2 plate of keys; headline resized.
- Co-hosts (CO1): it was blank because CohostsSheet returned null when the co-host service (VITE API base) is not configured, as in the sample. Under ?neu=1 it now says what co-hosts are, how one is added, and why none can be added here (signed out: sign-in key if accounts exist; no accounts: says so). No co-host is faked.
- Files: hostv2/src/neu-polish.css (new), CohostsSheet.jsx, MeaningPartPage.jsx, RisksPartPage.jsx, NeuCalendarRail.jsx, HostShellV2.jsx (Ask keys), test/fivePagesWearTheCanvas.test.mjs.
- Not done: canvas CO1's invite field / invited rows / "..." menu need a live co-host service; CO2 roles likewise. AK answer card with "Open your money" key not built. CA "+ add" key and "5 steps done" fold not touched. MK "Skip" is a raised key, not plain text.
