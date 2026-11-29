# Guests end to end, SIGNED IN, real delivery — live 2314e8e1, 8:55–9:10 PM EST Nov 28 (owner: "Make sure signed in workflow is covered too")

Demo account (address never written here); owner requested the sign-in email; session in the scratchpad only, signed
out through the app (POST /auth/v1/logout reached the server), files deleted. Probe: livecheck/guests-e2e-signedin.cjs
(+ guest-reply.cjs). Guard: writes only for the test plan; person-reaching requests only to the two guest test aliases
(checked on every request, and the plan's guest list verified alias-only before the first send).

| Step (390) | What the host did | Result | Path after |
|---|---|---|---|
| Plan | Create ("…for 12, December 19 at 3pm") | saved to the account | questions: +1s, kids, reply-by only |
| Names | "Switch to a list of names", Add names ×2, email per guest in the guest sheet | 2 named, alias emails on the server | Your invite = now |
| Invite | Review your invite → Send to 2 by email | "Emailed 2 guests." 2 requests, one per alias + host reply-to; both arrived (Promotions) | Replies = now, "0 of 2" |
| Reply | Ada, from her email, signed-out browser: Yes | "You're in … See you there, Ada." | "1 coming · Replies 1 of 2" |
| Nudge | "Nudge the one who hasn't replied" → Email the nudge to 1 guest | 1 request, Bo's alias only; arrived | Replies |
| Update | Updates and questions → Post the update | "Posted — it's on every invite"; shows on the guest invite under "Updates from Vida, 9:04 PM" | — |
| Lock | — | not run signed in: with the clock moved past reply-by the app did not settle on the test plan (probe limit); lock is covered signed out (guests-e2e) | — |
| Cleanup | Delete from the picker | server: only "My Friendsgiving", updated_at 2026-11-19 unchanged | — |

## New findings (workflow)
1. **A plan made through Create never asks "track who's coming by name?"** — "for 12" sets headcount ("Names: Count only")
   silently; a fresh plan asks. The path jumps from answers to Your invite with no names step until the host finds
   "Switch to a list of names".
2. **The invite gate says "The event's name: Missing" for a Create-made plan that is named "Thanksgiving Hosting",** and the
   invite page offers no way to fix it ("Set where it is" exists for the address; nothing for the name). The host has
   to leave Guests and find ✎ Rename on the plan header. (I set name and address directly on the test plan to continue.)
3. Seen again: invite email "When: … 3:00 PM" vs note "2:00 PM (dinner at 3:00 PM)"; Promotions tab; "I'm in — bring a
   friend" on a no-plus-ones plan (owner decisions pending in code).
