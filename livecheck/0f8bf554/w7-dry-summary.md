# W7 dry run on .15 (0f8bf554): baseline before v2026.12.03.1

72 renders (18 screens × light/dark × 390/1440). Signed out, made-up plan, writes aborted.

- **axe serious/critical: 0** on all app screens and on legal privacy/terms/refunds. (legal/security.html is a 404 on .15; it ships with #452.)
- **Contrast under 4.5:1 (pixel check over the invite paper):**
  - RSVP page footer grey rgb(109,109,120): "Planning something of your own?" link, 4.17:1 at 390 and 4.31:1 at 1440. At 1440 also "How your answer is used:" 4.46:1, Privacy/Terms/Refunds links 4.35–4.37:1. Same in both themes, because the guest page follows the invite style, not the host theme.
  - Calls (dark, 390): `.decopt-badge-wrap > span.decopt-why`, 13px, 4.32:1.
- **Overflow:** 0 of 72.
- **Tap targets under 44px at 390:**
  - Food "What's in the estimate" (`button.tap-44`), 118×14.
  - Settings offers opt-in checkbox (`[data-offers-opt-in] > input`), 13×13.
  - Legal: email links 20px tall (inline in text, so exempt under 2.5.8).
  - At 1440 there are more (chips 28px, mini buttons 32px). That's a pointer layout, so they're reported but not gated.
