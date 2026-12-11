## 2026-12-11 · neu-typed-marks · typed chevrons become the registry glyph (slice 1)

Owner asked whether every typed mark (›, →, ▾, ✓, ×) now uses the real glyph set. It did not: ~130 rendered sites still draw characters.

Slice 1 (this branch): sites outside HostShellV2 (its chevrons collide with other preview branches that edit the same buttons; they are the next slice, applied after those merge). Sites (the food group row's `.fg-chev` is left typed for now: another preview branch edits that button) where the chevron was a typed `›` in a `.chev`, `.fstat-chev` or `.fg-chev` span now render `<Glyph name="chevron" size={12}>` with the same class, so positioning rules keep working. Files: PlanSwitcherSheet, ShellMenuSheet, SearchPalette, AfterPage, HostShellV2, ShareInviteCard, AllSectionsSheet.

Still typed (next slices): ~45 other `›`, the ✓ ticks (done-ck, req-tick, sl-tick, rk-ck), × and ✕ closes, ▾ carets (tt-caret), ‹ › photo and month navs, → and ↗. "A leading glyph on each" row is not started: the owner's list does not say which rows.

Compiles (local build). Not driven on a device: check one chevron's size and alignment on a row, a sheet and the menu.

Slice 2 (same branch): ticks, closes and back/next navs outside HostShellV2 become registry glyphs: MustHaves (tick), PhotoViewer and PhotoStrip (chevron both ways, close), LodgingCockpit and CreatePage (back chevron), ShellMenuSheet and PlanSwitcherSheet (tick). Left alone: `InviteV2.jsx` (another session owns it), `NeuDatePage` month nav and `DayPage` (not in this pass), every typed mark in HostShellV2 (next, after the branches that edit it merge). Compiles; not driven on a device.
