# Full pass e6dc1165 (live .16; What's new reads "Version 2026.12.01.17") vs 36dd8c43 — main set (390/1194)

All 49 probes exited 0 (ALLDONE). Normalized diff (shas, timestamps, durations and "writes stopped N" stripped; Sentry/Cloudflare lines dropped).

**Regressions: none.**

Expected or no-change differences:
- `calics`: the calendar steps' day rule moved by one day (for example 1211→1212). The plans are dated relative to today, and this pass ran a day later. The rule itself is unchanged (9:00 AM alarms, at most 2 a day).
- `floors`: the Design page now has 20 controls, up from 18. That's #401's kit Design page (reply-by clear and the photo row). It still has 0 unnamed, small or low-contrast controls.
- `old-hostv2`: the "An update is ready" toast seen in the 36dd8c43 run (taken mid-deploy) is gone. The sign-in note is unchanged.
- `sc-hostv4`: the only change is a Sentry POST on one press. No change.
- `wn`: the known heading/time mismatch (3:40 → 3:43 PM EST on the same entry) is still open.

The wide set (1440/1920) is running separately.
