# Cloudflare proxy check 3: 6:49 PM EST, Dec 2 (live .13). All pass.

From about 6:43 to 6:48 PM the rule went out as X-Frame-Options DENY, which blocked the invite preview in 12/12 cases (`../cf-pre3/`). At 6:48:53 PM the header changed to SAMEORIGIN, and this check ran right after, in a fresh browser context, signed out, with non-GET requests aborted.

| Check | Result |
|---|---|
| Normal pages: hostv2, hostv2?invite-preview, hostv4, studio ?intake= | `x-frame-options: SAMEORIGIN`, `permissions-policy: camera=(), microphone=(), geolocation=(self)`, `referrer-policy: strict-origin-when-cross-origin`, HSTS 30d, nosniff |
| `?intake=…&embed=1` (root and hostv2) | **No** XFO, Permissions-Policy or Referrer-Policy. HSTS and nosniff are kept, so the embed exception works. |
| Invite preview iframe, Your invite and Design this page × 390/1194 × default, parts=new, shell=new&parts=new | **12/12.** The frame loads `hostv2/?invite-preview=…` and renders "AN INVITATION DEC 2026 …", with no page errors. |
| Geolocation policy (`document.featurePolicy.allowsFeature`), no prompt triggered | Allowed on the guest invite page (`?rsvp=`), on invite-preview and on hostv2. Camera and microphone are disallowed. No dialog appeared. |
