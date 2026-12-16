## 12/15/2026 - Status tiles wear their status (branch `neu-amber-ink`)

Owner: "if tile is amber the icon and copy should match lip and dot", then "status tiles", then (light contrast) "amber copy on light with hairline if depth is needed".

- What moved: `statusLegend.js` STATUS gets `ink` and `inkEdge` per state; `neuTokens.json` status gets `ink`, `inkEdge`, `inkEdgeWidth`, `inkOn`, `inkTextMin`; `theme.js` sets `--neu-status-<state>-ink` and the html lists `data-status-ink-icon` / `-text` / `-edge`; `neu-dot.css` has the rules. Only amber is on. Flip `neuTokens.status.inkOn.<state>` to turn blue, grey or green on (the owner picks; done stays a green dot only by standing ruling).
- Light amber copy is 3.69:1 (under 4.5): owner-accepted exception, mitigated by a 0.5px text stroke from the existing `ink` token, only where the measured ratio is under 4.5. The hairline does not change the contrast math.
- QA: `e2e/anAmberTileWearsOneAmber.spec.mjs` 20 passed (18 red on the old build); three red-proofs red; neighbors 134 passed, 8 failed, all known-red. Composites and the script: `hostv2/review-artifacts/amber-ink/`.
- Traps: a tile at rest has a dot and no lip; the lip hue check is per tile that has one. The selected tile is excluded from the ink on purpose. Slot 0 collides with an old server on port 5233, so runs wait for slots 1 and 2. I rewrote the shared scratchpad `runpw.sh` (caller's cwd, retries on the 5233 collision); another session's copy was replaced.
- Not verified: rail tile by eye, light hairline at 1x on a device, a non-selected next-up "if on" crop.
