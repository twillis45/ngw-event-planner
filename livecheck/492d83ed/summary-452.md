# v2026.12.03.1 (492d83ed, #452) live checks

Live at 12:34 AM EST, 12/3 (stamp 05:32:01Z). Tag v2026.12.03.1. Signed out, made-up E2E_TEST_ plans, non-GET aborted.

| Check | Result |
|---|---|
| Version line | "Version 2026.12.03.1 (492d83e) · What's new" at 390 and 1194 |
| What's New | 65 entries (58 + 7 dated Dec 3, 12:31 AM EST); first is "Every guest's reply shapes your food list" |
| Diet (390, 1194) | **pass.** Cookout with pescatarian, gluten-free and peanut replies. "Grilled portobello burgers · 1" and "Veggie skewers · 1" appear, plus "Gluten-free buns · 1". Opened notes: "So your pescatarian guests have a real main, not just sides." / "So your gluten-free guest has gluten-free buns too. …". Both notes are in view, with no overflow. Peanut: no nut item on a cookout list, so no nut note shows (the note is only written on nut lines). |
| Host voice, Ice | Header "1½ lb a guest · 13 guests" at both sizes. One [data-host-say] line, "Covers coolers and glasses. Add a bag if it's hot."; fold closed. **1194: one line. 390: wraps to 2 lines.** That is within the spec's ≤2-line test but over a "one line" bar. |
| Policy links | The invite footer now has Privacy · Terms · Refunds · **Security** |
| Sideways phone notch | 844×390 with an emulated 47px inset (CDP setSafeAreaInsetsOverride). Notch left: footer text starts at x=47. Notch right: text ends at x=797 (47px clear). Clears on both sides. |
| privacy.html | 200, "Effective: December 3, 2026". Nightly purge: "Guest replies: deleted 90 days after the event's date … A nightly job does this." Cloudflare row is in the table (requests, IP, Turnstile; delivery and security, bot check). |
| terms.html | 200, "Effective: December 3, 2026". Cloudflare bot check mentioned. No purge wording (that sits in privacy) |
| refunds.html | 200, Effective November 20, 2026 (unchanged) |
| security.html | 200, "Effective: December 3, 2026" (was 404 on .15) |
| /.well-known/security.txt | 200 text/plain. Contact: mailto:info@noguessworksystems.com; Expires 2027-12-03; Policy and Canonical lines |

Standard set: running. W7 runs after it, on this SHA.
