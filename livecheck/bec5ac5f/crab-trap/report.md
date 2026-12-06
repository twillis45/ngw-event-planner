# Owner reports 12/6: the crab sample's "new order page", and "still trap in some sections". Live v2026.12.06.8 (bec5ac5f), checked 11:30 AM EST
Read-only and signed out. Every non-GET was aborted, and 0 app sends. The app's own sample "my-crab-feast" was used at 1194x834 and 390x844 (dark). Scripts: livecheck/crab-trap.cjs and livecheck/crab-use-order.cjs.

## 1. Can a host find "The crab order"?
| Path | 1194 | 390 |
|---|---|---|
| Section list (sidebar / Your plan) | **Yes**, row "The crab order" (key `crabs`), opens the sheet | **Yes**, row "The crab order · Bushels, pickers, the crab house" |
| Food page (Food, drinks & supplies) | **No**: the page never mentions crabs and has no row or link to the crab order | **No**, same |
| Search / Jump-to, typing "crab" | **No**: the only result is the event itself ("My Crab Feast · Crab Feast · Backyard") | **No**, same |
| Checklist (Your checklist) | **No** crab row in the checklist body | **No** crab row found |
Screenshots: crab-a-sectionlist-*, crab-b-food-*, crab-c-search-*, crab-d-checklist-*.

## 2. Once it's open: the #496 parts
- **Male / Female / Either chips** under "Add to the order": **present** at both sizes. "Either" is the default.
- **"Crabs for your pickers" box: not shown on the sample as it loads.** The sample starts with no order line: "No crab order yet — add a line to see coverage", plus a suggested "A starting order" with "Use this order". With no line, the sheet shows the older "Who’s actually picking?" label with the Pickers and **Kids picking** steppers.
- After **"Use this order"** (in the test browser only), the box appears at both sizes with the heading "Crabs for your pickers": "Needed 18 pickers × about 4 each = about 72 crabs · Your order about 72 crabs · Gap On target". Screenshots: crab-e-after-use-this-order-*.
- **Likely cause of "Don't see new order page":** the box only renders once an order line exists, and the sample has none. The only door is the section list. Neither Food, Search nor the checklist leads to it.

## 3. Trap sweep: every section in the section list
1194: 21 sections; 390: 22 sections. **0 trapped.**
- Every section has a visible way out: "Back to Your plan" (page sections), or "‹ Sections" / "Done" (sheet sections). The sidebar (1194) or the tab bar (390) also stayed visible.
- **Escape left every section** at both sizes.
- No drag test was needed: Escape already worked everywhere.
- Limits: this was Chromium, signed out, with the crab sample only. A trap that needs a signed-in account, another plan's state, a sub-sheet opened from inside a section, or Safari/WebKit (not installed here) is not covered. Please send the section name and screenshot where the owner hit one.
Per-section rows: record.json → trap. Screenshots: trap-{1194,390}-<key>.png.
