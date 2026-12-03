# Full set on 25a93656 (v2026.12.03.4) vs 9dc8c257 (.2) — covers #454 and #455

Run finished 9:35 AM EST, 51 steps, all exit 0, ALLDONE. Live stamps: hostv2 12:21:19Z, hostv4 12:21:36Z.
50 compared logs: 37 the same, 13 differ. Read-only, signed out, fake E2E_TEST_ data, every non-GET aborted.

## Regressions / needs a decision (1)

**R1. A link-shared plan keeps "Your invite" as the current step (probable #454 F-10 bug).**
- Seed (`replies-3d03.cjs`, linkNone/linkOneYes/linkTwo): `invitesSentAt` set (link shared), no per-guest `invitedAt`, guests have email/phone, Ada answered Yes.
- Before (.2): path "✓ Your invite · Link shared", Replies current.
- Now: "Your invite · Link shared" is the **current** step (dot, bold), Replies is not, and the main button is **"Open your invite"** — on a plan where 1 of 3 already said yes. 390 and 1194, both themes. Screenshot: `replies/390x844-dark-linkOneYes.jpg`.
- Cause (read from source): `guestPath.js` invite `now: !s.sent || s.lateCount > 0`; `lateCount` = `inviteRecipients(guests, guestToldMap)` email+text. `inviteRecipients` skips only `rsvp === 'No'` and guests with a delivery record, so after a link share every reachable guest — including one who already said Yes — counts as "added since". That contradicts `hadIt`/`outByLink` in the same file ("the whole list had it").
- The replies script still passes (it checks "Replies N of 3"), so this shows only in the diff.
- `_gs.log` (primary "Nudge the 2 who haven't replied" → "Open your invite") may be the same rule; that seed has a stamp plus some guests without `invitedAt`, so it may be intended there.

## Expected changes (#454 / #455)

| Log | Change | Why expected |
|---|---|---|
| `_wn` | .4, first "A changed plan tells you what's different" (7:21 AM EST), 72 entries (was 66) | #454 + #455 entries. Standing header BAD flag unchanged. |
| `_send401` | 8 of 60 BAD, all `msgs` under `&parts=new` | #454 "Messages folds into Updates and questions" (90fa1936): Messages now opens the kit page, not a sheet. Screens checked at 390 and 1194: "Everything that went out", Everyone on, the sign-in note shown, no "Nothing yet", no 0. Script expectation. |
| `_v2kit` | invite-design / back-in-page / back-browser FAIL at all 6 sizes; path-to-invite FAIL at 390, 390-light, 834 | Script clicks "Review your invite", removed by #454 invite-one-path. path-to-invite loops looking for it and ends up inside the invite page (screenshot). Same on 8eb2680c. Path rows themselves are correct in `_signedout`. Script expectation. |
| `_e2e`, `_e2e4` | after-invite: no "Review your invite"/send sheet signed out → simulated send; nudge now "Nudge the 2 you can reach"; reach rows gone | #454 invite one path + new nudge wording; reach rows drop because the simulated send gives every guest an email. |
| `_batch` | invite step reads `invite:done` where it read `invite`/`invite:now` | #454 one invitesOut reader. |
| `_floors` | Updates controls 2 → 4 | The new Guests / Everyone toggle (#454 F-06). 0 unnamed, 0 small, 0 low contrast. |
| `_l2` | "2 confirmed · 7 replies still out." → "2 coming · 7 haven't replied." | #454 guest counts one way. |
| `_reach` | "Nudge the one who hasn't replied" → "Nudge the one you can reach" | #454 nudge label. |
| `_sc-hostv2` | Share the link signed out: "…Your plan isn't saved to your account yet. Sign in and it saves." → "Sign in to send it. Your plan comes with you." | #454 one-thing-to-do failure copy. |
| `_signedout` | Updates and questions signed out: "…need this plan saved to your account." → "Sign in to post updates and read guests' questions. Your plan comes with you." | Same. |
| `_replies` | ✓ dropped on "Your invite" | See R1. |

## Script follow-ups (livecheck only, not app)
- `send-401.cjs` msgs: read the kit page under `&parts=new`.
- `v2kit-f3b6.cjs`, `guests-e2e.cjs`: "Review your invite" → "Open your invite" / the kit's Send.

## Script updates (2026-12-03, after parent OK)
- `send-401.cjs` msgs: under `&parts=new`, passes on the kit's `[data-went-out]` with Everyone pressed and the `[data-went-note]` note shown (still never "Nothing yet"/"Nothing has gone", never a 0). Old sheet still checked without the flag. Re-run on 25a93656: 12/12 ok (`fix/send401`).
- `v2kit-f3b6.cjs`: "Review your invite" → "(Open|Review) your invite" (the kit's path button). Re-run on 25a93656: every step ok at all 6 sizes (`fix/v2kit`).
