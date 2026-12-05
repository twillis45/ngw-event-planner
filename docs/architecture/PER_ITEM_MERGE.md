# Per-item merge of one plan across devices (phase 1)

Owner decision 7 (approved 12/5/2026): sync and per-item merge come before any
co-host or helper shopping feature. When two devices edit one plan, their
changes combine item by item instead of the whole plan conflicting.

Line numbers below were measured on branch `per-item-merge` (from `d438f0dc4`)
after this change, and they drift.

## 1. Measured: how it works today

**Storage.** A plan is one row in `public.events`: `id text`, `studio_id uuid`,
`data jsonb` (the whole plan as one JSON blob), and `updated_at timestamptz`.
The `events_updated_at` trigger bumps `updated_at` on every UPDATE
(`supabase/migrations/001_initial_schema.sql:44-53`). Nothing is stored per item
on the server, and no item has its own clock.

**Version check.** A save whose version is known is a conditional UPDATE,
`update({ data }).eq('id').eq('studio_id').lte('updated_at', loadedAt)`
(`src/lib/api/events.js:396-401`). `loadedAt` is the version the edit was made
on. In order, it comes from a held conflict, the caller's `base`, the queued
edit's `base`, or `knownVersion` (`events.js:393-394`, `:240-253`).
`knownVersion` is the newer of the copy's `_cloudUpdatedAt` and the newest
stamp this device has seen (`ngw-cache-stamps`, `:156`).

**How a refused save is detected.** The UPDATE matches zero rows. Then one read
of `updated_at, data` tells which case it is (`events.js:410-413`):
- no row: `not-in-account` (`:422`);
- the same plan (`samePlan`, ignoring the RECOMPUTED fields in
  `src/lib/planCompare.js:9`): adopt the version silently (`:423-428`);
- otherwise, until now: `setHold` (`ngw-cache-conflict-hold`, `:182`) and
  `reason: 'conflict'` (`:440-441`).

In the shell, a conflict shows the toast "This event changed somewhere else…"
(`hostv2/src/HostShellV2.jsx`, `noteSaveResult`, ~`:10120`). The You & settings
sheet then offers "Keep mine" / "Use the newer version" (`resolveSyncConflict`,
~`:10037`, through `resolveConflict` in `events.js:549`). Both choices are for
the whole plan.

**The queue.** It lives in `localStorage['ngw-cache-pending']` (`events.js:25`).
`enqueueMutation` (`:42`) keeps one upsert per plan. A newer snapshot replaces
the queued one but keeps the first one's `base` (`:46-48`). A failed or
signed-out save queues there (`saveEventToCloud`, `:744-769`).
`flushPendingEvents` (`:812`) sends each queued edit through the same guarded
write, and drops a refused one as `failedOps: conflict`. The shell flushes after
the sign-in pull (`HostShellV2.jsx` ~`:2472`).

**Local copies.** The shell's store is `ngw-hostv2-custom-events`
(`src/lib/customEventStore.js:32`). The API's cache is `ngw-events`
(`events.js:23`). The pull adopts a cloud copy only for a plan that is SYNCED
(clean), and never over a queued or refused edit (`HostShellV2.jsx` ~`:2535`).

**Fields.** Every field is inside `data`. Each is either a per-item collection
or a scalar:

| Kind | Fields (writers) |
|---|---|
| Item maps, keyed by food item id | `foodGot` (bought checks, `HostShellV2.jsx:9338`, `:24958`, `:25164`), `foodLocked` (a typed or picked price), `foodReal` (`true` = what she paid, `false` = an estimate pick; `:9250`, `:25057-25062`), `foodPaidFrom` (`lib/shoppingSpent.js:174`), `foodSkip`, `foodQty`, `foodOwner`, `foodWhere`, `foodSwap` |
| Other maps | `rosDone`, `dietCounts`, `foodChoices`, `decisionPins`, `decisionMemory`, `snoozed`, `inviteMessageDraft` |
| Lists of objects with `id` | `guests` (each with its reply fields `rsvp`, `meal`, `plusOne`…; `lib/guestMerge.js:24`), `timeline` (checklist steps, `done` per row; ids `pbt-…` and `help-…`, `lib/checklistReconcile.js:48`, `HostShellV2.jsx:7553`), `vendors`, `sponsors`, `tables`, `budget`, `lodgingOptions` |
| Lists without ids | `helperLinkIds`, `briefSharedVendorIds`, `dateOptions`, and the like |
| Scalars | `name`, `date`, `venue`, `guestCount`, `guestMode`, `totalBudget`, `rsvpDeadline`, `isDestination`, … |
| Recomputed by each device | `checklistCount`, `calendarFeed` (`planCompare.js:9`) |

There is no `foodReceipts` field and no per-item timestamp.

## 2. Design: a client-side three-way merge

`src/lib/mergePlan.js` is pure and is the one merge source.
`mergePlan(base, mine, theirs)` returns `{ plan, conflicts, collisions }`:
- `base` is the account's version the edit was made on;
- `mine` is this device's copy;
- `theirs` is the account's copy now.

The same rules apply at every depth:

1. **Only one side changed a part:** take that change, a deletion too.
2. **Maps** merge key by key. This makes it a per-key union for the item maps.
3. **Lists where every entry has a unique `id`** merge entry by entry, and each
   entry merges key by key.
   - A reply on one device and a name change on the other both stay.
   - An entry removed on one side and edited on the other is kept.
   - Order: this device's order, with the other side's new entries after the
     entry they follow there.
   - A list without ids falls back to rule 5 as one value.
4. **A check is a check.** Two different booleans inside a map, where neither
   side matches the base, keep `true`. An uncheck wins only when it is newer
   than the check, and with no item clocks "newer" is decided by the base: the
   check is in the base and the other side left it alone (rule 1). When neither
   side's answer is in the base, neither is known to be newer, and the check
   stays.
5. **Scalars both sides really changed:** the last writer wins, which is this
   device, because its write is the one arriving now. If only one side changed
   it, or both changed it to the same value, the changed side is kept. A
   deletion never beats an edit.
   - Each such path is listed in `collisions`. The recomputed fields never
     count, and a Paid conflict is listed as a conflict instead.
   - An edit made EARLIER than now is not known to be the later write. That
     means one sent from the queue (`flushPendingEvents`), or one built on a
     version the caller or the queue names (an edit made signed out or
     offline).
   - So for such an edit, any collision means no merge, and the host is asked
     as before. Its checks and other per-item changes still merge when nothing
     collides. This is what keeps `nothingIsLostToTheAccountRefresh` G15 true:
     an edit made signed out is refused, not written over a newer change to the
     same field.
6. **Two different Paid amounts on one item** is the one true conflict. Both
   sides have `foodReal[id] === true` and different `foodLocked[id]`, and
   neither matches the base.
   - Both amounts are kept as `plan.paidConflicts[id] = { amounts: [mine, theirs] }`.
   - `foodLocked` and `foodReal` go back to the base, so the estimate keeps
     counting and no figure is asserted.
   - The conflict is listed in `conflicts` (`{ kind: 'paid', itemId, amounts }`)
     for a later "Keep $12.40 / Keep $11.00" ask.
7. **Bad input** (not three objects, or two different plan ids) throws. The
   caller then asks the host as before.

`merge(base, x, x) === x`, and a field present on either side is dropped only
when one side deleted it and the other left it alone.

### Where it is wired (one place)

The merge sits in `writeGuardedNow`'s zero-rows branch (`events.js:430-439`),
after the same-plan check and before `setHold`. That branch is the one place a
save is refused as stale. Both `saveEvent` and `flushPendingEvents` (the
offline queue) pass through it, so both merge.

`writeMerged` (`:471`) does the following:
1. Reads the base for `loadedAt`.
2. Merges and recomputes `calendarFeed` (`withCalendarFeed`).
3. Writes conditionally against the account copy it merged with (`lte` that
   copy's `updated_at`).
4. If that copy moved too, reads it again and retries, up to 3 tries.

On success it returns `{ ok: true, updatedAt, merged, conflicts }`, and the host
is asked nothing. When there is no base, the merge throws, the plan is already
held, or the tries run out, the old `conflict` and "Keep mine" prompt stays, as
the fallback.

The shell has one change, in `noteSaveResult`. When `res.merged` is set and her
stored copy still equals what was sent, her copy becomes the merged plan,
version included. If she edited in the meantime, the merged version is not
stamped on her newer copy. That copy's own save is refused and merged the same
way.

For the same reason, the version the merge lands at is not recorded as "seen"
(`ngw-cache-stamps`). A copy made before she had the merge is then merged again
instead of being written over the merge. `aRefusedSaveMergesPerItem.test.js`
pins this.

### What is stored to keep `base`

`localStorage['ngw-cache-base']` holds `{ [eventId]: { at, v: { [updated_at]: data } } }`
(`events.js:206-249`). It is the account's content at a version, noted
everywhere a copy is returned by the account or accepted by it:
- `loadEvents`;
- a landed conditional write, upsert or co-host write;
- a landed merge;
- "Use the newer version".

Retention is the 2 newest versions per plan, plus any version a queued edit or a
hold names, within 1,000,000 characters in all (the plans noted longest ago are
dropped first). If the write fails, the store is cleared.

A missing base costs only the old prompt, never data. The base is forgotten on
delete, on "Remove from this device", and with the cache of a deleted account.

**Backend: none needed.** The existing `updated_at` conditional UPDATE is the
compare-and-swap the merge needs, and `data` stays one blob. No migration was
written.

## 3. Not in phase 1

- The per-item "Keep $12.40 / Keep $11.00" ask for `paidConflicts`. The data is
  stored and nothing reads it yet.
- A merge at pull time. The sign-in and tab-return pull still adopts only clean
  plans. A plan merged through the flush gets the merged copy at the next pull.
- Edits made through the `LS_PATCH` layer (account events not yet moved into the
  store) are merged on the server. Locally, they pick up the merged copy at the
  next pull.
- Lists without ids (and any old `timeline` rows with no `id`) merge as one
  value.
