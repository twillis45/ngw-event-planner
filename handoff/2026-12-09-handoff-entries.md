## December 9, 2026: handoff entries are their own files (branch `handoff-entries`)

Owner, 5:55 AM: "Do the recommendations, it killed the timing." Every PR prepended its entry to HANDOFF.md, so any two PRs in flight conflicted there and each conflict re-ran CI (#553 lost a full run to it this morning).
- **The rule:** a branch writes its entry to `handoff/YYYY-MM-DD-<branch>.md` and does not touch HANDOFF.md. See `handoff/README.md`.
- **`npm run handoff:fold`** (`scripts/handoff-entries.mjs`) moves the entries into HANDOFF.md under the marker, newest first, and deletes the files. It is the one end-of-session PR's job.
- **`npm run handoff:entries`** checks names and headings and runs in CI's fast gate. The test `aHandoffEntryIsItsOwnFile` holds the marker and the entry shape.
- **Not changed:** the measured-state table and `handoff:check`/`handoff:stamp`.
- **Follow-up:** once #553 merges, `scripts/ci-flag-only.mjs` should count `handoff/*.md` as flag-only, the way it counts HANDOFF.md. The workspace `CLAUDE.md` points sessions at the new rule.
