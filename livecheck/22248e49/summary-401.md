# #401 live check — v2026.12.01.15 / 22248e49 (Wave 2 group D, Sending, behind `?parts=new`)

Live at 8:56 PM EST, Dec 1. Checked 9:00–9:20 PM EST. Signed out, with made-up plans (`E2E_TEST_`). Every non-GET request was aborted, and share, clipboard and window.open were stubbed. The reply-link check, a GET, was answered locally so the QR could draw. Probe: `livecheck/send-401.cjs`.

**Result: 60/60.** That covers 390, 1194, 1440 and 1920, with `?parts=new`, `?shell=new&parts=new` and no flag. There were no page errors, and no requests were sent apart from Sentry and Cloudflare.

| Check | `?parts=new` | `?shell=new&parts=new` | No flag |
|---|---|---|---|
| Make it yours → "Invite page message" | Opens the kit's **Design this page**, not the old panel. Shows "Signed “— Dana.” These are your words.", the photo row, and no "current app" text. A reply-by date after the party is refused with "Replies need to be in before the party. Pick an earlier date." and nothing is saved. A date before the party is saved. Back returns to Make it yours. | Same, 4/4 | The old **Invite page** sheet, 4/4 |
| Guests → More → Show QR code | Opens the kit's **Scan to RSVP** sheet over Guests, with no shell sheet. It shows a PNG data image, `#LaneThanksgiving` in the card, a Save image download (`…-rsvp-qr.png`) and "Share the link instead". Done returns to Guests. | Same, 4/4 | The old Scan to RSVP sheet, 4/4 |
| The Day → Reminders, 1 booked vendor | "From your plan: 14 timed steps on your day and 1 booked vendor’s arrival." / "Add 15 reminders" | Same, 4/4* | No source line, 4/4 |
| The Day → Reminders, 3 booked vendors | "… and 3 booked vendors’ arrivals." / "Add 17 reminders" | Same, 4/4* | No source line, 4/4 |
| Messages (signed out) | The "Email history" note only. No "Nothing yet" and no 0. | Same, 4/4 | Same, 4/4 |

\* The first run missed all 8 of these. That was a probe miss, not an app fault. Under `?shell=new`, The Day opens from the shell's own visible **The Day** button. My door tried the hidden tablet bar first, which gave nothing at 390 and a timeout at 1194+. After fixing the door, the rerun passed 8/8 (`send401-shellnew-remind.log`).

## Notes (not failures)
- **Where the file name comes from.** The QR download name is built from the plan name. My test plan, "E2E_TEST_ Thanksgiving at ours", gives `e2e_test_-thanksgiving-at-ours-rsvp-qr.png`. A real plan name gives a clean name. This only shows up because of the test prefix.
- **Messages "unreachable" state.** This can't be reached signed out, because signed out shows the sign-in note instead. CI's mocked spec covers it. The signed-out note is unchanged and never says "Nothing yet".
- **WebKit / Safari.** WebKit isn't installed in this container, which has Chromium only, so I couldn't check for the guest QR's rare WebKit crash here. No page crash showed up in Chromium in 60 runs, 12 of them opening the QR.
- **Not checked live.** The invite-check and "What went out" doors are reachable only through engine routes, as the PR says. They are covered by a unit test.
