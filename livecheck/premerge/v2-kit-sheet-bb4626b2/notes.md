# Pre-merge: v2-kit-sheet @ bb4626b2 (shared Sheet for all kit sheets, both apps)

Note: built from the branch head, before #339 was on main. Runner glitch at the very end (I edited premerge.sh mid-run);
results unaffected.

| Check | Live 2732b601 | v2-kit-sheet |
|---|---|---|
| Focus moves into the sheet (kit-keys, section-check) | 0 sheets | every sheet, both apps |
| Tab stays inside (of 10–12 presses escaping) | 8–10 escape | 0 escape, every sheet |
| Focus returns to the opener on close | page body | the opener (More → More, Add → Add names) |
| hostv4 Escape (sheets-esc, 5 sheets × 2 sizes) | 0 of 5 close | 5 of 5 close only the sheet |
| hostv4 Back | leaves Guests | still leaves Guests (expected: shell's job, hostv4 paused) |
| hostv2 Escape/Back | fixed by #339 | still fixed |
| Visible focus ring on 30 kit tab stops | 30/30 | 30/30 |
| Floors (names, 44px, 12px, contrast, sideways) | clean | clean |

Design note: "Add names" opens with the cursor in its text box, so the first Escape only leaves the box (by design per
the PR) and the sheet stays. For a keyboard user that first press does nothing visible. Consider: if the box is empty
or unchanged, one Escape closes the sheet.

Probe limits (not app): guest at 1194 opens the side panel, not a sheet; "Who sits where" opens another section.
