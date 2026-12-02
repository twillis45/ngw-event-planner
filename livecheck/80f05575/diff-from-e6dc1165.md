# 80f05575 (v2026.12.02.1) vs e6dc1165 (v2026.12.01.17), main set (390 / 1194)

Checked about 1:30–2:05 AM EST, Dec 2. Signed out, with made-up plans only.

**Regressions: none.**

**Expected changes**
- What's new now starts with "Your note to guests says the time the same way your page does", dated Dec 2, 2026 · 1:14 AM EST. There are 39 entries, up from 38. The `wn` row is marked BAD in both builds for the same long-standing probe reason, so it is not new.
- Two probe sets are new in this pass: `_risks403.log` and `_send401.log`. Both ran clean (exit 0) and have no earlier baseline yet.

**No change:** every other probe log is the same as on e6dc1165 once timings and hashes are stripped out.

The wide set (1440 / 1920) is running separately.
