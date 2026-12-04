# v2026.12.04.10 (3300b0d6: #474 renewal reaches the reader) live check, 12/4/2026 EST

Live on hostv2 and hostv4 at 4:57 PM EST (build 4:55 PM EST); tag v2026.12.04.10 points at 3300b0d6. Read-only, 0 sends.

## Regressions
None.

## #474 checklist (b474.cjs, mocked expired session, held token 401): PASS, 9/9
Run at 390 and 1194, each with renewal answering 503 and with renewal network-fail (aborted).
- **Updates:** "Couldn't load updates — check your connection and reopen this list." shown at once. Questions failed with the same wording, and the went-note showed. No "Loading…" and no "Sign in" at 12 s or 30 s.
- **Send sheet:** "We couldn't reach your account. Check your connection and try again. Nothing can go out until it answers." Try again is shown, there is no Send button, and sends = 0.
- **Renewals asked:** 1 in 30 s on Updates, and 1–2 on Send. The limit is 3; .9 showed 23 and 44.
- 0 console or page errors.

Pre-fix record on .9 (livecheck/6a230e9e/_b474-pre.log): all 8 cases stuck on Loading… / Checking your account….

## What's New at 390 and 1194
"Version 2026.12.04.10 (3300b0d)"; top "When the server is down, the app now says so" (4:55 PM EST); 89 entries. This matches the expected title. The log says BAD only because it was run without WANT_HEAD.

## New-shell flows at 390, 1194 and 1440 vs the .9 baseline
NO CHANGE: 30 of 30 the same, 0 errors, no sideways scroll.
