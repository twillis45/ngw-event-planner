# Photo receipt depth look: independent re-score (2026-12-13)

Scored from the code on `origin/neu-preview` at `051b769b4` (branch `rescore-receipts`), against the canvas boards `project/RP*.dc.html` (artifact `Xs2NMYKQ9LpKQv4iwF2nUv`, version `1797150970-f5c5`, read as downloaded files, visible text only). I built none of this and credited nothing I did not open.

**Rule used.** BUILT = code I opened renders the board's distinctive copy and structure AND a spec I ran opens that screen and asserts it. A copy deviation the builder declared as an assumption and I judge "keep" does not lower a board. An undeclared copy deviation, or a structure the specs never open, makes it PARTLY.

## Counts

| Status | Boards |
|---|---|
| BUILT | 7 (RP1, RP2, RP2b, RP6, RP7, RP8, RP8b) |
| PARTLY | 6 (RP3, RP4, RP5, RP6b, RP-D, RP-IP) |
| NOT BUILT | 0 |
| NOT REACHED | RP1k was not scored (builder says not reached; I did not open the keypad code or the board) |

Builder claimed 12 BUILT plus RP6b partly. I agree with 7 of the 12 and move RP3, RP4, RP5, RP-D, RP-IP to PARTLY.

## Board table

Spec = `hostv2/e2e/neuPhotoReceipt.spec.mjs` (line of the test). Code = `hostv2/src/ReceiptSheet.jsx`.

| Board | Builder claim | Verdict | Code evidence | Spec that opens it | Gap versus the board |
|---|---|---|---|---|---|
| RP1 Add the total, read from a photo | BUILT | BUILT | 272-273 "Read from a photo" + "Sends the photo to Anthropic's AI"; 276 keep-only; 409/426 "Draft, not saved"; 416/430 "Enter the total to save" | :55 | "Attach without reading" is "Keep a photo only" (assumption 2, kept) |
| RP2 Reading, photo already kept | BUILT | BUILT | 262-267 reading row, Cancel note; 203-212 kept row stays up | :78 | none in copy; the kept row during the read is not asserted by the spec |
| RP2b Keeping, no read | BUILT | BUILT | 264-266 "Keeping your photo…", "Cancel keeping", note | :78 (lines 93-96) | none |
| RP3 What it read | BUILT | PARTLY | 213-226 Read again / Replace; 325-340 total on photo, Store | :99 | Read again note is "...It replaces the total it filled, not one you typed." (board: "...It replaces the filled total."), undeclared. Replace note drops the 7-day clause for a never-saved photo (sensible, undeclared). Visibility line differs (declared, kept) |
| RP4 Photo showed, split kept apart | BUILT | PARTLY | 376-377 split heading + "Not matched to shopping lines yet."; 385-398 "What the photo showed" | :99 | same undeclared Read again wording as RP3 |
| RP5 Lines and total disagree | BUILT | PARTLY | 172-200 clash card, both columns, "Save uses the total in the field above." | :127 | Read again note lacks "and discards Keep mine" (board). "Keep mine" is a no-op (`onClick={() => {}}`, line 190). With a blank field the photo's total is auto-filled and "Use the photo's total" shows pressed before she picks (probe B below) |
| RP6 Couldn't read the photo | BUILT | BUILT | 240-245 card, message, "Try another photo" | :148 | none; kept row stays (asserted) |
| RP6b Every message | PARTLY | PARTLY | 41-45 two rewrites; rest shown as the lib/server says | :148 opens 2 of 24 messages | 22 messages not opened by any spec. Strings I could find in source: all but "Reading isn't working right now. Try again, or type the total." which exists only in `src/lib/polishMessage.js`; I did not prove it reaches this sheet |
| RP7 Saved, in Your money | BUILT | BUILT | `HostShellV2.jsx:9989` toast; card + "Spent on food, from receipts" | :168 (lines 178-191) | toast says "Receipt $152.40 saved" where the board says "$124.97" (assumption 3, see below) |
| RP8 Saved, photo set to be removed | BUILT | BUILT | 230-236 pending row, Undo; 288 "Hide photo details" | :168 (lines 196-208) | none beyond the declared keep-only label |
| RP8b The photo, larger | BUILT | BUILT | 247-250 shared PhotoViewer, label "Receipt photo" | :99 (lines 118-123) | viewer is the shared component, not the board's drawn receipt; Close present |
| RP-D Desktop 1440 | BUILT | PARTLY | 299-311 side rail with photo and retention text; `neu-receipt.css` 760px grid | :212 (geometry: photo left of fields) | Probe E at 1440: the frame is the centered `.rsheet` with "Done" in the head and Save at the foot, not the board's top bar with Cancel + Save receipt. Replace note differs from the board's short form. Whether a three-pane host shows the bar was not tried |
| RP-IP iPad portrait 820 | BUILT | PARTLY | same | :212 | same top-bar gap (not probed at 820; the probe's second pass timed out) |

## Specs run

Built with `AUTH_BYPASS=false npm run e2e:build`, ports moved to 79xx locally (config edit not staged), `--workers=2 --retries=0`, under `pwlock.sh`.

| Run | Result |
|---|---|
| Playwright, `neuPhotoReceipt` + `aReceiptCanBeReadFromAPhoto` + `aReceiptIsKept`, projects desktop and mobile | 46 passed, 0 failed, 3.0 min |
| vitest `aReceiptPhotoKeepsOneNumberAndOneWeek` + `aPhotoReceiptIsOnlyADraft` | 23 passed |
| jest `--testPathPattern receipt` as written | NOT a valid run: my worktree path contains "receipts", so it matched all 1,220 suites (25 suites / 36 tests failed in unrelated files such as spacingLadder, parseCorpusGolden, noCapitalsInTheShell; not triaged against the base, none mention the receipt files in the failure text I scanned). Re-run with `'/src/.*receipt'`: 5 suites, 76 tests passed |
| backend `tests/test_receipt_photos.py` | NOT RUN: collection error in the `ngwvenv` I tried; I did not fix it |

## Red-proofs (fault reintroduced, spec watched failing, restored)

1. **Retention number drift.** `receiptRetention.js` 168 changed to 48. vitest `aReceiptPhotoKeepsOneNumberAndOneWeek` failed ("expected 48 to be 168"). Restored with `git checkout`.
2. **A reading overwrites what she typed.** `applyReceiptRead`'s `free()` forced true. jest `aReceiptPhotoIsADraft` failed 4 tests; after a rebuild, e2e RP5 (:127) failed ("Expected substring: $60"). Note the vitest guard `aPhotoReceiptIsOnlyADraft` did NOT fail (it passed 20 of 20 with the fault in), so it does not guard this. Restored.
3. **Read again fires without a tap.** Added an effect that calls `readAgain()` when the signed URL arrives. e2e RP3 (:99) failed (`expect(seen.parses).toBe(1)`: Expected 1, Received 2). vitest `aPhotoReceiptIsOnlyADraft` and `aReceiptPhotoKeepsOneNumberAndOneWeek` passed with the fault in. Every other neu spec (RP1, RP2, RP5, RP6, RP7, RP-D, RP-IP) also passed with the fault in, so exactly one spec guards "nothing is read until she taps". Restored.

## Builder-flagged risk: "Read again" fetches the signed URL in the browser

- The URL is built by `_storage_sign` in `backend/app/routers/guest_photos.py:326-343`: `SUPABASE_URL/storage/v1` + the `signedURL` Supabase returns, five-minute TTL (`receipt_photos.py:160-164`).
- Confirmed by request (no credentials, a made-up path, so a 400): the Supabase storage gateway for project `ewoggzxarpcwesqxsdoz` answers with `access-control-allow-origin: *`, and an OPTIONS preflight returns 200 with `allow-origin: *` and `allow-methods: GET,...`. A cross-origin `fetch()` of a signed URL is therefore not blocked on the evidence of that gateway.
- CSP: `hostv2/cspPolicy.mjs` lists Supabase in `connect-src`, but only from the baked `REACT_APP_SUPABASE_URL`. The pages workflow bakes it only for the `live` release profile (`.github/workflows/pages-from-source.yml:158`). A non-live build with no Supabase URL baked would block this `fetch()` (images load under `img-src https:`, a `fetch()` does not). Not tested in a browser.
- NOT confirmed: a real 200 on a real signed object (no account/token used), that the project ref in the repo's test fixture is the production project, and that the backend's `SUPABASE_URL` is the same host the CSP names. The e2e mock itself sends `access-control-allow-origin: *` for the photo URL (`neuPhotoReceipt.spec.mjs:29`), so the spec proves nothing about CORS.
- Failure path is graceful: if the fetch throws, `readAgain` says "We couldn't open the kept photo to read it again. Replace the photo, or type the total." (line 139). Nothing is sent.

## Builder assumptions

| # | Assumption | Verdict | Why |
|---|---|---|---|
| 1 | Her typed total always wins; the photo's applies only on tap | KEEP, with one change | Held in code and red-proofed (2 above). Change: when the field is blank and the reading's lines disagree with its total, do not pre-fill (probe B: field filled with the photo's $55.40 though its lines sum to $52.10, Save lit, "Use the photo's total" shown pressed). Also make "Keep mine" do something or remove it |
| 2 | "Keep a photo only", not "Attach without reading" | KEEP | The built label says what happens; the board's "Attach without reading" is fine too. Low stakes. Owner can decide the label |
| 3 | Toast shows the confirmed total; card shows both labeled | OWNER DECISION | It deviates from the board's own RP7 toast ($124.97, the party share). Built behavior is the safer one (the toast number equals the card headline and the field she typed). The non-neu toast still says the party share, so the two looks disagree. Owner should pick one |
| 4 | Retention copy from `receiptRetention.js`, pinned to `SWEEP_GRACE_HOURS` | KEEP | Pinned (red-proof 1). The sentence "at least 7 days after the plan's last edit" matches migration 043 (`created_at` and `events.updated_at` both older than the grace). Not provable here: that 043 is applied in production |
| 5 | Legal row P30 untouched | KEEP | Not opened; nothing in this diff concerns it |

## Owner-rule results

| Rule | Result | Evidence |
|---|---|---|
| A photo goes to the reader only on her tap, and the screen says so | PARTLY BROKEN | Read again, Try another photo, and retries never fire alone: probe C idled 4 s after a failed read, reader called once; red-proof 3. But **Replace photo** (line 222) opens the picker in read mode, so the chosen photo is sent to Anthropic, while its note says only "Swaps in a new photo. The old one is deleted." Probe A: with "Hide photo details" tapped, nothing on screen mentions the send, and the reader was called a second time. The tap is hers; the disclosure is missing at that tap |
| A read value is a draft until she confirms | HELD, one weak spot | Reading fills the Total field only; nothing is saved until "Save receipt" (probe D: Done after a read leaves `foodReceipts` empty; e2e RP5 saves the field value). Weak spot: a self-inconsistent reading is pre-filled and Save is lit with no pick required (probe B) |
| "Remove photo" keeps the receipt | HELD | `removePhoto` (152-158) only clears `draft.photo`; spec :168 removes the photo from a saved receipt, saves, and asserts the receipt exists with no `photo` key. A saved receipt's photo is deleted by the sweep, never by the tap |
| Only the people hosting the plan see the photo | NOT PROVEN, narrower than the backend | Guests and anonymous: no route; 401 without a token (backend test `test_who_can_read_it_is_who_can_read_the_plan`, not run by me). But the backend allows any member of the plan's studio plus claimed co-hosts, and that test asserts `MEMBER` gets 200. The screen says "Only the people hosting this plan can see it." The board's "studio's members and this plan's co-hosts" is the accurate sentence. Whether a studio member counts as "hosting" is an owner call |
| Never invent a number or vendor | HELD | `readingFrom` refuses a body with no positive total; store and total come only from the reading; nothing guesses. Not exercised against a live model |

## One number, one meaning (task 5)

- Retention: the screen says 7 days; the backend constant is 168 hours; vitest pins them; migration 043 matches. Held.
- Receipt total: in the depth look the toast, the card headline and the saved record are one number ($55.40 in the spec). The party share ($45.40) and "Spent on food, from receipts" ($45.40) are separately labeled. No screen I opened shows two totals as both true.
- One exception to watch: RP5's clash card shows "Mine" and "Photo's" columns, each labeled, with "Save uses the total in the field above." Held.
- The neu toast and the non-neu toast now differ (total versus party share).

## Corrections to the builder's report

1. RP3, RP4, RP5, RP-D, RP-IP are PARTLY, not BUILT.
2. The Read again note was reworded without being declared as an assumption (RP3/RP4/RP5).
3. "Keep mine" is a dead button.
4. The spec's header says "not red-proofed"; three claims are now red-proofed (above). Only one spec (RP3) guards "no read without a tap"; the vitest guards named in the brief did not fail under that fault.
5. The e2e mock hands out its own CORS header, so the spec cannot confirm Read again works against real storage.

## Recommended next build order

(a) Code, with its machine check
1. Replace photo says it sends: add "Sends the photo to the AI" to its note whenever the reader is on, outside the hideable details. Check: new e2e that taps "Hide photo details" then Replace photo and asserts the sentence is visible before the file is chosen; red-proof by removing the sentence.
2. Do not pre-fill a clashing reading into a blank field; make "Keep mine" and "Use the photo's total" the pick, Save off until one is tapped. Check: e2e with a blank field plus the CLASH body asserting the field is empty and Save disabled, then the pick fills it. Also fix the dead "Keep mine".
3. Say Read again like the board: "...It replaces the filled total and discards Keep mine." in the clash case; keep the current line elsewhere. Check: RP3 and RP5 spec text assertions.
4. Guard the tap rule in more than one spec: a vitest that fails if `readAgain` or `processPhoto(..., 'again')` is called from an effect. Check: reintroduce red-proof 3 and watch it fail in vitest.
5. RP6b: a table-driven spec that feeds each of the 24 messages through the mock and asserts each ends in typing the total. Check: the spec itself, red-proofed by editing one message.
6. RP-D/RP-IP: decide whether the top bar with Cancel and Save is wanted in the wide sheet; if so build it and assert it at 820 and 1440.
7. CSP: add a test that a build with no `REACT_APP_SUPABASE_URL` either hides Read again or the CSP still allows the storage host; or document that Read again is live-profile only.

(b) Owner
- Toast number: total or party share (RP7), and make the non-neu look match.
- Who "hosting" includes: studio members or only co-hosts; then the sentence (board's wording or the built one).
- Whether Replace photo should read at all, or only keep (with a separate "Read this one" tap).
- Label: "Keep a photo only" or "Attach without reading".

(c) Real players
- One real receipt photo through a real signed URL on the live profile to confirm Read again works (CORS, CSP, five-minute expiry).
- A co-host on a second device opening the photo, and a studio member who is not a co-host, to see what each is shown.
- Two hosts reading the RP5 clash card cold: do they pick, or just Save the pre-filled number?

## Uncertainty

- Verdicts rest on the specs and probes I ran at mobile (430) and desktop (1440) widths and on reading the code; I did not look at pixels, and board layout fidelity beyond the asserted geometry is not scored.
- Board text came from the visible text of the downloaded files; I did not open RP1k.
- The 25 failing suites in the accidental full jest run were not compared with the base branch.
- Backend tests were not run; backend claims come from reading `receipt_photos.py`, the migrations, and the test file.
- Live CORS evidence is gateway-level only (400 response and preflight), not a real signed GET.
