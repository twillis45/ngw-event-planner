# 2732b601 — signed in, REAL delivery (owner, 11/29 "Yes real delivery"), 7:10–7:25 PM EST Nov 28

Demo account (address never written here). Sign-in: owner requested the email (Turnstile needs a human); code read
from the alias's inbox and verified with the app's own auth call. Session kept only in the scratchpad (mode 600),
signed out through the app (POST /auth/v1/logout reached the server), files deleted.

Test plan: created through Create (cust-mx132…), then 2 guests whose only contact is a guest test alias, no phones —
read back from the server before any send. Guard (livecheck/deliver.cjs): a person-reaching request passes only if it
is about the test plan, every email in it is a guest alias or the host's own, no phone, not an SMS path. Dry run first.

| Step | Request | Result |
|---|---|---|
| Invite, "Send to 2 by email" | 2 POST …/communication/channels/CLIENT/messages (one per guest; host as reply-to) | "Emailed 2 guests." Both arrived, each to its own alias |
| Guest reply (Ada, signed-out browser, link from the email) | POST /api/public/rsvp/<code> | "You're in … See you there, Ada." Stored: Yes, Standard meal |
| Host view after reply | — | "1 coming · 1 no reply · of 2", "Replies 1 of 2" |
| Nudge, "Email the nudge to 1 guest" | 1 POST (Bo only) | Arrived at Bo's alias; Ada (already replied) not nudged |
| Update, "Post the update" | POST …/announcements | "Posted — it's on every invite"; shows on the guest invite under "Updates from Vida, 7:18 PM" |
| Delete test plan (picker) | DELETE events (test plan) | Server: only "My Friendsgiving" left, updated_at 2026-11-19 unchanged |

Blocked throughout: studio_settings, cohosts/claim, telemetry, and one PATCH to a non-test plan during cleanup.

## Findings
1. **Two different times in one invite.** Card and "When:" say 3:00 PM; the host's note says "2:00 PM (dinner at 3:00 PM)".
   Guest page says 3:00 PM. A guest can't tell when to arrive.
2. **Invites and nudges land in Gmail's Promotions tab** (both test inboxes), not Primary.
3. **One reply link for the whole event.** Both guests' emails carry the same ?rsvp= code. The email greets the guest by
   name, but the page asks "Your name — first and last" and won't send without it; the reply is matched by typed name.
4. **"I'm in — bring a friend"** on the guest's confirmation, on a plan set to no plus-ones. Needs a look: plus-one
   offer or a forward/share prompt?
5. **Nudge wording uses the event type, lowercased:** subject "Quick RSVP nudge — our thanksgiving hosting", body "we'd
   love to have you at our thanksgiving hosting". The invite used the plan's name.
6. Minor: with sends blocked (dry run), the invite sheet said "2 didn't go out … try their phone instead, or fix the
   address" — the addresses were fine; the cause was the network.

Retracted during the run: "Thanks for telling us straight" on a fresh guest page is text inside the collapsed answer
panel (hidden until a choice), not another guest's state.

## Where the findings live in the code (origin/main, traced after the run)
- **#1 two times.** The client knows the typed 3:00 PM is the meal: `startTimeMeans: 'serve'` + `arrivalLeadMin`
  (`src/lib/eventWhen.js:48-64`), so the host's note says "2:00 PM (dinner at 3:00 PM)" (`timePhrase`,
  `src/lib/doItForMe.js:71`). The server email's `_when_parts` (`backend/app/invite_email.py:31-39`) prints raw
  `startTime`, and nothing in `backend/app` reads `startTimeMeans`/`arrivalLeadMin` → "When: … 3:00 PM". The guest page
  uses `eventStartLabel` (`hostv2/src/InviteV2.jsx:229`) but showed plain 3:00 PM, consistent with the public payload
  lacking those two fields (payload not traced).
- **#5 nudge wording.** `draftRsvpChase` (`src/lib/doItForMe.js:569-592`) names the event `` `our ${type}` `` with the
  type lowercased; the invite drafts use `subjectThing(event)` (line 171). Same function joins a non-clock time phrase with
  only a space: "on Saturday, December 19 2:00 PM (dinner at 3:00 PM)" (no "at").
- **#4 "I'm in — bring a friend" is a forward-the-link button**, shown to every yes regardless of plus-one policy:
  `shareForward(true)` (`hostv2/src/InviteV2.jsx:805-821`, button at 1574-1577) shares `window.location.href` — the
  event-wide reply link (#3) — as "I'm going to <event> — come too! RSVP here: <link>". On a no-plus-ones, by-name plan
  this invites guests to recruit uninvited people with a link that accepts replies. Product call for the owner: should
  guests be able to forward at all, and only when the host allows +1s / an open list?
  **Owner decision (11/29): "Only when +1s allowed"** — forward button only when the host allows plus-ones or runs an
  open headcount; on a closed named list the guest gets Add to calendar instead. Sent to the build session.
- **Owner decision on #3 (11/29): "Per-guest link"** — each emailed guest's link knows who they are (name prefilled,
  reply lands on their row); the shared event link remains for open/forwarded invites. Sent to the build session.
- **#2 Promotions tab — authentication is NOT the cause.** Delivered invite headers: DKIM pass
  (noguessworksystems.com via Resend, plus amazonses.com), SPF pass (send.noguessworksystems.com), DMARC pass
  (p=QUARANTINE). Sent through Amazon SES. Reply-To is the host's own address (good).
  Likely Promotions signals (hypotheses, not proven): `List-Unsubscribe` + `List-Unsubscribe-Post: One-Click` (bulk-mail
  markers), an image-led HTML card with a large button CTA and background image, and "<Host> via No Guesswork" from a
  shared sending address. Proving which one matters needs A/B sends of variants to the test aliases (needs a code
  switch + a signed-in run). Note Gmail expects one-click unsubscribe from bulk senders, so dropping it needs care.
- **#6 failed-send wording.** `src/guestsKit/SendSheet.jsx:55,88` (and the old sheet, `hostv2/src/InviteToTheList.jsx:133`):
  every failure — a network error (`catch → error: 'request failed'`), not just a bounced address — ends "try their
  phone instead, or fix the address." Suggest: when the error is the request itself, "Couldn't reach the server —
  nothing was sent. Try again." and keep the address hint for real address rejections.
