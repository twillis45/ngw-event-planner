# Owner 12/6: "Crab order not loading after crab feast chosen". Live v2026.12.06.8 (bec5ac5f), checked 11:40–11:55 AM EST
Chromium, signed out, every non-GET aborted, 0 app sends. Scripts: livecheck/crab-create.cjs and livecheck/crab-create-questions.cjs.

## Not reproduced signed out
| Path | 1194 | 390 |
|---|---|---|
| **A typed**: Start my event → "crab feast for 20 next Saturday" | heard: Occasion Crab Feast · About 20 · Dec 12 | same |
| → Put my plan together → **"Open my plan (not saved yet)"** | plan "Crab Feast", type Crab Feast, 2026-12-12, 20 guests (no crabPlan yet) | same |
| **B1** section list → The crab order | row `crabs` exists; sheet opens **complete** (1103 chars): Estimated crab cost $432–$768, A starting order / Use this order, Add to the order, Male/Female/Either | same (1114 chars) |
| **B2** Next step | no crab row or CTA on Next step (only the plan switcher "Crab Feast ▾") | same |
| **B3** checklist | no crab row | no crab row |
| **A questions**: "Answer a few quick questions instead" | types are Birthday, Cookout, Retirement, Graduation, Reunion, Something else. **No Crab Feast**; "Something else" returns to the typed box | not run |
| **C sample** my-crab-feast → The crab order | opens complete (1087 chars), same parts | same |
- **Page errors: 0** on every run, so there is no stack trace to send.
- Console errors on every run are benign: "Failed to load resource: net::ERR_FAILED" is our own abort of the Sentry POST, and "Blocked call to navigator.vibrate…" is Chrome blocking vibration before a real tap.
- Failed requests other than our own aborts: **none**.

## What this run cannot cover
- **Signed in.** Signed out, the plan shows "This plan isn’t saved yet", with "Keep this plan" (which needs an account) next to "Open my plan (not saved yet)". The owner is signed in, so his plan went through Keep this plan and a server save and load, which this run never touches. That is the most likely place for "not loading".
- WebKit / iPad Safari engine (not installed here).
- Changing an existing plan's type to Crab Feast, if that is what "chosen" meant.
Screenshots: typed-A0…A4-*, typed-B1/B2/B3-*, sample-B1/B2/B3-*, questions-1/3-1194.
