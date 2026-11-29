# Live check — unknown-2026-11-291319

- Version line: Version dev
- Site: http://127.0.0.1:4319/ngw-event-planner/hostv2/?noanalytics=1&elegant=1&guests=old (HTTP 200)
- Clock: board 2026-11-24T12:00:00-05:00, Day 2026-12-19T15:00:00-05:00, After 2026-12-21T10:00:00-05:00 (America/New_York)
- Steps: 136/141 pass · weather geocode: pass (200 → Virginia)
- Run time: 189s

## Failures

- **390x844 · menu** — menu lacks: The spread & shopping
- **834x1194 · menu** — menu lacks: The spread & shopping
- **1024x1366 · menu** — menu lacks: The spread & shopping
- **1194x834 · menu** — menu lacks: The spread & shopping
- **1440x900 · menu** — menu lacks: The spread & shopping

## Floors per step (sideways px / text <11px / targets <44px / console errors)

| step | 390x844 | 834x1194 | 1024x1366 | 1194x834 | 1440x900 |
|---|---|---|---|---|---|
| new-create-screen | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| new-reveal | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/null/1 |
| new-plan-open | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| board | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/null/1 |
| whats-counted | 0/0/0/3 | 0/0/0/3 | 0/0/0/3 | 0/0/0/3 | 0/0/null/3 |
| menu | ❌ 0/0/0/0 | ❌ 0/0/0/0 | ❌ 0/0/0/0 | ❌ 0/0/0/0 | ❌ 0/0/null/0 |
| section: Venue | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Guests & invite | 0/0/0/12 | 0/0/0/12 | 0/0/0/12 | 0/0/0/12 | 0/0/null/12 |
| section: The spread & shopping | 0/0/0/3 | 0/0/0/3 | 0/0/0/3 | 0/0/0/3 | 0/0/null/3 |
| section: Your money | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: People you’re hiring | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Space, seats & helpers | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Who sits where | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Your checklist | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Calendar | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Calls to make | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: What could go wrong | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Messages | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/null/1 |
| section: Split the costs | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: Make it yours | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| section: You & settings | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/0/0 | 0/0/null/0 |
| the-day | 0/0/1/2 | 0/0/1/2 | 0/0/1/2 | 0/0/1/2 | 0/0/null/2 |
| after | 0/0/0/2 | 0/0/0/2 | 0/0/0/2 | 0/0/0/2 | 0/0/null/2 |
| name-straight-seeded | 0/0/0/4 | 0/0/0/4 | 0/0/0/4 | 0/0/0/4 | 0/0/null/4 |
| name-straight-created | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/null/1 |
| name-curly-seeded | 0/0/0/4 | 0/0/0/4 | 0/0/0/4 | 0/0/0/4 | 0/0/null/4 |
| name-curly-created | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/null/1 |
| guest-invite | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/0/1 | 0/0/null/1 |
| short-landscape-1024x768 | — | — | 0/0/0/1 | — | — |

## Key texts (first viewport where present)

### new-create-screen
- 390x844: `{"lit":["Put my plan together"]}`
- 834x1194: `{"lit":["Put my plan together"]}`
- 1024x1366: `{"lit":["Put my plan together"]}`
- 1194x834: `{"lit":["Put my plan together"]}`
- 1440x900: `{"lit":["Put my plan together"]}`

### new-reveal
- 390x844: `{"openLabel":"Open your plan","lit":["Open your plan"]}`
- 834x1194: `{"openLabel":"Open your plan","lit":["Open your plan"]}`
- 1024x1366: `{"openLabel":"Open your plan","lit":["Open your plan"]}`
- 1194x834: `{"openLabel":"Open your plan","lit":["Open your plan"]}`
- 1440x900: `{"openLabel":"Open your plan","lit":["Open your plan"]}`

### new-plan-open
- 390x844: `{"ask":"DIY, or bring in help?","progress":"4 of 5 handled · What’s counted ▾","standing":"GUESTS 12 planned around · likely 10–13 on the day (usually ~10–15% no-shows, a few plus-ones) BUDGET $900 $0 spoken for · $0 spent","stage":"Plan","waitWords":[],"lit":[],"parsed":{"name":"Rosa’s Harvest Dinner","type":"Dinner Party","guests":12,"budget":900,"date":"2026-12-19"}}`
- 834x1194: `{"ask":"DIY, or bring in help?","progress":null,"standing":"GUESTS 12 planned around · likely 10–13 on the day (usually ~10–15% no-shows, a few plus-ones) BUDGET $900 $0 spoken for · $0 spent The rest of your plan WORTH HAVING A PLAN FOR If menu locked before allergies collected If final headcount still not confirmed 3 days out If too many à-la-minute dishes Coming up dated, not urgent Decide: Seated dinner or buffet / family-style by Nov 28 · in 4d Text/e","stage":"Plan","waitWords":[],"lit":[],"parsed":{"name":"Rosa’s Harvest Dinner","type":"Dinner Party","guests":12,"budget":900,"date":"2026-12-19"}}`
- 1024x1366: `{"ask":"DIY, or bring in help?","progress":null,"standing":"GUESTS 12 planned around · likely 10–13 on the day (usually ~10–15% no-shows, a few plus-ones) BUDGET $900 $0 spoken for · $0 spent The rest of your plan WORTH HAVING A PLAN FOR If menu locked before allergies collected If final headcount still not confirmed 3 days out If too many à-la-minute dishes Coming up dated, not urgent Decide: Seated dinner or buffet / family-style by Nov 28 · in 4d Text/e","stage":"Plan","waitWords":[],"lit":[],"parsed":{"name":"Rosa’s Harvest Dinner","type":"Dinner Party","guests":12,"budget":900,"date":"2026-12-19"}}`
- 1194x834: `{"ask":"DIY, or bring in help?","progress":null,"standing":"▾ WHAT’S COUNTED Date & time Where it happens Guests Food Budget GUESTS 12 planned around · likely 10–13 on the day (usually ~10–15% no-shows, a few plus-ones) BUDGET $900 $0 spoken for · $0 spent","stage":"Plan","waitWords":[],"lit":[],"parsed":{"name":"Rosa’s Harvest Dinner","type":"Dinner Party","guests":12,"budget":900,"date":"2026-12-19"}}`
- 1440x900: `{"ask":"DIY, or bring in help?","progress":null,"standing":"▾ WHAT’S COUNTED Date & time Where it happens Guests Food Budget GUESTS 12 planned around · likely 10–13 on the day (usually ~10–15% no-shows, a few plus-ones) BUDGET $900 $0 spoken for · $0 spent","stage":"Plan","waitWords":[],"lit":[],"parsed":{"name":"Rosa’s Harvest Dinner","type":"Dinner Party","guests":12,"budget":900,"date":"2026-12-19"}}`

### board
- 390x844: `{"ask":"Ask Maple Table Catering about insurance.","progress":"3 of 6 handled · What’s counted ▾","standing":"GUESTS 12 2 confirmed · 2 replies still out BUDGET $900 $0 spoken for · $0 spent · $180 over, expected","stage":"Plan","waitWords":[],"lit":[],"cue":{"count":1,"restCount":1,"target":"button \"Send the ask — mark it requested\" [hero]","anim":"cue-breathe, cue-settle","dur":"1.2s, 0.6s","iter":"2, 1","peakPct":75,"settlePct":45,"restRing":"solid 3px oklab(0.803836 -0.0143031 -0.0174567 / 0.45)","restAlpha":0.45},"wide":{"railStages":[],"passRow":[],"titleShown":["Rosa’s Harvest Dinner ▾"]},"heroClip":[]}`
- 834x1194: `{"ask":"Ask Maple Table Catering about insurance.","progress":null,"standing":"GUESTS 12 2 confirmed · 2 replies still out BUDGET $900 $0 spoken for · $0 spent · $180 over, expected The rest of your plan THEN, IN ORDER DIY, or bring in help? · 3 open → 2 confirmed guests still need seats 0 of 2 confirmed guests are seated → WORTH HAVING A PLAN FOR If menu locked before allergies collected If final headcount still not confirmed 3 days out If too many à-la-minute dishes Expect","stage":"Plan","waitWords":[],"lit":[],"cue":{"count":1,"restCount":1,"target":"button \"Send the ask — mark it requested\" [hero]","anim":"cue-breathe, cue-settle","dur":"1.2s, 0.6s","iter":"2, 1","peakPct":75,"settleP`
- 1024x1366: `{"ask":"Ask Maple Table Catering about insurance.","progress":null,"standing":"GUESTS 12 2 confirmed · 2 replies still out BUDGET $900 $0 spoken for · $0 spent · $180 over, expected The rest of your plan THEN, IN ORDER DIY, or bring in help? · 3 open → 2 confirmed guests still need seats 0 of 2 confirmed guests are seated → WORTH HAVING A PLAN FOR If menu locked before allergies collected Risks If final headcount still not confirmed 3 days out Risks If too many à-la-minute d","stage":"Plan","waitWords":[],"lit":[],"cue":{"count":1,"restCount":1,"target":"button \"Send the ask — mark it requested\" [hero]","anim":"cue-breathe, cue-settle","dur":"1.2s, 0.6s","iter":"2, 1","peakPct":75,"settleP`
- 1194x834: `{"ask":"Ask Maple Table Catering about insurance.","progress":null,"standing":"▾ WHAT’S COUNTED Date & time Where it happens Guests Food Vendors Budget GUESTS 12 2 confirmed · 2 replies still out BUDGET $900 $0 spoken for · $0 spent · $180 over, expected","stage":"Plan","waitWords":[],"lit":[],"cue":{"count":1,"restCount":1,"target":"button \"Send the ask — mark it requested\" [hero]","anim":"cue-breathe, cue-settle","dur":"1.2s, 0.6s","iter":"2, 1","peakPct":75,"settlePct":45,"restRing":"solid 3px oklab(0.803836 -0.0143031 -0.0174567 / 0.45)","restAlpha":0.45},"wide":{"railStages":["Create","Plan","The Day","After"],"passRow":["The One-Event Pass · $39 · one event"],"titleShown":["Rosa’s Ha`
- 1440x900: `{"ask":"Ask Maple Table Catering about insurance.","progress":null,"standing":"▾ WHAT’S COUNTED Date & time Where it happens Guests Food Vendors Budget GUESTS 12 2 confirmed · 2 replies still out BUDGET $900 $0 spoken for · $0 spent · $180 over, expected","stage":"Plan","waitWords":[],"lit":[],"cue":{"count":1,"restCount":1,"target":"button \"Send the ask — mark it requested\" [hero]","anim":"cue-breathe, cue-settle","dur":"1.2s, 0.6s","iter":"2, 1","peakPct":75,"settlePct":45,"restRing":"solid 3px oklab(0.803836 -0.0143031 -0.0174567 / 0.45)","restAlpha":0.45},"wide":{"railStages":["Create","Plan","The Day","After"],"passRow":["The One-Event Pass · $39 · one event"],"titleShown":["Rosa’s Ha`

### whats-counted
- 390x844: `{"parts":["Date & time handled›","Where it happens handled›","Guests handled›","DIY, or bring in help? · 3 open ›","Follow up with Maple Table Catering ›","Expected costs are $180 over your budget ›"],"opened":{"Date & time handled›":"Date & time","Where it happens handled›":"Venue","Guests handled›":"Guest list","DIY, or bring in help? · 3 open ›":"Food & drinks","Follow up with Maple Table Catering ›":"People you’re hiring","Expected costs are $180 over your budget ›":"Your money"}}`
- 834x1194: `{"parts":["Date & time handled›","Where it happens handled›","Guests handled›","DIY, or bring in help? · 3 open ›","Follow up with Maple Table Catering ›","Expected costs are $180 over your budget ›"],"opened":{"Date & time handled›":"Date & time","Where it happens handled›":"Venue","Guests handled›":"Guest list","DIY, or bring in help? · 3 open ›":"Food & drinks","Follow up with Maple Table Catering ›":"People you’re hiring","Expected costs are $180 over your budget ›":"Your money"}}`
- 1024x1366: `{"parts":["Date & time handled›","Where it happens handled›","Guests handled›","DIY, or bring in help? · 3 open ›","Follow up with Maple Table Catering ›","Expected costs are $180 over your budget ›"],"opened":{"Date & time handled›":"Date & time","Where it happens handled›":"Venue","Guests handled›":"Guest list","DIY, or bring in help? · 3 open ›":"Food & drinks","Follow up with Maple Table Catering ›":"People you’re hiring","Expected costs are $180 over your budget ›":"Your money"}}`
- 1194x834: `{"parts":["Date & time handled›","Where it happens handled›","Guests handled›","DIY, or bring in help? · 3 open ›","Follow up with Maple Table Catering ›","Expected costs are $180 over your budget ›"],"opened":{"Date & time handled›":"Date & time","Where it happens handled›":"Venue","Guests handled›":"Guest list","DIY, or bring in help? · 3 open ›":"Food & drinks","Follow up with Maple Table Catering ›":"People you’re hiring","Expected costs are $180 over your budget ›":"Your money"}}`
- 1440x900: `{"parts":["Date & time handled›","Where it happens handled›","Guests handled›","DIY, or bring in help? · 3 open ›","Follow up with Maple Table Catering ›","Expected costs are $180 over your budget ›"],"opened":{"Date & time handled›":"Date & time","Where it happens handled›":"Venue","Guests handled›":"Guest list","DIY, or bring in help? · 3 open ›":"Food & drinks","Follow up with Maple Table Catering ›":"People you’re hiring","Expected costs are $180 over your budget ›":"Your money"}}`

### section: Venue
- 390x844: `{"title":"Venue","lit":[]}`
- 834x1194: `{"title":"Venue","lit":[]}`
- 1024x1366: `{"title":"Venue","lit":[]}`
- 1194x834: `{"title":"Venue","lit":[]}`
- 1440x900: `{"title":"Venue","lit":[]}`

### section: Guests & invite
- 390x844: `{"title":"Guest list","lit":[],"guestEditorGroups":["name","reply","coming","reach","remove"],"plusOneCard":{"plusField":"Plus one name","fieldsForPlusOne":["Meal for Sam Pine","Dietary needs for Sam Pine"],"meal":true,"diet":true},"shareCard":{"steps":["1 GET IT RIGHT","2 SEND IT","3 SHARE ANOTHER WAY","4 AFTER IT’S OUT"],"rows":["page: Invite page Live at your link Edit ›","message: Invite message Written from your plan · check it Edit ›"],"buttons":["Invite page Live at your link Edit ›","Invite message Written from your plan · check it Edit ›","Share the link","Show QR code","Update everyone Something changed","Send the details Parking, dress, what to bring"]},"haventReplied":["2 haven’t`
- 834x1194: `{"title":"Guest list","lit":[],"guestEditorGroups":["name","reply","coming","reach","remove"],"plusOneCard":{"plusField":"Plus one name","fieldsForPlusOne":["Meal for Sam Pine","Dietary needs for Sam Pine"],"meal":true,"diet":true},"shareCard":{"steps":["1 GET IT RIGHT","2 SEND IT","3 SHARE ANOTHER WAY","4 AFTER IT’S OUT"],"rows":["page: Invite page Live at your link Edit ›","message: Invite message Written from your plan · check it Edit ›"],"buttons":["Invite page Live at your link Edit ›","Invite message Written from your plan · check it Edit ›","Share the link","Show QR code","Update everyone Something changed","Send the details Parking, dress, what to bring"]},"haventReplied":["2 haven’t`
- 1024x1366: `{"title":"Guest list","lit":[],"guestEditorGroups":["name","reply","coming","reach","remove"],"plusOneCard":{"plusField":"Plus one name","fieldsForPlusOne":["Meal for Sam Pine","Dietary needs for Sam Pine"],"meal":true,"diet":true},"shareCard":{"steps":["1 GET IT RIGHT","2 SEND IT","3 SHARE ANOTHER WAY","4 AFTER IT’S OUT"],"rows":["page: Invite page Live at your link Edit ›","message: Invite message Written from your plan · check it Edit ›"],"buttons":["Invite page Live at your link Edit ›","Invite message Written from your plan · check it Edit ›","Share the link","Show QR code","Update everyone Something changed","Send the details Parking, dress, what to bring"]},"haventReplied":["2 haven’t`
- 1194x834: `{"title":"Guest list","lit":[],"guestEditorGroups":["name","reply","coming","reach","remove"],"plusOneCard":{"plusField":"Plus one name","fieldsForPlusOne":["Meal for Sam Pine","Dietary needs for Sam Pine"],"meal":true,"diet":true},"shareCard":{"steps":["1 GET IT RIGHT","2 SEND IT","3 SHARE ANOTHER WAY","4 AFTER IT’S OUT"],"rows":["page: Invite page Live at your link Edit ›","message: Invite message Written from your plan · check it Edit ›"],"buttons":["Invite page Live at your link Edit ›","Invite message Written from your plan · check it Edit ›","Share the link","Show QR code","Update everyone Something changed","Send the details Parking, dress, what to bring"]},"haventReplied":["2 haven’t`
- 1440x900: `{"title":"Guest list","lit":[],"guestEditorGroups":["name","reply","coming","reach","remove"],"plusOneCard":{"plusField":"Plus one name","fieldsForPlusOne":["Meal for Sam Pine","Dietary needs for Sam Pine"],"meal":true,"diet":true},"shareCard":{"steps":["1 GET IT RIGHT","2 SEND IT","3 SHARE ANOTHER WAY","4 AFTER IT’S OUT"],"rows":["page: Invite page Live at your link Edit ›","message: Invite message Written from your plan · check it Edit ›"],"buttons":["Invite page Live at your link Edit ›","Invite message Written from your plan · check it Edit ›","Share the link","Show QR code","Update everyone Something changed","Send the details Parking, dress, what to bring"]},"haventReplied":["2 haven’t`

### section: The spread & shopping
- 390x844: `{"title":"Food & drinks","lit":[],"openedItem":"Menu 3 open ›","afterTitle":"Food & drinks","afterHead":"YOUR CHOICES Seated dinner or buffet / family-style? Plated 3-course Family-style Buffet Grazing + small plates Sets plate and serveware counts, table layout, a","foodRow":{"shelf":"F Food 0 of 7 bought · $69–$213 est. ›","item":"Open Beef short rib","expanded":false,"openPanel":1,"sameSheet":true}}`
- 834x1194: `{"title":"Food & drinks","lit":[],"openedItem":"Menu 3 open ›","afterTitle":"Food & drinks","afterHead":"YOUR CHOICES Seated dinner or buffet / family-style? Plated 3-course Family-style Buffet Grazing + small plates Sets plate and serveware counts, table layout, a","foodRow":{"shelf":"F Food 0 of 7 bought · $69–$213 est. ›","item":"Open Beef short rib","expanded":false,"openPanel":1,"sameSheet":true}}`
- 1024x1366: `{"title":"Food & drinks","lit":[],"openedItem":"Menu 3 open ›","afterTitle":"Food & drinks","afterHead":"YOUR CHOICES Seated dinner or buffet / family-style? Plated 3-course Family-style Buffet Grazing + small plates Sets plate and serveware counts, table layout, a","foodRow":{"shelf":"F Food 0 of 7 bought · $69–$213 est. ›","item":"Open Beef short rib","expanded":false,"openPanel":1,"sameSheet":true}}`
- 1194x834: `{"title":"Food & drinks","lit":[],"openedItem":"Menu 3 open ›","afterTitle":"Food & drinks","afterHead":"YOUR CHOICES Seated dinner or buffet / family-style? Plated 3-course Family-style Buffet Grazing + small plates Sets plate and serveware counts, table layout, a","foodRow":{"shelf":"F Food 0 of 7 bought · $69–$213 est. ›","item":"Open Beef short rib","expanded":false,"openPanel":1,"sameSheet":true}}`
- 1440x900: `{"title":"Food & drinks","lit":[],"openedItem":"Menu 3 open ›","afterTitle":"Food & drinks","afterHead":"YOUR CHOICES Seated dinner or buffet / family-style? Plated 3-course Family-style Buffet Grazing + small plates Sets plate and serveware counts, table layout, a","foodRow":{"shelf":"F Food 0 of 7 bought · $69–$213 est. ›","item":"Open Beef short rib","expanded":false,"openPanel":1,"sameSheet":true}}`

### section: Your money
- 390x844: `{"title":"Your money","lit":[]}`
- 834x1194: `{"title":"Your money","lit":[]}`
- 1024x1366: `{"title":"Your money","lit":[]}`
- 1194x834: `{"title":"Your money","lit":[]}`
- 1440x900: `{"title":"Your money","lit":[]}`

### section: People you’re hiring
- 390x844: `{"title":"People you’re hiring","lit":[],"openedItem":"Maple Table Catering","afterTitle":"People you’re hiring","expanded":true}`
- 834x1194: `{"title":"People you’re hiring","lit":[],"openedItem":"Maple Table Catering","afterTitle":"People you’re hiring","expanded":true}`
- 1024x1366: `{"title":"People you’re hiring","lit":[],"openedItem":"Maple Table Catering","afterTitle":"People you’re hiring","expanded":true}`
- 1194x834: `{"title":"People you’re hiring","lit":[],"openedItem":"Maple Table Catering","afterTitle":"People you’re hiring","expanded":true}`
- 1440x900: `{"title":"People you’re hiring","lit":[],"openedItem":"Maple Table Catering","afterTitle":"People you’re hiring","expanded":true}`

### section: Space, seats & helpers
- 390x844: `{"title":"Space, seats & helpers","lit":[]}`
- 834x1194: `{"title":"Space, seats & helpers","lit":[]}`
- 1024x1366: `{"title":"Space, seats & helpers","lit":[]}`
- 1194x834: `{"title":"Space, seats & helpers","lit":[]}`
- 1440x900: `{"title":"Space, seats & helpers","lit":[]}`

### section: Who sits where
- 390x844: `{"title":"Who sits where","lit":[]}`
- 834x1194: `{"title":"Who sits where","lit":[]}`
- 1024x1366: `{"title":"Who sits where","lit":[]}`
- 1194x834: `{"title":"Who sits where","lit":[]}`
- 1440x900: `{"title":"Who sits where","lit":[]}`

### section: Your checklist
- 390x844: `{"title":"Your checklist","lit":["Open the nudge [sheet]"]}`
- 834x1194: `{"title":"Your checklist","lit":["Open the nudge [sheet]"]}`
- 1024x1366: `{"title":"Your checklist","lit":["Open the nudge [sheet]"]}`
- 1194x834: `{"title":"Your checklist","lit":["Open the nudge [sheet]"]}`
- 1440x900: `{"title":"Your checklist","lit":["Open the nudge [sheet]"]}`

### section: Calendar
- 390x844: `{"title":"Calendar","lit":[]}`
- 834x1194: `{"title":"Calendar","lit":[]}`
- 1024x1366: `{"title":"Calendar","lit":[]}`
- 1194x834: `{"title":"Calendar","lit":[]}`
- 1440x900: `{"title":"Calendar","lit":[]}`

### section: Calls to make
- 390x844: `{"title":"Calls to make","lit":[]}`
- 834x1194: `{"title":"Calls to make","lit":[]}`
- 1024x1366: `{"title":"Calls to make","lit":[]}`
- 1194x834: `{"title":"Calls to make","lit":[]}`
- 1440x900: `{"title":"Calls to make","lit":[]}`

### section: What could go wrong
- 390x844: `{"title":"What could go wrong","lit":[]}`
- 834x1194: `{"title":"What could go wrong","lit":[]}`
- 1024x1366: `{"title":"What could go wrong","lit":[]}`
- 1194x834: `{"title":"What could go wrong","lit":[]}`
- 1440x900: `{"title":"What could go wrong","lit":[]}`

### section: Messages
- 390x844: `{"title":"Messages","lit":[]}`
- 834x1194: `{"title":"Messages","lit":[]}`
- 1024x1366: `{"title":"Messages","lit":[]}`
- 1194x834: `{"title":"Messages","lit":[]}`
- 1440x900: `{"title":"Messages","lit":[]}`

### section: Split the costs
- 390x844: `{"title":"Split the costs","lit":[]}`
- 834x1194: `{"title":"Split the costs","lit":[]}`
- 1024x1366: `{"title":"Split the costs","lit":[]}`
- 1194x834: `{"title":"Split the costs","lit":[]}`
- 1440x900: `{"title":"Split the costs","lit":[]}`

### section: Make it yours
- 390x844: `{"title":"Make it yours","lit":[]}`
- 834x1194: `{"title":"Make it yours","lit":[]}`
- 1024x1366: `{"title":"Make it yours","lit":[]}`
- 1194x834: `{"title":"Make it yours","lit":[]}`
- 1440x900: `{"title":"Make it yours","lit":[]}`

### section: You & settings
- 390x844: `{"title":"You & settings","lit":[],"version":"Version dev"}`
- 834x1194: `{"title":"You & settings","lit":[],"version":"Version dev"}`
- 1024x1366: `{"title":"You & settings","lit":[],"version":"Version dev"}`
- 1194x834: `{"title":"You & settings","lit":[],"version":"Version dev"}`
- 1440x900: `{"title":"You & settings","lit":[],"version":"Version dev"}`

### the-day
- 390x844: `{"ask":null,"progress":null,"standing":null,"stage":"The Day","waitWords":["2 haven’t replied"],"screen":"TODAY · LIVE · SATURDAY, DECEMBER 19 3:00 PM 2 confirmed Before guests arrive 0 of 6 6 still to confirm — the things that actually matter for a dinner party. Hide the list Food safety Cold dishes kept cold, hot dishes held warm, nothing perishable sitting out more than ~2 hours. Cook proteins to saf","headings":["TODAY · LIVE · SATURDAY, DECEMBER 19","THEN · 13 MORE MOMENTS"],"schedule":true,"lit":["Done — what’s next"]}`
- 834x1194: `{"ask":null,"progress":null,"standing":null,"stage":"The Day","waitWords":["2 haven’t replied"],"screen":"TODAY · LIVE · SATURDAY, DECEMBER 19 3:00 PM 2 confirmed Before guests arrive 0 of 6 6 still to confirm — the things that actually matter for a dinner party. Hide the list Food safety Cold dishes kept cold, hot dishes held warm, nothing perishable sitting out more than ~2 hours. Cook proteins to saf","headings":["TODAY · LIVE · SATURDAY, DECEMBER 19","THEN · 13 MORE MOMENTS"],"schedule":true,"lit":["Done — what’s next"]}`
- 1024x1366: `{"ask":null,"progress":null,"standing":null,"stage":"The Day","waitWords":["2 haven’t replied"],"screen":"TODAY · LIVE · SATURDAY, DECEMBER 19 3:00 PM 2 confirmed Before guests arrive 0 of 6 6 still to confirm — the things that actually matter for a dinner party. Hide the list Food safety Cold dishes kept cold, hot dishes held warm, nothing perishable sitting out more than ~2 hours. Cook proteins to saf","headings":["TODAY · LIVE · SATURDAY, DECEMBER 19","THEN · 13 MORE MOMENTS"],"schedule":true,"lit":["Done — what’s next"]}`
- 1194x834: `{"ask":null,"progress":null,"standing":null,"stage":"The Day","waitWords":["2 haven’t replied"],"screen":"MENU TODAY · LIVE · SATURDAY, DECEMBER 19 3:00 PM 2 confirmed Before guests arrive 0 of 6 6 still to confirm — the things that actually matter for a dinner party. Hide the list Food safety Cold dishes kept cold, hot dishes held warm, nothing perishable sitting out more than ~2 hours. Cook proteins t","headings":["TODAY · LIVE · SATURDAY, DECEMBER 19","THEN · 13 MORE MOMENTS"],"schedule":true,"lit":["Done — what’s next"]}`
- 1440x900: `{"ask":null,"progress":null,"standing":null,"stage":"The Day","waitWords":["2 haven’t replied"],"screen":"MENU TODAY · LIVE · SATURDAY, DECEMBER 19 3:00 PM 2 confirmed Before guests arrive 0 of 6 6 still to confirm — the things that actually matter for a dinner party. Hide the list Food safety Cold dishes kept cold, hot dishes held warm, nothing perishable sitting out more than ~2 hours. Cook proteins t","headings":["TODAY · LIVE · SATURDAY, DECEMBER 19","THEN · 13 MORE MOMENTS"],"schedule":true,"lit":["Done — what’s next"]}`

### after
- 390x844: `{"ask":null,"progress":null,"standing":null,"stage":"After","waitWords":[],"screen":"Saturday, December 19 · 2 days ago Rosa’s Harvest Dinner ▾ ✎ Rename AFTERWARD How it landed. Expected to land $180 over the $900 you planned. The money from your plan Food › $0 of ~$600 Bar / Beverage › $0 of ~$213 Supplies › $0 of ~$48 Rentals › $0 of ~$219 Recorded spent $0 · against $900 How many","headings":["AFTERWARD","The money","How many came?","Thank-yous & gifts","The recap for guests","For next time"],"schedule":false,"lit":["Write the thank-yous"]}`
- 834x1194: `{"ask":null,"progress":null,"standing":null,"stage":"After","waitWords":[],"screen":"SAT, DEC 19 · 2 DAYS AGO Rosa’s Harvest Dinner ▾ ✎ Rename AFTERWARD How it landed. Expected to land $180 over the $900 you planned. The money from your plan Food › $0 of ~$600 Bar / Beverage › $0 of ~$213 Supplies › $0 of ~$48 Rentals › $0 of ~$219 Recorded spent $0 · against $900 How many came? 12 ","headings":["AFTERWARD","The money","How many came?","Thank-yous & gifts","The recap for guests","For next time"],"schedule":false,"lit":["Write the thank-yous"]}`
- 1024x1366: `{"ask":null,"progress":null,"standing":null,"stage":"After","waitWords":[],"screen":"SAT, DEC 19 · 2 DAYS AGO Rosa’s Harvest Dinner ▾ ✎ Rename AFTERWARD How it landed. Expected to land $180 over the $900 you planned. The money from your plan Food › $0 of ~$600 Bar / Beverage › $0 of ~$213 Supplies › $0 of ~$48 Rentals › $0 of ~$219 Recorded spent $0 · against $900 How many came? 12 ","headings":["AFTERWARD","The money","How many came?","Thank-yous & gifts","The recap for guests","For next time"],"schedule":false,"lit":["Write the thank-yous"]}`
- 1194x834: `{"ask":null,"progress":null,"standing":null,"stage":"After","waitWords":[],"screen":"SAT, DEC 19 · 2 DAYS AGO Rosa’s Harvest Dinner ▾ ✎ Rename AFTERWARD How it landed. Expected to land $180 over the $900 you planned. The money from your plan Food › $0 of ~$600 Bar / Beverage › $0 of ~$213 Supplies › $0 of ~$48 Rentals › $0 of ~$219 Recorded spent $0 · against $900 How many came? 12 ","headings":["AFTERWARD","The money","How many came?","Thank-yous & gifts","The recap for guests","For next time"],"schedule":false,"lit":["Write the thank-yous"]}`
- 1440x900: `{"ask":null,"progress":null,"standing":null,"stage":"After","waitWords":[],"screen":"SAT, DEC 19 · 2 DAYS AGO Rosa’s Harvest Dinner ▾ AFTERWARD How it landed. Expected to land $180 over the $900 you planned. The money from your plan Food › $0 of ~$600 Bar / Beverage › $0 of ~$213 Supplies › $0 of ~$48 Rentals › $0 of ~$219 Recorded spent $0 · against $900 How many came? 12 planned T","headings":["AFTERWARD","The money","How many came?","Thank-yous & gifts","The recap for guests","For next time"],"schedule":false,"lit":["Write the thank-yous"]}`

### name-straight-seeded
- 390x844: `{"name":"Rosa's Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa's Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa's Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa's Harvest Dinner OK","invitePageTab: name not shown"]}`
- 834x1194: `{"name":"Rosa's Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa's Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa's Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa's Harvest Dinner OK","invitePageTab: name not shown"]}`
- 1024x1366: `{"name":"Rosa's Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa's Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa's Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa's Harvest Dinner OK","invitePageTab: name not shown"]}`
- 1194x834: `{"name":"Rosa's Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa's Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa's Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa's Harvest Dinner OK","invitePageTab: name not shown"]}`
- 1440x900: `{"name":"Rosa's Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa's Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa's Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa's Harvest Dinner OK","invitePageTab: name not shown"]}`

### name-straight-created
- 390x844: `{"typed":"Rosa's Harvest Dinner","stored":"Rosa's Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa's Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"stored":{"hits":["Rosa's Harvest Dinner"]}},"verdict":["reveal: Rosa's Harvest Dinner OK","eyebrow: name not shown","title: Rosa's Harvest Dinner OK","stored: Rosa's Harvest Dinner OK"]}`
- 834x1194: `{"typed":"Rosa's Harvest Dinner","stored":"Rosa's Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa's Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"stored":{"hits":["Rosa's Harvest Dinner"]}},"verdict":["reveal: Rosa's Harvest Dinner OK","eyebrow: name not shown","title: Rosa's Harvest Dinner OK","stored: Rosa's Harvest Dinner OK"]}`
- 1024x1366: `{"typed":"Rosa's Harvest Dinner","stored":"Rosa's Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa's Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"stored":{"hits":["Rosa's Harvest Dinner"]}},"verdict":["reveal: Rosa's Harvest Dinner OK","eyebrow: name not shown","title: Rosa's Harvest Dinner OK","stored: Rosa's Harvest Dinner OK"]}`
- 1194x834: `{"typed":"Rosa's Harvest Dinner","stored":"Rosa's Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa's Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"stored":{"hits":["Rosa's Harvest Dinner"]}},"verdict":["reveal: Rosa's Harvest Dinner OK","eyebrow: name not shown","title: Rosa's Harvest Dinner OK","stored: Rosa's Harvest Dinner OK"]}`
- 1440x900: `{"typed":"Rosa's Harvest Dinner","stored":"Rosa's Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa's Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa's Harvest Dinner"]},"stored":{"hits":["Rosa's Harvest Dinner"]}},"verdict":["reveal: Rosa's Harvest Dinner OK","eyebrow: name not shown","title: Rosa's Harvest Dinner OK","stored: Rosa's Harvest Dinner OK"]}`

### name-curly-seeded
- 390x844: `{"name":"Rosa’s Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa’s Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa’s Harvest Dinner OK","invitePageTab: name not shown"]}`
- 834x1194: `{"name":"Rosa’s Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa’s Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa’s Harvest Dinner OK","invitePageTab: name not shown"]}`
- 1024x1366: `{"name":"Rosa’s Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa’s Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa’s Harvest Dinner OK","invitePageTab: name not shown"]}`
- 1194x834: `{"name":"Rosa’s Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa’s Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa’s Harvest Dinner OK","invitePageTab: name not shown"]}`
- 1440x900: `{"name":"Rosa’s Harvest Dinner","surfaces":{"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"tabTitle":{"hits":[]},"whatsCounted":{"hits":[]},"inviteDraft":{"note":"no \"Copy the invite\" button"},"invitePage":{"hits":["Rosa’s Harvest Dinner"]},"invitePageTab":{"hits":[]}},"verdict":["eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","tabTitle: name not shown","whatsCounted: name not shown","invitePage: Rosa’s Harvest Dinner OK","invitePageTab: name not shown"]}`

### name-curly-created
- 390x844: `{"typed":"Rosa’s Harvest Dinner","stored":"Rosa’s Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa’s Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"stored":{"hits":["Rosa’s Harvest Dinner"]}},"verdict":["reveal: Rosa’s Harvest Dinner OK","eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","stored: Rosa’s Harvest Dinner OK"]}`
- 834x1194: `{"typed":"Rosa’s Harvest Dinner","stored":"Rosa’s Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa’s Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"stored":{"hits":["Rosa’s Harvest Dinner"]}},"verdict":["reveal: Rosa’s Harvest Dinner OK","eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","stored: Rosa’s Harvest Dinner OK"]}`
- 1024x1366: `{"typed":"Rosa’s Harvest Dinner","stored":"Rosa’s Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa’s Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"stored":{"hits":["Rosa’s Harvest Dinner"]}},"verdict":["reveal: Rosa’s Harvest Dinner OK","eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","stored: Rosa’s Harvest Dinner OK"]}`
- 1194x834: `{"typed":"Rosa’s Harvest Dinner","stored":"Rosa’s Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa’s Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"stored":{"hits":["Rosa’s Harvest Dinner"]}},"verdict":["reveal: Rosa’s Harvest Dinner OK","eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","stored: Rosa’s Harvest Dinner OK"]}`
- 1440x900: `{"typed":"Rosa’s Harvest Dinner","stored":"Rosa’s Harvest Dinner","surfaces":{"reveal":{"hits":["Rosa’s Harvest Dinner"]},"eyebrow":{"hits":[]},"title":{"hits":["Rosa’s Harvest Dinner"]},"stored":{"hits":["Rosa’s Harvest Dinner"]}},"verdict":["reveal: Rosa’s Harvest Dinner OK","eyebrow: name not shown","title: Rosa’s Harvest Dinner OK","stored: Rosa’s Harvest Dinner OK"]}`

### guest-invite
- 390x844: `{"title":"Test — Game Night (in 2 days)","nameField":true,"replyButtons":["Add to calendar","Yes, I’m in","Can’t make it","Maybe","Forward this invite"],"lit":[],"layout":"classic","palette":null,"hostAvatar":0}`
- 834x1194: `{"title":"Test — Game Night (in 2 days)","nameField":true,"replyButtons":["Add to calendar","Yes, I’m in","Can’t make it","Maybe","Forward this invite"],"lit":[],"layout":"classic","palette":null,"hostAvatar":0}`
- 1024x1366: `{"title":"Test — Game Night (in 2 days)","nameField":true,"replyButtons":["Add to calendar","Yes, I’m in","Can’t make it","Maybe","Forward this invite"],"lit":[],"layout":"classic","palette":null,"hostAvatar":0}`
- 1194x834: `{"title":"Test — Game Night (in 2 days)","nameField":true,"replyButtons":["Add to calendar","Yes, I’m in","Can’t make it","Maybe","Forward this invite"],"lit":[],"layout":"classic","palette":null,"hostAvatar":0}`
- 1440x900: `{"title":"Test — Game Night (in 2 days)","nameField":true,"replyButtons":["Add to calendar","Yes, I’m in","Can’t make it","Maybe","Forward this invite"],"lit":[],"layout":"classic","palette":null,"hostAvatar":0}`

### short-landscape-1024x768
- 1024x1366: `{"ask":"Ask Maple Table Catering about insurance.","fit":{"askBottom":339,"height":768,"below":[],"controls":6}}`

## Distinct console errors

- `Failed to load resource: the server responded with a status of 401 (Unauthorized)`
- `Failed to load resource: the server responded with a status of 404 (Not Found)`

## HTTP errors seen (status, method, URL)

- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-ah38c1/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-rosa/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-rosa/announcements
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-rosa/invite-opens
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-rosa/communication/sent
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-rosa/guest-photos
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-apos-straight/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-apos-straight/announcements
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-apos-straight/invite-opens
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-9i0cnw/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-apos-curly/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-apos-curly/announcements
- 401 GET https://ngw-events-api.onrender.com/api/events/lc-apos-curly/invite-opens
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-8yu8kn/guest-threads
- 404 GET https://ngw-events-api.onrender.com/api/public/announcements/test-two-days
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-ot3ebx/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-7e6ovu/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-c7obo5/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-x7bueu/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-1zw54w/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-42iej6/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-3jjbui/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-jf7qsu/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-8gncm1/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-plykmu/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-ctjx7f/guest-threads
- 401 GET https://ngw-events-api.onrender.com/api/events/cust-mwuxx280-aslare/guest-threads

_ERR_BLOCKED_BY_CLIENT console lines are this check's own write guard aborting POSTs (below), not app faults._

## Writes the guard aborted

- none
