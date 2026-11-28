# hostv2 Guests kit — accessibility floors, 390 touch (006820cb)

Probe: `livecheck/kit-floors-0068.cjs`. Signed out, seeded E2E_TEST_ plan, all writes aborted.
Checks: controls with no accessible name; tap targets under 44px (inline links in running text excepted);
text under 12px; sideways scroll.

| Page / sheet | Controls | Unnamed | <44px | <12px | Sideways |
|---|---|---|---|---|---|
| Guests list | 22 | 0 | 0 | 0 | 0 |
| One-guest sheet | 20 | 0 | 0 | 0 | 0 |
| More | 6 | 0 | 0 | 0 | 0 |
| Add | 2 | 0 | 0 | 0 | 0 |
| Import | 3 | 0 | 0 | 0 | 0 |
| Nudge | 2 | 0 | 0 | 0 | 0 |
| Invite | 19 | 0 | 0 | 0 | 0 |
| Design | 18 | 0 | 0 | 0 | 0 |
| Updates | 2 | 0 | 0 | 0 | 0 |

Same counts in dark and light. Result: all floors pass. Not covered: colour contrast, focus order, screen-reader labels beyond presence.
