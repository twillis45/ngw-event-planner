# Did the panel corners get more round? (December 15, 2026)

Measurement record, branch `corner-radius`. Read-only on product code: no `src/` file changed. Owner question: "did the panel corners get more round at some point?"

BEFORE = `bafab878a` (dist from worktree `ship-drag`, HEAD checked equal). AFTER = `6322a30bf` = `origin/neu-preview` tip at measurement time (dist from `ship-fixes`, HEAD checked equal). Build identity was read from the pages: `--neu-c-rim-raise` is `inset 1px 1px 0 #3A3E45` before and an eight-layer fan after, so the two dists are the two builds. Chromium only, DPR 1 and 4, 1440x900 and 390x844, light and dark.

## 1. Answer

1. **Computed radius: no change, on every raised panel and tile.** Plan tile 20 (18 at 390), rail tile 20, rail plate 30, big plate (door plate) 30, key 16, calendar day cell 16 (12 at 390): identical before and after, all four corners, DPR 1 and 4. The one real change is the **calendar event day**: before, at 1440 the cell itself was a pill (`border-radius: 999px`, an inset 2px ring); after, the cell is 16 and the outline is a `::after` rounded rectangle of radius 16 (at 390 the cell stays 12 and the new `::after` is 16). That is a pill becoming a rounded rectangle (squarer, not rounder). Source: `neu-vp-day.css`/`styles.css` in the 12/15 calendar-legend commit.
2. **Painted silhouette: dark did not change; light did, by the rim, not by geometry.** Dark: circle-fit radius and 45-degree inset move by 0.0 to 0.3 px on every element (noise level). Light: the circle fit moves up by 1.3 to 2.5 px (plan tile 17.8 to 19.1, rail plate 27.6 to 30.0, big plate 27.5 to 29.9, key 13.6 to 15.8, all against a computed 20, 30, 30, 16), and the 45-degree inset reads 0.7 to 1.2 px larger where BEFORE had a ridge there (plan tile at 390: 25.1 to 17.8, a noise value). Both numbers are artifacts of one fact: in BEFORE-light the dark shade hairline fades to nothing on the top-right arc (gray delta -22 to -45 at 45 degrees, WCAG 1.2 to 1.6), so the ridge the fit sees thins out and the fit under-reads; AFTER the shade line is continuous around the arc (-88 to -107, 2.8 to 3.4). Where the BEFORE ridge was strong enough to read (45-degree inset, rail plate 30.0, big plate 30.1) it agrees with the computed radius. Straight-edge departure distances agree within 0 to 1.3 px. So: **the geometry is the same; the corner reads rounder in light because its outline now exists all the way around the arc.** I read the composites (section 4) and that is what the eye sees: BEFORE the corner dissolves at about 45 degrees, AFTER it is one clean curve.
3. **Cause: the rim fan** (`RAISE_CORNER`, `72d4981f8`), light only. The fan replaced one (d, d) inset offset by four unit-vector offsets, so the lower-right shade line (`rim-lo-line`, light only) now wraps the whole top-right arc instead of dying at the diagonal. Dark carries a lit rim only and it was already uniform there, so dark is unchanged.
4. **The dark right-edge fade is not new and not from the fan.** Right straight edge, dark, before and after identical: gray delta -8.9 to -12.9 (WCAG 1.10 to 1.14) against the lit top +77 (3.13), and the lit rim runs from +77 at 90 degrees to +70 at 22 degrees and is gone by 0 degrees, in both builds. That is the "lit on top, fading to nothing on the right" in `RESCORE_PLAN`; it makes the dark right side of every panel look like it has no edge, which can read as a softer, more rounded or "melted" corner, but the silhouette radius measured on the arc is unchanged.

## 2. Table (DPR 4; `hostv2/review-artifacts/corner-radius/table.md` has the full 14 columns, `results.json` everything)

Computed = border-radius px, before > after. rFit = circle fit to the rim ridge, 10 to 80 degrees (top-right corner). r45 = ridge inset on the 45-degree diagonal expressed as a radius. Rim gray = signed luminance delta of the 1px hairline from the tile's fill (0..255), at 45 degrees and at 0 degrees (the straight right edge, at the arc's tangent point). `n/a` = no ridge of at least 3 levels.

| Element | Theme | Viewport | Computed | rFit before > after | r45 before > after | Rim 45 gray (WCAG) before > after | Right edge gray (WCAG) before > after |
|---|---|---|---|---|---|---|---|
| Plan tile | light | 1440 | 20 > 20 | 17.82 > 19.14 | n/a > 20.49 | -30.5 (1.36) > -91.8 (2.86) | -83.1 (2.44) > -83.1 (2.44) |
| Plan tile | dark | 1440 | 20 > 20 | 20.02 > 19.90 | 20.48 > 20.48 | 80.5 (3.27) > 82.0 (3.32) | -12.8 (1.14) > -12.8 (1.14) |
| Plan tile | light | 390 | 18 > 18 | 14.98 > 16.01 | 25.11 > 17.82 | 7.2 (1.07) > -93.7 (2.91) | -83.0 (2.44) > -82.9 (2.43) |
| Plan tile | dark | 390 | 18 > 18 | 16.56 > 16.38 | 17.82 > 17.83 | 80.1 (3.26) > 81.1 (3.29) | -11.1 (1.12) > -10.8 (1.12) |
| Rail tile | light | 1440 | 20 > 20 | 16.98 > 19.30 | 20.05 > 21.27 | -15.9 (1.17) > -87.7 (2.79) | -90.0 (2.67) > -90.0 (2.67) |
| Rail tile | dark | 1440 | 20 > 20 | 20.34 > 18.89 | 21.27 > 21.27 | 80.3 (3.27) > 85.2 (3.43) | -12.4 (1.13) > -12.4 (1.13) |
| Rail plate | light | 1440 | 30 > 30 | 27.57 > 30.03 | 30.02 > 30.78 | -24.0 (1.26) > -107.3 (3.36) | -107.3 (3.36) > -107.3 (3.36) |
| Rail plate | dark | 1440 | 30 > 30 | 30.21 > 29.99 | 30.78 > 30.77 | 76.6 (3.13) > 76.6 (3.13) | -12.3 (1.13) > -12.3 (1.13) |
| Big plate | light | 1440 | 30 > 30 | 27.50 > 29.94 | 30.07 > 30.78 | -22.0 (1.23) > -107.3 (3.36) | -107.0 (3.35) > -107.0 (3.35) |
| Big plate | dark | 1440 | 30 > 30 | 30.12 > 29.79 | 30.78 > 30.77 | 76.6 (3.13) > 76.6 (3.13) | -8.9 (1.10) > -8.9 (1.10) |
| Key | light | 1440 | 16 > 16 | 13.58 > 15.76 | 16.22 > 16.97 | -44.9 (1.56) > -107.3 (3.36) | -107.3 (3.36) > -107.3 (3.36) |
| Key | dark | 1440 | 16 > 16 | 16.20 > 15.88 | 17.01 > 16.98 | 76.6 (3.13) > 76.5 (3.13) | -12.9 (1.14) > -12.9 (1.14) |
| Calendar day (plain) | light / dark | 1440 | 16 > 16 | n/a (no painted edge) | n/a | 0 | 0 |
| Calendar day (plain) | light / dark | 390 | 12 > 12 | 11.1 / 11.3 > same | 14.2 / 14.4 > same | -18.1 / 7.9 > same | same |
| Calendar day (event) | light / dark | 1440 | **999 > 16** (::after 0 > 16) | not comparable (pill vs rectangle) | | | |
| Calendar day (event) | light / dark | 390 | 12 > 12 (::after 0 > 16) | not comparable | | | |

Not present at 390: rail tile, rail plate, key and big plate (the phone has no rail and opens a sheet, not a door plate); no number is claimed for them. The calendar's plain day cell at 1440 has no painted border in either build (computed 16, nothing drawn).

Computed radii at DPR 1 equal DPR 4 on every row (second table in `table.md`).

Bottom-right corner (also measured, in `results.json`): the circle fit stays within 0 to 1.1 px before and after for both themes except light rail tile (19.9 > 18.4) and light bigPlate/key (30.1 > 29.6, 15.8 > 16.2), no systematic direction.

## 3. Method and how far to trust the painted number

`e2e/_cornerRadiusMeasure.spec.mjs` (run with `CR_PHASE=before|after`, then `CR_REPORT=1`; the report writes `table.md`, `results.json` and the composites). A 48x48 css px crop at DPR 4 of the top-right and bottom-right corner (`crops/`). The rim ridge (largest luminance departure from the tile's own fill, within -3.5 to +0.2 px of the computed radius, at least 3 levels) is found on 91 rays one degree apart from the nominal arc center. The computed radius only places the rays; the three painted radii come from the ridge alone: a free-center circle fit (10 to 80 degrees); the 45-degree inset divided by sqrt(2) - 1; and the distance along each straight edge from the corner point at which the ridge leaves the straight edge by more than 0.25 css px (one device pixel), converted with d = R - sqrt(0.5R - 0.0625). The WCAG ratio is ridge color against fill. The departure-distance estimates are in `results.json` (`rDepTop`, `rDepRight`) and agree with computed to 0 to 3 px in both builds, so they do not separate before from after.

Limits: this is a rim-ridge silhouette, not an outer-shadow silhouette (the surface equals its ground in this design, so there is no fill step to threshold). Where the BEFORE-light ridge is weak (rows with 45-degree rim gray under 45), the fit is noisy and the difference above is a visibility difference first. The 390 plan tile r45 25.11 before is a noise value for the same reason.

## 4. Composites opened and read

`hostv2/review-artifacts/corner-radius/sidebyside-<element>-<theme>-<viewport>.png`, BEFORE left, AFTER right, 48x48 css px at 4x shown at 4x again, each half labeled with its SHA and numbers. I opened all 14: plan tile light and dark at 1440 and 390, big plate light and dark, rail plate light and dark, key light and dark, calendar plain day light and dark at 1440 and 390.

- Light (plan tile, big plate, rail plate, key, both viewports): the corner sits at the same place with the same curvature in both halves. BEFORE the dark hairline thins to nothing near the 45-degree point, so the arc between the white top line and the dark right line dissolves; AFTER one dark line runs unbroken along the whole arc and the white line fans out over it. The AFTER corner is more clearly a circular arc.
- Dark (same elements): the two halves are practically identical. The lit hairline runs from the top along the arc and fades before the right edge in both, and the right edge has only a faint dark line. The dot inside the Plan tile changed (flat dark disc to a domed bead): that is the 12/15 dot recipe, not a corner.
- Calendar plain day: at 1440 an empty fill in both halves (no painted edge, only the "18" label); at 390 an identical faint 12 px outline in both.

Not opened: the event-day composites do not exist (the shape changed from a pill to a rectangle; the ridge method does not apply). The calendar-legend audit has its own side by side.

## 5. Not verified

- Real retina hardware, WebKit and iPad (Chromium at DPR 4 only).
- The event day's painted outline is not measured here; only its computed radii.
- No stateful variants (hover, selected, pressed, carved), no other panels (sheets, option rows, `.escreen`, CTA), no 1180/820 widths.
- BEFORE-light painted radii depend on a weak ridge (section 3).
- Disk was full for part of the session; the shared config's four extra build servers failed (`ENOSPC`), so these runs used `hostv2/playwright.cr.config.mjs` (the base config with only the first web server). The run was via `scripts/pwslot.sh` with `PWSLOTS=1 PWWORKERS=1`, slot 0 (another agent's `vite preview` held port 5233 for a while; the runner retried).
