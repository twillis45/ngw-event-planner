## 2026-12-11 · neu-over-parts — over-budget card says where the money is

- Owner (12/11, screenshot of "$552 over"): card was unclear — the $952 had no breakdown and "($160 est.)" read as code.
- `budgetOverPanel`: new `plain` sentence ("Your plan adds up to $952 — $160 of that is estimated. Your budget is $400.") and `parts[].estimated`.
- Depth look (`HostShellV2` neu over card): "Where the $952 is" list (hostSpending parts, biggest first, each opens its page, "· estimated" where the figure is the app's), and under the cuts "These find $10 of the $552 …" when the cuts don't close the gap. Overrun figure now `overPanel.over` (same reader as the sentence).
- CSS `neu-over.css`: `.neu-over-parts`, `.neu-over-part`, `.neu-over-left` (tokens only).
- Tests: 3 new in theOverBudgetPanelShowsWhatItIsMeasuredAgainst (pass).
