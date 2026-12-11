## 2026-12-11 · neu-typed-marks · typed chevrons become the registry glyph (slice 1)

Owner asked whether every typed mark (›, →, ▾, ✓, ×) now uses the real glyph set. It did not: ~130 rendered sites still draw characters.

Slice 1 (this branch): sites outside HostShellV2 (its chevrons collide with other preview branches that edit the same buttons; they are the next slice, applied after those merge). Sites (the food group row's `.fg-chev` is left typed for now: another preview branch edits that button) where the chevron was a typed `›` in a `.chev`, `.fstat-chev` or `.fg-chev` span now render `<Glyph name="chevron" size={12}>` with the same class, so positioning rules keep working. Files: PlanSwitcherSheet, ShellMenuSheet, SearchPalette, AfterPage, HostShellV2, ShareInviteCard, AllSectionsSheet.

Still typed (next slices): ~45 other `›`, the ✓ ticks (done-ck, req-tick, sl-tick, rk-ck), × and ✕ closes, ▾ carets (tt-caret), ‹ › photo and month navs, → and ↗. "A leading glyph on each" row is not started: the owner's list does not say which rows.

Compiles (local build). Not driven on a device: check one chevron's size and alignment on a row, a sheet and the menu.

Slice 2 (same branch): ticks, closes and back/next navs outside HostShellV2 become registry glyphs: MustHaves (tick), PhotoViewer and PhotoStrip (chevron both ways, close), LodgingCockpit and CreatePage (back chevron), ShellMenuSheet and PlanSwitcherSheet (tick). Left alone: `InviteV2.jsx` (another session owns it), `NeuDatePage` month nav and `DayPage` (not in this pass), every typed mark in HostShellV2 (next, after the branches that edit it merge). Compiles; not driven on a device.

Slice 3: new registry glyph `external` (square with an arrow leaving the top right, 16 grid, 1.3 on the canvas). Drawn on the canvas Glyphs board first (the board has it, labelled "Opens outside the app"), then added to `glyphs.jsx`. Used for the seven "↗" links in `LodgingCockpit.jsx`. `HostShellV2.jsx` (about 8 more "↗") and `InviteV2.jsx` (other session) are left for their passes.

NOTE: the owner's 12/7 glyph audit already exists as `hostv2/test/glyphGate.test.mjs` + `glyphGate.baseline.json` (a ratchet: counts may fall, never rise; the waves lower the baseline in the same commit). This work only lowers counts, so the gate passes, but the baseline was NOT lowered: vitest is not installed in this workspace, so run `UPDATE_GLYPH_BASELINE=1 npx vitest run test/glyphGate.test.mjs` where it is.

Slice 4 (HostShellV2 and the rest): `scripts/glyphCodemod.py`, an idempotent codemod (› → ✓ ▾ × ✕ ‹ ↗ become registry glyphs; skips Invite*, SendSheet and Shop* files, which other sessions own). It is run AFTER the preview branches merge, so it cannot conflict with them. The preview build runs it as its last fix step. For main: once the preview branches you choose are merged, run `python3 scripts/glyphCodemod.py` from the repo root and open one small PR; run `UPDATE_GLYPH_BASELINE=1 npx vitest run test/glyphGate.test.mjs` in the same commit. Dry run on the merged preview: chevron 53, arrow 6, tick 3, caret 6, close 7, external 5, all files still parse. Marks left for hand work: any inside a sentence or label.

Slice 5 (owner 12/11 7:39, circled the back chevron on "Your plan" over Space, seats & helpers): the part pages' back chevron was a hand-drawn 24-grid svg at stroke 2 (GuestsKitV2.jsx, PartsKitV2.jsx), a different weight from every other mark. Both now draw `<Glyph name="chevron" back size={20}>`, so it takes the family weight. `NeuInviteDesign.jsx` has its own `chev()` and belongs to the invite session; left alone.
