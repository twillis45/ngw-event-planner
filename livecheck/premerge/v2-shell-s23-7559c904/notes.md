# #363 pre-merge (7559c904, S1–S3 with main through 1d04af5b) — the parts that ran PASS; it was merged before the rest ran

- **calics:** ok at 390 and 1194 (9 AM alerts, day-grouping rule, Apple/Google note).
- **palette-361:** all 12 hostv2 cases ok.
- **e2e reach:** hostv2 and hostv4 at 390 and 1194 open the guest with the cursor in Phone; 0 page errors.
- **shell-362 (?shell=new):**
  - 390: 4 tabs, all 19 rows open, 0 page errors.
  - 834: the sidebar shows (rail 27) instead of the old bar. That's S2, as intended.
  - 1194: rail 28.
- **signedout, guests-kit, replies:** clean.
- **Not run:** shell-363 and run.cjs. The script hung on a bare `wait`, which also waited for the local web server.
  - The parent merged #363 as a9f3c59b at 16:44 EST.
  - Both are being run on live a9f3c59b instead: livecheck/a9f3c59b.
