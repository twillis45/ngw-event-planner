# Main set: 03200d6f (v2026.12.02.2, #408) compared with 80f05575 (v2026.12.02.1)

Sizes 390 and 1194, hostv2 and hostv4. Signed out, every non-GET aborted. 51 probes, all exit 0.

**Result: no change.** The only difference is the expected one:

- What's new: the newest entry moves from "Your note to guests says the time the same way your page does" (1:14 AM EST) to the .3 entry, "Calmer labels, your photo in the preview, and cards that open at the top" (Dec 2 · 4:16 AM EST), with 40 entries. The run read the page after .3 had gone live. The probe's BAD lines here are its "head changed" marker, not a fault.
- `_esc.log` BAD lines (hostv2 1194 guest Escape/Back; hostv4 390 more/add/import Back) are identical in both builds. They are pre-existing, not new.
