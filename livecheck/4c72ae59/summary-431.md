# #431 live check: v2026.12.02.3 / 4c72ae59 (batch 2: #411, #412, #416, #424, #430)

The build went live at 4:16 AM EST on Dec 2 and was checked by 4:30 AM EST. The check ran signed out, using made-up `E2E_TEST_` plans. Every non-GET request was aborted, and share, clipboard and window.open were stubbed. The photo GET was answered locally with a flat-color square, never a person. The probe is `livecheck/batch-431.cjs`.

**Result: 14/14.** Before the deploy, on 03200d6f, the same probe passed 1/11 plus the 3 "often forgotten" checks added later. See `03200d6f/batch431-before*`.

| Fix | Before (03200d6f) | Now (4c72ae59) |
|---|---|---|
| #416 The invite preview shows the host photo (390, 1194, `?parts=new`) | The frame showed the initial, even though the photo row showed the photo | The frame shows the photo, and the image loaded. No initial |
| #412 A tapped vendor card opens at its top (390, `?parts=new` ± `?shell=new`) | The card is 2,781px tall, and its name sat at −855px, off the top | The name is at 13–33px, inside the sheet |
| #424 Tab labels at 320×640 | Old pill: "Create" and "The Day" overlapped (−14.4px). New shell: 20.9px clear | Old pill: 8.8px clear, every name whole. New shell: 20.9px clear |
| #411 "Feeling stuck?" on the phone's Your plan (390, `?shell=new`) | Not there | Shown right after Ask. Its line is "Where you stand, and the next move", it is 62px tall, and it opens the Feeling stuck? sheet |
| #430 Capitals, step 1 (The Day at 390/1440, default, `?shell=new`, `?parts=new`) | "NEXT ·" | "Next · 4:00 PM". No "BEHIND ·", "NEXT ·", "NOW ·" or "COMMONLY FORGOTTEN" on The Day or Your checklist |
| "often forgotten" flag (parent, 12/2) | Shown on Ice and on 2 Supplies rows | Unchanged. Still on Ice ("16.5 lbs · about 1 × 20 lb bag · … · often forgotten") and on 2 Supplies rows |

What's new now leads with "Calmer labels, your photo in the preview, and cards that open at the top", dated Dec 2, 2026 · 4:16 AM EST (40 entries), at 390 and 1194. The #414 time format still holds: the .1 entry still reads 1:14 AM EST.

Notes:
- **What the photo check covers.** It tests the preview reading the saved photo version (ngw-profile.hostPhoto) and fetching it. It does not test the upload itself, which needs signing in.
- **"Behind ·" not seen.** A dinner tonight shows no Behind row in this setup, so that sentence-case form wasn't seen. "Next ·" was seen.
- **"Commonly forgotten" text is record-only, as agreed.** It is never shown to hosts directly; they see only the "often forgotten" flag.
