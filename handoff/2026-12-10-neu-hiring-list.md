## 2026-12-10 neu-hiring-list: People you're hiring, the list (canvas HR1, HR12 look)
- Behind ?neu=1 the vendors sheet's workstream chips are raised keys with a status light, "N things between vendors need a look" is a raised row with an amber light, vendor cards are raised, the booking pill is ink words with its light (deposit paid or confirmed green, agreed blue, owed amber), the overdue line is ink with an amber light. New `data-wstate` / `data-vstate` attributes carry the state (inert off the flag).
- Left out: Hire / DIY per role (the app has only per-person `isInformal`, "helping, not hired"; no per-role DIY in the data) and HR11's Add rows (the part page already has the suggestions row; no per-role add data was invented).
- Test: hostv2/test/peopleYoureHiringIsRaisedKeys.test.mjs
