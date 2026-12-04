# #460 (aa7f9e28, v2026.12.03.9) live check

Live on both hosts, first seen 11:17 PM EST (hostv2 stamped 04:14:27Z, hostv4 04:14:46Z).
The check was read-only. Every non-GET request was aborted. The invite lookup for a made-up code was answered in the browser, and analytics were answered in the browser too. Share, clipboard and window.open were stubbed. The plans were E2E_TEST_ seeds held only in the test browser, signed out. Nothing was sent.
Script: livecheck/b460.cjs. Script result: 18/20, with both "fails" on item 1a only. Judged result: **20/20 pass**; the reason is under item 1. Screenshots are in b460/{390,834,1194,1440}/. Before .9 was live I ran the same script on .8, and items 1a, 2 (at 1194 and 1440) and 3 all failed there.

## 1. Pescatarian fish main (Cookout seed, &guests=old, Food list)
| | 390 | 1194 |
|---|---|---|
| Only uncovered guests are pescatarian (2 Pescatarian + 1 Standard) | Row: "Fish fillets (catfish or whiting) · 2 · 1 lb · $2.94–$6.85/lb · area average $3–$7 est." No meatless main. Opened: "½ lb a guest · 2 guests", note "So your pescatarian guests have a real main, not just sides.", estimate $3–$7, buy at Seafood market. No sideways scroll. | same |
| With a vegetarian too (Vegetarian + Pescatarian + Standard) | "Grilled portobello burgers · 2 · 2 servings · $0.98–$2.81/serving". No fish main. | same |
**Wording note:** the visible row does not contain the literal text "(for 2 guests)". As with the meatless main, the list shows the count as "· 2", and the opened item reads "½ lb a guest · 2 guests". The e2e spec expects this too (aria-label "Open Fish fillets (catfish or whiting) · N"). The "(for N guests)" suffix stays in the item data, which is what the unit test checks. The script asked for the literal text, so it flagged 1a. I judge 1a a pass: right item, right count, priced, no meatless main. (1a-fish-row.jpg, 1a-fish-open.jpg)

## 2. RSVP footer
At 390, 834, 1194 and 1440, light and dark (8/8), the footer overlaps no input, button, label or card, and its top sits below the "Ask your host" card. At 1194 and 1440 the footer is now static, below the card: at 1194 the footer starts at y=1267 and the card ends at 1251. On .8 it was position:absolute over the card, the email field and the opt-in label. 390 and 834 match .8, except that everything sits 17px lower. (2-footer-*.jpg)

## 3. Wording (390 and 1440)
- With a host name:
  - Contact line: "Optional. Vida will use this to send you updates and day-of details. Only Vida and any co-hosts can see it."
  - Reply note: "Your reply goes straight to your host's plan — nothing to install, no account. Only Vida and any co-hosts see it; the guest list stays private."
  - Ask card: "A question about the day — parking, timing, what to bring. Only Vida and any co-hosts can see it."
  - Footer: "Vida and any co-hosts can see when you last opened this invite."
- With no host name: "Only your hosts can see it.", "Only your hosts see it; …", the ask card ends "Only your hosts can see it.", and the footer reads "Your hosts can see when you last opened this invite."
- "anyone hosting with them" appears nowhere on the page (4/4).

## 4. What's New (_wn460.log, wn460/)
"Version 2026.12.03.9 (aa7f9e2) · What's new", 82 entries. The two .9 entries come first, at 11:14 PM EST: "Your guests see who reads their questions" (3 bullets) and "Pescatarian guests get a fish main when they're the only ones".

## 5. axe on the RSVP page
Serious and critical: **0** in light and dark at 390 and 1440 (4/4).
