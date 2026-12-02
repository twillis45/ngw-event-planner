# Custom domain boot check, Dec 2, 9:25–9:31 AM EST (build 434991cd, v2026.12.02.8)

The owner set the Pages custom domain. The old `twillis45.github.io/ngw-event-planner/…` now 301s to **http**://events.noguessworksystems.com/…. Signed out, every non-GET aborted, fresh browser profiles, 390 and 1194. Probe: `livecheck/domain-check.cjs`. Logs and screenshots are in this folder.

| | Old github.io URL | http://events… | https://events… |
|---|---|---|---|
| **hostv2** | **Blank**, stuck on "Getting your plan…". Chromium got a 200 edge-cached index.html at github.io (max-age 600). Its relative assets 301 to http://events… and are blocked as mixed content. No SW. | Renders. Not a secure context, so no SW. **Every API call to ngw-events-api.onrender.com is blocked by CORS** from the http origin. | Renders. Valid cert. SW scope `/hostv2/`, active and controlling. API 200, no errors. |
| **hostv4** | 301 to http://events…/hostv4/, renders | Renders, with the same CORS caveat | Renders, 0 errors, no SW |

(The probe's "BLANK" label for hostv4 is a selector miss: hostv4's board uses different markup. Its text and plan render. The hostv2 old-URL case is the only real blank.)

**Service worker from the old origin.** It can't be reproduced, because github.io's sw.js now redirects too. The live sw.js is network-first for navigation (`fetch(req)`), so an old worker passes the 301 through. It can no longer update or read `sw-kill.txt`, so it stays installed on github.io, but it shouldn't cause the blank on its own.

**Fixes, in order:**
1. Pages → Enforce HTTPS, so the redirect lands on https.
2. In the meantime, use https://events.noguessworksystems.com/hostv2/ directly.
3. If http should work, add it to the API's CORS allowlist.

**Effect on the live checks.** All probes are moved to https://events.noguessworksystems.com/ (`sed` across livecheck/*.cjs, except domain-check.cjs). The .7 standard-set runs `old-hostv2` and `old-hostv4` at 9:26–9:32 AM EST were hit by the switch and are discarded and rerun.
