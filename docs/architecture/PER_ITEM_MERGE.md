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
`mergePlan(base, mine, theirs)` returns `{ plan, conflicts, collisions, replies }`:
- `base` is the account's version the edit was made on;
- `mine` is this device's copy;
- `theirs` is the account's copy now.

The same rules apply at every depth (revised twice on 12/5/2026 after the #492 reviews):

1. **Only one side changed a part:** take that change, a deletion too.
2. **Maps** merge key by key. This makes it a per-key union for the item maps.
3. **Lists of objects** merge row by row, field by field. One side's list is
   never taken whole.
   - A row with an `id` is matched by its id. Rows sharing a repeated id are
     matched by their order among that id; when the copies hold a repeated id
     a different number of times, that match is a guess, so it is a collision
     (`guests.g1`), said and never a silent duplicate. When they are held as
     often but one of them changed, the order match is a guess too: the result
     is kept and the list is a collision (`guests`).
   - A row without an id is matched to the base's rows without ids by its
     whole content first. Then, when as many are left unmatched on both sides
     (and all are objects), they are paired by order: an edited row, merged
     field by field (a step checked on one device and reworded on the other is
     one step). A row paired by order is silent only when one side alone
     changed it; more than one paired by order, or one both sides changed, is
     a guess: the result is kept and the list is a collision (`timeline`), so
     the host sees "check that it’s right". Anything else is a real addition (kept; once if both sides
     added the same row) or removal (applied only if the other side still has
     the row as it was; a row removed here and edited there is kept and is a
     collision).
   - Order: this device's order, with the other side's new rows after the row
     they follow there.
4. **Named lists of plain values** (`SET_LISTS`: `helperLinkIds`,
   `briefSharedVendorIds`, `dateOptions`) merge the same way, as a set:
   additions from both sides stay, a removal on one side goes.
5. **A check is a check** only in a check map (`CHECK_MAPS`: `foodGot`,
   `rosDone`) or a checklist step's `timeline.<id>.done`. Two different
   answers, neither in the base, keep `true`. An uncheck wins only when the
   check is in the base and the other side left it (rule 1). Every other yes/no
   (`isDestination`, `doorPos`, …) is an ordinary value (rule 6).
6. **Values both sides really changed:** the last writer wins, which is this
   device, because its write is the one arriving now. A deletion never beats an
   edit. Each such path is listed in `collisions` (recomputed fields never
   count).
   - A live save that merged with collisions lands, and the shell says which
     parts both devices changed (`conflictSummary.bothChangedLine`, a toast:
     "The name also changed on another device at the same time. Check that
     it’s right."). Nothing is overwritten silently.
   - An edit made EARLIER than now is not known to be the later write: one sent
     from the queue, or one built on a version the caller or the queue names
     (signed out, offline). For such an edit any collision means no merge, and
     the host is asked as before. This keeps
     `nothingIsLostToTheAccountRefresh` G15 true.
7. **A guest's reply** (`REPLY_FIELDS` on a `guests` row) changed on both
   sides takes the account's value (the other device's, which may be the
   guest's own answer), live or queued, and the rest of the plan merges as
   usual: nothing else is lost to a whole-plan prompt. It is listed in
   `replies` (`{ guestId, name, field, mine, theirs }`), never in
   `collisions`. The shell says it with both values
   (`conflictSummary.repliesChangedLine`: "Avery Stone’s RSVP is “No” from
   another device. You had “Maybe.”", every reply listed) with "Use mine" and
   "Got it", in the toast and in a page's own status line alike. The notice
   does not time out: it stays until she taps one, and a
   line that covers it for a moment gives way back to it. "Use mine" puts her
   values back (`mergePlan.keepMyReplies`, through `patchEvent`, so it has an
   Undo), except a reply that changed again since the notice: that newer
   answer stays, and is said ("Avery Stone answered again since then, so
   their new answer stays.").
8. **Paid and estimate are one unit per food item** (`foodLocked[id]` with
   `foodReal[id]`, merged together, never key by key):
   - Paid beats an estimate; an estimate never becomes Paid.
   - Two different Paid amounts are the one true conflict. Both are kept in
     `plan.paidConflicts[id] = { amounts: [mine, theirs] }` and listed in
     `conflicts`. Meanwhile the item counts at its estimate from the base, never
     at an older Paid figure (no base estimate: no figure).
   - Two different estimates are a collision (rule 6), and so is a Paid amount
     changed on one side while the other cleared or replaced it (the Paid
     amount is kept).
   - An item that ends at its estimate after a side had it Paid keeps no
     receipt mark (`foodPaidFrom`).
   - The shopping row says "Two prices entered · tap to pick one". The opened
     item asks "Two prices were entered" with one "Keep $X.XX" chip per amount;
     a tap applies `resolvePaidConflict` (Paid at that amount, the conflict
     cleared). Any other price entered on the item (typed, an estimate end, a
     receipt share, "Clear what I paid") settles the ask too:
     `settlePaidConflicts`, applied once in `patchEvent`, clears
     `paidConflicts[id]` for every item whose price a write changes.
9. **Bad input** (not three objects, or two different plan ids) throws. The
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

On success it returns `{ ok: true, updatedAt, merged, conflicts, collisions }`,
and the host is asked nothing (the shell says any collisions). When there is no base, the merge throws, the plan is already
held, or the tries run out, the old `conflict` and "Keep mine" prompt stays, as
the fallback.

The shell has one change, in `noteSaveResult`. When `res.merged` is set and her
stored copy still equals what was sent, her copy becomes the merged plan,
version included. If she edited in the meantime, the merged version is not
stamped on her newer copy. That copy's own save is refused and merged the same
way.

A copy made before she had the merge is merged again instead of being written
over the merge (see "Merge markers" below). `aRefusedSaveMergesPerItem.test.js`
pins this.

### What is stored to keep `base`

`localStorage['ngw-cache-base']` holds `{ [eventId]: { at, v: { [updated_at]: data } } }`
(`events.js:206-249`). It is the account's content at a version, noted
everywhere a copy is returned by the account or accepted by it:
- `loadEvents`;
- a landed conditional write, upsert or co-host write;
- a landed merge;
- "Use the newer version".

Retention is the 2 newest versions per plan, plus every version still needed:
the one a queued edit or a hold names, the newest seen, the versions merges
were made from (`ngw-cache-merged`), and any version a save in flight is
writing against (in memory). Room is made, both under the 1,000,000-character
budget and when the device's storage quota refuses the write, from what no
save needs, the plans noted longest ago first: whole plans nothing is pending,
held or in flight for, then other plans' versions no save needs, one at a
time. A version a save needs is never dropped; if nothing is left to drop,
what is stored stays as it was.

**Merge markers.** A landed merge records its version as seen and notes
`{ stamp, from }` in `ngw-cache-merged`. A later save of a copy made before the
merge (it still carries the older `_cloudUpdatedAt`) is written against that
older version, so it is refused and merged again instead of landing over the
merge. With no base kept for that version, it is held and the host is asked;
it is never written against the merge's version. A burst of saves therefore keeps merging, and never falls back to
"Keep mine".

A missing base costs only the old prompt, never data. The base is forgotten on
delete, on "Remove from this device", and with the cache of a deleted account.

**Backend: none needed.** The existing `updated_at` conditional UPDATE is the
compare-and-swap the merge needs, and `data` stays one blob. No migration was
written.

## 3. Not in phase 1

- A merge at pull time. The sign-in and tab-return pull still adopts only clean
  plans. A plan merged through the flush gets the merged copy at the next pull.
- Edits made through the `LS_PATCH` layer (account events not yet moved into the
  store) are merged on the server. Locally, they pick up the merged copy at the
  next pull.
