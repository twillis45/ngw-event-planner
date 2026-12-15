# Enter and "/" dead in WebKit after a tap

Date: 12/15/2026. Builder record, branch `neu-safari-enter`, from `origin/neu-preview` `58e3a189d`. Local build only; no real Safari.

## The bug

On the Next step screen (`?elegant=1&neu=1`) with the plan asking "How much do you want to spend?", click an answer and press Enter. Chromium saves it (400); WebKit saved nothing. The first WebKit pass flagged `theDesktopNextStep.spec.mjs:208`.

## Cause (measured, not the hypothesis)

The hypothesis was a typed budget input holding focus. It is not: on that screen there is no budget input (the options are `<button role="radio">`; the typing field exists only inside the "A different amount" dial). A keydown probe in WebKit logged, before and after the click:

- `document.activeElement` = `<input type="checkbox" switch tabindex="-1">`, and the Enter keydown `target` was the same input, `defaultPrevented: false`.
- In Chromium: `activeElement` = the clicked radio button, and the key handler ran (`defaultPrevented: true`).

That input is the haptic tap's hidden switch in `src/neuPress.js` (`iosTap`). Any browser without `navigator.vibrate` (all of Safari, macOS and iOS) clicks it on every key press, and WebKit leaves keyboard focus on it. Every window-level key handler that asks "is a field focused?" then answers yes:

- `NeuDnKeys` (`NeuDeskNext.jsx`): `t.closest('input, ...')` returns early, so Enter does nothing.
- The shell shortcuts (`HostShellV2.jsx` ~7720, `typing(document.activeElement)`): "/" and the arrow keys stop. Reproduced in WebKit: after a click, "/" does not open search (red test below).
- The sheet Escape (`HostShellV2.jsx` ~7938, `isField(e.target) || isField(document.activeElement)`): same reading; not separately reproduced, but fixed by the same root change.

So this was larger than the one Enter: after the first tap in Safari, "/" and Enter were dead until focus moved.

## Fix (two small edits)

1. `neuPress.js`: after `sw.click()`, if focus is on the switch, blur it. Focus ends nowhere, which is where a tapped button leaves it in Safari. This fixes every handler at once.
2. `NeuDeskNext.jsx`: the Enter handler ignores a focused `[data-neu-press-tap]` node (not a field, not a control). This is the rule asked for: Enter acts on the picked answer unless focus is in a field she is typing in or on another real button.

Typed vs picked: **typed wins.** With 400 picked, "A different amount", typing 850 and pressing Enter plans 850. Enter in the field is the field's own; the picked 400 is never saved. This was already true and is now pinned.

## Other handlers checked

| Handler | Reads | Same Safari problem? |
|---|---|---|
| `NeuDnKeys` Enter/L (`NeuDeskNext.jsx`) | `document.activeElement` | Yes, reproduced; fixed. |
| Shell "/" and arrows (`HostShellV2.jsx` ~7720) | `typing(activeElement)` | Yes, "/" reproduced dead in WebKit; fixed by (1). |
| Sheet Escape (`HostShellV2.jsx` ~7938) | `isField(e.target)`, `isField(activeElement)` | Same cause; not reproduced on its own; fixed by (1). |
| Per-field `onKeyDown` Enter handlers (CityField, CostSplitSheet, DietaryAnswer, BringerPicker, etc.) | the field's own event | No: they are on the field, so they do not depend on where focus is. |
| `NeuDeskPlan.jsx:29`, `FlightsCockpit.jsx:223`, focus traps in sheets | `activeElement` for arrow-key moves and traps | Not checked in WebKit; same root cause would feed them a hidden INPUT. Not changed. |

## Tests (`hostv2/e2e/theDesktopNextStep.spec.mjs`, `--retries=0`)

Red (before the fix, build of `58e3a189d`): desktop green on the existing :208; webkit and webkit-mobile red on :208, "no hidden field left holding the keyboard", "Enter with the hidden switch focused", and (webkit) "/ opens search after a click". "Hidden switch focused" was also red on desktop, because it injects the same node WebKit leaves behind. Green (after): all 24 cases (8 tests x desktop, webkit, webkit-mobile) pass.

New cases: no hidden input holds focus after a click; Enter works with focus on body; Enter works with the hidden switch focused; typed amount wins; "/" and Escape work after a click; on touch the lit key works by tap (webkit-mobile has no hardware keyboard, so the tap path is the contract there; `tap()` when the project has touch).

## Sweep: Next step specs, desktop, mobile, webkit

Specs: theDesktopNextStep, neuOpensAndAnswer, heroAsksSomething, theWrappedNextStep. 62 passed, 4 failed:

- neuOpensAndAnswer GA10: red on mobile (token 43.99999 < 44) and webkit (element not found); green on desktop this run (known red on desktop). Known.
- theDesktopNextStep sidebar "at the foot of the card" (62 vs < 30) at 1440x900 on desktop and webkit; 1180x820 passed in both this run. Desktop is known (was :221, now :299 because of the added tests). The known webkit failure was at 1180, so webkit at 1440 is a difference I did not run a baseline for.
- Known webkit failures theDesktopNextStep 1180, theDepthLookIsAccessible and the rest were not in this four-spec sweep (depth look is a different spec).

## Not verified

- A real Safari (macOS or iOS). All WebKit results are Playwright's WebKit build on arm64 macOS. It reproduced the focus behavior, which is strong evidence, but it is not Safari.
- Whether the iOS haptic still fires: I only release focus after the click; the click is unchanged. No device check.
- The sheet-Escape and arrow-key handlers in WebKit individually.
