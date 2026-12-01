# #402 every reply reaches the host — live c0de6137 (v2026.12.01.10, first seen 11:53 AM EST, Dec 1, 2026)

Mostly backend (held reply alerts, migration 037) plus the RSVP nudge wording. Signed out, read-only.

- What's new, 4/4 pass (390, 1194, 1440, 1920): top entry "Every reply reaches you", Dec 1, 2026 · 11:50 AM EST;
  version line "2026.12.01.10 (c0de613)". Screenshots: whatsnew402/.
- Nudge wording in the live bundle (doItForMe chunk): "You can reply here:" is present; "Quick RSVP nudge" and "Tap here
  to let us know" are gone. The subject line is now "Can you make it to …?".
- Small note: an entry's shown time moves by about 3 minutes once the next release lands. The .9 entry read 10:34 AM EST
  on .9 and reads 10:37 AM EST on .10; the .7/.8 entry did the same earlier (8:18, then 8:21).
- Not verifiable signed out: the host alert for a "No" reply, held replies arriving in one note after the hour, and the
  nudge landing in Primary or Updates rather than Promotions. These are the alias-run findings 2 and 3; checking them
  needs a signed-in real-delivery run, which needs the owner's approval.

## Parent's ask (12:53 PM EST)
1. What's new: 4/4 pass (above).
2. Nudge words: 8 checks (default shell and ?shell=new&parts=new, at 390/1194/1440/1920). Signed out, the nudge opens
   "Nudge the 2 who haven't replied · Sending uses your account, so replies come back to this plan. · Sign in", so the
   draft itself isn't shown (nudge402/*.jpg). No errors, no writes attempted, no sideways scroll. The new wording is
   confirmed in the live doItForMe chunk instead. The draft needs a signed-in run to see in place.
3. Reply-alert setting: signed-in only. The per-event "Turn off/Turn on" line in Guests renders only with a session,
   and You & settings' "Notifications on this device" row returns nothing when signed out (loadPushRow: signed-out).
   Not reachable without signing in.
