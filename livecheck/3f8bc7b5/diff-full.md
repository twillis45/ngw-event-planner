# 3f8bc7b5 (v2026.12.03.5) vs 25a93656 — standard diff

Run 3 Dec 2026, read-only, signed out, hostv2 + hostv4. All 51 steps ran, but the full run hit its 2-hour limit; risks403, sc-hostv4 and send401 then timed out or crashed (page.goto / locator timeouts, browser context lost). Those three and v2kit were rerun alone in `rerun/`; the rerun numbers are the ones below.

## Regressions
None found.

## Expected changes (R1 fix, #456)
| Log | 25a93656 | 3f8bc7b5 |
|---|---|---|
| _replies | invite step without ✓ | "✓ Your invite · Link shared"; Replies current |
| _gs | top primary "Open your invite" | "Nudge the 2 you can reach" (invite done, so Replies leads) |
| _old-hostv4 | — | extra press line "✓ Your invite Sent to 9" |
| _wn | .4, 72 entries | .5, 73 entries; first "A shared invite link counts as sent" (11:08 AM EST) |
| _v2kit | path-to-invite ok at all sizes (with updated script) | path-to-invite / invite-design / back-in-page / back-browser FAIL at 390 (both themes) and 834; ok at 1024, 1194, 1440 |

**v2kit cause:** the seed has one guest with rsvp yes and no send record. After #456 a reply counts as the link being shared, so the invite step shows done ("✓ Your invite · Link shared") and Replies is current (screenshot `rerun/v2kit/390x844-dark/03-path-to-invite.jpg`). At narrow widths no "Open your invite" button exists, so the script's loop clicks the last option and times out. That matches the R1 fix, not a regression. To fix the script: when the invite step is done, open it through the "Your invite" row. This needs parent approval before I change it.

## Script-side only (same on both builds)
- _replies linkNone: shareOk is false because the script still looks for "Sign in and it saves". Since #454 the copy reads "Your reply link isn't ready. Sign in to send it." The same failure shows on 25a93656.

## Reruns (flaky in full run → clean alone)
- _risks403: 37/44 → **PASS 44/44**
- _sc-hostv4: FATAL goto timeout at 390 → clean; sheets/presses match 25a93656
- _send401: crashed at 1440 qr (context lost) → **60/60 ok**

## Same
42 logs identical after norm().
