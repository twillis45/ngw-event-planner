# How the 36 e2e shards are cut, and how to refresh the table

`playwright test --shard=N/36` cuts equal test COUNTS in config order (Playwright 1.65.2: tests become groups, one per
project x file; each group counts its non-skipped tests; shard k takes a contiguous run of that count; a group goes whole to the
shard holding its first position). Minutes are not in it, so shards ran 18 to 66 min on one run.

CI now runs `node scripts/e2eShards.mjs write N 36 shard-tests.txt` and `playwright test --test-list shard-tests.txt`. The
script enumerates the live suite (`playwright test --list`), weighs each (project x file) group from `test/e2eDurations.json`
(a test the table has never seen costs its `defaultTestMs`, the median), cuts a group over 6 test-minutes per test when its file has
no serial/beforeAll coupling, and deals the units to shards by LPT with a tail refinement. Every test the enumeration finds is in
exactly one shard whether or not the table knows it; `test/e2eShards.test.mjs` asserts that and a 10% bound on the skew.
A manual run with `specs` set is unchanged: one shard, `--shard=1/1`, the named files.

## Prove a change to the script (no browser, ~15 min)

    cd hostv2 && node scripts/e2eShards.mjs check 36

Writes each shard's list, asks Playwright's own `--list --test-list` what it would run, and fails unless every test is in exactly one.

## Refresh the table after a run (one command)

    gh run download <run-id> -p 'blob-*' -D /tmp/blobs --repo twillis45/ngw-event-planner
    cd hostv2 && node scripts/e2eShards.mjs refresh /tmp/blobs "CI run <run-id>"

(or pass an already merged `--reporter=json` file instead of the directory). It rewrites `test/e2eDurations.json` from that run's
per-test durations, retries included. Commit it. Refresh when the planned skew the ratchet prints drifts, or after a batch of red
specs is fixed (a fixed red test stops costing its timeout, so the old weights over-count it; the plan stays sound, only less even).
