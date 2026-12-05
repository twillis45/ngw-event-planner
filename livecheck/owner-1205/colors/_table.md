| role | where (selector · example text) | LIGHT hex | ground | contrast | HSL | DARK hex | ground | contrast | HSL | Δhue | Δsat (L−D) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ok / success text | `span.yp-st.is-done (Your plan list)` · "Done" | #24603D | #FFFEFB | 7.40 | 145°, 45%, 26% | #77C198 | #1E1F22 | 7.74 | 147°, 37%, 61% | 2 | +8 |
| ok text in ok-tint chip | `button.vc-pill.good (vendor card)` · "Locked in" | #24603D | #EDF1EC | 6.55 | 145°, 45%, 26% | #77C198 | #212928 | 6.98 | 147°, 37%, 61% | 2 | +8 |
| ok-tint chip fill | `button.vc-pill.good background` · "Locked in" | #EDF1EC (#24603D @ α0.08) | #FFFEFB | 1.13 | 102°, 17%, 94% | #212928 (#4FAE7A @ α0.07) | #1E1F22 | 1.11 | 173°, 10%, 15% | 71 | +7 |
| ok fill (RSVP yes bar / dot) | `.hbar[data-headcount] > i.yes` · "" | #24603D | #FFFEFB | 7.40 | 145°, 45%, 26% | #77C198 | #1E1F22 | 7.74 | 147°, 37%, 61% | 2 | +8 |
| ok fill (money spent bar) | `.hbar.partbar > i.spent` · "" | #24603D | #FFFEFB | 7.40 | 145°, 45%, 26% | #77C198 | #1E1F22 | 7.74 | 147°, 37%, 61% | 2 | +8 |
| progress bar: done segment (--seg-done) | `span.eprog-seg.is-done` · "" | #1F8A4C | #F1EEE8 | 3.78 | 145°, 63%, 33% | #4FD08A | #141518 | 9.32 | 147°, 58%, 56% | 2 | +5 |
| progress bar: open segment (--seg-open) | `span.eprog-seg` · "" | #C0BCB5 (#4C463E @ α0.30) | #F1EEE8 | 1.64 | 38°, 8%, 73% | #4F5054 (#BDBFC2 @ α0.35) | #141518 | 2.28 | 221°, 3%, 32% | 177 | +5 |
| warn text in warn chip (pill) | `button.pill.p-warn (What's counted)` · "Calls to make" | #482B05 | #F2D894 | 9.26 | 34°, 87%, 15% | #ECA13F | #2A231C | 7.19 | 34°, 82%, 59% | 0 | +5 |
| warn chip fill (--warn-tint) | `button.pill.p-warn background` · "Calls to make" | #F2D894 | #F1EEE8 | 1.21 | 43°, 78%, 76% | #2A231C (#ECA13F @ α0.10) | #141518 | 1.18 | 31°, 20%, 14% | 12 | +58 |
| warn text in vendor chip | `span.vc-chip.warn` · "Final inventory list overdue" | #482B05 | #F2D894 | 9.26 | 34°, 87%, 15% | #ECA13F | #332C25 | 6.38 | 34°, 82%, 59% | 0 | +5 |
| warn text inline (late) | `.card-top > span.of` · "9 days late" | #482B05 | #F2D894 | 9.26 | 34°, 87%, 15% | #ECA13F | #141518 | 8.46 | 34°, 82%, 59% | 0 | +5 |
| warn fill (RSVP no bar) | `.hbar[data-headcount] > i.no` · "" | #482B05 | #FFFEFB | 12.83 | 34°, 87%, 15% | #ECA13F | #1E1F22 | 7.64 | 34°, 82%, 59% | 0 | +5 |
| steel-soft text (badge "our pick") | `span.decopt-badge` · "our pick" | #2F4251 | #FFFEFB | 10.31 | 206°, 27%, 25% | #B1C2CB | #1E1F22 | 8.98 | 201°, 20%, 75% | 5 | +7 |
| link (a, steel-soft) | `aside.gk-gdetail .seg.reach > a` · "Email" | #2F4251 | #FFFEFB | 10.31 | 206°, 27%, 25% | #B1C2CB | #1E1F22 | 8.98 | 201°, 20%, 75% | 5 | +7 |
| back link (steel-soft) | `.navbar > button.backbtn` · "Your plan" | #2F4251 | #F1EEE8 | 8.98 | 206°, 27%, 25% | #B1C2CB | #141518 | 9.95 | 201°, 20%, 75% | 5 | +7 |
| steel-soft text on steel-tint chip | `button.vc-pill (status picker, selected)` · "Locked in" | #2F4251 | #EDEFEE | 8.99 | 206°, 27%, 25% | #B1C2CB | #252A2F | 7.85 | 201°, 20%, 75% | 5 | +7 |
| steel-tint selected row fill | `button.srail-row.on (side rail)` · "Guests & invite Open" | #EDEFEE (#4C6675 @ α0.10) | #FFFEFB | 1.15 | 138°, 5%, 93% | #252A2F (#4C6675 @ α0.16) | #1E1F22 | 1.14 | 210°, 12%, 17% | 72 | -7 |
| steel border (picked option) | `button.decopt.pick border` · "Casual / no theme our pick N" | #4C6675 | #F1EEE8 | 5.23 | 202°, 21%, 38% | #4C6675 | #141518 | 3.01 | 202°, 21%, 38% | 0 | +0 |
| neutral chip text (vendor "who") | `.vd-group[data-vgroup=who] > button.chip` · "not a paid vendor — friend o" | #2F4251 | #F1EEE8 | 8.98 | 206°, 27%, 25% | #BBCCDD | #1E1F22 | 10.04 | 210°, 33%, 80% | 4 | -6 |
| CTA label on gradient | `button.cta.decopt-go` · "Go with casual" | #EEF0F4 | gradient #57707E→#4E6877→#44606F | 4.57 | 220°, 21%, 95% | #EEF0F4 | gradient #57707E→#4E6877→#44606F | 4.57 | 220°, 21%, 95% | 0 | +0 |
| CTA fill vs page | `button.cta.decopt-go background` · "Go with casual" | #4E6877 (mid stop) | #F1EEE8 | 4.51 | 202°, 21%, 39% | #4E6877 (mid stop) | #141518 | 2.74 | 202°, 21%, 39% | 0 | +0 |

| token (:root) | light | HSL | on --bg | dark | HSL | on --bg | Δhue | Δsat (L−D) |
|---|---|---|---|---|---|---|---|---|
| `--ok` | #24603D | 145°, 45%, 26% | 6.44 | #77c198 | 147°, 37%, 61% | 8.58 | 2 | +8 |
| `--seg-done` | #1F8A4C | 145°, 63%, 33% | 3.78 | #4FD08A | 147°, 58%, 56% | 9.32 | 2 | +5 |
| `--warn` | #482B05 | 34°, 87%, 15% | 11.17 | #ECA13F | 34°, 82%, 59% | 8.46 | 0 | +5 |
| `--warn-tint` | #F2D894 | | | rgba(236,161,63,0.1) | | | | |
| `--honey` | #F2D894 | 43°, 78%, 76% | 1.21 | #F2D894 | 43°, 78%, 76% | 13.06 | 0 | +0 |
| `--danger` | #9B2A22 | 4°, 64%, 37% | 6.60 | #f59891 | 4°, 83%, 76% | 8.51 | 0 | -19 |
| `--steel` | #4c6675 | 202°, 21%, 38% | 5.23 | #4c6675 | 202°, 21%, 38% | 3.01 | 0 | +0 |
| `--steel-soft` | #2F4251 | 206°, 27%, 25% | 8.98 | #b1c2cb | 201°, 20%, 75% | 9.95 | 5 | +7 |
| `--progress` | #5E4E78 | 263°, 21%, 39% | 6.39 | #c0b1d5 | 265°, 30%, 76% | 9.12 | 2 | -9 |
| `--on-steel` | #eef0f4 | 220°, 21%, 95% | 1.01 | #eef0f4 | 220°, 21%, 95% | 16.00 | 0 | +0 |
