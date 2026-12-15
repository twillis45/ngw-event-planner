# Backup cap: independent review (12/14/2026)

Reviewer (not the builder) of `origin/neu-backup-cap` (`321c25327`, two commits on `origin/neu-preview` `0f7849681`). Product code was not edited. Attack tests live in `2026-12-14_BACKUP_CAP_REVIEW_attack.test.js.txt` (renamed `.txt` so jest does not pick it up; copy it to `src/lib/__tests__/` to run). The question: can this change make a host lose data they could have recovered before?

## Verdict: ship after fixes

The cap itself works: counts, bytes, newest-kept, odd key names and the one-time flag all held. But four attacks show a host can now lose something that the old code kept, all in the same shape: **a save inside 60 s of the newest copy shares that copy, and the 10% / deleted-event exceptions do not cover it.** The loss is bounded to edits made since the newest copy (at most 60 s of work), except in the migration case, which is not bounded that way.

## What held (run by me)

- Jest on the branch: `backupCap.test.js` 10 of 10. Neighbor set (`backupCap|customEventStore|customEventStoreQuota|customEventStoreCorrupt|oneSavedCopyPerChange|durableStorage|syncStatus|localWriteQuota|deleteEventLandsSomewhere|oneEditSavesOneEvent|howPeopleActuallyWriteIt|aBulkGuestEditIsOneWrite`): 12 suites, 134 tests, 0 failed. (There is no separate write-log suite; write-log is covered inside `customEventStore.test.js`.)
- Red-proof, each fault reintroduced in my own worktree and watched failing, then reverted: no 60 s gap (2 fail: burst, small-change-reuses); newest droppable (1 fail: oversize copy kept); exceptions removed (2 fail: shrink, delete); no byte cap (3 fail: sustained, oversize, migration); digit filter removed (1 fail: migration). That is five of five faults, and the builder's table matches, with one difference: removing the byte cap also fails the oversize test, not only the two the builder listed.
- Attack results that were safe: delete an event then edit within 60 s (A: the delete takes its own copy, pre-delete state kept); two tabs interleaved over 30 saves (F: at most 5 copies, newest kept); migration when every copy is over the byte cap (G: exactly the newest survives); keys `ngw-hostv2-backup-abc`, `-`, `-123abc`, `-1.5`, `ngw-hostv2-backups-9`, `other-ngw-hostv2-backup-9`, `ngw-hostv2-backup` untouched by migration and by saves (H: 7 of 7 survive); flag set then excess recreated (J: the next backup-taking save trims it); first-ever save (K: no crash, no copy when nothing existed, first copy on the second save); 9% shrink every 20 s (D: the original 400-guest state is still held).

## What I broke (failing names; these pass on `origin/neu-preview`, 13 of 13)

| Test | Result on neu-backup-cap | Real loss path? |
|---|---|---|
| B. import with "Replace matching events" within 60 s of a save | the pre-import state (the host's last minute of edits) is in no copy | Yes |
| C. "Put this back" within 60 s of a save, same events and similar length | the pre-restore state is in no copy, so the restore cannot itself be undone | Yes |
| E. delete 30 guests, under 10% of a 400 KB store, 30 s after adding them | guests in no copy | Yes |
| E2. delete 2 of 30 guests on a small store 30 s after adding them | guests in no copy | Yes |
| L. migration: 8 hourly copies holding an event that was later deleted, plus 12 copies from one 360 ms burst | migration keeps the newest 3 (all burst) and deletes every hourly copy; the event is gone | Yes, unbounded, but the seed is synthetic |

Why: `backupCustomEvents` only takes a copy inside the gap when `nextRaw` is under 90% of the current store, or when `dropped.length > 0` (a whole event removed). Import and restore do not shrink the store; guest, task and expense deletes inside one event are measured against the whole store, so on a big plan the threshold is about 40 KB.

## Ranked findings

1. **(a) Import and restore share the newest copy.** Restore ("Put this back") is the undo; after it the previous state may be gone. Fix: a write whose reason is `import` or `restore:*` always takes a copy (add `opts.force`). Machine check exists: attack tests B and C fail on the branch and pass on neu-preview; they need a red-proof against the fix (remove `force`, watch them fail).
2. **(a) Deleting a part of an event inside 60 s is not "destructive".** Per-event shrink (any event whose serialized length falls, or any array that gets shorter) would catch E and E2; the 10% test is on the whole store. Machine check: E and E2. Alternative at the owner's call (see 4): a shorter gap.
3. **(a) Migration thins by count only.** The owner's measured bursts (four copies in 110 ms) mean the newest 3 can all be the same minute, so migration can discard every distinct older state. Fix: before applying the caps, drop copies closer than 60 s to a newer kept copy (or identical to it). Machine check: attack test L; it must be red-proofed after the fix. Real impact depends on what is on the owner's device, which I did not look at.
4. **(b) Owner decision: the 60 s trade.** A burst keeps only the state before the first save of the window. In attack D (ten 9% shrinks 20 s apart) 4 of 10 states survive (400, 301, 225, 168 guests) against all 10 before. The builder disclosed this; the owner asked for it. Findings 1 and 2 are the places where it bites hardest.
5. **(a, minor) Migration when `removeItem` throws** (attack I): no crash, newest kept, but it returns `removed: 7` while 12 keys remain, and sets the done flag so the migration never retries. The next backup-taking save does trim the leftovers (test passes). Cosmetic, not a loss.
6. **(c) Real device:** Chrome's actual quota and error behavior, UTF-16 accounting (the doc counts characters), whether the Settings list ("Put this back") shows what migration leaves, and a real before/after on the owner's browser. Not checked by anyone yet.

## Playwright: the builder's claim that two failures are pre-existing is confirmed

`e2e/nothingIsLostToTheAccountRefresh.spec.mjs`, `--project=desktop --retries=0`, via `pwslot.sh` (slots 1 and 2), run concurrently once per branch:

- `neu-backup-cap`: 7 passed, 2 failed.
- `neu-preview`: 7 passed, 2 failed.
- Same two names on both: `"Put this back" is saved to the account and survives the next refresh` (line 331) and `import with "Replace matching events" is saved to the account and survives the next refresh` (line 359); both `expect(received).toHaveLength(expected)`. I did not investigate the cause.

Setup note: this branch's `playwright.config.mjs` hardcodes port 5233 and ignores the `PW_*_PORT` variables that `pwslot.sh` exports (that support exists on the `parallel-pw` branch, not on neu-preview). Another process held 5233, so the first attempt of both runs failed at start (no test ran; not counted). I copied `parallel-pw`'s config into my two throwaway worktrees (ports and workers lines only, per `diff`) for the runs and reverted it afterward; the config is not in this commit.

## Not verified

- Real Chrome quota, UTF-16 byte accounting, and the owner's device.
- Playwright mobile project; hostv2 vitest; the whole `src` jest suite.
- The Settings list UI after migration.
- Negative clock skew (`now` earlier than the newest stamp): the code takes a copy (`gap >= 0` guard) and I read it but did not test it.
- Two real tabs in a browser; attack F is two interleaved callers on one stub, which is what a single-threaded JS runtime gives, not a real storage-event race.
