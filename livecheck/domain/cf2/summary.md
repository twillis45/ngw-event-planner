# Cloudflare proxy check 2: 6:40 PM EST, Dec 2 (live .13)

Same setup as check 1: signed out, a made-up plan, non-GET requests aborted, and nothing typed or sent.

**Still working, the same as check 1:** http and github.io both 301 to https, with no loop. hostv2 and hostv4 render 12 of 12 with no page errors. The /hostv2/ service worker is controlling. The API returns 200 with the right CORS origin. The sign-in sheet opens at 390 and 1194, and Turnstile loads (200).

**Headers now:**

| Header | Status |
|---|---|
| `strict-transport-security` | Present, but set to `max-age=2592000`, which is **30 days**, not the planned 1 day. It has no includeSubDomains and no preload. |
| `x-content-type-options: nosniff` | Present on pages, sw.js and the http 301. The app still loads, so its file types are correct. |
| `x-frame-options` | Not yet |
| CSP `frame-ancestors` | Not yet |
| `referrer-policy` | Not yet |

**Note on HSTS:** at 30 days, any browser that has visited will refuse http for this host for a month. That makes a rollback to DNS only harder. GitHub Pages serves https on the custom domain too, so a rollback wouldn't break the site. It would only take away the option to serve plain http. If 1 day was the intent, set the dashboard to 1 day; a browser that has already seen 30 days keeps that until it next loads the site and receives the shorter value.
