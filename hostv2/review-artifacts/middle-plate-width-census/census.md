# Middle-plate width census

Measured, not judged: the first top-level raised plate (>=240x100, outside the sidebar, leftmost then topmost) of every screen, per viewport and theme. `n/o` = could not open; `none` = opened, no raised plate found. Token = `--neu-mid-plate-max` (falls back to `--neu-sz-colMain`) read from the page.

## Summary (written from the tables below; re-read them before quoting)

**Method.** 60 viewport x theme captures (22 requested sizes plus the straddles below; light AND dark at 390x844, 768x1024, 820x1180, 1024x768, 1180x820, 1280x720, 1440x900, 1920x1080; dark only elsewhere, so light is **untested** at the other 44 captures). Seed: the Wanda sample, clock 2026-11-24. "First plate" = the leftmost-then-topmost raised box >=240x100 outside the sidebar. The page's own token reads 470 at EVERY size (it is defined globally), so 470 is only a rule on the rail stage at 1280 and up; on tabs it is not a rule and is not scored.

**Breakpoints straddled (width, from the min/max-width rules in neu-panel-top.css, neu-vp-shell.css, styles.css):** 359/360, 380/381, 400/401, 430/431, 479/480, 539/540, 599/600, 639/640, 699/700, 743/744, 767/768, 959/960, 1023/1024, 1199/1200, 1279/1280, 1439/1440, 1535/1536, 1599/1600; heights 699/700 (1280) and 899/900 (1440). styles.css also holds max-widths 648, 680, 720, 820, 860, 1008, 1360, 1480 that look like element caps, not viewport switches; they were not straddled (**untested**).

**Layout switches (measured).** Below 1024 the shell is tabs (data-shell=new, data-rail=0; bp mobile to 767, tablet 768+). At exactly 1024 it becomes rail+stage (data-shell=side, data-rail=1). 1024x1366 (iPad Pro 12.9 portrait) is therefore the rail layout, identical to 1024x768. Nothing else flips between 1024 and 2560.

**One width? Where the rail is on and the window is 1440 or wider: yes for the screens the owner's ruling covers.** Venue, Food, Money, Seats, Checklist, Calendar, Risks, Space & helpers are all 470 at 1439/1440, 1536, 1600, 1920, 2560 (Food and Money also at 1280). Not 470, by design or by drift: Date 780 (all rail sizes from 1180), Guests 367 (every rail size), Next step 640, Your plan 492 to 732 and Hiring 502 to 622 and Calls 664 to 904 (all three keep growing with the window up to 1920, then stop), Settings 404, Make it yours 744, Stuck? 820, The Day 300.

**Between 1024 and 1439 the first plate is NOT one width.** 1280x720 and 1279: Venue, Seats, Checklist, Calendar, Risks, Space are 424 to 435 (an even share with the plate beside them), Food and Money 470; 1366: 467 (even share); 1199/1200: 395 to 403 with Food and Money held at 400; 1180: 385 to 393. At 1024x768 the same screens are 642 (Venue), 527 (Seats), 400 (Money, Food), 336 (Calendar), 315 (Checklist), 311 (Risks): the widest and narrowest first plate differ by 2x on a 3-column screen.

**Tabs (phones and the tall iPad): one rule, widths follow the window.** Inset is 16 to 20px at phone sizes and 32px at 640 to 959; the first plate is the window minus the insets (390: 358 on Venue, Guests, Food, Risks, Calls; 354 Seats; 350 Next step; 300 The Day), so it grows 327 to 398 from 359 to 430 and holds 398 from 430 to 600, then 576 at 640 (a second step at the 640 rule), 704 at 768, 756 at 820, 770 at 834, 895 at 959. Seats stays 527 from 640 to 767 and then jumps to 704 at 768 (the floor-plan layout drops). The left edge is not one number on a phone screen: 16 (most), 18 (Seats), 20 (Next step), 45 (a centered card).

**Surfaces that are not plates.** At 390 many screens draw no raised plate (Your plan, Money, Space, Checklist, Calendar, After, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass read "none"). At 768 to 960 Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings and One-Event Pass open as sheets (a different surface, 680 to 704 wide, sheet inset 44), not pages; Messages and After read "none" at every rail size (no raised plate found there, not measured further). Those are the screens a width rule cannot be checked on with this method.

**Other flags the numbers show.** (1) 1280x699: Next step and Your plan jump to 860 (the short-window layout), and 1280x720 gives 490 and 332 for the same two: the height rule moves the plate. (2) 1366x1024 Calls: plate left 364, top 44 against 372 and 32 on the other screens (a 12px offset in both directions). (3) 1180x820 light Calendar (looked at): the right plate's title "Your plan by date" runs under the "+ Add a date" button. (4) Light and dark agreed on every first-plate width at the eight sizes where both ran, except Hiring at 1180x820 (dark 389; light could not open that row, a rail row not visible in time). One screen could not be opened in the whole census (n/o).

**Looked at (screenshots, jpeg, in this folder):** 1024x768 dark Who sits where and Your money; 1180x820 dark Venue; 1180x820 light Calendar; 768x1024 dark Who sits where and Your money; 1366x1024 dark Who sits where and Calls to make. In each, the measured plate was the plate I would point to (Seats' 527 at 1024 is the "Who sits where" plate; Money's 400 is the middle column; Calls' 590 is the question card). Not looked at: the phone sizes, 1440 and 1920, and most light shots.

**Could not measure.** Light theme at the 44 dark-only captures; the guest-facing pages; any plate under 240x100; screens that draw their content without a raised box (read "none"); the first plate's contents (this is width only, not a pass/fail on any screen).

## 359x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 311.4 | 319 | 339 |  |  | 359 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 39.5 | 236.2 | 280 | 319.5 |  |  | 359 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 327 | 343 |  |  | 359 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 327 | 343 |  |  | 359 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 327 | 343 |  |  | 359 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 327 | 343 |  |  | 359 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 323 | 341 |  |  | 359 | 470 | no |
| Checklist | tabs(mobile) | `button.neu-ck-step.is-next` | 24 | 335.2 | 311 | 335 |  |  | 359 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 327 | 343 |  |  | 359 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 351.3 | 327 | 343 |  |  | 359 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 327 | 343 |  |  | 359 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 319 | 339 |  |  | 359 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 359 | 470 | no |

## 360x780 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 311.4 | 320 | 340 |  |  | 360 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 39.6 | 236.2 | 280.8 | 320.4 |  |  | 360 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 328 | 344 |  |  | 360 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 328 | 344 |  |  | 360 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 328 | 344 |  |  | 360 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 328 | 344 |  |  | 360 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 324 | 342 |  |  | 360 | 470 | no |
| Checklist | tabs(mobile) | `button.neu-ck-step.is-next` | 24 | 335.2 | 312 | 336 |  |  | 360 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 328 | 344 |  |  | 360 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 351.3 | 328 | 344 |  |  | 360 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 328 | 344 |  |  | 360 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 320 | 340 |  |  | 360 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 360 | 470 | no |

## 375x812 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 335 | 355 |  |  | 375 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 41.3 | 236.2 | 292.5 | 333.8 |  |  | 375 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 343 | 359 |  |  | 375 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 343 | 359 |  |  | 375 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 343 | 359 |  |  | 375 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 343 | 359 |  |  | 375 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 339 | 357 |  |  | 375 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 343 | 359 |  |  | 375 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 343 | 359 |  |  | 375 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 343 | 359 |  |  | 375 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 335 | 355 |  |  | 375 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 375 | 470 | no |

## 380x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 340 | 360 |  |  | 380 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 41.8 | 236.2 | 296.4 | 338.2 |  |  | 380 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 348 | 364 |  |  | 380 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 348 | 364 |  |  | 380 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 348 | 364 |  |  | 380 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 348 | 364 |  |  | 380 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 344 | 362 |  |  | 380 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 348 | 364 |  |  | 380 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 348 | 364 |  |  | 380 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 348 | 364 |  |  | 380 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 340 | 360 |  |  | 380 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 380 | 470 | no |

## 381x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 341 | 361 |  |  | 381 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 41.9 | 236.2 | 297.2 | 339.1 |  |  | 381 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 349 | 365 |  |  | 381 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 349 | 365 |  |  | 381 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 349 | 365 |  |  | 381 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 349 | 365 |  |  | 381 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 345 | 363 |  |  | 381 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 349 | 365 |  |  | 381 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 349 | 365 |  |  | 381 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 349 | 365 |  |  | 381 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 341 | 361 |  |  | 381 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 381 | 470 | no |

## 390x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 350 | 370 |  |  | 390 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 45 | 236.2 | 300 | 345 |  |  | 390 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 358 | 374 |  |  | 390 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 358 | 374 |  |  | 390 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 358 | 374 |  |  | 390 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 358 | 374 |  |  | 390 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 354 | 372 |  |  | 390 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 358 | 374 |  |  | 390 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 358 | 374 |  |  | 390 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 358 | 374 |  |  | 390 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 350 | 370 |  |  | 390 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |

## 390x844 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 350 | 370 |  |  | 390 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 45 | 236.2 | 300 | 345 |  |  | 390 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 358 | 374 |  |  | 390 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 358 | 374 |  |  | 390 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 134.4 | 358 | 374 |  |  | 390 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 358 | 374 |  |  | 390 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 354 | 372 |  |  | 390 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 358 | 374 |  |  | 390 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 358 | 374 |  |  | 390 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 358 | 374 |  |  | 390 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 188.8 | 350 | 370 |  |  | 390 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 390 | 470 | no |

## 400x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 360 | 380 |  |  | 400 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 50 | 236.2 | 300 | 350 |  |  | 400 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 368 | 384 |  |  | 400 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 368 | 384 |  |  | 400 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 114 | 368 | 384 |  |  | 400 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 368 | 384 |  |  | 400 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 364 | 382 |  |  | 400 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 368 | 384 |  |  | 400 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 368 | 384 |  |  | 400 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 368 | 384 |  |  | 400 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 360 | 380 |  |  | 400 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 400 | 470 | no |

## 401x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 361 | 381 |  |  | 401 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 50.5 | 236.2 | 300 | 350.5 |  |  | 401 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 369 | 385 |  |  | 401 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 369 | 385 |  |  | 401 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 114 | 369 | 385 |  |  | 401 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 369 | 385 |  |  | 401 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 365 | 383 |  |  | 401 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 369 | 385 |  |  | 401 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 369 | 385 |  |  | 401 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 369 | 385 |  |  | 401 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 361 | 381 |  |  | 401 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 401 | 470 | no |

## 412x915 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 372 | 392 |  |  | 412 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 56 | 236.2 | 300 | 356 |  |  | 412 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 380 | 396 |  |  | 412 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 380 | 396 |  |  | 412 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 114 | 380 | 396 |  |  | 412 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 380 | 396 |  |  | 412 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 376 | 394 |  |  | 412 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 380 | 396 |  |  | 412 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 380 | 396 |  |  | 412 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 380 | 396 |  |  | 412 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 372 | 392 |  |  | 412 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 412 | 470 | no |

## 430x860 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 390 | 410 |  |  | 430 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 65 | 236.2 | 300 | 365 |  |  | 430 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 398 | 414 |  |  | 430 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 398 | 414 |  |  | 430 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 114 | 398 | 414 |  |  | 430 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 398 | 414 |  |  | 430 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 394 | 412 |  |  | 430 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 398 | 414 |  |  | 430 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 398 | 414 |  |  | 430 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 398 | 414 |  |  | 430 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 390 | 410 |  |  | 430 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |

## 430x932 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 390 | 410 |  |  | 430 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 65 | 236.2 | 300 | 365 |  |  | 430 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16 | 257 | 398 | 414 |  |  | 430 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16 | 156 | 398 | 414 |  |  | 430 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16 | 114 | 398 | 414 |  |  | 430 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16 | 324.8 | 398 | 414 |  |  | 430 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18 | 193.2 | 394 | 412 |  |  | 430 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16 | 126 | 398 | 414 |  |  | 430 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16 | 330.9 | 398 | 414 |  |  | 430 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16 | 337.9 | 398 | 414 |  |  | 430 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 390 | 410 |  |  | 430 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 430 | 470 | no |

## 431x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 391 | 411 |  |  | 431 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 65.5 | 236.2 | 300 | 365.5 |  |  | 431 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 16.5 | 257 | 398 | 414.5 |  |  | 431 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 16.5 | 156 | 398 | 414.5 |  |  | 431 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 16.5 | 114 | 398 | 414.5 |  |  | 431 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 16.5 | 324.8 | 398 | 414.5 |  |  | 431 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 18.5 | 193.2 | 394 | 412.5 |  |  | 431 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 16.5 | 126 | 398 | 414.5 |  |  | 431 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 16.5 | 330.9 | 398 | 414.5 |  |  | 431 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 16.5 | 337.9 | 398 | 414.5 |  |  | 431 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 391 | 411 |  |  | 431 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 431 | 470 | no |

## 479x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 439 | 459 |  |  | 479 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 89.5 | 236.2 | 300 | 389.5 |  |  | 479 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 40.5 | 257 | 398 | 438.5 |  |  | 479 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 40.5 | 156 | 398 | 438.5 |  |  | 479 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 40.5 | 114 | 398 | 438.5 |  |  | 479 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 40.5 | 324.8 | 398 | 438.5 |  |  | 479 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 42.5 | 193.2 | 394 | 436.5 |  |  | 479 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 40.5 | 126 | 398 | 438.5 |  |  | 479 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 40.5 | 330.9 | 398 | 438.5 |  |  | 479 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 40.5 | 337.9 | 398 | 438.5 |  |  | 479 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 439 | 459 |  |  | 479 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 479 | 470 | no |

## 480x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 440 | 460 |  |  | 480 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 90 | 236.2 | 300 | 390 |  |  | 480 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 41 | 257 | 398 | 439 |  |  | 480 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 41 | 156 | 398 | 439 |  |  | 480 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 41 | 114 | 398 | 439 |  |  | 480 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 41 | 324.8 | 398 | 439 |  |  | 480 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 43 | 193.2 | 394 | 437 |  |  | 480 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 41 | 126 | 398 | 439 |  |  | 480 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 41 | 330.9 | 398 | 439 |  |  | 480 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 41 | 337.9 | 398 | 439 |  |  | 480 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 440 | 460 |  |  | 480 | 470 | no |
| Settings | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 480 | 470 | no |

## 539x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 499 | 519 |  |  | 539 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 119.5 | 236.2 | 300 | 419.5 |  |  | 539 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 70.5 | 257 | 398 | 468.5 |  |  | 539 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 70.5 | 156 | 398 | 468.5 |  |  | 539 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 70.5 | 114 | 398 | 468.5 |  |  | 539 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 70.5 | 324.8 | 398 | 468.5 |  |  | 539 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 72.5 | 193.2 | 394 | 466.5 |  |  | 539 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 70.5 | 126 | 398 | 468.5 |  |  | 539 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 70.5 | 330.9 | 398 | 468.5 |  |  | 539 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 70.5 | 337.9 | 398 | 468.5 |  |  | 539 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 499 | 519 |  |  | 539 | 470 | no |
| Settings | tabs(mobile) | `button.neu-set-key` | 20 | 144.1 | 243.5 | 263.5 |  | 12 | 539 | 470 | yes |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 539 | 470 | no |

## 540x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 500 | 520 |  |  | 540 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 120 | 236.2 | 300 | 420 |  |  | 540 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 71 | 257 | 398 | 469 |  |  | 540 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 71 | 156 | 398 | 469 |  |  | 540 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 71 | 114 | 398 | 469 |  |  | 540 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 71 | 324.8 | 398 | 469 |  |  | 540 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 73 | 193.2 | 394 | 467 |  |  | 540 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 71 | 126 | 398 | 469 |  |  | 540 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 71 | 330.9 | 398 | 469 |  |  | 540 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 71 | 337.9 | 398 | 469 |  |  | 540 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 500 | 520 |  |  | 540 | 470 | no |
| Settings | tabs(mobile) | `button.neu-set-key` | 20 | 144.1 | 244 | 264 |  | 12 | 540 | 470 | yes |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 540 | 470 | no |

## 599x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 559 | 579 |  |  | 599 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 149.5 | 236.2 | 300 | 449.5 |  |  | 599 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 100.5 | 257 | 398 | 498.5 |  |  | 599 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 100.5 | 156 | 398 | 498.5 |  |  | 599 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 100.5 | 114 | 398 | 498.5 |  |  | 599 | 470 | no |
| Money | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 100.5 | 324.8 | 398 | 498.5 |  |  | 599 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 102.5 | 193.2 | 394 | 496.5 |  |  | 599 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 100.5 | 126 | 398 | 498.5 |  |  | 599 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 100.5 | 330.9 | 398 | 498.5 |  |  | 599 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 100.5 | 337.9 | 398 | 498.5 |  |  | 599 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 559 | 579 |  |  | 599 | 470 | no |
| Settings | tabs(mobile) | `button.neu-set-key` | 20 | 144.1 | 273.5 | 293.5 |  | 12 | 599 | 470 | yes |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 599 | 470 | no |

## 600x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 312.5 | 560 | 580 |  |  | 600 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 150 | 236.2 | 300 | 450 |  |  | 600 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 101 | 257 | 398 | 499 |  |  | 600 | 470 | no |
| Guests | tabs(mobile) | `div.neu-g-sentence` | 101 | 156 | 398 | 499 |  |  | 600 | 470 | no |
| Food | tabs(mobile) | `div.gk-card` | 101 | 114 | 398 | 499 |  |  | 600 | 470 | no |
| Money | tabs(mobile) | `section.neu-wq-card` | 103 | 267.6 | 394 | 497 |  |  | 600 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 101 | 324.8 | 398 | 499 |  |  | 600 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 103 | 193.2 | 394 | 497 |  |  | 600 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 101 | 126 | 398 | 499 |  |  | 600 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 101 | 330.9 | 398 | 499 |  |  | 600 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 101 | 337.9 | 398 | 499 |  |  | 600 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 560 | 580 |  |  | 600 | 470 | no |
| Settings | tabs(mobile) | `button.neu-set-key` | 20 | 144.1 | 274 | 294 |  | 12 | 600 | 470 | yes |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 600 | 470 | no |

## 639x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(mobile) | `article.card.hero-card` | 20 | 315 | 599 | 619 |  |  | 639 | 470 | no |
| Your plan | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| The Day | tabs(mobile) | `div.neu-dial` | 169.5 | 236.2 | 300 | 469.5 |  |  | 639 | 470 | no |
| After | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Venue | tabs(mobile) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 575 | 607 |  |  | 639 | 470 | no |
| Guests | tabs(mobile) | `div.gk-card` | 24 | 165 | 591 | 615 |  |  | 639 | 470 | no |
| Food | tabs(mobile) | `section.neu-vp-step` | 32 | 126 | 575 | 607 |  |  | 639 | 470 | no |
| Money | tabs(mobile) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 575 | 607 |  |  | 639 | 470 | no |
| Hiring | tabs(mobile) | `div.neu-hr-card` | 32 | 336.8 | 575 | 607 |  |  | 639 | 470 | no |
| Space & helpers | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Seats | tabs(mobile) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 639 | 470 | no |
| Checklist | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Calendar | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Calls | tabs(mobile) | `div.neu-calls-card` | 32 | 138 | 575 | 607 |  |  | 639 | 470 | no |
| Risks | tabs(mobile) | `div.gk-card` | 32 | 342.9 | 575 | 607 |  |  | 639 | 470 | no |
| Messages | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Travel | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Split | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Make it yours | tabs(mobile) | `div.grp.gk-card` | 32 | 349.9 | 575 | 607 |  |  | 639 | 470 | no |
| Family | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Co-hosts | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Ask | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |
| Stuck? | tabs(mobile) | `section.neu-stuck-plate` | 20 | 168.5 | 599 | 619 |  |  | 639 | 470 | no |
| Settings | tabs(mobile) | `button.neu-set-key` | 20 | 144.1 | 293.5 | 313.5 |  | 12 | 639 | 470 | yes |
| One-Event Pass | tabs(mobile) | none |  |  |  |  |  |  | 639 | 470 | no |

## 640x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `article.card.hero-card` | 48 | 473.9 | 544 | 592 |  |  | 640 | 470 | no |
| Your plan | tabs(tablet) | none |  |  |  |  |  |  | 640 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 170 | 288.2 | 300 | 470 |  |  | 640 | 470 | no |
| After | tabs(tablet) | none |  |  |  |  |  |  | 640 | 470 | no |
| Venue | tabs(tablet) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 576 | 608 |  |  | 640 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 24 | 165 | 592 | 616 |  |  | 640 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 576 | 608 |  |  | 640 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 576 | 608 |  |  | 640 | 470 | no |
| Hiring | tabs(tablet) | `div.neu-hr-card` | 32 | 336.8 | 576 | 608 |  |  | 640 | 470 | no |
| Space & helpers | tabs(tablet) | none |  |  |  |  |  |  | 640 | 470 | no |
| Seats | tabs(tablet) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 640 | 470 | no |
| Checklist | tabs(tablet) | none |  |  |  |  |  |  | 640 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet` | 40 | 67.5 | 560 | 600 |  |  | 640 | 470 | no |
| Calls | tabs(tablet) | `div.neu-calls-card` | 32 | 138 | 576 | 608 |  |  | 640 | 470 | no |
| Risks | tabs(tablet) | `div.gk-card` | 32 | 342.9 | 576 | 608 |  |  | 640 | 470 | no |
| Messages | tabs(tablet) | none |  |  |  |  |  |  | 640 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 40 | 178.2 | 560 | 600 |  |  | 640 | 470 | no |
| Split | tabs(tablet) | `div.sheet` | 40 | 149.2 | 560 | 600 |  |  | 640 | 470 | no |
| Make it yours | tabs(tablet) | `div.grp.gk-card` | 32 | 349.9 | 576 | 608 |  |  | 640 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 40 | 225.2 | 560 | 600 |  |  | 640 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 40 | 227.2 | 560 | 600 |  |  | 640 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 40 | 223.4 | 560 | 600 |  |  | 640 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 40 | 173.7 | 560 | 600 |  |  | 640 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 40 | 80.9 | 560 | 600 |  |  | 640 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 40 | 135.8 | 560 | 600 |  |  | 640 | 470 | no |

## 699x844 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `article.card.hero-card` | 48 | 456.5 | 603 | 651 |  |  | 699 | 470 | no |
| Your plan | tabs(tablet) | none |  |  |  |  |  |  | 699 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 199.5 | 288.2 | 300 | 499.5 |  |  | 699 | 470 | no |
| After | tabs(tablet) | none |  |  |  |  |  |  | 699 | 470 | no |
| Venue | tabs(tablet) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 635 | 667 |  |  | 699 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 24 | 165 | 651 | 675 |  |  | 699 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 635 | 667 |  |  | 699 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 635 | 667 |  |  | 699 | 470 | no |
| Hiring | tabs(tablet) | `div.neu-hr-card` | 32 | 336.8 | 635 | 667 |  |  | 699 | 470 | no |
| Space & helpers | tabs(tablet) | none |  |  |  |  |  |  | 699 | 470 | no |
| Seats | tabs(tablet) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 699 | 470 | no |
| Checklist | tabs(tablet) | none |  |  |  |  |  |  | 699 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet` | 40 | 67.5 | 619 | 659 |  |  | 699 | 470 | no |
| Calls | tabs(tablet) | `div.neu-calls-card` | 32 | 138 | 635 | 667 |  |  | 699 | 470 | no |
| Risks | tabs(tablet) | `div.gk-card` | 32 | 342.9 | 635 | 667 |  |  | 699 | 470 | no |
| Messages | tabs(tablet) | none |  |  |  |  |  |  | 699 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 40 | 187.7 | 619 | 659 |  |  | 699 | 470 | no |
| Split | tabs(tablet) | `div.sheet` | 40 | 149.2 | 619 | 659 |  |  | 699 | 470 | no |
| Make it yours | tabs(tablet) | `div.grp.gk-card` | 32 | 349.9 | 635 | 667 |  |  | 699 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 40 | 225.2 | 619 | 659 |  |  | 699 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 40 | 227.2 | 619 | 659 |  |  | 699 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 40 | 223.4 | 619 | 659 |  |  | 699 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 40 | 173.7 | 619 | 659 |  |  | 699 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 40 | 80.9 | 619 | 659 |  |  | 699 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 40 | 144.3 | 619 | 659 |  |  | 699 | 470 | no |

## 700x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `article.card.hero-card` | 48 | 456.6 | 604 | 652 |  |  | 700 | 470 | no |
| Your plan | tabs(tablet) | none |  |  |  |  |  |  | 700 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 200 | 288.2 | 300 | 500 |  |  | 700 | 470 | no |
| After | tabs(tablet) | none |  |  |  |  |  |  | 700 | 470 | no |
| Venue | tabs(tablet) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 636 | 668 |  |  | 700 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 24 | 165 | 652 | 676 |  |  | 700 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 636 | 668 |  |  | 700 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 636 | 668 |  |  | 700 | 470 | no |
| Hiring | tabs(tablet) | `div.neu-hr-card` | 32 | 336.8 | 636 | 668 |  |  | 700 | 470 | no |
| Space & helpers | tabs(tablet) | none |  |  |  |  |  |  | 700 | 470 | no |
| Seats | tabs(tablet) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 700 | 470 | no |
| Checklist | tabs(tablet) | none |  |  |  |  |  |  | 700 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet` | 40 | 132 | 620 | 660 |  |  | 700 | 470 | no |
| Calls | tabs(tablet) | `div.neu-calls-card` | 32 | 138 | 636 | 668 |  |  | 700 | 470 | no |
| Risks | tabs(tablet) | `div.gk-card` | 32 | 342.9 | 636 | 668 |  |  | 700 | 470 | no |
| Messages | tabs(tablet) | none |  |  |  |  |  |  | 700 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 40 | 277.7 | 620 | 660 |  |  | 700 | 470 | no |
| Split | tabs(tablet) | `div.sheet` | 40 | 239.2 | 620 | 660 |  |  | 700 | 470 | no |
| Make it yours | tabs(tablet) | `div.grp.gk-card` | 32 | 349.9 | 636 | 668 |  |  | 700 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 40 | 315.2 | 620 | 660 |  |  | 700 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 40 | 317.2 | 620 | 660 |  |  | 700 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 40 | 313.4 | 620 | 660 |  |  | 700 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 40 | 263.7 | 620 | 660 |  |  | 700 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 40 | 170.9 | 620 | 660 |  |  | 700 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 40 | 234.3 | 620 | 660 |  |  | 700 | 470 | no |

## 743x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `article.card.hero-card` | 48 | 459.4 | 647 | 695 |  |  | 743 | 470 | no |
| Your plan | tabs(tablet) | none |  |  |  |  |  |  | 743 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 221.5 | 288.2 | 300 | 521.5 |  |  | 743 | 470 | no |
| After | tabs(tablet) | none |  |  |  |  |  |  | 743 | 470 | no |
| Venue | tabs(tablet) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 679 | 711 |  |  | 743 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 31.5 | 165 | 680 | 711.5 |  |  | 743 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 679 | 711 |  |  | 743 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 679 | 711 |  |  | 743 | 470 | no |
| Hiring | tabs(tablet) | `div.neu-hr-card` | 32 | 336.8 | 679 | 711 |  |  | 743 | 470 | no |
| Space & helpers | tabs(tablet) | none |  |  |  |  |  |  | 743 | 470 | no |
| Seats | tabs(tablet) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 743 | 470 | no |
| Checklist | tabs(tablet) | none |  |  |  |  |  |  | 743 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet` | 40 | 132 | 663 | 703 |  |  | 743 | 470 | no |
| Calls | tabs(tablet) | `div.neu-calls-card` | 32 | 138 | 679 | 711 |  |  | 743 | 470 | no |
| Risks | tabs(tablet) | `div.gk-card` | 32 | 342.9 | 679 | 711 |  |  | 743 | 470 | no |
| Messages | tabs(tablet) | none |  |  |  |  |  |  | 743 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 40 | 277.7 | 663 | 703 |  |  | 743 | 470 | no |
| Split | tabs(tablet) | `div.sheet` | 40 | 239.2 | 663 | 703 |  |  | 743 | 470 | no |
| Make it yours | tabs(tablet) | `div.grp.gk-card` | 32 | 349.9 | 679 | 711 |  |  | 743 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 40 | 315.2 | 663 | 703 |  |  | 743 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 40 | 317.2 | 663 | 703 |  |  | 743 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 40 | 313.4 | 663 | 703 |  |  | 743 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 40 | 263.7 | 663 | 703 |  |  | 743 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 40 | 170.9 | 663 | 703 |  |  | 743 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 40 | 242.8 | 663 | 703 |  |  | 743 | 470 | no |

## 744x1133 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `article.card.hero-card` | 48 | 459.4 | 648 | 696 |  |  | 744 | 470 | no |
| Your plan | tabs(tablet) | none |  |  |  |  |  |  | 744 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 222 | 288.2 | 300 | 522 |  |  | 744 | 470 | no |
| After | tabs(tablet) | none |  |  |  |  |  |  | 744 | 470 | no |
| Venue | tabs(tablet) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 680 | 712 |  |  | 744 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 680 | 712 |  |  | 744 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 680 | 712 |  |  | 744 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 680 | 712 |  |  | 744 | 470 | no |
| Hiring | tabs(tablet) | `div.neu-hr-card` | 32 | 336.8 | 680 | 712 |  |  | 744 | 470 | no |
| Space & helpers | tabs(tablet) | none |  |  |  |  |  |  | 744 | 470 | no |
| Seats | tabs(tablet) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 744 | 470 | no |
| Checklist | tabs(tablet) | none |  |  |  |  |  |  | 744 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet` | 40 | 186.5 | 664 | 704 |  |  | 744 | 470 | no |
| Calls | tabs(tablet) | `div.neu-calls-card` | 32 | 138 | 680 | 712 |  |  | 744 | 470 | no |
| Risks | tabs(tablet) | `div.gk-card` | 32 | 342.9 | 680 | 712 |  |  | 744 | 470 | no |
| Messages | tabs(tablet) | none |  |  |  |  |  |  | 744 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 40 | 332.2 | 664 | 704 |  |  | 744 | 470 | no |
| Split | tabs(tablet) | `div.sheet` | 40 | 293.7 | 664 | 704 |  |  | 744 | 470 | no |
| Make it yours | tabs(tablet) | `div.grp.gk-card` | 32 | 349.9 | 680 | 712 |  |  | 744 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 40 | 369.7 | 664 | 704 |  |  | 744 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 40 | 371.7 | 664 | 704 |  |  | 744 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 40 | 367.9 | 664 | 704 |  |  | 744 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 40 | 318.2 | 664 | 704 |  |  | 744 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 40 | 225.4 | 664 | 704 |  |  | 744 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 40 | 297.3 | 664 | 704 |  |  | 744 | 470 | no |

## 767x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `article.card.hero-card` | 48 | 460.9 | 671 | 719 |  |  | 767 | 470 | no |
| Your plan | tabs(tablet) | none |  |  |  |  |  |  | 767 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 233.5 | 288.2 | 300 | 533.5 |  |  | 767 | 470 | no |
| After | tabs(tablet) | none |  |  |  |  |  |  | 767 | 470 | no |
| Venue | tabs(tablet) | `div.neu-day-ask.neu-vn-ask` | 32 | 236 | 703 | 735 |  |  | 767 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 43.5 | 165 | 680 | 723.5 |  |  | 767 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 703 | 735 |  |  | 767 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 703 | 735 |  |  | 767 | 470 | no |
| Hiring | tabs(tablet) | `div.neu-hr-card` | 32 | 336.8 | 703 | 735 |  |  | 767 | 470 | no |
| Space & helpers | tabs(tablet) | none |  |  |  |  |  |  | 767 | 470 | no |
| Seats | tabs(tablet) | `div.gk-card.neu-handoff` | 34 | 205.2 | 527 | 561 |  |  | 767 | 470 | no |
| Checklist | tabs(tablet) | none |  |  |  |  |  |  | 767 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet` | 43.5 | 132 | 680 | 723.5 |  |  | 767 | 470 | no |
| Calls | tabs(tablet) | `div.neu-calls-card` | 32 | 138 | 703 | 735 |  |  | 767 | 470 | no |
| Risks | tabs(tablet) | `div.gk-card` | 32 | 342.9 | 703 | 735 |  |  | 767 | 470 | no |
| Messages | tabs(tablet) | none |  |  |  |  |  |  | 767 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 43.5 | 277.7 | 680 | 723.5 |  |  | 767 | 470 | no |
| Split | tabs(tablet) | `div.sheet` | 43.5 | 239.2 | 680 | 723.5 |  |  | 767 | 470 | no |
| Make it yours | tabs(tablet) | `div.grp.gk-card` | 32 | 349.9 | 703 | 735 |  |  | 767 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 43.5 | 323.7 | 680 | 723.5 |  |  | 767 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 43.5 | 317.2 | 680 | 723.5 |  |  | 767 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 43.5 | 313.4 | 680 | 723.5 |  |  | 767 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 43.5 | 263.7 | 680 | 723.5 |  |  | 767 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 43.5 | 170.9 | 680 | 723.5 |  |  | 767 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 43.5 | 242.8 | 680 | 723.5 |  |  | 767 | 470 | no |

## 768x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 219 | 688 | 728 |  |  | 768 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 688 | 728 |  |  | 768 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 234 | 288.2 | 300 | 534 |  |  | 768 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 48 | 72 | 672 | 720 |  |  | 768 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 704 | 736 |  |  | 768 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 704 | 736 |  |  | 768 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 704 | 736 |  |  | 768 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 704 | 736 |  |  | 768 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 44 | 277.7 | 680 | 724 |  |  | 768 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 704 | 736 |  |  | 768 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 704 | 736 |  |  | 768 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 44 | 323.7 | 680 | 724 |  |  | 768 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 44 | 317.2 | 680 | 724 |  |  | 768 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 44 | 313.4 | 680 | 724 |  |  | 768 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 44 | 263.7 | 680 | 724 |  |  | 768 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 44 | 170.9 | 680 | 724 |  |  | 768 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 44 | 242.8 | 680 | 724 |  |  | 768 | 470 | no |

## 768x1024 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 219 | 688 | 728 |  |  | 768 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 688 | 728 |  |  | 768 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 234 | 288.2 | 300 | 534 |  |  | 768 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 48 | 72 | 672 | 720 |  |  | 768 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 704 | 736 |  |  | 768 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 704 | 736 |  |  | 768 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 704 | 736 |  |  | 768 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 704 | 736 |  |  | 768 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 704 | 736 |  |  | 768 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 44 | 277.7 | 680 | 724 |  |  | 768 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 704 | 736 |  |  | 768 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 704 | 736 |  |  | 768 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 44 | 323.7 | 680 | 724 |  |  | 768 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 44 | 317.2 | 680 | 724 |  |  | 768 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 44 | 313.4 | 680 | 724 |  |  | 768 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 44 | 263.7 | 680 | 724 |  |  | 768 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 44 | 170.9 | 680 | 724 |  |  | 768 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 44 | 242.8 | 680 | 724 |  |  | 768 | 470 | no |

## 820x1180 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 219 | 740 | 780 |  |  | 820 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 740 | 780 |  |  | 820 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 260 | 288.2 | 300 | 560 |  |  | 820 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 48 | 72 | 724 | 772 |  |  | 820 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 756 | 788 |  |  | 820 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 756 | 788 |  |  | 820 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 756 | 788 |  |  | 820 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 756 | 788 |  |  | 820 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 70 | 355.7 | 680 | 750 |  |  | 820 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 756 | 788 |  |  | 820 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 756 | 788 |  |  | 820 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 70 | 401.7 | 680 | 750 |  |  | 820 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 70 | 395.2 | 680 | 750 |  |  | 820 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 70 | 391.4 | 680 | 750 |  |  | 820 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 70 | 341.7 | 680 | 750 |  |  | 820 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 70 | 248.9 | 680 | 750 |  |  | 820 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 70 | 320.8 | 680 | 750 |  |  | 820 | 470 | no |

## 820x1180 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 219 | 740 | 780 |  |  | 820 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 740 | 780 |  |  | 820 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 260 | 288.2 | 300 | 560 |  |  | 820 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 48 | 72 | 724 | 772 |  |  | 820 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 756 | 788 |  |  | 820 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 756 | 788 |  |  | 820 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 756 | 788 |  |  | 820 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 756 | 788 |  |  | 820 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 756 | 788 |  |  | 820 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 70 | 355.7 | 680 | 750 |  |  | 820 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 756 | 788 |  |  | 820 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 756 | 788 |  |  | 820 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 70 | 401.7 | 680 | 750 |  |  | 820 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 70 | 395.2 | 680 | 750 |  |  | 820 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 70 | 391.4 | 680 | 750 |  |  | 820 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 70 | 341.7 | 680 | 750 |  |  | 820 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 70 | 248.9 | 680 | 750 |  |  | 820 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 70 | 320.8 | 680 | 750 |  |  | 820 | 470 | no |

## 834x1194 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 219 | 754 | 794 |  |  | 834 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 754 | 794 |  |  | 834 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 267 | 288.2 | 300 | 567 |  |  | 834 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 48 | 72 | 738 | 786 |  |  | 834 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 770 | 802 |  |  | 834 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 770 | 802 |  |  | 834 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 770 | 802 |  |  | 834 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 770 | 802 |  |  | 834 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 770 | 802 |  |  | 834 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 77 | 362.7 | 680 | 757 |  |  | 834 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 770 | 802 |  |  | 834 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 770 | 802 |  |  | 834 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 77 | 408.7 | 680 | 757 |  |  | 834 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 77 | 402.2 | 680 | 757 |  |  | 834 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 77 | 398.4 | 680 | 757 |  |  | 834 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 77 | 348.7 | 680 | 757 |  |  | 834 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 77 | 255.9 | 680 | 757 |  |  | 834 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 77 | 327.8 | 680 | 757 |  |  | 834 | 470 | no |

## 959x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 208 | 879 | 919 |  |  | 959 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 879 | 919 |  |  | 959 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 329.5 | 288.2 | 300 | 629.5 |  |  | 959 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 48 | 72 | 863 | 911 |  |  | 959 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 780 | 812 |  |  | 959 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 895 | 927 |  |  | 959 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 895 | 927 |  |  | 959 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 895 | 927 |  |  | 959 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 959 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 959 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 959 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 959 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 895 | 927 |  |  | 959 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 959 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 959 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 895 | 927 |  |  | 959 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 139.5 | 277.7 | 680 | 819.5 |  |  | 959 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 895 | 927 |  |  | 959 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 780 | 812 |  |  | 959 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 139.5 | 323.7 | 680 | 819.5 |  |  | 959 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 139.5 | 317.2 | 680 | 819.5 |  |  | 959 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 139.5 | 313.4 | 680 | 819.5 |  |  | 959 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 139.5 | 263.7 | 680 | 819.5 |  |  | 959 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 139.5 | 170.9 | 680 | 819.5 |  |  | 959 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 139.5 | 242.8 | 680 | 819.5 |  |  | 959 | 470 | no |

## 960x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | tabs(tablet) | `div.ecenter` | 40 | 208 | 880 | 920 |  |  | 960 | 470 | no |
| Your plan | tabs(tablet) | `aside.neu-dp-plate` | 40 | 495.2 | 880 | 920 |  |  | 960 | 470 | no |
| The Day | tabs(tablet) | `div.neu-dial` | 330 | 288.2 | 300 | 630 |  |  | 960 | 470 | no |
| After | tabs(tablet) | `section.neu-af` | 64 | 72 | 832 | 896 |  |  | 960 | 470 | no |
| Venue | tabs(tablet) | `section.partpage` | 32 | 152 | 780 | 812 |  |  | 960 | 470 | no |
| Guests | tabs(tablet) | `div.gk-card` | 32 | 165 | 896 | 928 |  |  | 960 | 470 | no |
| Food | tabs(tablet) | `section.neu-vp-step` | 32 | 126 | 896 | 928 |  |  | 960 | 470 | no |
| Money | tabs(tablet) | `div.neu-vp-col.neu-vp-a` | 32 | 126 | 896 | 928 |  |  | 960 | 470 | no |
| Hiring | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 960 | 470 | no |
| Space & helpers | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 960 | 470 | no |
| Seats | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 960 | 470 | no |
| Checklist | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 960 | 470 | no |
| Calendar | tabs(tablet) | `div.sheet-body` | 32 | 24 | 896 | 928 |  |  | 960 | 470 | no |
| Calls | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 960 | 470 | no |
| Risks | tabs(tablet) | `section.partpage` | 32 | 126 | 780 | 812 |  |  | 960 | 470 | no |
| Messages | tabs(tablet) | `main.view` | 32 | 70 | 896 | 928 |  |  | 960 | 470 | no |
| Travel | tabs(tablet) | `div.sheet` | 140 | 277.7 | 680 | 820 |  |  | 960 | 470 | no |
| Split | tabs(tablet) | `div.sheet-body` | 32 | 24 | 896 | 928 |  |  | 960 | 470 | no |
| Make it yours | tabs(tablet) | `section.partpage` | 32 | 152 | 780 | 812 |  |  | 960 | 470 | no |
| Family | tabs(tablet) | `div.sheet` | 140 | 323.7 | 680 | 820 |  |  | 960 | 470 | no |
| Co-hosts | tabs(tablet) | `div.sheet` | 140 | 317.2 | 680 | 820 |  |  | 960 | 470 | no |
| Ask | tabs(tablet) | `div.sheet` | 140 | 313.4 | 680 | 820 |  |  | 960 | 470 | no |
| Stuck? | tabs(tablet) | `div.sheet` | 140 | 263.7 | 680 | 820 |  |  | 960 | 470 | no |
| Settings | tabs(tablet) | `div.sheet` | 140 | 170.9 | 680 | 820 |  |  | 960 | 470 | no |
| One-Event Pass | tabs(tablet) | `div.sheet` | 140 | 242.8 | 680 | 820 |  |  | 960 | 470 | no |

## 1023x768 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 341 | 687 | 28 |  | 733 | 470 | no |
| Your plan | rail+stage | `div.bento` | 712 | 52 | 283 | 995 | 394 |  | 733 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 520.5 | 179 | 300 | 820.5 | 202.5 |  | 733 | 470 | no |
| After | rail+stage | `section.neu-af` | 366 | 44 | 609 | 975 | 48 |  | 733 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 341 | 687 | 28 |  | 733 | 470 | no |
| Your plan | rail+stage | `div.bento` | 712 | 52 | 283 | 995 | 394 |  | 733 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 520.5 | 179 | 300 | 820.5 | 202.5 |  | 733 | 470 | no |
| After | rail+stage | `section.neu-af` | 366 | 44 | 609 | 975 | 48 |  | 733 | 470 | no |
| Date | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Venue | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Guests | rail+stage | `div.gk-card` | 350 | 67 | 641 | 991 | 32 |  | 733 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Hiring | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Space & helpers | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Seats | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Checklist | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Calendar | rail+stage | none |  |  |  |  |  |  | 733 | 470 | no |
| Calls | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Risks | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Messages | rail+stage | `main.view` | 350 | 70 | 641 | 991 | 32 |  | 733 | 470 | no |
| Travel | rail+stage | `div.sheet` | 6 | 153.7 | 680 | 686 | -312 |  | 733 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 733 | 470 | no |
| Make it yours | rail+stage | `section.partpage` | 350 | 28 | 641 | 991 | 32 |  | 733 | 470 | no |
| Family | rail+stage | `div.sheet` | 6 | 199.7 | 680 | 686 | -312 |  | 733 | 470 | no |
| Co-hosts | rail+stage | `div.sheet` | 6 | 193.2 | 680 | 686 | -312 |  | 733 | 470 | no |
| Ask | rail+stage | `div.sheet` | 6 | 189.4 | 680 | 686 | -312 |  | 733 | 470 | no |
| Stuck? | rail+stage | `div.sheet` | 6 | 135.7 | 680 | 686 | -312 |  | 733 | 470 | no |
| Settings | rail+stage | `div.sheet` | 6 | 61.4 | 680 | 686 | -312 |  | 733 | 470 | no |

## 1024x768 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 342 | 688 | 28 |  | 734 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 284 | 996 | 394 |  | 734 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 521 | 179 | 300 | 821 | 203 |  | 734 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 342 | 688 | 28 |  | 734 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 284 | 996 | 394 |  | 734 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 521 | 179 | 300 | 821 | 203 |  | 734 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 642 | 992 | 32 |  | 734 | 470 | no |
| Venue | rail+stage | `div.neu-day-ask.neu-vn-ask` | 350 | 112 | 642 | 992 | 32 |  | 734 | 470 | no |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 734 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 734 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 |  | 734 | 470 | no |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 311 | 657 | 28 | 28 | 734 | 470 | yes |
| Space & helpers | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Seats | rail+stage | `div.gk-card.neu-handoff` | 352 | 115.6 | 527 | 879 | 34 |  | 734 | 470 | no |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 315 | 657 | 24 | 28 | 734 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 336 | 682 | 28 | 28 | 734 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 658 | 1000 | 24 |  | 734 | 470 | no |
| Risks | rail+stage | `div.tablet.compact` | 346 | 12 | 311 | 657 | 28 | 28 | 734 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 642 | 992 | 32 |  | 734 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 146.5 | 638 | 1004 | 48 |  | 734 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 313 | 679 | 48 | 12 | 734 | 470 | yes |

## 1024x768 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 342 | 688 | 28 |  | 734 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 284 | 996 | 394 |  | 734 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 521 | 179 | 300 | 821 | 203 |  | 734 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 342 | 688 | 28 |  | 734 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 284 | 996 | 394 |  | 734 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 521 | 179 | 300 | 821 | 203 |  | 734 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 642 | 992 | 32 |  | 734 | 470 | no |
| Venue | rail+stage | `div.neu-day-ask.neu-vn-ask` | 350 | 112 | 642 | 992 | 32 |  | 734 | 470 | no |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 734 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 734 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 |  | 734 | 470 | no |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 311 | 657 | 28 | 28 | 734 | 470 | yes |
| Space & helpers | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Seats | rail+stage | `div.gk-card.neu-handoff` | 352 | 115.6 | 527 | 879 | 34 |  | 734 | 470 | no |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 315 | 657 | 24 | 28 | 734 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 336 | 682 | 28 | 28 | 734 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 658 | 1000 | 24 |  | 734 | 470 | no |
| Risks | rail+stage | `div.tablet.compact` | 346 | 12 | 311 | 657 | 28 | 28 | 734 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 642 | 992 | 32 |  | 734 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 146.5 | 638 | 1004 | 48 |  | 734 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 313 | 679 | 48 | 12 | 734 | 470 | yes |

## 1024x1366 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 342 | 688 | 28 |  | 734 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 284 | 996 | 394 |  | 734 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 521 | 179 | 300 | 821 | 203 |  | 734 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 342 | 688 | 28 |  | 734 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 284 | 996 | 394 |  | 734 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 521 | 179 | 300 | 821 | 203 |  | 734 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 642 | 992 | 32 |  | 734 | 470 | no |
| Venue | rail+stage | `div.neu-day-ask.neu-vn-ask` | 350 | 112 | 642 | 992 | 32 |  | 734 | 470 | no |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 734 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 734 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 |  | 734 | 470 | no |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 311 | 657 | 28 | 28 | 734 | 470 | yes |
| Space & helpers | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Seats | rail+stage | `div.gk-card.neu-handoff` | 352 | 115.6 | 527 | 879 | 34 |  | 734 | 470 | no |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 315 | 657 | 24 | 28 | 734 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 336 | 682 | 28 | 28 | 734 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 658 | 1000 | 24 |  | 734 | 470 | no |
| Risks | rail+stage | `div.tablet.compact` | 346 | 12 | 311 | 657 | 28 | 28 | 734 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 642 | 992 | 32 |  | 734 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 734 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 146.5 | 638 | 1004 | 48 |  | 734 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 313 | 679 | 48 | 12 | 734 | 470 | yes |

## 1133x744 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 451 | 797 | 28 |  | 843 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 393 | 1105 | 394 |  | 843 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 575.5 | 179 | 300 | 875.5 | 257.5 |  | 843 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 451 | 797 | 28 |  | 843 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 393 | 1105 | 394 |  | 843 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 575.5 | 179 | 300 | 875.5 | 257.5 |  | 843 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 751 | 1101 | 32 |  | 843 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 361.5 | 711.5 | 32 | 28 | 843 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 843 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 843 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 843 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 365.5 | 711.5 | 28 | 28 | 843 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 361.5 | 711.5 | 32 | 28 | 843 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 361.5 | 711.5 | 32 | 28 | 843 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 369.5 | 711.5 | 24 | 28 | 843 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 397 | 743 | 28 | 28 | 843 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 767 | 1109 | 24 |  | 843 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 361.5 | 711.5 | 32 | 28 | 843 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 751 | 1101 | 32 |  | 843 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 843 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 747 | 1113 | 48 |  | 843 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 367.5 | 733.5 | 48 | 12 | 843 | 470 | yes |

## 1180x820 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 498 | 844 | 28 |  | 890 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 440 | 1152 | 394 |  | 890 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 599 | 179 | 300 | 899 | 281 |  | 890 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 498 | 844 | 28 |  | 890 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 440 | 1152 | 394 |  | 890 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 599 | 179 | 300 | 899 | 281 |  | 890 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 780 | 1130 | 32 |  | 890 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 890 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 890 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 890 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 389 | 735 | 28 | 28 | 890 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 393 | 735 | 24 | 28 | 890 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 423.4 | 769.4 | 28 | 28 | 890 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 814 | 1156 | 24 |  | 890 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 780 | 1130 | 32 |  | 890 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 794 | 1160 | 48 |  | 890 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 391 | 757 | 48 | 12 | 890 | 470 | yes |

## 1180x820 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 498 | 844 | 28 |  | 890 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 440 | 1152 | 394 |  | 890 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 599 | 179 | 300 | 899 | 281 |  | 890 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 498 | 844 | 28 |  | 890 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 440 | 1152 | 394 |  | 890 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 599 | 179 | 300 | 899 | 281 |  | 890 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 780 | 1130 | 32 |  | 890 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 890 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 890 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 890 | 470 | yes |
| Hiring | could not open: locator.click: Timeout 6000ms exceeded. | Call log: |   - waiting for locator('.srail-row:not([data-shell-plan])').filter({ hasText: 'People you’re hiring' }).visible().first() | | | | | | | | | | |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 393 | 735 | 24 | 28 | 890 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 423.4 | 769.4 | 28 | 28 | 890 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 814 | 1156 | 24 |  | 890 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 385 | 735 | 32 | 28 | 890 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 780 | 1130 | 32 |  | 890 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 890 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 794 | 1160 | 48 |  | 890 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 391 | 757 | 48 | 12 | 890 | 470 | yes |

## 1194x834 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 512 | 858 | 28 |  | 904 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 454 | 1166 | 394 |  | 904 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 606 | 179 | 300 | 906 | 288 |  | 904 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 512 | 858 | 28 |  | 904 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 454 | 1166 | 394 |  | 904 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 606 | 179 | 300 | 906 | 288 |  | 904 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 780 | 1130 | 32 |  | 904 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 392 | 742 | 32 | 28 | 904 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 904 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 904 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 904 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 396 | 742 | 28 | 28 | 904 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 392 | 742 | 32 | 28 | 904 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 392 | 742 | 32 | 28 | 904 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 400 | 742 | 24 | 28 | 904 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 431.2 | 777.2 | 28 | 28 | 904 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 828 | 1170 | 24 |  | 904 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 392 | 742 | 32 | 28 | 904 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 780 | 1130 | 32 |  | 904 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 904 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 808 | 1174 | 48 |  | 904 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 398 | 764 | 48 | 12 | 904 | 470 | yes |

## 1199x768 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 517 | 863 | 28 |  | 909 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 459 | 1171 | 394 |  | 909 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 608.5 | 179 | 300 | 908.5 | 290.5 |  | 909 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 517 | 863 | 28 |  | 909 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 459 | 1171 | 394 |  | 909 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 608.5 | 179 | 300 | 908.5 | 290.5 |  | 909 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 780 | 1130 | 32 |  | 909 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 394.5 | 744.5 | 32 | 28 | 909 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 909 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 909 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 909 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 398.5 | 744.5 | 28 | 28 | 909 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 394.5 | 744.5 | 32 | 28 | 909 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 394.5 | 744.5 | 32 | 28 | 909 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 402.5 | 744.5 | 24 | 28 | 909 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 434 | 780 | 28 | 28 | 909 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 833 | 1175 | 24 |  | 909 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 394.5 | 744.5 | 32 | 28 | 909 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 780 | 1130 | 32 |  | 909 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 909 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 813 | 1179 | 48 |  | 909 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 400.5 | 766.5 | 48 | 12 | 909 | 470 | yes |

## 1200x768 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 518 | 864 | 28 |  | 910 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 460 | 1172 | 394 |  | 910 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 609 | 179 | 300 | 909 | 291 |  | 910 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 518 | 864 | 28 |  | 910 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 460 | 1172 | 394 |  | 910 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 609 | 179 | 300 | 909 | 291 |  | 910 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 780 | 1130 | 32 |  | 910 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 395 | 745 | 32 | 28 | 910 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 910 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 910 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 910 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 399 | 745 | 28 | 28 | 910 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 395 | 745 | 32 | 28 | 910 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 395 | 745 | 32 | 28 | 910 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 403 | 745 | 24 | 28 | 910 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 434.6 | 780.6 | 28 | 28 | 910 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 834 | 1176 | 24 |  | 910 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 395 | 745 | 32 | 28 | 910 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 780 | 1130 | 32 |  | 910 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 910 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 814 | 1180 | 48 |  | 910 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 401 | 767 | 48 | 12 | 910 | 470 | yes |

## 1279x800 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 597 | 943 | 28 |  | 989 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 539 | 1251 | 394 |  | 989 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 648.5 | 179 | 300 | 948.5 | 330.5 |  | 989 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 346 | 110 | 597 | 943 | 28 |  | 989 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 712 | 28 | 539 | 1251 | 394 |  | 989 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 648.5 | 179 | 300 | 948.5 | 330.5 |  | 989 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 350 | 398.5 | 780 | 1130 | 32 |  | 989 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 350 | 28 | 434.5 | 784.5 | 32 | 28 | 989 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 334 | 67 | 367 | 701 | 16 |  | 989 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 350 | 28 | 400 | 750 | 32 |  | 989 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 350 | 28 | 400 | 750 | 32 | 28 | 989 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 346 | 28 | 438.5 | 784.5 | 28 | 28 | 989 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 350 | 28 | 434.5 | 784.5 | 32 | 28 | 989 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 350 | 28 | 434.5 | 784.5 | 32 | 28 | 989 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 342 | 28 | 442.5 | 784.5 | 24 | 28 | 989 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 346 | 28 | 478.8 | 824.8 | 28 | 28 | 989 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 342 | 40 | 913 | 1255 | 24 |  | 989 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 350 | 28 | 434.5 | 784.5 | 32 | 28 | 989 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 350 | 225.9 | 780 | 1130 | 32 |  | 989 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 989 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 366 | 126.3 | 893 | 1259 | 48 |  | 989 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 366 | 122.1 | 440.5 | 806.5 | 48 | 12 | 989 | 470 | yes |

## 1280x699 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.app.app-elegant` | 380 | 32 | 860 | 1240 | 40 |  | 980 | 470 | no |
| Your plan | rail+stage | `div.app.app-elegant` | 380 | 32 | 860 | 1240 | 40 |  | 980 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 660 | 158 | 300 | 960 | 320 |  | 980 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Next step | rail+stage | `div.app.app-elegant` | 380 | 32 | 860 | 1240 | 40 |  | 980 | 470 | no |
| Your plan | rail+stage | `div.app.app-elegant` | 380 | 32 | 860 | 1240 | 40 |  | 980 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 660 | 158 | 300 | 960 | 320 |  | 980 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 980 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 980 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 980 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 980 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 422 | 790 | 28 | 28 | 980 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 504 | 868 | 24 |  | 980 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 229.9 | 780 | 1152 | 32 |  | 980 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 860 | 1260 | 60 |  | 980 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 424 | 824 | 60 | 12 | 980 | 470 | yes |

## 1280x720 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 490 | 870 | 40 |  | 980 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 332 | 1240 | 568 |  | 980 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 660 | 158 | 300 | 960 | 320 |  | 980 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 490 | 870 | 40 |  | 980 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 332 | 1240 | 568 |  | 980 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 660 | 158 | 300 | 960 | 320 |  | 980 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 980 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 980 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 980 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 980 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 422 | 790 | 28 | 28 | 980 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 504 | 868 | 24 |  | 980 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 229.9 | 780 | 1152 | 32 |  | 980 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 980 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 980 | 470 | yes |

## 1280x720 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 490 | 870 | 40 |  | 980 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 332 | 1240 | 568 |  | 980 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 660 | 158 | 300 | 960 | 320 |  | 980 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 490 | 870 | 40 |  | 980 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 332 | 1240 | 568 |  | 980 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 660 | 158 | 300 | 960 | 320 |  | 980 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 980 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 980 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 980 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 980 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 422 | 790 | 28 | 28 | 980 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 504 | 868 | 24 |  | 980 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 424 | 796 | 32 | 28 | 980 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 229.9 | 780 | 1152 | 32 |  | 980 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 980 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 980 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 980 | 470 | yes |

## 1366x768 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 576 | 956 | 40 |  | 1066 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 418 | 1326 | 568 |  | 1066 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 703 | 158 | 300 | 1003 | 363 |  | 1066 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 576 | 956 | 40 |  | 1066 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 418 | 1326 | 568 |  | 1066 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 703 | 158 | 300 | 1003 | 363 |  | 1066 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1066 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1066 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1066 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1066 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 465 | 833 | 28 | 28 | 1066 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 590 | 954 | 24 |  | 1066 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 229.9 | 780 | 1152 | 32 |  | 1066 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1066 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1066 | 470 | yes |

## 1366x1024 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 576 | 956 | 40 |  | 1066 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 418 | 1326 | 568 |  | 1066 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 703 | 158 | 300 | 1003 | 363 |  | 1066 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 576 | 956 | 40 |  | 1066 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 418 | 1326 | 568 |  | 1066 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 703 | 158 | 300 | 1003 | 363 |  | 1066 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1066 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1066 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1066 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1066 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 465 | 833 | 28 | 28 | 1066 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 590 | 954 | 24 |  | 1066 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 467 | 839 | 32 | 28 | 1066 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 229.9 | 780 | 1152 | 32 |  | 1066 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1066 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1066 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1066 | 470 | yes |

## 1439x800 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1139 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 491 | 1399 | 568 |  | 1139 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 739.5 | 158 | 300 | 1039.5 | 399.5 |  | 1139 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1139 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 491 | 1399 | 568 |  | 1139 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 739.5 | 158 | 300 | 1039.5 | 399.5 |  | 1139 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1139 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1139 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1139 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 501.5 | 869.5 | 28 | 28 | 1139 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 663 | 1027 | 24 |  | 1139 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1139 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 229.9 | 780 | 1152 | 32 |  | 1139 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1139 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1139 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1139 | 470 | yes |

## 1440x899 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1140 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 492 | 1400 | 568 |  | 1140 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 740 | 158 | 300 | 1040 | 400 |  | 1140 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1140 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 492 | 1400 | 568 |  | 1140 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 740 | 158 | 300 | 1040 | 400 |  | 1140 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1140 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1140 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1140 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 502 | 870 | 28 | 28 | 1140 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 664 | 1028 | 24 |  | 1140 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 744 | 1116 | 32 |  | 1140 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1140 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1140 | 470 | yes |

## 1440x900 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1140 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 492 | 1400 | 568 |  | 1140 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 740 | 158 | 300 | 1040 | 400 |  | 1140 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1140 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 492 | 1400 | 568 |  | 1140 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 740 | 158 | 300 | 1040 | 400 |  | 1140 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1140 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1140 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1140 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 502 | 870 | 28 | 28 | 1140 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 664 | 1028 | 24 |  | 1140 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 744 | 1116 | 32 |  | 1140 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1140 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1140 | 470 | yes |

## 1440x900 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1140 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 492 | 1400 | 568 |  | 1140 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 740 | 158 | 300 | 1040 | 400 |  | 1140 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1140 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 492 | 1400 | 568 |  | 1140 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 740 | 158 | 300 | 1040 | 400 |  | 1140 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1140 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1140 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1140 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 502 | 870 | 28 | 28 | 1140 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 664 | 1028 | 24 |  | 1140 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1140 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 744 | 1116 | 32 |  | 1140 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1140 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1140 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1140 | 470 | yes |

## 1535x800 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1235 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 587 | 1495 | 568 |  | 1235 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 787.5 | 158 | 300 | 1087.5 | 447.5 |  | 1235 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1235 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 587 | 1495 | 568 |  | 1235 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 787.5 | 158 | 300 | 1087.5 | 447.5 |  | 1235 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1235 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1235 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1235 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 549.5 | 917.5 | 28 | 28 | 1235 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 759 | 1123 | 24 |  | 1235 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1235 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 780 | 1152 | 32 |  | 1235 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1235 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1235 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1235 | 470 | yes |

## 1536x864 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1236 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 588 | 1496 | 568 |  | 1236 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 788 | 158 | 300 | 1088 | 448 |  | 1236 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1236 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 588 | 1496 | 568 |  | 1236 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 788 | 158 | 300 | 1088 | 448 |  | 1236 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1236 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1236 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1236 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 550 | 918 | 28 | 28 | 1236 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 760 | 1124 | 24 |  | 1236 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1236 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 780 | 1152 | 32 |  | 1236 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1236 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1236 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1236 | 470 | yes |

## 1599x800 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1299 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 651 | 1559 | 568 |  | 1299 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 819.5 | 158 | 300 | 1119.5 | 479.5 |  | 1299 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1299 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 651 | 1559 | 568 |  | 1299 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 819.5 | 158 | 300 | 1119.5 | 479.5 |  | 1299 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1299 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1299 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1299 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 581.5 | 949.5 | 28 | 28 | 1299 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 823 | 1187 | 24 |  | 1299 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1299 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 780 | 1152 | 32 |  | 1299 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1299 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1299 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1299 | 470 | yes |

## 1600x900 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1300 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 652 | 1560 | 568 |  | 1300 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 820 | 158 | 300 | 1120 | 480 |  | 1300 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 380 | 120 | 640 | 1020 | 40 |  | 1300 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 908 | 32 | 652 | 1560 | 568 |  | 1300 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 820 | 158 | 300 | 1120 | 480 |  | 1300 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 372 | 402.5 | 780 | 1152 | 32 |  | 1300 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 356 | 71 | 367 | 723 | 16 |  | 1300 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 372 | 32 | 470 | 842 | 32 |  | 1300 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 368 | 32 | 582 | 950 | 28 | 28 | 1300 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 364 | 44 | 824 | 1188 | 24 |  | 1300 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 372 | 32 | 470 | 842 | 32 | 28 | 1300 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 372 | 129.9 | 780 | 1152 | 32 |  | 1300 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1300 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 400 | 126.3 | 820 | 1220 | 60 |  | 1300 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 400 | 122.1 | 404 | 804 | 60 | 12 | 1300 | 470 | yes |

## 1920x1080 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 500 | 120 | 640 | 1140 | 40 |  | 1380 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 1028 | 32 | 732 | 1760 | 568 |  | 1380 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 980 | 158 | 300 | 1280 | 520 |  | 1380 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 500 | 120 | 640 | 1140 | 40 |  | 1380 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 1028 | 32 | 732 | 1760 | 568 |  | 1380 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 980 | 158 | 300 | 1280 | 520 |  | 1380 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 492 | 402.5 | 780 | 1272 | 32 |  | 1380 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 476 | 71 | 367 | 843 | 16 |  | 1380 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 492 | 32 | 470 | 962 | 32 |  | 1380 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 488 | 32 | 622 | 1110 | 28 | 148 | 1380 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 484 | 44 | 904 | 1388 | 24 |  | 1380 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 492 | 129.9 | 780 | 1272 | 32 |  | 1380 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 520 | 126.3 | 820 | 1340 | 60 |  | 1380 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 520 | 122.1 | 404 | 924 | 60 | 12 | 1380 | 470 | yes |

## 1920x1080 light

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 500 | 120 | 640 | 1140 | 40 |  | 1380 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 1028 | 32 | 732 | 1760 | 568 |  | 1380 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 980 | 158 | 300 | 1280 | 520 |  | 1380 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 500 | 120 | 640 | 1140 | 40 |  | 1380 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 1028 | 32 | 732 | 1760 | 568 |  | 1380 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 980 | 158 | 300 | 1280 | 520 |  | 1380 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 492 | 402.5 | 780 | 1272 | 32 |  | 1380 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 476 | 71 | 367 | 843 | 16 |  | 1380 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 492 | 32 | 470 | 962 | 32 |  | 1380 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 488 | 32 | 622 | 1110 | 28 | 148 | 1380 | 470 | yes |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 484 | 44 | 904 | 1388 | 24 |  | 1380 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 492 | 32 | 470 | 962 | 32 | 28 | 1380 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 492 | 129.9 | 780 | 1272 | 32 |  | 1380 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 520 | 126.3 | 820 | 1340 | 60 |  | 1380 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 520 | 122.1 | 404 | 924 | 60 | 12 | 1380 | 470 | yes |

## 2560x1440 dark

| screen | layout | first plate (sel) | left | top | width | right | gap to sidebar | gap to next plate | stage w | token | 2nd pane |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | rail+stage | `div.escreen.on` | 820 | 120 | 640 | 1460 | 40 |  | 1380 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 1348 | 32 | 732 | 2080 | 568 |  | 1380 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 1300 | 158 | 300 | 1600 | 520 |  | 1380 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Next step | rail+stage | `div.escreen.on` | 820 | 120 | 640 | 1460 | 40 |  | 1380 | 470 | no |
| Your plan | rail+stage | `aside.neu-dp-plate` | 1348 | 32 | 732 | 2080 | 568 |  | 1380 | 470 | no |
| The Day | rail+stage | `div.neu-dial` | 1300 | 158 | 300 | 1600 | 520 |  | 1380 | 470 | no |
| After | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Date | rail+stage | `div.neu-dt-rows` | 812 | 402.5 | 780 | 1592 | 32 |  | 1380 | 470 | no |
| Venue | rail+stage | `section.neu-bx-pane` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Guests | rail+stage | `div.gk-card` | 796 | 71 | 367 | 1163 | 16 |  | 1380 | 470 | no |
| Food | rail+stage | `section.neu-vp-step` | 812 | 32 | 470 | 1282 | 32 |  | 1380 | 470 | no |
| Money | rail+stage | `div.neu-vp-col.neu-vp-a` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Hiring | rail+stage | `div.tablet.compact` | 808 | 32 | 622 | 1430 | 28 |  | 1380 | 470 | no |
| Space & helpers | rail+stage | `section.neu-bx-pane` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Seats | rail+stage | `section.neu-bx-pane` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Checklist | rail+stage | `section.neu-bxp` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Calendar | rail+stage | `div.neu-cal-plate.is-month` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Calls | rail+stage | `div.neu-calls-card` | 804 | 44 | 904 | 1708 | 24 |  | 1380 | 470 | no |
| Risks | rail+stage | `section.neu-bx-pane` | 812 | 32 | 470 | 1282 | 32 | 28 | 1380 | 470 | yes |
| Messages | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Travel | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Split | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Make it yours | rail+stage | `div.grp.gk-card` | 812 | 129.9 | 780 | 1592 | 32 |  | 1380 | 470 | no |
| Family | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Co-hosts | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Ask | rail+stage | none |  |  |  |  |  |  | 1380 | 470 | no |
| Stuck? | rail+stage | `section.neu-stuck-plate` | 840 | 126.3 | 820 | 1660 | 60 |  | 1380 | 470 | no |
| Settings | rail+stage | `button.neu-set-key` | 840 | 122.1 | 404 | 1244 | 60 | 12 | 1380 | 470 | yes |

## Cross-viewport matrix (first-plate width, px)

Dark value; `a/b` = dark/light when the two differ; `*` after a number = light was not run at that size.

| screen | 359x844 | 360x780 | 375x812 | 380x844 | 381x844 | 390x844 | 400x844 | 401x844 | 412x915 | 430x860 | 430x932 | 431x844 | 479x844 | 480x844 | 539x844 | 540x844 | 599x844 | 600x844 | 639x844 | 640x844 | 699x844 | 700x1024 | 743x1024 | 744x1133 | 767x1024 | 768x1024 | 820x1180 | 834x1194 | 959x1024 | 960x1024 | 1023x768 | 1024x768 | 1024x1366 | 1133x744 | 1180x820 | 1194x834 | 1199x768 | 1200x768 | 1279x800 | 1280x699 | 1280x720 | 1366x768 | 1366x1024 | 1439x800 | 1440x899 | 1440x900 | 1535x800 | 1536x864 | 1599x800 | 1600x900 | 1920x1080 | 2560x1440 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Next step | 319 | 320 | 335 | 340 | 341 | 350 | 360 | 361 | 372 | 390 | 390 | 391 | 439 | 440 | 499 | 500 | 559 | 560 | 599 | 544 | 603 | 604 | 647 | 648 | 671 | 688 | 740 | 754 | 879 | 880 | 341 | 342 | 342 | 451 | 498 | 512 | 517 | 518 | 597 | 860 | 490 | 576 | 576 | 640 | 640 | 640 | 640 | 640 | 640 | 640 | 640 | 640 |
| Your plan | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 688 | 740 | 754 | 879 | 880 | 283 | 284 | 284 | 393 | 440 | 454 | 459 | 460 | 539 | 860 | 332 | 418 | 418 | 491 | 492 | 492 | 587 | 588 | 651 | 652 | 732 | 732 |
| The Day | 280 | 281 | 293 | 296 | 297 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 | 300 |
| After | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 672 | 724 | 738 | 863 | 832 | 609 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Venue | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 780 | 780 | 641 | 642 | 642 | 362 | 385 | 392 | 395 | 395 | 435 | 424 | 424 | 467 | 467 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Guests | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 591 | 592 | 651 | 652 | 680 | 680 | 680 | 704 | 756 | 770 | 895 | 896 | 641 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 | 367 |
| Food | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 895 | 896 | 641 | 400 | 400 | 400 | 400 | 400 | 400 | 400 | 400 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Money | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 394 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 895 | 896 | 641 | 400 | 400 | 400 | 400 | 400 | 400 | 400 | 400 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Hiring | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 780 | 780 | 641 | 311 | 311 | 366 | 389/n/o | 396 | 399 | 399 | 439 | 422 | 422 | 465 | 465 | 502 | 502 | 502 | 550 | 550 | 582 | 582 | 622 | 622 |
| Space & helpers | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 704 | 756 | 770 | 780 | 780 | 641 | none | none | 362 | 385 | 392 | 395 | 395 | 435 | 424 | 424 | 467 | 467 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Seats | 323 | 324 | 339 | 344 | 345 | 354 | 364 | 365 | 376 | 394 | 394 | 394 | 394 | 394 | 394 | 394 | 394 | 394 | 527 | 527 | 527 | 527 | 527 | 527 | 527 | 704 | 756 | 770 | 780 | 780 | 641 | 527 | 527 | 362 | 385 | 392 | 395 | 395 | 435 | 424 | 424 | 467 | 467 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Checklist | 311 | 312 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 704 | 756 | 770 | 780 | 780 | 641 | 315 | 315 | 370 | 393 | 400 | 403 | 403 | 443 | 424 | 424 | 467 | 467 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Calendar | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 704 | 756 | 770 | 895 | 896 | none | 336 | 336 | 397 | 423 | 431 | 434 | 435 | 479 | 424 | 424 | 467 | 467 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Calls | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 780 | 780 | 641 | 658 | 658 | 767 | 814 | 828 | 833 | 834 | 913 | 504 | 504 | 590 | 590 | 663 | 664 | 664 | 759 | 760 | 823 | 824 | 904 | 904 |
| Risks | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 780 | 780 | 641 | 311 | 311 | 362 | 385 | 392 | 395 | 395 | 435 | 424 | 424 | 467 | 467 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 | 470 |
| Messages | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 704 | 756 | 770 | 895 | 896 | 641 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Travel | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | 680 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Split | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 704 | 756 | 770 | 895 | 896 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Make it yours | 327 | 328 | 343 | 348 | 349 | 358 | 368 | 369 | 380 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 398 | 575 | 576 | 635 | 636 | 679 | 680 | 703 | 704 | 756 | 770 | 780 | 780 | 641 | 642 | 642 | 751 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 744 | 744 | 780 | 780 | 780 | 780 | 780 | 780 |
| Family | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | 680 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Co-hosts | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | 680 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Ask | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | 680 | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none |
| Stuck? | 319 | 320 | 335 | 340 | 341 | 350 | 360 | 361 | 372 | 390 | 390 | 391 | 439 | 440 | 499 | 500 | 559 | 560 | 599 | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | 680 | 638 | 638 | 747 | 794 | 808 | 813 | 814 | 893 | 860 | 820 | 820 | 820 | 820 | 820 | 820 | 820 | 820 | 820 | 820 | 820 | 820 |
| Settings | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 244 | 244 | 274 | 274 | 294 | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | 680 | 313 | 313 | 368 | 391 | 398 | 401 | 401 | 441 | 424 | 404 | 404 | 404 | 404 | 404 | 404 | 404 | 404 | 404 | 404 | 404 | 404 |
| One-Event Pass | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | none | 560 | 619 | 620 | 663 | 664 | 680 | 680 | 680 | 680 | 680 | 680 | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – |
| Date | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | – | 641 | 642 | 642 | 751 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 | 780 |

## Consistency (computed)

Light and dark run at: 390x844, 768x1024, 820x1180, 1024x768, 1180x820, 1280x720, 1440x900, 1920x1080. Light/dark disagreements: Hiring@1180x820 389/n/o.

| viewport | layout | token | distinct first-plate widths (screens) | distinct left edges | screens not equal to token (rail only; on tabs the token does not apply) | screens on a different surface than the majority (sheet vs page) | could not open |
|---|---|---|---|---|---|---|---|
| 359x844 | tabs(mobile) | 470 | 280 (1), 311 (1), 319 (2), 323 (1), 327 (7) | 16, 18, 20, 24, 40 | n/a | none: Your plan, After, Money, Space & helpers, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 360x780 | tabs(mobile) | 470 | 281 (1), 312 (1), 320 (2), 324 (1), 328 (7) | 16, 18, 20, 24, 40 | n/a | none: Your plan, After, Money, Space & helpers, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 375x812 | tabs(mobile) | 470 | 293 (1), 335 (2), 339 (1), 343 (7) | 16, 18, 20, 41 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 380x844 | tabs(mobile) | 470 | 296 (1), 340 (2), 344 (1), 348 (7) | 16, 18, 20, 42 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 381x844 | tabs(mobile) | 470 | 297 (1), 341 (2), 345 (1), 349 (7) | 16, 18, 20, 42 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 390x844 | tabs(mobile) | 470 | 300 (1), 350 (2), 354 (1), 358 (7) | 16, 18, 20, 45 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 400x844 | tabs(mobile) | 470 | 300 (1), 360 (2), 364 (1), 368 (7) | 16, 18, 20, 50 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 401x844 | tabs(mobile) | 470 | 300 (1), 361 (2), 365 (1), 369 (7) | 16, 18, 20, 51 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 412x915 | tabs(mobile) | 470 | 300 (1), 372 (2), 376 (1), 380 (7) | 16, 18, 20, 56 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 430x860 | tabs(mobile) | 470 | 300 (1), 390 (2), 394 (1), 398 (7) | 16, 18, 20, 65 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 430x932 | tabs(mobile) | 470 | 300 (1), 390 (2), 394 (1), 398 (7) | 16, 18, 20, 65 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 431x844 | tabs(mobile) | 470 | 300 (1), 391 (2), 394 (1), 398 (7) | 17, 19, 20, 66 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 479x844 | tabs(mobile) | 470 | 300 (1), 394 (1), 398 (7), 439 (2) | 20, 41, 43, 90 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 480x844 | tabs(mobile) | 470 | 300 (1), 394 (1), 398 (7), 440 (2) | 20, 41, 43, 90 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, Settings, One-Event Pass | none |
| 539x844 | tabs(mobile) | 470 | 244 (1), 300 (1), 394 (1), 398 (7), 499 (2) | 20, 71, 73, 120 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, One-Event Pass | none |
| 540x844 | tabs(mobile) | 470 | 244 (1), 300 (1), 394 (1), 398 (7), 500 (2) | 20, 71, 73, 120 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, One-Event Pass | none |
| 599x844 | tabs(mobile) | 470 | 274 (1), 300 (1), 394 (1), 398 (7), 559 (2) | 20, 101, 103, 150 | n/a | none: Your plan, After, Money, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, One-Event Pass | none |
| 600x844 | tabs(mobile) | 470 | 274 (1), 300 (1), 394 (2), 398 (7), 560 (2) | 20, 101, 103, 150 | n/a | none: Your plan, After, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, One-Event Pass | none |
| 639x844 | tabs(mobile) | 470 | 294 (1), 300 (1), 527 (1), 575 (7), 591 (1), 599 (2) | 20, 24, 32, 34, 170 | n/a | none: Your plan, After, Space & helpers, Checklist, Calendar, Messages, Travel, Split, Family, Co-hosts, Ask, One-Event Pass | none |
| 640x844 | tabs(tablet) | 470 | 300 (1), 527 (1), 544 (1), 560 (9), 576 (7), 592 (1) | 24, 32, 34, 40, 48, 170 | n/a | none: Your plan, After, Space & helpers, Checklist, Messages / sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 699x844 | tabs(tablet) | 470 | 300 (1), 527 (1), 603 (1), 619 (9), 635 (7), 651 (1) | 24, 32, 34, 40, 48, 200 | n/a | none: Your plan, After, Space & helpers, Checklist, Messages / sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 700x1024 | tabs(tablet) | 470 | 300 (1), 527 (1), 604 (1), 620 (9), 636 (7), 652 (1) | 24, 32, 34, 40, 48, 200 | n/a | none: Your plan, After, Space & helpers, Checklist, Messages / sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 743x1024 | tabs(tablet) | 470 | 300 (1), 527 (1), 647 (1), 663 (9), 679 (7), 680 (1) | 32, 34, 40, 48, 222 | n/a | none: Your plan, After, Space & helpers, Checklist, Messages / sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 744x1133 | tabs(tablet) | 470 | 300 (1), 527 (1), 648 (1), 664 (9), 680 (8) | 32, 34, 40, 48, 222 | n/a | none: Your plan, After, Space & helpers, Checklist, Messages / sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 767x1024 | tabs(tablet) | 470 | 300 (1), 527 (1), 671 (1), 680 (10), 703 (7) | 32, 34, 44, 48, 234 | n/a | none: Your plan, After, Space & helpers, Checklist, Messages / sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 768x1024 | tabs(tablet) | 470 | 300 (1), 672 (1), 680 (7), 688 (2), 704 (14) | 32, 40, 44, 48, 234 | n/a | sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 820x1180 | tabs(tablet) | 470 | 300 (1), 680 (7), 724 (1), 740 (2), 756 (14) | 32, 40, 48, 70, 260 | n/a | sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 834x1194 | tabs(tablet) | 470 | 300 (1), 680 (7), 738 (1), 754 (2), 770 (14) | 32, 40, 48, 77, 267 | n/a | sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 959x1024 | tabs(tablet) | 470 | 300 (1), 680 (7), 780 (8), 863 (1), 879 (2), 895 (6) | 32, 40, 48, 140, 330 | n/a | sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 960x1024 | tabs(tablet) | 470 | 300 (1), 680 (7), 780 (8), 832 (1), 880 (2), 896 (6) | 32, 40, 64, 140, 330 | n/a | sheet: Calendar, Travel, Split, Family, Co-hosts, Ask, Stuck?, Settings, One-Event Pass | none |
| 1023x768 | rail+stage | 470 | 283 (2), 300 (2), 341 (2), 609 (2), 641 (13), 680 (6) | 6, 346, 350, 366, 521, 712 | Next step 341, Your plan 283, The Day 300, After 609, Next step 341, Your plan 283, The Day 300, After 609, Date 641, Venue 641, Guests 641, Food 641, Money 641, Hiring 641, Space & helpers 641, Seats 641, Checklist 641, Calls 641, Risks 641, Messages 641, Travel 680, Make it yours 641, Family 680, Co-hosts 680, Ask 680, Stuck? 680, Settings 680 | none: Calendar, Split / sheet: Travel, Family, Co-hosts, Ask, Stuck?, Settings | none |
| 1024x768 | rail+stage | 470 | 284 (2), 300 (2), 311 (2), 313 (1), 315 (1), 336 (1), 342 (2), 367 (1), 400 (2), 527 (1), 638 (1), 642 (3), 658 (1) | 334, 342, 346, 350, 352, 366, 521, 712 | Next step 342, Your plan 284, The Day 300, Next step 342, Your plan 284, The Day 300, Date 642, Venue 642, Guests 367, Food 400, Money 400, Hiring 311, Seats 527, Checklist 315, Calendar 336, Calls 658, Risks 311, Make it yours 642, Stuck? 638, Settings 313 | none: After, After, Space & helpers, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1024x1366 | rail+stage | 470 | 284 (2), 300 (2), 311 (2), 313 (1), 315 (1), 336 (1), 342 (2), 367 (1), 400 (2), 527 (1), 638 (1), 642 (3), 658 (1) | 334, 342, 346, 350, 352, 366, 521, 712 | Next step 342, Your plan 284, The Day 300, Next step 342, Your plan 284, The Day 300, Date 642, Venue 642, Guests 367, Food 400, Money 400, Hiring 311, Seats 527, Checklist 315, Calendar 336, Calls 658, Risks 311, Make it yours 642, Stuck? 638, Settings 313 | none: After, After, Space & helpers, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1133x744 | rail+stage | 470 | 300 (2), 362 (4), 366 (1), 367 (1), 368 (1), 370 (1), 393 (2), 397 (1), 400 (2), 451 (2), 747 (1), 751 (2), 767 (1) | 334, 342, 346, 350, 366, 576, 712 | Next step 451, Your plan 393, The Day 300, Next step 451, Your plan 393, The Day 300, Date 751, Venue 362, Guests 367, Food 400, Money 400, Hiring 366, Space & helpers 362, Seats 362, Checklist 370, Calendar 397, Calls 767, Risks 362, Make it yours 751, Stuck? 747, Settings 368 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1180x820 | rail+stage | 470 | 300 (2), 367 (1), 385 (4), 389 (1), 391 (1), 393 (1), 400 (2), 423 (1), 440 (2), 498 (2), 780 (2), 794 (1), 814 (1) | 334, 342, 346, 350, 366, 599, 712 | Next step 498, Your plan 440, The Day 300, Next step 498, Your plan 440, The Day 300, Date 780, Venue 385, Guests 367, Food 400, Money 400, Hiring 389, Space & helpers 385, Seats 385, Checklist 393, Calendar 423, Calls 814, Risks 385, Make it yours 780, Stuck? 794, Settings 391 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1194x834 | rail+stage | 470 | 300 (2), 367 (1), 392 (4), 396 (1), 398 (1), 400 (3), 431 (1), 454 (2), 512 (2), 780 (2), 808 (1), 828 (1) | 334, 342, 346, 350, 366, 606, 712 | Next step 512, Your plan 454, The Day 300, Next step 512, Your plan 454, The Day 300, Date 780, Venue 392, Guests 367, Food 400, Money 400, Hiring 396, Space & helpers 392, Seats 392, Checklist 400, Calendar 431, Calls 828, Risks 392, Make it yours 780, Stuck? 808, Settings 398 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1199x768 | rail+stage | 470 | 300 (2), 367 (1), 395 (4), 399 (1), 400 (2), 401 (1), 403 (1), 434 (1), 459 (2), 517 (2), 780 (2), 813 (1), 833 (1) | 334, 342, 346, 350, 366, 609, 712 | Next step 517, Your plan 459, The Day 300, Next step 517, Your plan 459, The Day 300, Date 780, Venue 395, Guests 367, Food 400, Money 400, Hiring 399, Space & helpers 395, Seats 395, Checklist 403, Calendar 434, Calls 833, Risks 395, Make it yours 780, Stuck? 813, Settings 401 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1200x768 | rail+stage | 470 | 300 (2), 367 (1), 395 (4), 399 (1), 400 (2), 401 (1), 403 (1), 435 (1), 460 (2), 518 (2), 780 (2), 814 (1), 834 (1) | 334, 342, 346, 350, 366, 609, 712 | Next step 518, Your plan 460, The Day 300, Next step 518, Your plan 460, The Day 300, Date 780, Venue 395, Guests 367, Food 400, Money 400, Hiring 399, Space & helpers 395, Seats 395, Checklist 403, Calendar 435, Calls 834, Risks 395, Make it yours 780, Stuck? 814, Settings 401 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1279x800 | rail+stage | 470 | 300 (2), 367 (1), 400 (2), 435 (4), 439 (1), 441 (1), 443 (1), 479 (1), 539 (2), 597 (2), 780 (2), 893 (1), 913 (1) | 334, 342, 346, 350, 366, 649, 712 | Next step 597, Your plan 539, The Day 300, Next step 597, Your plan 539, The Day 300, Date 780, Venue 435, Guests 367, Food 400, Money 400, Hiring 439, Space & helpers 435, Seats 435, Checklist 443, Calendar 479, Calls 913, Risks 435, Make it yours 780, Stuck? 893, Settings 441 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1280x699 | rail+stage | 470 | 300 (2), 367 (1), 422 (1), 424 (7), 470 (2), 504 (1), 780 (2), 860 (5) | 356, 364, 368, 372, 380, 400, 660 | Next step 860, Your plan 860, The Day 300, Next step 860, Your plan 860, The Day 300, Date 780, Venue 424, Guests 367, Hiring 422, Space & helpers 424, Seats 424, Checklist 424, Calendar 424, Calls 504, Risks 424, Make it yours 780, Stuck? 860, Settings 424 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1280x720 | rail+stage | 470 | 300 (2), 332 (2), 367 (1), 404 (1), 422 (1), 424 (6), 470 (2), 490 (2), 504 (1), 780 (2), 820 (1) | 356, 364, 368, 372, 380, 400, 660, 908 | Next step 490, Your plan 332, The Day 300, Next step 490, Your plan 332, The Day 300, Date 780, Venue 424, Guests 367, Hiring 422, Space & helpers 424, Seats 424, Checklist 424, Calendar 424, Calls 504, Risks 424, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1366x768 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 418 (2), 465 (1), 467 (6), 470 (2), 576 (2), 590 (1), 780 (2), 820 (1) | 356, 364, 368, 372, 380, 400, 703, 908 | Next step 576, Your plan 418, The Day 300, Next step 576, Your plan 418, The Day 300, Date 780, Venue 467, Guests 367, Hiring 465, Space & helpers 467, Seats 467, Checklist 467, Calendar 467, Calls 590, Risks 467, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1366x1024 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 418 (2), 465 (1), 467 (6), 470 (2), 576 (2), 590 (1), 780 (2), 820 (1) | 356, 364, 368, 372, 380, 400, 703, 908 | Next step 576, Your plan 418, The Day 300, Next step 576, Your plan 418, The Day 300, Date 780, Venue 467, Guests 367, Hiring 465, Space & helpers 467, Seats 467, Checklist 467, Calendar 467, Calls 590, Risks 467, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1439x800 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 491 (2), 502 (1), 640 (2), 663 (1), 780 (2), 820 (1) | 356, 364, 368, 372, 380, 400, 740, 908 | Next step 640, Your plan 491, The Day 300, Next step 640, Your plan 491, The Day 300, Date 780, Guests 367, Hiring 502, Calls 663, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1440x899 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 492 (2), 502 (1), 640 (2), 664 (1), 744 (1), 780 (1), 820 (1) | 356, 364, 368, 372, 380, 400, 740, 908 | Next step 640, Your plan 492, The Day 300, Next step 640, Your plan 492, The Day 300, Date 780, Guests 367, Hiring 502, Calls 664, Make it yours 744, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1440x900 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 492 (2), 502 (1), 640 (2), 664 (1), 744 (1), 780 (1), 820 (1) | 356, 364, 368, 372, 380, 400, 740, 908 | Next step 640, Your plan 492, The Day 300, Next step 640, Your plan 492, The Day 300, Date 780, Guests 367, Hiring 502, Calls 664, Make it yours 744, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1535x800 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 550 (1), 587 (2), 640 (2), 759 (1), 780 (2), 820 (1) | 356, 364, 368, 372, 380, 400, 788, 908 | Next step 640, Your plan 587, The Day 300, Next step 640, Your plan 587, The Day 300, Date 780, Guests 367, Hiring 550, Calls 759, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1536x864 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 550 (1), 588 (2), 640 (2), 760 (1), 780 (2), 820 (1) | 356, 364, 368, 372, 380, 400, 788, 908 | Next step 640, Your plan 588, The Day 300, Next step 640, Your plan 588, The Day 300, Date 780, Guests 367, Hiring 550, Calls 760, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1599x800 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 582 (1), 640 (2), 651 (2), 780 (2), 820 (1), 823 (1) | 356, 364, 368, 372, 380, 400, 820, 908 | Next step 640, Your plan 651, The Day 300, Next step 640, Your plan 651, The Day 300, Date 780, Guests 367, Hiring 582, Calls 823, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1600x900 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 582 (1), 640 (2), 652 (2), 780 (2), 820 (1), 824 (1) | 356, 364, 368, 372, 380, 400, 820, 908 | Next step 640, Your plan 652, The Day 300, Next step 640, Your plan 652, The Day 300, Date 780, Guests 367, Hiring 582, Calls 824, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 1920x1080 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 622 (1), 640 (2), 732 (2), 780 (2), 820 (1), 904 (1) | 476, 484, 488, 492, 500, 520, 980, 1028 | Next step 640, Your plan 732, The Day 300, Next step 640, Your plan 732, The Day 300, Date 780, Guests 367, Hiring 622, Calls 904, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
| 2560x1440 | rail+stage | 470 | 300 (2), 367 (1), 404 (1), 470 (8), 622 (1), 640 (2), 732 (2), 780 (2), 820 (1), 904 (1) | 796, 804, 808, 812, 820, 840, 1300, 1348 | Next step 640, Your plan 732, The Day 300, Next step 640, Your plan 732, The Day 300, Date 780, Guests 367, Hiring 622, Calls 904, Make it yours 780, Stuck? 820, Settings 404 | none: After, After, Messages, Travel, Split, Family, Co-hosts, Ask | none |
