# Live check 27e982be (#329 kit list part 2, #333 home street printed once): Sat Nov 28, 2026, ~3:40–4:15 PM EST

Live: the hostv4 `ngw-build` meta reads 27e982be (deployed 2:30 PM EST). Signed out. Every POST/PUT/PATCH/DELETE was aborted. E2E_TEST_ plans, example.com guests. Nothing sent.

## Regressions
None.

| Check | Result |
|---|---|
| hostv2 run.cjs vs d41eb613 | 0 new failures, floor regressions or console errors; only the version changed |
| hostv4 / guests-e / swipe / reach / guests-kit | 40/40, 30/30, 55/55, 5/5, 15/15 |
| hostv4-batch-278 | 33/36; the same 3 "center" misses, identical numbers |
| v2kit (6), signedout (3), replies (9), import-esc (4), list-tags (4), header (7) | all ok, 0 page errors |
| guest-sheet | ok at 390 and 834. The "Nudge the 2" overlap at 1024/1194/1440 is unchanged (46px); its fix #334 isn't in this build. |

## #329 verified (`list2-27e9.cjs`, 390 dark/light, 1194, 1440)
- Headcount plan (12, kids welcome): "How many of your 12 are kids?". Three taps of + → "That’s 3 kids" → saved `kidsCount: 3`.
- List plan, invite sent with per-guest records, event today:
  - "2 you can reach haven’t had the invite yet." (Bo: email; Cy: phone; no invite record)
  - "“Dev O.” replied. Is that Dev Okafor?" with Same person / Different people. "Different people" clears the ask (`maybeSameAs` removed).
  - "Who sits where · 10 names"
  - "Photos from guests" on the event day
- The same list, event Dec 19, reply-by Dec 9, 9 planned:
  - "Likely 2–9 on the day." → "How we got this" → "2 confirmed · 7 replies still out."
  - No photos row before the day.
- Probe notes (not app issues):
  - The turnout line correctly hides when the planned count outranks the list (plannedOverRoster), and while the count question is open.
  - Before the same-person ask is answered, "Dev O." counts as a separate confirmed guest in the turnout.

#333 (a home named for its street printed once in the invite/brief text) wasn't probed separately. The invite text seen in signedout ("our place, 123 Example St, Springfield, VA 22150") has no repeat.
