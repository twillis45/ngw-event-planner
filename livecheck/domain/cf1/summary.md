# Cloudflare proxy check 1: 6:28 PM EST, Dec 2 (live .13, 3185dfe2)

The DNS record was switched to Proxied at 6:15 PM EST, per the owner. I ran this check signed out, with a made-up E2E_TEST_ plan and every non-GET request aborted. I never typed an email or pressed send.

| Check | Result |
|---|---|
| https /hostv2/ and /hostv4/ | 200. `server: cloudflare`, `cf-cache-status: DYNAMIC`, `cache-control: max-age=600` |
| http → https | **301 from Cloudflare**, now working. All 4 http cases land on https, with no loop (`301 http… → 200 https…`). |
| Old github.io URLs | 301 straight to **https**://events…/hostv2/ and /hostv4/, both render. The old blank hostv2 case is fixed. |
| Board renders | hostv2: 6/6 render. hostv4: 6/6 render the plan text ("Rosa's 40th Birthday…"). The probe labels hostv4 "BLANK" because its selector doesn't match hostv4's markup, same as on 12/2 AM. |
| Service worker | `/hostv2/` is active and controlling in all 6 hostv2 cases, from every entry point. hostv4 has none, as before. sw.js serves 200 with `cf-cache-status: HIT`, `max-age=14400`. |
| API | ngw-events-api.onrender.com returns 200 with `access-control-allow-origin: https://events.noguessworksystems.com`. No CORS errors and no page errors. |
| Sign-in sheet (hostv2, 390 and 1194) | "Sign in to save" opens the sheet with the email field and "Email me a sign-in link". The Turnstile iframe is present and its script returns 200. Its challenge POSTs were aborted by this probe, and it was never ticked. hostv4 has no sign-in button on the sample, as expected. |
| Security headers | **Not present yet**: no HSTS, X-Frame-Options, CSP frame-ancestors, nosniff or Referrer-Policy. |

**New, from the proxy:** Cloudflare injects a Web Analytics beacon, which sends a POST to `/cdn-cgi/rum`. This probe aborts it, so it shows as `ERR_FAILED`. It's harmless. When the CSP is written, it needs to allow `static.cloudflareinsights.com`, or Web Analytics should be turned off.

Probes: `domain-check.cjs` and the new `domain-signin-sheet.cjs`. Raw output: `headers.txt`, `run.log`, `signin.log`.
