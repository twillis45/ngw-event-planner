# Parallel-safe Playwright runs (12/14/2026)

Branch `neu-parallel-pw`. Several agents can now run Playwright at once, each in its own slot, instead of one at a time behind `pwlock.sh`.

## What changed
- `hostv2/playwright.config.mjs` reads `PW_BASE_PORT`, `PW_SYNCTEST_PORT`, `PW_GOLD07_PORT`, `PW_PASSGATE_PORT`, `PW_RSVPSYNC_PORT`, `PW_PASSSIGNIN_PORT` (the same names the specs read) with today's numbers as defaults, plus `PW_WORKERS`.
- 18 specs with bare literals (`previewUrl(5255)` and the like) now use the same env-read pattern as the rest. `playwright.webkit.config.mjs` finds its servers by `--outDir` instead of by port.
- `hostv2/scripts/pwslot.sh` (FCFS tickets, N slots, slot k = default + 100*k for all six ports together) and `hostv2/e2e/README-parallel.md`.
- Guard: `hostv2/test/e2ePortsComeFromTheEnvironment.test.mjs`.

## Proofs
- Defaults unchanged: the full resolved config dumped with no env set, before and after, is byte-identical (same sha1, empty diff).
- Guard red-proof: failed on the old config (2 of 3), failed naming `e2e/theMessageStylesAreACard.spec.mjs:16` when `previewUrl(5255)` was put back, passed when reverted (3 of 3).
- Names identical: every concurrent copy's per-test project, file, title and status list was compared with a solo reference run (209 tests: 146 pass, 55 skipped by design, 8 known `theHostChoosesTheInvite` failures).

## Silent pass: worse than ERR_CONNECTION_REFUSED
One hardcoded port left in a spec, run in slot 1 (`previewUrl(5255)` in `theMessageStylesAreACard`):
- **When another agent's server was listening on 5255: all 5 tests PASSED.** The run tested ANOTHER agent's bundle from another worktree and said green. Nothing flagged it.
- When the default ports were free (run inside the global lock): all 5 failed with `net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5255/...`, the failure the old "do not remap" advice warned about.
- Unmodified spec in the same slot: 5 of 5 pass.
The guard test is what stops this; the slot runner cannot see a literal inside a spec.

## Wall time and load (8 specs, mobile + desktop, `--retries=0`)
| Run | Wall per run | Load average (1 min, mean / max) | Names identical |
|---|---|---|---|
| Serialized through `pwlock.sh`, 3 runs | 174, 174, 175 s (sum 523 s) | 5.7 to 7.8 | 3 of 3 |
| 3 slots x 2 workers, 3 repeats | 307-310, 409-412, 326-329 s (all three copies finish together) | 9.0 / 11.8, 17.1 / 26.0, 11.4 / 17.1 | 9 of 9 |
| 4 slots x 2 workers, 3 repeats | 349-355, 356-359, 340-344 s | 12.7-14.2 / up to 20.9 | 12 of 12 |
| 5 slots x 2 workers, 3 repeats | 373-379, 380-385, 435-445 s | 20-29 / up to 42 | 15 of 15 |
| 3 slots x 4 workers, 3 repeats | 405 (repeat 1), 214, 209-216 | 14-21 / up to 30 | 7 of 9 |

Three concurrent copies (2 workers each) took 307-412 s for three runs' work against 523 s serialized: about 1.3 to 1.7 times faster, not 3 times (all copies share 14 cores, and each starts five harness builds). The load numbers include other agents' runs, which I could not control. Slot runs were not done in the same minutes as the serialized runs.

3 slots x 4 workers failed twice in repeat 1 (5-second `expect` timeouts: `lodgingCockpit` "an Airbnb badge never becomes the property photo" and `theHostChoosesTheInvite` "Add to calendar links carry the event's own dates", the second in two copies), at load 17-30 and while one of my own serialized runs overlapped it. Repeats 2 and 3 were identical. A first serialized attempt run during that overlap hit the 120 s web-server timeout (load 31-49) and was discarded.

## Recommendation
**3 slots x 2 workers**: `PWSLOTS=3 PWWORKERS=2`. 4 workers per slot is flaky when the machine load exceeds about 17 and is not recommended. 4 and 5 slots x 2 workers also held identical but add load for little gain; 5 slots reached load 42. Each concurrent run needs its own worktree with its own `npm run e2e:build`.

## What I did not verify
- Only this spec set; not the full suite, not other projects (tablet, wide, landscape), not the webkit configs under a slot.
- 5 slots x 4 workers was cancelled on request; the "largest" slot count is not found (5 x 2 held; no larger tried).
- Whether slot 0 plus `pwlock.sh` behaves under heavy contention with many `pwlock.sh` users (it ran in my red-proof and control only).
- Fixed absolute output paths in a few capture specs and `tabletCapture.mjs` port 5234 are listed, not changed.
- Slot runs and serialized runs were not at equal machine load.
