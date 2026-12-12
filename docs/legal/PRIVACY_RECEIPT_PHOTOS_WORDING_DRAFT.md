# Privacy Policy — receipt photos: proposed wording (draft, 12/12/2026)

**Status:** PROPOSED text for `PRIVACY_POLICY_DRAFT.md`. It is **not** applied there and
nothing here is published. The owner approves the words, and the retention rule in §5 has an
**open owner decision** (marked `[OWNER]`). The cites (⟶ … ⟵) follow the draft's own
convention and are removed before publication.

Facts checked against `main` at `068e13445` (12/12/2026): migrations 042 and 043,
`backend/app/routers/receipt_photos.py`, `backend/scripts/purge_guest_photos.py`,
`backend/app/routers/account.py`, and the production attestation of 12/12/2026
(293 PASS, 0 FAIL).

---

## §1, Hosts — one bullet to add

Add after the "Your event plans" bullet (it also removes the need for the draft's
"never a receipt image" phrasing anywhere, see the note at the end):

> - **Photos of receipts you keep.** In a plan's shopping list you can add a photo of a
>   store receipt and keep it with that receipt. A receipt can show the store, what you
>   bought, and part of a card number or a name, so add one only if you are comfortable
>   keeping it in the plan. We store a copy of the photo with its location and camera
>   details removed, never the file you sent. Only people who can already open that plan
>   see it: the members of your studio and a co-host who has claimed the event. Nobody
>   else can open it, guests and vendors included, and we show it through a private link
>   that stops working after five minutes.
>   ⟶ `supabase/migrations/042_receipt_photos.sql` (header: who can read, storage, links);
>   `backend/app/routers/receipt_photos.py` (`PHOTO_MAX_BYTES`; `_assert_event_studio_read`;
>   `SIGNED_URL_TTL_SECONDS`, `expires_in`) ⟵

**Check before publishing:** "location and camera details removed" rests on the server
re-encoding the image from its pixels (`guest_photos.clean_photo`, the same function guest
photos use, per the 042 header). The guest-photo test proves GPS goes in and none comes
out; **the receipt route has its own tests (`backend/tests/test_receipt_photos.py`) but I
did not confirm that one of them sends a photo with GPS and reads the stored copy back.**
Counsel or the owner should not publish the "removed" sentence until that is checked.

## §5, How long we keep it — one bullet to add

Add after the "Guest photos" bullet:

> - **Receipt photos:** we keep a receipt photo for as long as the plan it belongs to
>   exists and a receipt in the plan still uses it. `[OWNER: keep this sentence, or
>   replace it with a fixed period, for example "and for N days after the event".]`
>   **When you delete the plan, its receipt photos go at the next nightly cleanup (they
>   cannot be opened from the moment the plan is gone).** When you remove a photo from a
>   receipt, or delete the receipt, we remove the photo **after seven days**, so that
>   Undo and a phone that was offline do not lose it; a plan you have edited in the last
>   seven days is skipped until it has been quiet for that long. A nightly job does this.
>   Deleting your account removes them too (section 6).
>   ⟶ `042_receipt_photos.sql` ("Retention and deletion of files"); `043_receipt_photos_grace.sql`
>   (168-hour grace, plan-edited skip); `receipt_photos.py` (`SWEEP_GRACE_HOURS = 168`,
>   `purge_receipt_photos`); `backend/scripts/purge_guest_photos.py:49-52`; the
>   `ngw-guest-photo-purge` cron, ran Successful 12/12/2026 ("Removed 0 receipt photo(s)",
>   nothing was due) ⟵

"Seven days" is an implementer's choice (migration 043), not an owner ruling; the owner
confirms or changes it when approving this wording.

## §6 and §10 — two small consistency edits (also proposed)

- **§6, "Deleting your account yourself":** the list already says "the files you uploaded to
  those events", which receipt photos fall under, but name them so a reader can find them.
  Add `receipt photos,` after `guests' shared photos (the files too),`.
  ⟶ `backend/app/routers/account.py:88-93` (selects each receipt photo's file, removes it
  through the storage service, then deletes the rows) ⟵
- **§10, the short version:** no change needed. It makes no claim about receipts.

## Other places that now read wrong (not edited)

| Where | Says | Needed |
|---|---|---|
| `ATTORNEY_PACKET_2026-12.md` P30 | "never a receipt image" | Already corrected on branch `attorney-receipt-photos` (P31) |
| `PRIVACY_POLICY_DRAFT.md` §1 "Hosts" | "uploaded photos" (generic) | Covered by the new bullet above |
| `backend/app/routers/account.py:88`, `render.yaml:129` | comments say "migration 041" | Receipt photos are migrations **042 and 043** (041 is co-host roles). Comment only. |

## Questions this leaves for counsel (already in the packet as question 17)

1. Is the §1 disclosure adequate for a document that can show a partial card number or a name?
2. Is "kept while the plan exists" acceptable, or should it end a set time after the event, as guest photos do at 90 days? **Owner has not chosen.**
