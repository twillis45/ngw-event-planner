# Main set: 4f3a3831 (v2026.12.02.6) compared with 767d605a (.5), and with 03200d6f (.2) where .5 has no log

**Partial run.** 19 of 51 probes finished, through `keys`, before v2026.12.02.7 went live at 8:07 AM EST. I removed the two probes that straddled the change (`inv2` and `inv4`).

**Result: no regressions. One expected change, plus noise.**
- **Expected, #421: the invite path step's wording.** For plans whose invite went out as a link, with no delivery record (`linkNone`, `linkOneYes`, `linkTwo`), the step reads "✓ Your invite **Link shared**" instead of "Sent", at 390 light and dark and at 1194 dark. Replies and the count are unchanged. This is the PR's "Link shared" row for a plan with no record.
- **Noise, `_batch.log`:** one page-height metric moved, 1.16 → 1.13 screens.
- The other 17 logs are identical.
