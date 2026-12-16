// ONE WAY TO MOVE FOCUS WITHOUT MOVING THE PAGE (owner 12/15 and 12/16/2026: "some tiles when pressed scroll to top of the plan tile list").
// A bare el.focus() scrolls every scrollable ancestor to bring el into view. Restoring focus to the tile that opened a sheet, after the list
// was scrolled somewhere else, therefore scrolled the plan tile list back to that old tile. Any focus() that is NOT about showing the
// user a field (a restore, a trap, a courtesy, a roving key) goes through here. test/noBareFocusInTheShell.test.mjs counts the bare ones.
export function focusKeepScroll(el) {
  if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
}
