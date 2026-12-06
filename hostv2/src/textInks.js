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
// Status inks are gated by test/statusInkClearsItsTint.test.mjs.
export const LINEN = {
  page: '#F1EEE8', field: '#ECE8E0', panel: '#FFFEFB', line: '#D9D1C4',
  ink: '#1B1814', steelInk: '#2F4251', muted: '#4C463E',
  ok: '#24603D', warn: '#482B05', honey: '#F2D894', brick: '#9B2A22', progress: '#5E4E78',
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
