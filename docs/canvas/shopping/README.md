# Shopping: canvas boards SH1–SH11 (the depth look, `?neu=1`)

These are the owner-approved canvas boards for the shopping list. Until now they lived only in the design session's
scratch workspace, which is why they weren't in the repo. Each board is here three ways:

- `SHn.dc.html`: the dark board (static HTML; open it in a browser at 390px wide)
- `Light-SHn.dc.html`: the light board
- `SHn-dark.png` / `SHn-light.png`: phone renders at 390×844

Every board ends with a gray footnote. Read it: it says which values are samples and what "needs building". Names,
prices and stores on the boards are samples. Never ship them as data.

## What's already built (PR #606, branch `neu-shopping`, on the preview)

Only SH1, the list itself:

- Each line is a raised row; bought lines are pressed in.
- The tick is a carved well holding one status light (`hostv2/src/shoppingLight.js`). Bought is green. A line not yet
  bought is amber from its own buy-by day: the playbook's `buyAt` lead (`T-3d`, `T-1d`, `T-14d`, `T0`), with 3 days
  only for a line that has no lead. Day-of lines wait for the day.
- The pinned bar ("n of m bought", paid vs estimated) is the carved summary well.

**Not built from SH1:** the store header ("Costco · 3 of 5"), the Costco / Grocery / All switch, and the
"Estimate $185–334 / In the cart $86" split.

## The boards, and what each one asks for

| Board | Screen | What it shows | Check the data first |
|---|---|---|---|
| SH1 | The list, priced | Store header with count; store switch; per line: amount, price range, "est." or "price pending"; Estimate vs In the cart; "Add items" | Does each line carry `where[]` (stores) and `unitCostRange`? Is "in the cart" (sum of ticked lines) computable? |
| SH2 | Where prices come from | Typical prices (the plan's regional estimate) vs a store near you (real shelf prices, Kroger family) with a location and store results | Is there any store-price integration? The footnote says coverage is Kroger stores only. If the app has no integration, build nothing here. |
| SH3 | An item opened | Amount and what it's sized to; "Where this number came from"; buy-it-at rows per store with ranges; low and high end; optional "What you paid"; Instacart search link; "Or buy instead · 2 swaps"; Skip / Got it | Playbook lines have `where[]`, `unitCostRange`, `alternatives`, `costProvenance`. Check the per-store ranges actually exist. |
| SH4 | Add items | One item per line (or paste a list); "Goes in" Food / Drinks / Dessert / Supplies; who's bringing it (optional); cost (optional); "Add N to the plan" | Is there an existing add-item path to reuse? |
| SH5 | Trim to the budget | The amount over the budget; lines biggest first, each with "Skip · about $X"; essentials stay but never lead; tap to bring a line back | Uses `essential`, `skipped`, and budget left. |
| SH6 | Add the receipt total | One receipt total; "Some of this wasn't for the party"; the rest shared across the ticked items by each item's estimate; Undo | `ReceiptSheet.jsx` already exists in `hostv2/src`. Reuse it. |
| SH7 | Take the list with you | Copy, Messages, Email, Print, send a run to a helper, Instacart one item at a time, delivery (needs the key), receipt total, trim. Footnote: "Nothing is sent or ordered from here without you." | Only show actions that really work. Hide "Get it delivered" without the key. |
| SH8 | Two prices were entered | A conflict between devices; keep one; the estimate counts until she picks | Is there sync-conflict data per line? If not, skip it. |
| SH9 | Swapped | The playbook's swaps for a line; the swap counts at the same price until it has its own; back to the original | `alternatives` on playbook lines |
| SH10 | Where this number came from | The amount formula (0.5 lb × 36 = 18 lb) with its note; the price with sources, date and confidence; with no source: "Estimate — no price source yet" | `costProvenance` (`claim`, `sources`, `lastVerified`, `confidence`) and the quantity basis (`qtyPerGuest`, `note`) |
| SH11 | Send a run to a helper | One store's list to a helper, who ticks it off as they shop | New: a run handed to a helper, like handing off a part. Needs the hand-off and messaging data. |

## Suggested order (the data most likely backs these)

SH10 → SH3 → SH9 → SH4 → SH5 → SH7 (only working actions) → SH6 (reuse ReceiptSheet) → SH1's store header and
in-the-cart split. SH2, SH8 and SH11 come last, and only if the data or integration exists. Otherwise, report back.

## House rules for the depth look (CI enforces most of them)

1. Everything is behind `?neu=1`: `[data-neu]` on the shell root, `neuOn()` in `hostv2/src/neuMode.js`. Off the
   flag, nothing changes. Hide any new element off-flag (`display:none` in `styles.css`) and show it under `[data-neu]`.
2. Every neu CSS selector starts with `[data-neu]` or `.neu-`. No `:is()`, because the scope test splits selector
   lists on commas. To win specificity, double it: `[data-neu][data-neu]`.
3. No colour literals outside `theme.js` and the token files. Use only tokens: `--neu-c-page/ink/ink2/muted/well/line`,
   `--neu-raise-sm`, `--neu-raise`, `--neu-press`, `--neu-carve`, and `--neu-status-done/now/needs` (plus their
   `-tint` versions). No new gradients (`gradientDoctrine`). Keep spacing on 4px steps.
4. Status colours: green means done, blue means now/next, amber means needs-you. **In light theme, amber is never the
   colour of words.** Use an amber light beside ink words, or an amber tint under ink words.
5. No invented data and no fake AI. Build only what the app's data really holds; leave out the rest and say so.
6. Raised means "waits on you"; pressed in means done. A send or an irreversible act is a hold (see `HoldToSend.jsx`
   on branch `neu-sent-tokens`), never a tap.
7. Copy the patterns from the existing shopping block in `hostv2/src/neu.css` ("THE SHOPPING LIST (canvas SH1"
   on `neu-shopping`).

## Process

- Base new work on `origin/neu-shopping` (PR #606), so it builds on SH1.
- One PR per board or per small group of boards. Each PR gets a source-reading test in `hostv2/test/` and a handoff
  file `handoff/YYYY-MM-DD-<branch>.md` whose first line starts with `## `.
- Never force-push, never push to `main` or `neu-preview`, never merge. The owner reviews everything on the preview
  (`/hostv2-next/?neu=1`, built from the `neu-preview` branch by the design session) before anything merges.
- Tell the design session your branch names, so it can add them to the preview build.
