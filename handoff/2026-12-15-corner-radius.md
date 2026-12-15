## STATE (12/15, branch `corner-radius`, from `origin/neu-preview` 6322a30bf): corner radius measurement

**Done**
- Measured BEFORE `bafab878a` vs AFTER `6322a30bf` (builds verified by the `--neu-c-rim-raise` token read from the page): computed radii identical on every raised panel/tile; only the calendar event day changed (pill to 16 px rectangle). Painted silhouette: dark unchanged, light reads rounder only because the rim fan made the shade hairline continuous on the arc. Dark right-edge fade identical in both builds.
- Doc `docs/audits/2026-12-15_CORNER_RADIUS.md` (table, method, composites read, not verified); INDEX row.
- Tool `hostv2/e2e/_cornerRadiusMeasure.spec.mjs` (skips unless `CR_PHASE` or `CR_REPORT`), config `hostv2/playwright.cr.config.mjs` (one web server, no extra builds); output `hostv2/review-artifacts/corner-radius/` (table.md, results.json, data/, crops/, 14 composites).

**Open**
- No product change made or proposed. If the owner wants the light corner as before, that is the fan's `rim-lo-line` on the top-right arc, an owner call.
- Not verified: retina hardware, WebKit, iPad, hover/selected/carved states, event-day painted outline.
