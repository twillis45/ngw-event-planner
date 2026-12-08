// THE HOST SHELL'S TEXT INKS, IN ONE PLACE (copy contrast, 12/5/2026).
// theme.js sets every color from these and re-exports them. They live in a
// file with no imports so the root jest suite (lightModeClearsAA) and vitest
// (copyTokensClearSeven) read the SHIPPED values, not copies of them.
//
// LIGHT IS WARM LINEN (owner, 11/22/2026: "Let's go with B with the C touches"):
//   - two surfaces, not four: page = band #F1EEE8, warm-white panels #FFFEFB
//     with a real edge (#D9D1C4) and an umber lift;
//   - one secondary steel (--ink-soft = --steel-soft: they were ΔE 5.6 apart,
//     one visible color under two names), a real luminance step from the meta
//     gray (lightModeClearsAA: >= 1.10);
//   - COPY READS AT 7:1 (owner, 12/5/2026, option B from the renders: "Steel
//     is still the accent. But need more copy contrast for readability."):
//     muted #5A534A -> #4C463E (page 6.54 -> 8.05, panel 7.51 -> 9.24), and
//     the one secondary steel one step deeper in the same hue so the two gray
//     tiers stay apart (>= 1.10): #34495A -> #2F4251 (page 8.98, panel 10.31).
//     --steel and --cta-grad do not move (copyTokensClearSeven);
//   - attention is umber on a HONEY chip, #5A3606 on #F2D894 (7.65:1). With
//     the deeper meta gray (12/5/2026) that umber sat 1.15 from it in
//     lightness, under statusInkClearsItsTint's 1.3 ("status, not meta"), so
//     it is one step deeper in the same hue: #482B05 (1.39 from the meta gray,
//     9.26:1 on the honey);
//   - risk is a solid brick fill, #9B2A22 under white (7.64:1);
//   - steel stays the accent (ruling 25), --cta-grad untouched (ruling 29).
//   - STATUS IN SOLID CHIPS (owner, 12/5/2026, option B): ok, warn, the link
//     steel, danger and progress read at 7:1 on the page, a panel and their
//     own chip, and the chips are solid fills, not alpha washes. Hues match
//     dark: green 147, amber 30, steel 208. ok #24603D -> #0A562C (7.09 on its
//     chip #CEEEDC); the link steel (--steel-soft) splits from --ink-soft as
//     #124B7D (7.01 on #D6E5F0); danger #9B2A22 -> #961A11 and progress
//     #5E4E78 -> #5C3895 (7.4 on their chips). B's render warn #683705 sat
//     1.05 from the meta gray in lightness, under the 1.3 gate below, so it is
//     the same hue deepened to the first value clearing it: #532B04 (1.31;
//     8.77 on the honey chip, which is now #FBD593).
// Status inks are gated by test/statusInkClearsItsTint.test.mjs and
// e2e/statusReadsInSolidChips.spec.mjs.
export const LINEN = {
  page: '#F1EEE8', field: '#ECE8E0', panel: '#FFFEFB', line: '#D9D1C4',
  ink: '#1B1814', steelInk: '#2F4251', muted: '#4C463E', link: '#124B7D',
  // AMBER FOR LATE (owner, 12/8/2026, option A): the calendar's late marks. warnMark is a
  // GRAPHIC (ring, clock): 3.44 on the page, 3.95 on a panel, 3.10 on a picked day.
  // warnChip is the amber fill; warnChipInk is the near-black brown on it (6.76).
  warnMark: '#B86E00', warnChip: '#F0B03A', warnChipInk: '#482B05',
  ok: '#0A562C', warn: '#532B04', honey: '#FBD593', brick: '#961A11', progress: '#5C3895',
  // The solid chips each status word sits on.
  okChip: '#CEEEDC', linkChip: '#D6E5F0', brickChip: '#F7ECE8', progressChip: '#F2EEF3',
  // Marks, not text: the one bar green (3.19 on the page), the you-are-here
  // steel (3.19), a cool track for what is still to come (3.17), and the
  // recessive open segment. B's render open #CDD2D6 read 1.24 under the
  // light glow's top stop, under statusInkClearsItsTint's 1.3; #C5CBD0 is 1.33.
  barGreen: '#0C994C', now: '#3A8BC6', track: '#758897', segOpen: '#C5CBD0',
  // THE TOAST'S OWN GREEN (owner, PR #504: "slightly too dark"): the
  // lightest hue-147 green, at --ok's saturation, where the panel white on it,
  // and so the Undo's green label on its white chip, still reads 7:1:
  // #0A562C (8.75) -> #0C6635 (7.02).
  toastBg: '#0C6635',
};

// DARK'S STATUS INKS IN SOLID CHIPS (owner, 12/5/2026, option B): the same
// hues as light. ok #6CDA9E (7.20 on its chip), warn #F4BB71 on #3F3427
// (7.04), the link steel #9DC4E7, the you-are-here steel #79B0D8 and the
// track #636D74. The bar green stays #4FD08A.
export const DARK_STATUS_B = {
  ok: '#6CDA9E', okChip: '#253831', warn: '#F4BB71', warnChip: '#3F3427',
  link: '#9DC4E7', now: '#79B0D8', track: '#636D74', barGreen: '#4FD08A',
  // The toast (PR #504): the dark ink on the ok mint, 9.83. In dark a lighter
  // green only raises that, so the toast keeps the ok mint.
  toastBg: '#6CDA9E', toastInk: '#0d2018',
  // The shopping list's letter badges keep the steel they had before the
  // link split (PR #504): #b1c2cb on the steel wash, not the link blue.
  badgeInk: '#b1c2cb',
};

// DARK'S GRAY COPY INKS (the host shell only; the shared palette's
// textSecondary / textMuted stay for the CRA shell).
//   inkSoft      --ink-soft, the secondary body tier
//   muted        --muted, and --faint at α .98 of it
//   carbonMuted  --carbon-muted, the quiet text on The Day's carbon
// Copy reads at 7:1 (owner, 12/5/2026, option B): muted #a0a2a6 -> #bdbfc2
// (panel 6.45 -> 8.94, page 7.14 -> 9.91, 7.08 under the glow's top stop);
// carbon-muted #9a9ca0 -> the same gray (panel 5.99 -> 8.94); ink-soft
// #98b2cc -> #bbccdd (panel 10.04), a real step above muted (1.12).
// B's render value was #b8babd; the e2e found it at 6.81:1 on the Guests
// kit's raised row (--raised-2, the panel 8% toward the ink), so it is one
// step brighter: #bdbfc2 reads 7.15 there.
export const DARK_TEXT = { inkSoft: '#bbccdd', muted: '#bdbfc2', carbonMuted: '#bdbfc2' };
