// THE SELECTED TILE'S INK FLOOR, ONCE (owner ruling 12/15/2026 19:24, commit a88635a40): the selected tile's label and icon read
// --neu-c-selected-ink; in light it is an owner-accepted 4.2:1 on the pressed face (not 4.5), in dark 4.5. Every spec and vitest
// that measures it reads this. No imports, on purpose: test/theSelectedTileIsOneBlue.test.mjs imports it under vitest.
export const SELECTED_INK_FLOOR = { light: 4.2, dark: 4.5 };
