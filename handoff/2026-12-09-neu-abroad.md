## 2026-12-09 · neu-abroad · A trip outside the US

- Owner 10:22 PM: "Geolocating not working" on a group trip to "Nizuc Resort snd spa" (Cancún). The town field read only "City, ST" or a US ZIP and nothing held a country. 10:24 PM: "Yes" to support.
- `src/lib/abroadPlace.js`: "City, Country" by name or ISO code for the countries US hosts most often travel to; never a US state code; unknown countries not guessed. `readPlace` falls back to it; creation saves `venueCountry` (ISO); `eventGeoQuery` returns "City, CC" for the weather geocoder; the price line says "US average prices — not adjusted for <country>." The town field's words point a resort to Venue and show "Cancún, Mexico".
- Not yet: prices in local currency, vendor estimates abroad, a country picker on Venue. Test: `src/lib/__tests__/aTripOutsideTheUS.test.js`.
