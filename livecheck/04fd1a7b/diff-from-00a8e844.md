# Live 04fd1a7b (and c0de6137) vs 00a8e844 — main set at 390/1194 (Dec 1, 2026, EST)

Covers #399 (769eb301), #397 (04fd1a7b) and, for the second half of the set, #402 (c0de6137, live from 11:53 AM EST).
Probes through What's new ran on 04fd1a7b (10:51–11:44); Old guests through the e2e on hostv4 ran on c0de6137 (11:56–12:23).
Read-only, signed out, writes aborted, made-up plans or the built-in sample.

## Regressions
None.

## Expected changes
- #397 seven section headlines: headline-397 78/88 (see headline397-summary.md). The misses are part-page wording under
  parts=new and "Feeling stuck?" missing from the phone's list under shell=new; neither started with #397.
- What's new: newest entry "Seven more sections open with what matters" (10:34 AM EST); the 2 BADs are the probe's
  expected-heading read, as before.

## No change
Every other probe, including run.cjs (141/141), sheets-esc, floors, keys, section/workflow checks for Guests and
Calendar on both apps, e2e v2 and v4, swipe360, .ics, calback, friends, leave-kit, invite, couples, lock, rulings,
replies, tags, header, imports and the part pages. The Guests pane timeout seen on 00a8e844 passes again (a one-off).
Noise only: blocked-write counts and aborted Sentry/Cloudflare POSTs.

The 1440/1920 set was not run on 04fd1a7b. It runs on c0de6137 after that build's main set is filled in.
