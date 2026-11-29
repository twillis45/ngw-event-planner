# #359 pre-merge (6a2d415b): reply times (repliedAt), lib only — PASS

The set: friends, e2e (hostv2 + hostv4), kit-keys, sheets-esc. Built like the deploy and served locally. Signed out, writes aborted.

- friends-345: 4/4 ok.
- guests-e2e: hostv2 and hostv4 match the live 715d606b output (after-lock, and updates = null signed out).
- kit-keys: 30 tab stops, 0 without visible focus. The Nudge sheet focus timeout is also on live 715d606b, so this PR didn't cause it.
- sheets-esc: the same 13 known BAD lines as live.

Read of the diff (guestMerge.js):
- A reply now carries its own `repliedAt`, and the later of the stored and incoming times wins.
- "Changed" comparisons ignore repliedAt, so an old reply gaining its stamp isn't announced as new.
- One-time effect: the first visit after deploy writes the stamp onto every replied row, a single save per row. It isn't counted as news.
