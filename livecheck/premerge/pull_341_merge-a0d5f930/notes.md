# Pre-merge: #341 (pull/341/merge @ a0d5f930, merged into today's main) — "Locked at N" only after a real lock

| Plan (made up, guestMode count, guestCount 40) | Live 2732b601 | #341 |
|---|---|---|
| Never locked | "✓ The count · Locked at 40" (step done) | "Planning for 40"; The count "After Dec 9" (not done) |
| guestCountLocked: true | "✓ The count · Locked at 40" | "✓ The count · Locked at 40" |

Both apps, 390 and 1194. list2 and v2kit outcomes are the same as live. Probe: livecheck/lock-341.cjs.
