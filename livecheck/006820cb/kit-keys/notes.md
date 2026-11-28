# hostv2 Guests kit — keyboard pass, 1440 light (006820cb)

Probe: `livecheck/kit-keys-0068.cjs`. Signed out, seeded E2E_TEST_ plan, writes aborted. Sheets opened by focusing the
opener and pressing Enter; closed by focusing Done and pressing Enter.

## Passes
- Visible focus ring on all 30 Tab stops inside the kit page.
- A guest row opens from the keyboard: Enter on Bo Reed fills the side panel (`[data-detail]`) at 1440.
  (Retracted an interim claim that it did not: my check looked only for a sheet.)

## Finding — kit sheets don't manage focus (WCAG 2.4.3 focus order, 2.1.2-adjacent)
| Sheet | Focus moves into sheet on open | Tab presses (of 12) landing behind the sheet | Focus after closing |
|---|---|---|---|
| More (⋯) | no — stays on ⋯ | 9 | page body (not the ⋯ button) |
| Add names (＋) | no — stays on ＋ | 10 | page body (not the ＋ button) |

Source (origin/main): every `.gk-sheet` is `role="dialog"` with an aria-label but no `aria-modal`, no initial focus,
no Tab containment and no focus return — `src/guestsKit/GuestsPage.jsx:168, 423, 689, 699`,
`ImportSheet.jsx:34`, `LockSheet.jsx:17`. Same pattern, so Import / Lock / one-guest (narrow) / Your answers likely
share it; only More and Add were measured here.

Related: opening the kit from the rail leaves focus on the rail button "Guests & invite", outside the kit, while the kit
root `.gk` is `role=dialog aria-modal=true`. Escape closing the whole kit is already reported (sheets-esc-0068).

Not measured: Nudge sheet (opener not on the 1440 list view in this seed), screen-reader announcements.
