## December 29, 2026: where preview stands, and what is still open (branch `ci/wip/batch2-b`, not merged)

This file and the top of `WHERE_WE_ARE.md` catch up from December 21. Everything here is from git and the handoff notes; nothing was re-run for this entry.

**Refs.** Preview `neu-preview` is `cbe2829f1` (December 29). `main` is `8dca0a042` (December 26). Batch 2's engine work, `ci/wip/batch2-engine` (`ffe3e6993`), is 14 commits over preview and is not on it.

**On preview since December 26.** The new-plan date questions, the keyboard-shape fixes, the idle screen, the bar pill, the Bringing and drinks landings, and, on December 29: the rain alert (`d38a77558`), the iPad turn and suggestion lists (`ec07b7d65`), older Safari in both shells (`e53dcad26`, `329f95afa`), "say each thing once" (`ba3be404a`), the chosen-button glow (`788ab0ea8`), checks only where several can be chosen (`871c61d28`) and the tall-iPad fold (`2e5eec4f5`).

**Open.** Batch 2 reached preview with no What's new entry (draft on `ci/wip/whatsnew2`). In flight: `ci/wip/batch3-day`, `batch3-shell`, `batch3-money`, `batch3-kbfix`. Known red: 157 entries (`hostv2/test/knownRedBaseline.json`), each with an owner and an expiry.

**Not done.** `scripts/preflight.mjs` is still not called by any gate. Wiring it into `hostv2/scripts/knownRedGate.sh` was blocked by the permission system on December 29 and needs the owner's approval. The measured-state table at the top of `HANDOFF.md` is stale and is left for the fold.
