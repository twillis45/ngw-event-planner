# Venue find: a place outside the US, and a pasted website (12/15/2026)

Builder record, branch `neu-venue-find`. Not scored. Owner request (12/15, "Both"): "allow app to be able to find this: nizuc.com for venue."
(A) typing "Nizuc" finds Nizuc Resort and Spa (Punta Brava, Quintana Roo, Mexico); (B) pasting a venue's website reads its public facts for the host to confirm.

Evidence is a recorded-shape Nominatim row authored by hand (`src/lib/__tests__/fixtures/nominatimNizuc.json`: addressdetails=1, `ISO3166-2-lvl4: MX-ROO`, `country_code: mx`, `postcode`, `place_rank: 30`). No live geocoder was called.

## Phase 1 audit

| # | Question | Finding today (probed on a clean `neu-preview`) | Verdict |
|---|---|---|---|
| 1 | Does the lookup reach the world? | `lookupAddresses` (HostShellV2 ~1085) asks `countrycodes=us` first and falls back to the world only when the US has nothing (owner 12/10). "Nizuc" has no US match, so the row arrives. | works |
| 2 | Does the row parse? | `nominatimToSuggestion` returns `{name:'Nizuc Resort & Spa', cityName:'Punta Brava', stateCode:'', zip:'', street:'', line:'Nizuc Resort & Spa, Punta Brava', label:'Nizuc Resort & Spa, Punta Brava, Benito Juárez'}`. | **drops country, region, postcode** |
| 3 | `readState` on the row | `STATE_ISO` is `/^US-XX$/`; `MX-ROO` fails it, then `readState('Quintana Roo')` is not a US state: `stateCode ''`. Correct (no fake state code) but nothing carries the region instead. | correct, incomplete |
| 4 | `preferState` | Orders by `stateCode`; a non-US row has none, so it is never hidden or promoted. "Order only, never filter" holds. | works |
| 5 | What the pick saves (`typedPlaceEdit`/`streetlessPickFields`) | `{venue:'Nizuc Resort & Spa, Punta Brava', venueCity:'Punta Brava'}`. No `venueCountry`, no region. | **country lost on save** |
| 6 | `venueFor` of that record | `country:''`, `townLine:'Punta Brava'`, `displayLine:'Nizuc Resort & Spa, Punta Brava'`, `mapsQuery:'Nizuc Resort & Spa, Punta Brava, Punta Brava'` (town said twice). | **display and maps wrong** |
| 7 | `venueFor` with `venueCountry:'MX'` set | `country:'MX'` and `eventGeoQuery` gives `Punta Brava,,MX` (weather reads it). So the reader already supports a country; only the region and the pick's writer are missing. | reader ready |
| 8 | Weather for the record in row 5 | `eventGeoQuery` falls to the whole venue string `Nizuc Resort & Spa, Punta Brava` (no country on the record). | **unreliable** |
| 9 | US-only assumptions elsewhere | `placeZip` already refuses a non-US postcode (Berlin 10115 test). Price note: HostShellV2 ~9930 already says "US average prices, not adjusted for Mexico" when `venueFor().countryName` is set. Timezone and currency: nothing non-US exists; owner calls below. | partly ready |
| 10 | A pasted website in the venue field | `typedPlaceEdit('https://www.nizuc.com/')` saves the URL as the venue NAME. Nothing reads a page. There is no venue-read endpoint. | **nothing** |
| 11 | Backend pattern to follow | `routers/lodging.py` `/unfurl` + `safe_fetch.safe_get` (https only, DNS check every hop, 3 redirects, byte cap), but `safe_get` demands a host allowlist, and has the documented DNS-rebinding residual. | reuse the checks, new open-host path |

## Plan (each its own commit, red then green, pushed after each)

1. Non-US pick in the one reader: suggestion carries `countryCode`, `countryName`, `region`, `regionCode`, `postcode` (non-US only; US rows byte-identical); the pick saves `venueCountry`, `venueRegion`, `venuePostcode`; `venueFor` publishes `region`, `postcode` and a town line "Punta Brava, Quintana Roo, Mexico".
2. Name search spec ("Nizuc", mocked geocoder) through the shell.
3. Website read: pure extractor, SSRF-guarded endpoint, client row.

## Owner calls recorded as they come up

See the handoff `handoff/2026-12-15-neu-venue-find.md`.
