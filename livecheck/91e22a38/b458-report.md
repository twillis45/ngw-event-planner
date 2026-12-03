# #458 (91e22a38, v2026.12.03.7) live check

Live on both hosts, first seen 6:16 PM EST (hostv2 stamped 23:14:55Z, hostv4 23:15:09Z).
The check was read-only. Where an account was needed it was a mocked one: a made-up session in the test browser only, with every request to the account backend answered in the browser. All other writes were blocked. sms:, mailto: and tel: links were stopped, and share, clipboard and window.open were stubbed. Names were made up and plans were E2E_TEST_. Nothing was sent.
Script: livecheck/b458.cjs, run at 390x844 and 1194x834 in dark mode. Result: **PASS 10/10** (_b458.log). Screenshots are in b458/390 and b458/1194.

| # | Check | 390 | 1194 |
|---|---|---|---|
| 1a | Guests kit, link-shared plan (Ada Yes, Bo email only, Cy phone): the primary button reads "Nudge the one you can reach". The sheet shows "Text · 1, one at a time: Cy Test" with no email rows and no email button. Bo is named apart: "Bo Test got your shared link and has only an email. For now, guests who got the link are nudged by text. Add a phone in Guests." The button reads "Text Cy Test". No message or email request was made. | ok | ok |
| 1b | The old Guests sheet (&guests=old): "Nudge the 1 who hasn’t replied" shows the same rule, with Bo named apart and "Text Cy Test". | ok | ok |
| 2a | RSVP contact line with a host name: "Optional. Vida will use this to send you updates and day-of details. Only Vida and anyone hosting with them can see it." Reply note: "…Only Vida and anyone hosting with them see it; the guest list stays private." | ok | ok |
| 2b | No host name: "Optional. Your host will use this… Only your hosts can see it." Reply note: "…Only your hosts see it; …" | ok | ok |
| 5 | Two plans (A and B) whose event writes are refused with 42501, answered in the browser, watched for 12 s, then a reload and 6 s more. Each plan was refused **once** (A:1, B:1). On .6 the same check gave 8 each. Both edits stay queued, and neither is tagged to this account. | ok | ok |

## 3. HSTS on the API (_hsts.log)
`strict-transport-security: max-age=2592000` is present on ngw-events-api.onrender.com for /, /api/health and /api/public/invite/…. That matches backend/app/main.py (_HSTS, one month). Before #458, at 5:34 PM EST, the header was absent.

## 4. What's New (_wn458.log, wn458/)
"Version 2026.12.03.7 (91e22a3) · What’s new", 77 entries. The two new entries are first (6:14 PM EST): "Your guests see who gets their phone or email" and "Nudge guests who got your shared link". The .6 headline now reads "Retry only tries the plan you’re looking at", with a curly ’.

## Findings outside the ask
1. **The guest RSVP page footer overlaps the "Ask your host" card at 1194 and 1440** (footer/footer-1194.jpg, footer/footer-1440.jpg). The footer block is position:absolute in the right column. Its links "Planning something of your own?…", "Your host can see when you last opened this invite.", "How your answer is used: Privacy · Terms · Refunds · Security" and "NO GUESSWORK EVENTS" sit on top of the email field, the "Email me when Vida replies…" checkbox and the right side of the card. At 390 the footer is static, below the card, and does not overlap. Measured boxes: card [258,849,936,1233] and footer [694,1078,1174,1112] at 1194. This is probably pre-existing (#458 changed only text in InviteV2), but I can't confirm that because .6 is no longer live.
2. **The "Ask your host" line still says "Only Vida sees it."** The new wording A names co-hosts ("Only Vida and anyone hosting with them…"). If co-hosts also see questions, this line has the same issue the contact line had.
