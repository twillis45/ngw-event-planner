# handoff/ — one file per branch, so HANDOFF.md never conflicts

Owner, 12/9/2026: every PR used to prepend its entry to the top of `HANDOFF.md`,
so any two PRs in flight conflicted there, and each conflict cost a full CI run.

**The rule.** A branch writes its session entry to its OWN new file here and does
not touch `HANDOFF.md`:

    handoff/YYYY-MM-DD-<branch-name>.md

- The file starts with the entry's `## ` heading, the same shape as an entry in
  `HANDOFF.md` (date, what moved, the branch, files, QA, traps).
- A new file never conflicts, so stacked and parallel PRs merge without re-runs.
- To read the newest state: `HANDOFF.md`'s top (the measured-state table and
  "Next up"), then the files in this folder, newest name first.
- `HANDOFF.md`'s measured-state table and "Next up" are still edited in place,
  but only by the one end-of-session PR that folds the entries in.

**Folding** (one small PR per session, or when this folder gets long):

    npm run handoff:fold

That moves every entry here into `HANDOFF.md` under the entries marker, newest
first, and deletes the files. `npm run handoff:entries` checks the names and
headings; CI runs it.
