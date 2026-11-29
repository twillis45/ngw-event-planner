# Guests end to end (owner, 11/29) — live 2314e8e1 (#340 + #341), signed out, both apps, 390 and 1194

Probe: `livecheck/guests-e2e.cjs` walks guestPath (`src/lib/guestPath.js:17-48`) as a host would on a fresh plan.

| Hand-off | Current step | hostv2 390 / 1194 controls | hostv4 390 / 1194 | Screens |
|---|---|---|---|---|
| 5 questions, one at a time (how many, by name, +1s, kids, reply-by) | — | 4–5 each | same | 1 |
| after questions | Names ("Add names") | 9 / 9 | 12 / 14 | 1 |
| after 3 names | Your invite ("Review your invite") | 9 / 44 | 13 / 50 | 1 |
| after invite (signed out: simulated sent) | Replies | 10 / 47 | 13 / 52 | 1 |
| Ada marked coming | Replies "1 of 3" | 24 / 29 | 27 / 35 | 1 |
| Nudge the 2 who haven't replied | Replies | — | — | 1 |
| day after reply-by (clock Dec 10) | The count ("Lock the count") | 24 / 30 | 27 / 35 | 1 |
| locked ("Set it at 1") | follow-up: kids question | 4 / 4 | 8 / 10 | 1 |

Exactly one current step at every hand-off, both apps, both sizes. The real sends, the guest's reply from the email, the
nudge and the update were exercised with real delivery on 2732b601 (signedin/notes.md).

## Findings
1. **"How many of your 1 are kids?"** — the follow-up after locking at 1 reads wrong. ("How many of the 1 coming are kids?" /
   singular wording.)
2. **Signed out, three steps end at Sign in with no way past:** send (no "I already sent it another way" signed out —
   it exists signed in), nudge, and Updates ("need this plan saved to your account"). Product call: allow "I already sent
   it another way" signed out so the path can continue?
3. Wide layout (1194): the side panel roughly 4–5× the controls at the invite step (44–52 vs 9–13). Still one screen.

## Workflow baseline, other sections (livecheck/2314e8e1/workflow)
Guests kit (hostv2, both sizes): 5 questions one at a time, path of 6, one current, one screen — the reference.
All 9 old hostv2 sections: no question flow, no path (0/0). The "screens" figure is not meaningful for sheets that scroll
inside themselves (to tighten). hostv4 Guests at 390 under-scored because the bottom tab bar trips the walker; the e2e
walk above passes there.

**Owner decision on #2 (11/29): "Yes, allow it"** — "I already sent it another way" also when signed out, so the path
continues; replies come back once she signs in. Sent to the build session.
