## 12/21/2026: venue-kind fixtures (test-only)

**What changed.** The owner's 12/20 ruling asks the kind of place before where (716494803, 4a984ca0e, a17a3e05b). Four specs had fixtures that predate it: eachPartHasItsPage (new `venueNoneKind` plan for the "where" and headline cells, plus a new cell that `venueNone` asks the kind first), theBoardPackage (GET_TOGETHER answers a home), shouldClickKit BRUNCH (`venueKind: 'venue'`), litKeyPulses (TRIP names and answers a venue). 21 desktop cells went red to green. No product code, no assertion weakened.

**Product risk (not fixed here).** A stored event with `venueConfirmed: true` and a venue but no `venueKind` reads as `kindState: 'inferred'`, so the kind is asked again. The only writer, `confirmVenue` (src/lib/venueFor.js:747), always writes `venueKind`, so no current writer makes that shape. No migration or backfill exists, and server-side rows were not checked. Older saved records could still have it.

**Still red, untouched.** eachPartHasItsPage "from 1440 Start to finish" (1440, 1920), everyReferenceOpensItsPlace desk tiles 24px hit area (1440), theBoardPackage 4 "Name it".
