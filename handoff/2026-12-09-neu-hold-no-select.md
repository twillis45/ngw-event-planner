## December 9, 2026: a long press on the hold selects nothing (branch `neu-hold-no-select`)

Owner, Galaxy S25, 8:32 AM: holding "Mark paid in full" turned the whole vendor section blue. Chrome on Android starts a text selection on a long press and spreads it over the text around the button, even when the button itself is unselectable.
- **`HoldToConfirm.jsx`:** a non-passive `touchstart` that cancels the default, so no selection and no callout start. The pointer events still drive the hold. Any selection already started is cleared when the hold begins.
- **`neu.css`:** `.neu-hold-wrap` is unselectable, has no touch callout, and paints no tap highlight.
- **Test:** `aLongPressSelectsNothing.test.mjs`. Not checked on a device yet. The owner's S25 is the check.
