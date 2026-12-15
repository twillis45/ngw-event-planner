# Running Playwright in parallel on one machine

Several agents can run this suite at the same time if each run gets its own
**slot**, its own **worktree**, and a consistent set of ports. `scripts/pwslot.sh`
does the first and third; you provide the second.

```sh
# from <your worktree>/hostv2, after `npm run e2e:build` in THAT worktree
scripts/pwslot.sh npx playwright test e2e/x.spec.mjs --project=desktop --retries=0
PWSLOTS=4 PWWORKERS=2 scripts/pwslot.sh npx playwright test ...
```

## Rules

1. **Use `pwslot.sh`. Never remap a port by hand.** The config and the specs read
   the same `PW_*_PORT` variables with the same defaults. Set one without the
   others and every test fails with `ERR_CONNECTION_REFUSED`, which looks like a
   product failure and is not one. That is why ports were once "do not remap".
   The slot runner moves all six together, by one offset.
2. **One worktree per concurrent run.** Each run rebuilds `dist-synctest`,
   `dist-passgate`, `dist-gold07`, `dist-rsvpsync` and `dist-passsignin` in the
   current directory and writes `test-results/` there. Two runs in one worktree
   overwrite each other's bundles. Each worktree also needs its own
   `npm run e2e:build` (the shared `dist/`) and a `node_modules` (a symlink is fine).
3. **Do not wrap `pwslot.sh` in `pwlock.sh`** (or the reverse). `pwlock.sh` is the
   old one-at-a-time lock; `pwslot.sh` already takes it for slot 0 only.

## Builds go through the same script (one at a time, machine-wide)

`scripts/pwslot.sh npm run e2e:build` (any command line containing `e2e:build` or
`vite build`) waits for the build gate: ONE build runs on the machine at a time,
oldest ticket first, a dead holder or a lock over 60 minutes old is dropped. A build
takes no slot and no ports. 26 builds at once took the machine to load 297; do not
run `npm run e2e:build` bare. Tested by `test/pwslotBuildGate.test.mjs`.

## Known-red baseline (do not re-run plain preview to learn what already fails)

`scripts/baseline.sh run <specs> [--project desktop,mobile]` records, once per (commit SHA, spec list), which tests fail on a clean `AUTH_BYPASS=false` build of origin/neu-preview, running them twice (a name failing once is flaky). Cache: `$BASELINE_DIR` (default `<scratchpad>/baseline-cache`).
After your run: `scripts/baseline.sh compare <results.json>` (a `--reporter=json` file) prints NEW / UNKNOWN (flaky) / UNCOVERED / FIXED / UNCHANGED names and exits 1 on NEW. It reads the spec list from the results, so run exactly the specs the baseline ran.
It refuses a SHA that is not neu-preview's tip (loud, with the commit distance) unless `--allow-stale`; it never reuses another SHA's cache. A flaky baseline name is UNKNOWN, never "known failing".

## What `pwslot.sh` does

- Takes the oldest-ticket-first free slot out of `PWSLOTS` (default 3). Slots are
  used in the order 1, 2, ..., N-1, then 0 last, because slot 0 has today's ports
  and runs inside `pwlock.sh` so it cannot overlap anyone still on the old lock.
- Skips a slot if any of its ports is already listening (someone remapped by
  hand, or a stale server), and refuses to start slot 0 under the same condition.
- Exports slot `k`'s ports as default + 100 * `k`, and `PW_WORKERS` from `PWWORKERS`.

| Variable | Default (slot 0) | Slot 1 | Slot 2 | Used by |
|---|---|---|---|---|
| `PW_BASE_PORT` | 5233 | 5333 | 5433 | `baseURL` and the shared `dist/` preview |
| `PW_SYNCTEST_PORT` | 5244 | 5344 | 5444 | `dist-synctest` |
| `PW_GOLD07_PORT` | 5255 | 5355 | 5455 | `dist-gold07` |
| `PW_PASSGATE_PORT` | 5266 | 5366 | 5466 | `dist-passgate` |
| `PW_RSVPSYNC_PORT` | 5277 | 5377 | 5477 | `dist-rsvpsync` |
| `PW_PASSSIGNIN_PORT` | 5288 | 5388 | 5488 | `dist-passsignin` |
| `PW_WORKERS` | config default (4; 2 in CI) | | | workers per run |

Other variables: `PWSLOTS` (slot count), `PWWORKERS`, `PWSLOT_DIR` (shared state,
default `/tmp/pwslot-$USER`; every agent must use the same), `PWSLOT_LEGACY_LOCK`
(path to `pwlock.sh`; empty disables it).

## Writing a spec

Read a harness port the way the others do, never as a bare number:

```js
const BASE = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
```

`test/e2ePortsComeFromTheEnvironment.test.mjs` (`npx vitest run test/e2ePortsComeFromTheEnvironment.test.mjs`)
fails on any `5233`, `5244`, `5255`, `5266`, `5277` or `5288` in `e2e/` or the
Playwright configs that is not the default of its own variable, and it resolves
the config with every variable moved to prove the config follows.

## Not covered

- `e2e/tabletCapture.mjs` spawns its own server on fixed port 5234 (a capture
  script, not part of `playwright test`).
- `playwright.webkit.config.mjs` uses fixed 5293 for its main server and
  `PW_SYNCTEST_PORT` / `PW_PASSGATE_PORT` for the other two (`npm run test:webkit`
  sets 5294 and 5296). It is not slot-aware; do not run it through `pwslot.sh`.
- A few capture specs write fixed absolute paths (for example `/tmp/audit80`);
  concurrent runs of those specs overwrite each other's output.
