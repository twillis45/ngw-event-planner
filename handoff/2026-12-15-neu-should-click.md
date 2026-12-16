## 2026-12-15 — neu-should-click (builder): copy that names something the host can open

Branch `neu-should-click` from `neu-preview` 09925c1dc. Not merged, not scored. Record: `docs/audits/2026-12-15_SHOULD_CLICK.md`.

- Scanner: `hostv2/scripts/shouldClick.mjs` (static leads from the one label source; `--report <dir>` merges the dynamic cells) and `hostv2/e2e/_shouldClickScan.spec.mjs` (set `SHOULD_CLICK_OUT=<dir>`; `SHOULD_CLICK_SHALLOW=1`, `SHOULD_CLICK_ONLY=<regex>`). 9 of 11 cells ran; 820 and two cells are not covered.
- Built: `<Ref>` (`src/Ref.jsx`, provider in `HostShellV2`), desk tiles and the rail's Calendar title, the 390 venue address as a maps link, "+ Add a date", a title on the page's "..." key. Spec `everyReferenceOpensItsPlace.spec.mjs`: 8 of 8 red on baseline, 7 of 8 green (the 8th, venue at 1440, narrowed to 390; the row is open).
- Open, highest reach first: part-page path rows with no `tap` (`NeuStartToFinish`, `PartPage`: "0 of 8", "3 left", "1 owed"), vendor card keyboard access, 1440 venue row address, header date door (owner call), Guests "..." keys and `neu-g-skey` (for guests).
- Not done: BOARD column of the side by side (the canvas boards live in `project/canvas.json`; not read), the composites if the slot never freed (see the record).

## Round 2
Merged neu-preview, fixed what the neighbor regression showed (see the audit's Round 2), built the plate-row doors and vendor card keyboard access (`everyPathRowHasADoor`). Open: 390 part pages' step rows, 1440 venue address link. Unbaselined red: sidebar cover/foot specs, tripCopyLeak, theVenueIsAskedOnce, theRegionSaysWhatItAsks:120.
