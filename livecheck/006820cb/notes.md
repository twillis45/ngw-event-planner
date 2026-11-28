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

## Import flow driven end to end (`import-flow-0068.cjs`, fixture `fixtures/import-4rows.csv`, example.com only)
File: 4 rows. Ada Pine (with an email), Kim Lee (email + 555 phone), Lou Ray (email), and one row with no name.
- Preview: "3 of 4 rows read cleanly from import-4rows.csv: 2 new, 1 already on your list (their replies update). Rows without a name are skipped." Correct.
- The saved line after "Bring them in": "2 added · 1 updated from import-4rows.csv. Replies and needs came along. Undo". Undo restores the list exactly, at every size.

### Finding: the import adds a duplicate that the preview called an update
When the existing guest has no email and the file row has the same name plus an email:
- Preview and saved line say "1 updated".
- The list gets a second "Ada Pine" (new, no reply), so it shows "5 named · 1 coming · 4 no reply" instead of 4 names.
- With the same email already on the existing Ada, it updates correctly (4 names).
- Seen at 390, 1194 and 1440.

Cause (`src/lib/csvParsers.js`):
- `computeMergeSummary` counts a name match as an update whether or not the incoming row has an email.
- `applyMerge` (merge mode) only falls back to the name match when the incoming row has no email (`!r.email && r.name && namedAs(g, r.name)`).
- The two disagree for "existing has no email, incoming has one".

This predates #330, since the old Guests sheet used the same functions, so it's probably not new here.

## hostv4 (same kit)
- `list-tags-d41e.cjs` with `SHELL_APP=hostv4`: all ok at 390 dark/light, 1194 and 1440. Tags, households, party line and find all match hostv2.
- Import sheet, hostv4, at 390 and 1194:

| Action | Result |
|---|---|
| Escape | does nothing; the sheet stays open |
| Back | leaves Guests entirely (no kit view) |
| Done | back to Guests (correct) |

So #330's sheet misbehaves in both apps, in different ways (hostv2: Escape and Back close the whole kit).

## Correction: Escape/Back is a kit-wide gap, not new in #330 (`sheets-esc-0068.cjs`)
Tested every kit sheet: ⋯ More, ＋ Add names, Import, Nudge, and one guest (a sheet on the phone). Both apps, 390 and 1194, Escape and Back.

| App | Escape on a sheet | Back on a sheet |
|---|---|---|
| hostv2 ?guests=kit | closes the whole kit back to the plan (same as Escape on Guests with no sheet) | same: the whole kit closes |
| hostv4 | does nothing; the sheet stays open | skips the sheet and leaves Guests for "Your plan" |

- Import only behaved before #330 because it opened hostv2's own Guest list sheet. #330 moved Import into the kit, where all sheets share this gap.
- I can't load pre-#330 builds to prove the other sheets were the same. But nothing in #330 touches them, and the pattern is identical across all five.
- Probe artifacts in the run: at 1194 the one-guest detail is a side pane (always open), so "did not open" there is not a finding.
- Back walking page by page between kit pages (Guests → Your invite → Design) is still correct (v2kit `back-browser`).
