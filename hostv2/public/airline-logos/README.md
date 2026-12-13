# Airline logos

Owner-supplied, 12/13/2026, from the folder `major-airline-logos-2026-12-13`
(Soaring Symbols 0.6.5, https://github.com/soaring-symbols/soaring-symbols; one South African Airways logo from Wikimedia Commons).

**These are NOT licensed to this project.** They are community-maintained reproductions of airline trademarks. Read
`SOURCE-DISCLAIMER.md` and `SOURCE-LICENSE` (copied unchanged). The MIT license there covers the catalog data, not the marks.

Use: identify an airline next to a flight the host is already looking at, and nothing else. No altering a mark, no implying
an airline endorses the app, no ads or marketing. Remove any airline's file the moment its owner asks.

- One file per airline: `<slug>.svg` (the compact icon where the source has one, else the full logo). `manifest.json` lists
  each file with its variant (`icon` or `logo`; a wide `logo` is a wordmark and will read small in a 32px tile).
- `byIata` maps a two-letter code to a slug. Three codes collide in the source: AS (Alaska; Hawaiian is HA here), AV
  (Avianca; Avianca El Salvador has no code key), SL (left out). Match by name when in doubt.
- Not in the set: Spirit (NK), Sun Country (SY). Those airlines keep the neutral two-letter tile.
- Loaded from this app's own origin only. Never fetch a logo from a third party.
- The PNGs, preview page and validation report from the supplied folder were not copied (33 MB, not needed).
