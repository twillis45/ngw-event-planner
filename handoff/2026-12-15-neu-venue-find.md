## 12/15/2026 - Venue find: a place outside the US, and a pasted venue website (branch `neu-venue-find`)

Builder record, not scored. Owner request: "allow app to be able to find this: nizuc.com for venue", both meanings.

**What moved**
- Audit: `docs/audits/2026-12-15_VENUE_FIND.md`. A pick outside the US kept only its town (country, region, postcode dropped); weather was asked for by the venue name; a pasted URL became the venue name.
- Non-US venue in the one reader (`addressSuggest`, `typedPlaceEdit`, `venueFor`): `venueRegion`, `venuePostcode`, `venueCountry`; US rows byte-identical. Spec `src/lib/__tests__/aVenueOutsideTheUS.test.js` (11).
- `POST /api/venue/read` (`backend/app/venue_read.py`, `venue_facts.py`, `routers/venue.py`): 73 pytest cases incl. SSRF.
- Client (`src/lib/venueRead.js`, `hostv2/src/VenueSiteRow.jsx`): read on tap, facts shown with source, nothing saved until Use these, through setVenue/typedPlaceEdit.
- `hostv2/e2e/aVenueFoundByNameOrSite.spec.mjs`: 12 passed at 390 and 1440 (geocoder and endpoint mocked).

**Red-proof**: country parse off fails 6 of 11 (jest); private-IP check off fails 8, pinned connect off fails 3, JSON-LD priority off fails 1 (pytest); country mapping off fails 2 of 26 (client jest). The e2e spec was not red-proofed (needs a rebuild).

**Deploy (owner step)**: new route in the existing Render service `ngw-events-api` (autoDeploy true on merge); no new env var. In-memory limiter resets on deploy. The endpoint is unauthenticated like `/api/lodging/unfurl`.

**Facts**: the nizuc.com home page states a name and one US toll-free phone only (no address, email or Hotel data). Pasting it gives name and phone; no town is invented.

**Owner decisions**: display uses " · " (house style) not commas; auth on the route; robots meta not honored; weather/timezone/currency for non-US venues (price note already says US average); whether Use these may fill the hero's venue contact; a country not in `abroadPlace` shows no country name.

**Not verified**: live geocoder, live site, device, OpenWeather for "Punta Brava,,MX", side-by-side composites (board VN6 draws no website row or non-US suggestion). Pre-existing reds seen: auditsIndexCheck duplicate rows, test_route_auth_coverage POST /search, venueSourceProof TripBookings.jsx, 35 jest suites identical before and after.

**Security review (independent, report `scratchpad/venue-security-review.md`)**: verdict was "not safe as written"; fixed B1 gzip bomb (identity encoding, other Content-Encoding refused), B2 quadratic parser (linear bounded scan, no HTMLParser), B3 JSON-LD recursion (depth, node and size caps, RecursionError caught), S1 spoofable X-Forwarded-For (rightmost hop, `app/client_ip.py`, moved out of `routers/rsvp.py`), S2 unbounded limiter dict (5,000 cap and sweep), S3 mailto injection (strict email and phone patterns, re-checked on the client), S4 IDN host 500, S5 CGNAT/NAT64/6to4/Teredo ranges (the shared `safe_fetch._ip_is_public` is now stricter for every route that uses it). Backend: 209 passed on Python 3.10.6 (only interpreter here; Render pins 3.12.7, so the B2 timing is not measured there). S4 was not red-provable under `httpx.MockTransport` (it does not raise on a unicode host); a direct `_check_link` IDNA test covers it. Two reviewer tests were adjusted (spoofed XFF sends `<spoofed>, 203.0.113.7`; the unicode host stub table has the IDNA name). The route needs a fresh re-audit before any deploy.

**Public pages**: `backend/app/outward.py` `venue_for` ported (country read only when there is no state or ZIP); `venueRegion`, `venueCountry`, `venueCountryName` added to the vendor brief, helper link, family view and RSVP whitelists; two fixture rows in `outwardLines.fixture.json`.

**Display line**: the app's convention is the tile and hero say the NAME and the full place line ("name · town") is what Currently, the invite and lodging say. The e2e asserts each exactly and that name plus town composes to the line.

**STATUS AT FREEZE (12/16/2026), stated plainly**
- Security fixes: DONE (B1-B3, S1-S5). 209 backend tests passed on Python 3.10.6; the 3.12 timing is UNMEASURED.
- Independent re-audit of `POST /api/venue/read`: NOT done. Deploy: NOT decided. Venue stays HELD, not deployed.
- Neighbor regression (one invocation, 51 min): 1508 passed, 90 failed, 504 skipped. The 90 are UNCLASSIFIED against clean `origin/neu-preview`. By spec: `handlingTheVenueMyself` 49, `theVenueIsAskedOnce` 28, `aPlaceTypedOnTheInviteSavesLikeTheVenueSheet` 7, `tripCopyLeak` 4 (Couples 390 and 1440, Group 390 and 1440; the coordinator named only Couples 390 and Group 1440+390 as known-red), my own `aVenueFoundByNameOrSite` 2. The comparison run on a clean preview build never got a Playwright slot.
- My own spec: the new place-line assertions FAIL at the "A." tests. `.ev-venue` is the old masthead and is not rendered in the board layout, so the selector is wrong. The selector fix is NOT done; hero and tile selectors need a probe. The "Currently" assertion passed.
- Composites (BOARD VN6 | before | after): NOT captured. `_venueFindCapture.spec.mjs` is written but never run. E2E red-proof (country parse broken): NOT done.

