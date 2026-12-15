# Backup cap: saved copies no longer fill the device (12/14/2026)

Branch `neu-backup-cap`, from `origin/neu-preview` (`0f7849681`). Builder record. No score is claimed.

## The problem (measured by the owner on a signed-in Chrome, read-only; not re-measured here)

hostv2 localStorage was about 9.9 MB (UTF-16), roughly 4.95M characters, at or near Chrome's commonly cited 5M-character per-site limit (**the limit itself was not verified**). 20 keys `ngw-hostv2-backup-<ms>` held 7.8 MB (79%), about 401 KB each, with bursts (four copies in about 110 ms). `ngw-hostv2-store-backups` (the index) listed only 10. The write log showed writes succeeding.

## Why 20 keys against an index of 10

Orphans. Before `3219b1efe` (the quota fix, `docs/audits/2026-12-14_QUOTA_FIX.md`), eviction worked from the index only, so a copy whose index write failed was never dropped. That fix is already on `neu-preview` and reads the backup keys themselves, so on this branch a save reconciles orphans (test `orphans: backup keys missing from the index are pruned with the rest`, 20 on disk and 10 indexed, passes). **Not verified:** whether the owner's Chrome runs a build with that fix. If it does, the 20 keys mean no save has run since the fix; if not, the cause is the fix not being deployed. Either way the count cap was still 10 copies of 401 KB (4 MB), which is the gap this change closes.

## The fix (one place: `src/lib/customEventStore.js`)

- `MAX_BACKUPS` 10 to 5, plus `MAX_BACKUP_CHARS = 1,500,000`. Oldest dropped first, the newest copy never (a single 2M-character copy is kept). At 401 KB the byte cap binds first: 3 copies.
- `MIN_BACKUP_GAP_MS = 60,000`: a save inside the gap reuses the newest copy, unless the write shrinks the store by more than 10% (next state against current state) or deletes an event (`dropped.length`), which get their own copy at once.
- `allBackupKeys` now matches only `ngw-hostv2-backup-<digits>`.
- `pruneBackupExcess()`, called once from `hostv2/src/main.jsx` before first paint, guarded by the flag key `ngw-hostv2-backupcap-v1` (not a backup key). It trims backup keys to the caps and rewrites the index. It does not touch `ngw-events`, `ngw-cache-base`, `ngw-hostv2-custom-events`, patches, or any other key (seeded in the test).
- Unchanged and still true: a refused write takes no copy and prunes nothing; a quota error sheds the oldest copy and retries (existing loop, never the newest).

Quota note: the request said "retry once"; the existing loop sheds and retries until nothing more can be shed, which I kept.

## Before and after (jest, seeded 401 KB states in a stub localStorage; characters, not UTF-16 bytes)

| Case | Before | After |
|---|---|---|
| 20 copies on a device, migration | 20 keys, 8,020,460 chars | 3 keys, 1,203,069 chars (17 removed, newest kept) |
| 12 saves of a 401 KB state within 360 ms | 10 keys, about 4.0M chars | 1 key, 401,023 chars |

## Tests (`src/lib/__tests__/backupCap.test.js`, 10 tests)

Written first; on the unfixed code 6 failed: the burst, sustained, small-change-reuses-copy, orphan, and both migration tests. The two exception tests and the refused-write test passed before (the old code always took a copy). Red-proofs, each fault put back and watched failing, then restored:

| Fault put back | Failing tests |
|---|---|
| no 60 s gap | burst; small change reuses copy |
| orphans ignored | orphan; migration cut |
| no byte cap | sustained; migration cut |
| newest copy can be dropped | single oversize copy kept (added after this fault went undetected) |
| exceptions removed | shrink; delete |

Existing tests that saved 1 ms apart (`customEventStore`, `customEventStoreQuota`, `oneSavedCopyPerChange`) now save a minute apart because closer saves intentionally share a copy. Their assertions are unchanged.

## Other suites

- jest, `customEventStore|customEventStoreQuota|customEventStoreCorrupt|oneSavedCopyPerChange|localWriteQuota|durableStorage|syncState|backupCap`: 76 passed, 0 failed (run before the commit; the whole `src` jest suite was not run).
- hostv2 vitest `shellParses`, `customEventsAreVisible`: 162 passed.
- Playwright (desktop and mobile where the spec runs on both): `aFailedSaveIsNotSilent`, `nothingIsLostToTheAccountRefresh`, `recoverySurface`, `theDemoResetsToTheSamePlace`: 27 passed, 2 failed. The 2 are `"Put this back" is saved to the account and survives the next refresh` and `import with "Replace matching events" is saved to the account and survives the next refresh` (both `nothingIsLostToTheAccountRefresh`, desktop; the assertion is `adoptedOver(s)` getting "Updated with a newer version from your account."). **Both fail the same way on plain `origin/neu-preview` (`0f7849681`, desktop run: 2 failed of 7), so they are not from this change.** They are not on the known-failing list given for this work; cause not investigated.

## After review (independent reviewer, `neu-backup-cap-review`: SHIP AFTER FIXES)

Four attacks lost data the old code kept. Attack tests B, C, E, E2, L were ported into `backupCap.test.js` (now 19 tests) and written first. The 60 s gap itself is unchanged (owner's call).

| Attack | Before the fix | After |
|---|---|---|
| B: import "Replace matching" within 60 s of a save | pre-import state in no copy | `importCustomEvents` passes `force: true`; always takes its own copy |
| C: "Put this back" within 60 s of a save | pre-restore state in no copy | `restoreBackup` passes `force: true`; same flag, no second mechanism |
| E: delete 30 guests (under 10% of a 400 KB store) 30 s after adding them | guests in no copy | any list inside an event getting shorter is destructive (`lostRows`); takes a copy |
| E2: delete 2 of 30 guests, small store | guests in no copy | same |
| L: migration, 8 hourly copies holding a since-deleted event plus 12 copies from one 360 ms burst | all 8 hourly copies evicted (newest 3 were the burst) | over a cap, copies closer than 60 s to a newer kept copy go first, then oldest-first; the deleted event survives, newest overall kept |
| minor: `removeItem` throws in migration | reported `removed: 7` with 12 keys left, done flag set | `removed` is re-read from the disk, flag set only when nothing is stuck, so it retries next load |

Choices to know about: shorter text is not a deletion (only lists are), so backspacing does not take a copy per keystroke. Thinning also runs in the live path, but only when over the count or byte cap, so a delete, restore or shrink copy taken inside the gap survives while the device is under the caps; once over, the older of two copies less than 60 s apart is dropped first. Red-proofs (fix reverted, tests watched failing): `force` removed (B, C), row-loss check removed (E, E2, the nested-row control), thinning disabled (both L tests), honest-migration logic removed (I). Neighbor set: 12 suites, 143 tests, 0 failed. Existing `customEventStoreQuota` orphan test now seeds copies 100 s apart, since 1 ms-apart copies are thinned. No Playwright rerun (no UI path touched).

## Not verified

- Real Chrome quota (limit, error name, UTF-16 accounting). Numbers above are characters in a stub.
- The owner's device: not touched, only simulated with 20 seeded copies.
- The signed-in cloud restore path.
- Whether the dropped copies were ever restorable from a UI. `listBackups` and `restoreBackup` back a Settings list in `HostShellV2.jsx`; I did not open it. Migration drops oldest copies, so a host who wanted a 6th-oldest state cannot restore it.
- A 60 s gap means a burst keeps only the state before the first save of the minute; intermediate states are not recoverable. That is the requested trade.
- Other big keys (`ngw-cache-base` 870 KB, `ngw-events` 540 KB) are out of scope and untouched.
