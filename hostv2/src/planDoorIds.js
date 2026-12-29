// Door ids of the one plan list (planDoors.js) that the browser specs read too. No imports here on purpose: a spec loads it in plain Node.

/** The doors the sidebar itself carries at its foot, so neither its own list nor the grid beside it draws them again (owner 12/26/2026, "Build the
 *  compact grid"; 12/28/2026, remove the second "Stuck?" and "Settings"). */
export const SIDEBAR_DOORS = ['settings', 'help'];
/** The One-Event Pass's door. Beside the sidebar it is a door of the More group; elsewhere the page draws it on its own row. */
export const PASS_DOOR = 'pass';
