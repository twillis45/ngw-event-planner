# 9dc8c257 (v2026.12.03.2, #453) standard set vs 492d83ed

Run finished 5:19 AM EST 12/3. 50 compared logs: 48 the same after normalizing, 2 changed, both as expected. No regressions.

- `_wn` What's New: "Version 2026.12.03.2 (9dc8c25)", 66 entries. First: "Phone numbers and emails are checked for you" (Dec 3, 3:25 AM EST). The "BAD" flag is the same as on earlier builds.
- `_batch` contact wording (the #453 contact rule): the email problem now reads "That doesn't look like a full email, like name@example.com." (was "Needs a full email, …"). The short phone problem now reads "That number looks short; it needs 10 digits." (was "Needs 10 digits."). 3 rows each.
- #453 feature checks: `_b453.log` (72585ec9), all 12 ok.
