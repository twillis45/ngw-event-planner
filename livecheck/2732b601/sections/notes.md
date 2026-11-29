# Section baselines — hostv2 old sections, live 2732b601 (before each is rebuilt)

Probe: `SECTION=<name> SIZES=390,1194 SCHEMES=dark MAXOPEN=6 MAXPRESS=20 node livecheck/section-check.cjs <out>`.
Signed out, made-up E2E_TEST_ plan, every control pressed (up to 20 per section per size) including sends/removes,
every write aborted and recorded. These sections open inline (0 separate sheets), so the sheet checks don't apply yet.

| Section | Controls pressed (390/1194) | Writes stopped | Page errors | Under 44px | Under 12px | Contrast | Sideways |
|---|---|---|---|---|---|---|---|
| Venue | 3/3 | 8/8 | 0 | 0 | 0 | 0 | 0 |
| The spread & shopping | 20/20 | 43/42 | 0 | 1 | 2 | 0 | 0 |
| Your money | 10/10 | 24/22 | 0 | 0 | 0 | 0 | 0 |
| People you're hiring | 17/19 | 40/43 | 0 | 2 | 7 | 0 | 0 |
| Space, seats & helpers | 15/15 | 34/33 | 0 | 0 | 0 | 0 | 0 |
| Who sits where | 8/8 | 19/19 | 0 | 0 | 0 | 0 | 0 |
| Your checklist | 1/1 | 4/4 | 0 | 0 | 0 | 0 | 0 |
| Calendar | 9/9 | 24/23 | 0 | 0 | 0 | 0 | 0 |
| Calls to make | 20/20 | 45/42 | 0 | 0 | 0 | 0 | 0 |

## Findings
- **People you're hiring:** the vendor status chip ("Booking status: considering") and "Log that you reached out" are
  115x22 / 114x22 (half the 44px floor). Status pipeline labels CONSIDERING ▾ / DECIDING / GOT A PRICE / AGREED are 11px.
- **The spread & shopping:** "What's in the estimate" link is 118x14 with 11px text; "Food prices adjusted for …" 11px.

When a section is rebuilt on the shared frame, re-run this and diff: the sheet checks (focus, Tab, Escape, Back) will
start to apply.

## Guests kit, full press-everything baseline (guests-press/), all 4 sizes
hostv2 (dark+light): 7 sheets; focus moves in on 1 of 7 (fixed by #342, not live); Escape keeps Guests on 6/7 at
390/834, 4/7 at 1194/1440; 0 page errors; floors clean. hostv4: 6 sheets, focus in 0, Escape 0 (both fixed by #342);
bottom tab labels Next step / Your plan / The Day are 11px at 390 (minor); the two selected-row contrast items at 1194+.
