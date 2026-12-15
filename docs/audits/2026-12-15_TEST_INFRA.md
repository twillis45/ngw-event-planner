# Test infrastructure: baseline cache, INDEX merge rule, WebKit projects, build gate

Date: 12/15/2026. Builder record, branch `neu-infra`, from `origin/neu-preview` `27d6499cb`. No product code changed. Four deliverables: the known-red baseline cache (item 1), the `INDEX.md` merge rule and check (item 6), the WebKit Playwright projects with a first triage (item 9), and a machine-wide build gate in `pwslot.sh` (added after the machine reached load 297 with 26 simultaneous `vite build`s).

## 1. Known-red baseline cache

`hostv2/scripts/baseline.sh` (a wrapper around `baseline.mjs`; node only, no new dependency).

- `baseline.sh run <spec files> [--sha <sha>] [--project desktop,mobile]`: builds a clean `AUTH_BYPASS=false npm run e2e:build` of that SHA in its own worktree (`$BASELINE_DIR/wt/<sha7>`, through `pwslot.sh`, so the build gate applies), runs the specs twice with `--retries=0`, writes `$BASELINE_DIR/<sha>-<hash of the sorted spec list>.json`. It waits while the 1-minute load is 8 or more.
- `baseline.sh compare <results.json> [--sha <sha>] [--allow-stale]`: prints NEW, UNKNOWN, UNCOVERED, FIXED and UNCHANGED names. Exit 1 on NEW (or UNCOVERED), 2 on a refusal or a missing cache.
- Default `BASELINE_DIR`: `/private/tmp/claude-501/s/510490168880/scratchpad/baseline-cache`.
- `compare` reads the spec list from the results file, so run exactly the specs the baseline ran (a different list is a different key, and is refused as "no baseline", not guessed at).

**Con: a stale cache hides a regression. Designed against:**

| Risk | Guard | Test |
|---|---|---|
| Another commit's list reused | key = exact SHA + hash of the sorted spec list (path prefix and order do not matter) | `cacheKey changes with the SHA and the spec list` |
| SHA is not neu-preview's tip | loud message, refused unless `--allow-stale`; with it, a warning with the commit distance both ways | `REFUSES a SHA that is not the tip`, `--allow-stale ... warns` |
| Tip has no cache, an older SHA does | not reused; the older SHAs are named | `REFUSES the tip when only another SHA has a cache` |
| Flaky test recorded as known-failing | two runs; failing in one only is `flaky` (with counts), reported UNKNOWN, never "known failing" | `flaky classification`, `compare on fixtures` |
| Wrong build or tool | entry stores `buildHash` (the `dist/assets/index-*.js` name) and the Playwright version | field present in the real entry |
| A run that did not run | an empty report is "did not run", nothing recorded, the report's own error is printed | the CLI refuses an empty results file |

**One-time verification against reality** (commit `27d6499cb`, project `desktop`, build `index-f9c6b12a.js`, Playwright 1.65.2, 35 tests):

Specs: `lightLipIsClear`, `neuOpensAndAnswer`, `theDepthLookIsAccessible`, `theDesktopNextStep`, `heroAsksSomething`, `theWrappedNextStep`. (`heroTellsTheTruth` and `litKeyPulses` do not exist on preview; two other hero specs stand in.)

- Cached failing (both of 2 runs): `theDepthLookIsAccessible.spec.mjs:21 ... the count field has one, in light [desktop]` and `theDesktopNextStep.spec.mjs:221 the sidebar at 1440x900 ... [desktop]`. Flaky: none.
- Fresh third run of the same six specs: failing names are the same two. `compare` printed NEW 0, UNCHANGED 2, FIXED 0, exit 0. **Equal.**
- Red-proof: a failing name deleted from the cache entry by hand: `compare` printed `NEW failures (1)` with that name, exit 1. Pointed at another SHA: refused, exit 2.

Not verified: only one SHA and one spec list were baselined; the `--allow-stale` path ran only on fixtures; no run under the `mobile` project; the tip moving mid-run is not handled (the entry records the tip it ran at, `tipAtRun`).

A first attempt failed with "No tests found" and a later run with "Process from config.webServer exited early" (both on the first slot-0 try; the next attempt on the same build ran). I did not find the cause; the script now prints the report's error. Treat a baseline run as able to fail for harness reasons and re-run it.

## 6. `INDEX.md` merges

`.gitattributes`: `docs/audits/INDEX.md merge=union`. There was no `.gitattributes` anywhere in the repo; the union driver is built in (`git config merge.union` is not needed). `npm run audits:index` (`scripts/audits-index-check.mjs`) fails on a file linked from two rows, a row whose file is missing, a file with no row, and a stale grandfather entry. Order is only warned on: the file's tables are not in the order its own text says (2 warnings today).

- 65 files already had no row. They are grandfathered by name in `scripts/audits-index-grandfathered.json`, so a NEW unindexed file fails. Remove a name when its row is written; never add one. The jest ratchet `theAuditIndexIsNotAStory.test.js` is unchanged.
- Tests (`hostv2/test/auditsIndexCheck.test.mjs`, real git in a temp dir): two branches appending different rows merge clean with both rows; **red-proof**: without the `.gitattributes` line the same merge conflicts; the same file added on both sides with different text merges clean and the check reports the duplicate; the same row byte-for-byte on both sides merges to one copy.
- Not verified: union keeps both lines in "ours then theirs" order, so rows may land out of date order (warned, not failed); a hand-resolved conflict in another file is untouched.

## 9. WebKit projects (opt-in, gating nothing)

`webkit` (desktop Safari 1440x900) and `webkit-mobile` (`devices['iPhone 14']` with the viewport set to 390x844, touch) in `hostv2/playwright.config.mjs`. A bare `playwright test` would run every project in the list, so they join the list only when argv names one (`--project=webkit`, `-p webkit-mobile`, ...) or `PW_WEBKIT=1`; the runner then exports `PW_WEBKIT=1` because workers re-read the config without argv (the first real run failed with "Project webkit not found in the worker process"; the unit test was written red, then green). In no workflow, script, or required list.

- Test `hostv2/test/playwrightWebkitProjectsAreOptIn.test.mjs` loads the real config in a child process: the seven existing projects equal a fixture of the config before this change, and are identical (testIgnore included) with and without webkit named; webkit is absent for `--project=desktop`, `-p desktop mobile`, and no flags. **Red-proof:** changing `desktop` to 1441 wide failed the fixture test; making webkit unconditional failed three.
- Install: `npx playwright install webkit` only: WebKit 27.2 (build 2388), 81.3 MiB download, 316 MB on disk (measured). The old `webkit-2311` was left alone.
- `playwright.webkit.config.mjs` (the separate critical-journeys gate) already existed and is unchanged.

**First pass:** six specs, `--project=webkit --project=webkit-mobile`, build of `27d6499cb`, `PWSLOTS=2 PWWORKERS=2`. 35 tests per project; 23 pass, 8 fail, 4 skip, in each project. **Both projects fail the same 8 names**, so the table is one row per name.

| Failing name (file:line) | Chromium `desktop` | Cause class | Evidence |
|---|---|---|---|
| `theDepthLookIsAccessible:21` focus ring, light | fails too (known red) | not WebKit | in the baseline |
| `theDesktopNextStep:221` sidebar at 1440x900 | fails too (known red) | not WebKit | in the baseline |
| `theDesktopNextStep:221` sidebar at 1180x820 | passes | unknown (same line as the chromium red: the search palette input is not found after the click) | not investigated |
| `neuOpensAndAnswer:19` GA10 | passes | harness difference: service worker | passes with `serviceWorkers: 'block'` |
| `theDepthLookIsAccessible:86` dial ring, light and dark | passes | harness difference: `:focus-visible` | see below |
| `theDepthLookIsAccessible:21` focus ring, dark | passes | probably the same `:focus-visible` cause | NOT probed |
| `theDesktopNextStep:208` Enter on a picked answer | passes | real product bug (Safari focus model) | see below |

Investigated to the cause (three, no product code touched):

1. **GA10 is the service worker.** The spec mocks the API with `page.route`; in WebKit the shell's service worker takes the page over and the mocks stop applying, so `[data-answer-first]` never appears. With a throwaway config adding `serviceWorkers: 'block'` the test passes (the existing `playwright.webkit.config.mjs` blocks them for this reason). Repro: `scripts/pwslot.sh npx playwright test e2e/neuOpensAndAnswer.spec.mjs --project=webkit`.
2. **Dial ring 1.19:1 is the harness's way of pressing a key.** `ringContrast` presses `Shift`, then calls `.focus()`. Chromium treats that as keyboard use and the dial dot gets `:focus-visible`; in WebKit the probe printed `:focus` true, `:focus-visible` false, `outline-style: none`, so the spec measured the neumorphic box-shadow instead (1.13 to 1.19). Not shown: that a real Tab press paints the ring in Safari. Repro: a one-test probe that focuses `.neu-dial-dot[tabindex="0"]` after `keyboard.press('Shift')` and prints `matches(':focus-visible')`.
3. **Enter on a picked answer is a Safari focus-model bug, probably real.** After `click()` on an `.optrow` (a `<button role="radio">`) Chromium's active element is that button; WebKit's is the budget `INPUT` that was already focused, because Safari does not focus a button on click. `NeuDeskNext.jsx` returns early when a field is focused ("a field keeps its keys"), so Enter does nothing and nothing is saved (`totalBudget` undefined; Chromium saves 400). A Safari user who clicks an amount and presses Enter hits this. Repro: `?elegant=1&neu=1` with a plan that asks "How much do you want to spend?", click the second option, press Enter. Not verified in a real Safari window, only in Playwright's WebKit build.

Not done by design: no product fix, and the webkit projects are in no required list or CI job. Not run: `mobile` (Chromium) for the "also fails on chromium" column (those specs are self-pinned, so the `mobile` project skips them), and other specs.

## 4. Build gate in `pwslot.sh`

A command line containing `e2e:build` or `vite build` (`scripts/pwslot.sh npm run e2e:build`) takes one machine-wide lock under `$PWSLOT_DIR`: oldest ticket first, a dead holder or a lock over 60 minutes old is dropped, the command's exit code passes through. A build takes no slot and no ports; test commands are untouched. Test `hostv2/test/pwslotBuildGate.test.mjs`: three builds never overlap; a test command never touches the lock while a build holds it; a dead holder's lock is cleared and the exit code (7) passes through. **Red-proof:** with the gate pattern disabled, the overlap test and the dead-holder test failed.

Not verified: a bare `npm run e2e:build` or `vite build` still bypasses it (only runs through `pwslot.sh` are gated); the gate was exercised by tests and by the baseline's own build, not under a real overload.

## How the four were checked, and what stays open

Vitest: `auditsIndexCheck` 12, `playwrightWebkitProjectsAreOptIn` 8, `pwslotBuildGate` 3, `baselineCache` 11, all green. Open: the baseline's unexplained harness failures above, the unverified Safari behaviors, and the 65 unindexed audits.
