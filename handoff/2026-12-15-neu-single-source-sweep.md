## December 15, 2026: single-source sweep (branch `neu-single-source-sweep`, audit only, no product code)

Owner rule 12/15: "remember single sources. we shouldn't be pulling the same answers from different places." This branch inventories where each fact on screen is derived and who reads it. Full record: `docs/audits/2026-12-15_SINGLE_SOURCE_SWEEP.md`.

- **Added (machine checks only):** `hostv2/scripts/singleSourceCensus.mjs` (counts the restatements per file), `hostv2/test/singleSourceRatchets.test.mjs` plus `hostv2/test/singleSourceBaseline.json` (the grandfather list: counts may only fall; `node scripts/singleSourceCensus.mjs --write` refuses to raise one), `hostv2/e2e/oneValueKit.mjs` and `hostv2/e2e/oneValueEverySurface.spec.mjs` (read every statement of a fact from every shell view).
- **How to run:** `cd hostv2 && npx vitest run test/singleSourceRatchets.test.mjs` (1 second, no browser). The Playwright spec only through `scripts/pwslot.sh` with `--project=desktop`; `OVE_OUT=<dir>` writes the matrix JSON.
- **Do not trust:** the scorecard's "single (by gate)" rows rest on existing guards, not on a fresh derivation. The census reads source text, so it proves a second derivation exists, not that it disagrees.
- **Other builders:** `neu-one-plan-list` and `neu-seat-dead-end` own the tile list, labels, legend, next-up pointer and the seat dead end. Nothing here touches their files.
