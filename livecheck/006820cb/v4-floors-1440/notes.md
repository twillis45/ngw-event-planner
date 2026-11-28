# hostv4 Guests — accessibility floors (006820cb)

Probe: `SHELL_APP=hostv4 [W=1440 H=900] node livecheck/kit-floors-0068.cjs <out>`. Runs: `../v4-floors-390` (touch), this folder (1440).
hostv4 has no light theme (no theme code in `hostv4/src`; it renders dark whatever `ngw-theme` says), so the "light"
rows repeat the dark ones.

| Check | 390 | 1440 |
|---|---|---|
| Unnamed controls | 0 | 0 |
| Targets < 44px | 0 | 0 |
| Text < 12px | 0 | 0 |
| Sideways scroll | 0 | 0 |
| Text contrast < AA | 0 | 2 (below) |

## Finding (minor) — grey secondary text on a *selected* highlight
- Sidebar, active "Guests" row: "2 coming" `#8e8e93` 14px on the 12% cream highlight → **4.23:1** (needs 4.5).
- Guest list, selected row (Bo Reed): "2 kids" `#8e8e93` 14px on the selected-row fill → **3.93:1**.
The same grey on unselected rows passes; only the selected/active fills push it under.

## Question for the owner — two "coming" numbers on one screen
Sidebar says **Guests · 2 coming**; the Guests header says **1 coming · 8 no reply · of 9**. Seed: Ada Pine said yes and
brings a +1 (Sam Pine). Sidebar counts heads, header counts invitations. Both may be intended; side by side they read as
a mismatch.

Also visible: the Nudge button over "‹ Your plan" at 1440 (already reported; fix is #334, not yet live).
