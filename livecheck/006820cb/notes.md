# Live check 006820cb (#330: the kit's own Import a list): Sat Nov 28, 2026, ~4:20–4:45 PM EST

Live: the hostv4 `ngw-build` meta reads 006820cb (deployed 4:06 PM EST). Signed out. Every POST/PUT/PATCH/DELETE was aborted. E2E_TEST_ plans, example.com guests. Nothing sent.

## Regression (new in #330)
**Escape and the phone/browser Back on the kit's new "Import a list" sheet close the whole Guests kit, not just the sheet.**

| Size | Action | Result |
|---|---|---|
| 390 | Escape | `.gk` gone; you land back on the plan |
| 390 | Back | `.gk` gone; you land back on the plan |
| 390 | Done | back to the Guests view (correct) |
| 1194 | Escape | `.gk` gone; you land back on the plan |
| 1194 | Back | `.gk` gone; you land back on the plan |
| 1194 | Done | back to the Guests view (correct) |

On 1d8a646b (#323), Escape on Import returned to Guests (`import-esc-1d8a.cjs` passed on 1d8a646b → d41eb613 → 27e982be). Back steps one page at a time everywhere else in the kit (v2kit `back-browser`, still ok here). `import-esc-1d8a.cjs` now fails at all 4 sizes for this reason. Repro: `livecheck/006820cb/import-esc/`.

## Everything else
| Check | Result |
|---|---|
| hostv2 run.cjs vs 27e982be | 0 new failures, floor regressions or console errors; only the version changed |
| hostv4 / guests-e / swipe / reach / guests-kit | 40/40, 30/30, 55/55, 5/5, 15/15 |
| hostv4-batch-278 | 33/36; the same 3 "center" misses, identical numbers |
| v2kit (6), signedout (3), replies (9), list-tags (4), list2 (4), header (7) | all ok, 0 page errors |
| guest-sheet | ok at 390 and 834. The "Nudge the 2" overlap at 1024/1194/1440 is unchanged; #334 isn't in this build. |
| Import sheet opens | "Import a list · Where is it from? NGW Native, The Knot, Zola, Paperless Post, Evite, Partiful, Greenvelope · The file…" |

I didn't re-drive the import itself (preview, "Bring them in", Undo): the build session checked it, and a file upload is outside my signed-out probes so far.
