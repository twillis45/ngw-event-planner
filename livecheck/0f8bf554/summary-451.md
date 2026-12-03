# #451 batch 9 live check: v2026.12.02.15 / 0f8bf554

The build is stamped 02:07 UTC Dec 3 and was seen live at 9:10 PM EST, Dec 2. The check ran signed out with a made-up `E2E_TEST_` plan. Every non-GET request was aborted, and share, clipboard and window.open were stubbed. The sheet was only opened and measured; nothing was saved or sent.

**Version line:** "Version 2026.12.02.15 (0f8bf55) · What's new". **What's New:** "The Invite page's colors sit by its preview too" is first. There are 58 entries, and nothing is clipped at 390 or 1194.

| Check | Where | Result |
|---|---|---|
| Invite page sheet (`?open=invite`, default shell), as it opens | 1194×834, 834×1194, 1024×1366 | **3/3.** All 12 color choices are on screen, and the preview is 100% visible. From 1024 wide the colors sit **beside** the preview, 45px apart, and the preview stays at 100% when scrolled to the sheet's end. At 834 portrait the colors sit **under** a 340px preview, 49px below. Layout comes after the colors at every size. |
| Same sheet | 390, 1440, 1920 | 3/3 open with no errors and the preview renders. At 390 the preview is 340px and 75% of the colors are on screen as it opens; the spec doesn't require more on a phone. 1440 and 1920 match the 1194 layout. |
| Before (.14 baseline, `16993c45/b451-base/`) | Same sizes | Colors 0% on screen as it opened, 725px under the preview, with Layout first. This is the problem #451 fixes. |
| Invite page preview renders | Same 6 sizes | "AN INVITATION DEC 2026 E2E_TEST_ Supper at ours Come hungry, …" appears in all 6. This sheet's preview is drawn in the page (a div), not in an iframe. |
| Your invite / Design this page iframe preview | 390 and 1194 × default, parts=new, shell=new&parts=new | **12/12** render under XFO SAMEORIGIN (`frame.log`). |
| API CORS (`cors.txt`) | GET and preflight | `https://events.noguessworksystems.com` gets ACAO and a 200 preflight. `http://localhost:3000` and `:5173` get **no ACAO**, and the preflight returns 400. github.io and `capacitor://localhost` are still allowed. Note: localhost already had no ACAO at 8:38 PM, before the frontend went live, so the backend change was probably already deployed. |

No page errors anywhere, and no requests apart from Sentry and Cloudflare.

**The .14 standard set** was stopped when .15 landed. 43 logs finished on .14. Diffed against .13 and .12, the only differences are the `_wn` version line and one `_l2` case, 390 dark, where `page.goto` timed out. That run had been cut off by a container restart and rerun, so it's a network flake, not an app change; the .15 run rechecks it. 3 logs that straddled the switch are in `16993c45/straddled/`. The .15 standard set is running.
