## Motion round 1 (neu-motion-r1), 12/16/2026 handoff

Owner ask (12/15 19:12): audit movement and page transitions, get to 10+. Bar this round: 8.0 ships to preview, the gap to 10+ is recorded.
Audit: `docs/audits/2026-12-15_MOTION_R1.md` (BEFORE scores P1 6, P2 3, P3 4, P4 7). An independent scorer must score the AFTER; the builder does not.

### What changed (shipped on this branch)
- Press: one rule in `hostv2/src/neu-states.css` sinks Your-plan tiles and desktop rail rows on `:active` (they did not change at all before, measured identical shadow at 390/820/1440). Specs at 390 dark, 820 light, 1440 light (plan tile) and 1440 dark (rail row).
- Motion literals moved onto tokens: census scope extended (`motionLiterals`, new fact, first baseline 348), then 263. `askrise` lost its 1.1 overshoot; `guidebreath` is opacity only (no letter-spacing animation). Ratchet red-proofed.
- Tab entrance on the token ladder (240 ms or less, no layout property).
- Part open: sheet rise capped at 240-260 ms (was up to 520), and the kit's horizontal push no longer stacks on the rise (`data-arrival`, duration zeroed, not `animation:none`).
- Gate spec: `hostv2/e2e/pageTransitionsAreOneRecipe.spec.mjs`. Harness `e2e/motionHarness.mjs`, audit `e2e/motionR1Audit.spec.mjs`, table `scripts/motionTable.mjs`.

### OPEN: close transition (reverted, not shipped)
A View Transitions exit on close (part and sheet) was built and passed its own gate, but `motionContinuity` "a sheet rises from the row that opened it, not from a constant" stayed red with it on every variant, including on the fresh build after merging `origin/neu-preview`:
`origin 25 does not match tap 835.75 - top 21; Expected <= 4, Received 295`.
Per the coordinator rule I stopped chasing it and reverted `src/navTransition.js` and the `setSheet` wrapper, so closes are exactly BEFORE (a hard cut, no exit). The two gate checks for it are `test.fixme` in the gate spec. Desktop has no part transition by design (parts dock, Escape goes inward).

### Red then green
Red on BEFORE: part open 457 ms against a 280 ms limit (first gate test), plan-tile press with identical shadow at all sizes (audit JSON). Green after: gate spec and press specs. Other red-first checks rest on the BEFORE audit JSON (serial mode skipped them on the first red run, my error).
Final run status: see the last section of this file.

### OWNER RULING (12/16/2026 03:56): lit-key pulse stays 2.4 s
Owner: "the pulse 2.4 is fine". `litBreath: 2400` stays, pinned by `litKeyPulses.spec.mjs`; not changed to 2.8. The canvas (`Rules.dc.html`) says 2.8 s ease-in-out, so the board is what needs updating, not the code. 

### OWNER RULING (12/16/2026 03:57): reduced motion follows the canvas
Under `prefers-reduced-motion: reduce` the lit key (glow and LED) is `animation:none`, same colors; 2.4 s kept for normal motion. Built in `hostv2/src/neu.css` (the one lit-key reduced block), spec appended to the gate spec (4 tests). Red browser run and red-proof NOT run (no slot; green is in the queued run). 

### OWNER RULING (12/16/2026 03:59): the working dot is still too
`.store-busy-dot` and `.busy-dot` are `animation:none !important` under reduced motion, same neu.css block, 2 tests in the gate spec (red/red-proof not run, no slot; green in the queued run). The words and `role=status` say "working"; no copy added. Blanket check of all 20 infinite animations (all CSS, none in JS/JSX) is in the audit doc: all covered by the `styles.css:2123` reduced-motion blanket; one finite animation (`.rv-tile-compose`, `!important`, later in the file) beats it and plays once. Listed, not fixed.

### Owner calls (b)
- The canvas has no page-transition or haptic rule; nine draft rules are in the audit doc.
- `--ease-out` has two answers: tokens.js `(.22,1,.36,1)` and neuTokens.json `(.2,.8,.2,1)`.

### Not verified
- No real device: frame times on mid-range Android, Safari 18 view-transition behavior, iOS back-swipe, the feel of 240-260 ms.
- BEFORE contact sheet not captured (no slot after about 32 minutes). The AFTER sheet `hostv2/review-artifacts/motion-r1/contact-after.png` is from the final run and was read.
- Not measured: theme change, event switch, seats drag, splash to shell, hero to door, calendar day.
- Haptics are owned by the mic-haptics builder; untouched.

### Final run status (one queue, 12/16/2026 04:2x)
113 passed, 1 failed, 3 skipped. Failed (known-red, red on BEFORE too, nothing new): `theNewShellKeepsEveryFeature` "Set aside is on Your plan, with Bring back". Skipped: the two `test.fixme` close-transition checks and `lightLipIsClear` "the lip in light and dark at 390" (pre-existing). `motionContinuity` "a sheet rises from the row that opened it" green on the reverted code. Gate spec, press x4, lit key x4 and working dot x2 (reduced and allowed) green; `litKeyPulses` x4 green. AFTER numbers and the contact-sheet read are in the audit doc. The lit-key and working-dot specs have no red browser run or red-proof (no slot).
