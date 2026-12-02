# Sign-in redirect after the Supabase Site URL change, 9:44–9:46 AM EST (build 434991cd)

Nothing was sent. Every non-GET was aborted, the address was made-up (`e2e.redirect.check@example.com`), and Turnstile was never touched. Probe: `livecheck/otp-redirect.cjs`.

**The OTP request never fires in automation.** With an unsaved `E2E_TEST_` plan at 390, "Sign in to save" → email → "Email me a sign-in link" is enabled. But the app sends `signInWithOtp` only with a Turnstile token. The invisible challenge's own POSTs to challenges.cloudflare.com were aborted (non-GET rule), so no POST to `/auth/v1/otp` happened on either route. I can't read redirect_to off the wire without letting the bot check pass, which the rules forbid.

**What redirect_to would be, from the live code instead:**
- HostShellV2 calls `signInWithOtp({ email, options: { emailRedirectTo: authRedirectUrl(), … captchaToken } })`.
- `authRedirectUrl()` returns `REACT_APP_AUTH_REDIRECT`, which is "" in the live bundle, and otherwise `publicAppUrl()`.
- `publicAppUrl()` uses `REACT_APP_PUBLIC_APP_URL`, which isn't baked in, and otherwise `location.origin + location.pathname`.

| Route | Page lands on | redirect_to the app sends |
|---|---|---|
| https://events.noguessworksystems.com/hostv2/ | https://events…/hostv2/ | **https://events.noguessworksystems.com/hostv2/** ✓ |
| old github.io URL, after the 301 | **http**://events…/hostv2/ | **http://events.noguessworksystems.com/hostv2/** ✗ (not https) |

The http value isn't covered by the allowlist entry `https://events.noguessworksystems.com/**`. Supabase then falls back to the Site URL (https://events…/hostv2/), so the link should still land on https. That's Supabase's documented behaviour, not observed here. And on the http page, the app's own API calls are CORS-blocked anyway.

**The github.io 301 still goes to http** at 9:46 AM EST, about 15 minutes after Enforce HTTPS was reported on. http://events…/hostv2/ isn't upgraded to https either.
