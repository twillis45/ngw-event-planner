// ─── THE LOOKS, ONE WAY (owner-approved invite renders, frame r2-1, 12/4/2026) ─
// Design this page's deck, its "See them all" grid and the saved value read
// the looks here, so the order, the card the deck opens on, what each card
// wears and the page dots are decided in one place. PURE.
//   - "Match my event" first, then every palette, the best fits first (the
//     occasion's, then the month's), each once;
//   - her saved arrangement rides on her palette's card; a palette's
//     arrangements are its card's "Colors ⌄" menu (coordinator, 12/4/2026:
//     "don't drop it"): a swatch of each arrangement's paper, words and
//     accent, "As designed" for the palette's own, "Option N" for the rest
//     (the palette data names no color by its role, so none is invented);
//   - an older plan with no look (or "bright"/"elegant") keeps that look as
//     its own first card, so the deck opens on what guests see today and she
//     can keep it (code fact: a blank inviteStyle is today's cream);
//   - the page dots stop at 7: a window that always holds the current card;
//   - the papers (round 2b, 12/4/2026: Plum suede, Taupe suede, Ivory paper)
//     come after "Match my event" and the occasion's best fits, foil on; a
//     paper's card has "Foil: On ⌄" (On, Off) where a palette has Colors.
import { NEW_INVITE_COLORS, NEW_INVITE_TEXTURES } from './inviteNewLooks';
import { INVITE_PALETTES, INVITE_PAPERS, INVITE_DEEP, INVITE_STOCKS, paperByKey, formatPaper, paperFoils, PAPER_PRESSES, paletteByKey, parseInviteStyle, inviteStyleLabel, autoInvitePalette, monthPalette,
  invitePaletteFor, invitePalette, TODAY_CREAM, arrangementsFor, formatInviteStyle } from './inviteTone';

export const DOTS_MAX = 7;

/** Every look the deck offers, in order: [{ value, name }]. */
export function inviteLooks(event) {
  const ev = event || {};
  const stored = parseInviteStyle(ev.inviteStyle);
  const own = stored.kind === 'legacy' ? [{ value: stored.value, name: inviteStyleLabel(stored.value) }] : [];
  const fits = [autoInvitePalette(ev), monthPalette(ev.date)].filter((k) => paletteByKey(k));
  const keys = [...fits, ...INVITE_PALETTES.map((p) => p.key)].filter((k, i, all) => all.indexOf(k) === i);
  const nFits = fits.filter((k, i) => fits.indexOf(k) === i).length;
  const valueOf = (k) => (stored.kind === 'palette' && stored.key === k ? String(ev.inviteStyle).trim() : k);
  // Deep and bright (12/12/2026, owner: "the bright colors in the invite list as well"): the 16 grounds, papers like the three
  // above, dealt after them while NEW_INVITE_COLORS is on (lib/inviteNewLooks).
  // The stocks (12/10/2026) are papers with a textured ground: the same value, foil and finish, after the papers.
  const paperOf = (p) => (stored.kind === 'paper' && stored.key === p.key ? formatPaper(p.key, stored.foil, stored.metal, stored.press) : p.key);
  const named = (k) => ({ value: valueOf(k), name: paletteByKey(k).name });
  // A palette on a stock (12/11/2026) is picked in the classic sheet's Stock group, not dealt in the deck; one she
  // already wears rides as her own first card, as an older plan's look does, so the deck opens on what guests see.
  // While the new looks are off (lib/inviteNewLooks) no stock is dealt, so ANY stock she already wears rides first.
  const wornStock = stored.kind === 'paper' && (paperByKey(stored.key) || {})[NEW_INVITE_TEXTURES ? 'palette' : 'stock']
    ? [{ value: paperOf(paperByKey(stored.key)), name: paperByKey(stored.key).name }] : [];
  return [...own, ...wornStock, { value: 'auto', name: 'Match my event' }, ...keys.slice(0, nFits).map(named),
    ...[...INVITE_PAPERS, ...(NEW_INVITE_COLORS ? INVITE_DEEP : []), ...(NEW_INVITE_TEXTURES ? INVITE_STOCKS.filter((p) => !p.palette) : [])].map((p) => ({ value: paperOf(p), name: p.name })), ...keys.slice(nFits).map(named)];
}

/** The card for a saved value: its palette's card, whatever the arrangement; else the first. */
export function lookIndexFor(looks, stored) {
  const st = parseInviteStyle(stored);
  const i = looks.findIndex((l) => {
    const c = parseInviteStyle(l.value);
    if (c.kind !== st.kind) return false;
    return st.kind === 'palette' || st.kind === 'paper' ? c.key === st.key : st.kind === 'legacy' ? c.value === st.value : true;
  });
  return i < 0 ? 0 : i;
}

/** What a card wears: { paper, ink, accent, line }. */
export function lookColors(event, value) {
  const ev = { ...(event || {}), inviteStyle: value };
  const p = invitePaletteFor(ev);
  if (p) return { paper: p.paper, ink: p.ink, accent: p.accent, line: p.line };
  const st = parseInviteStyle(value);
  const stock = st.kind === 'auto' ? autoInvitePalette(ev) : st.value === 'elegant' ? 'dark' : null;
  if (stock === 'dark' || stock === 'muted') {
    const t = invitePalette(stock);
    return { paper: t.bg, ink: t.text, accent: t.sub, line: t.border };
  }
  return { paper: TODAY_CREAM.paper, ink: TODAY_CREAM.ink, accent: TODAY_CREAM.accent, line: TODAY_CREAM.line };
}

/** The indices of the page dots to show: all of them up to 7, else a window of 7 holding `at`. */
export function lookDots(count, at, max = DOTS_MAX) {
  const n = Math.max(0, count | 0);
  if (n <= max) return Array.from({ length: n }, (_, i) => i);
  const start = Math.min(Math.max(0, at - Math.floor(max / 2)), n - max);
  return Array.from({ length: max }, (_, i) => start + i);
}

/** A palette look's arrangements that pass the gate: [{ value, name, swatch }];
 *  none for other looks. The palette data names no color by its role, so a
 *  row is its swatch with "As designed" (the palette's own order) or "Option N". */
export function lookArrangements(value) {
  const st = parseInviteStyle(value);
  if (st.kind !== 'palette') return [];
  return arrangementsFor(st.key).map((a, i) => ({
    value: formatInviteStyle(st.key, a.index),
    name: a.index === 0 ? 'As designed' : 'Option ' + (i + 1),
    swatch: { paper: a.paper, ink: a.ink, accent: a.accent },
  }));
}

/** Two stored values are the same look: one kind, one palette, one arrangement. */
export function sameLook(a, b) {
  const x = parseInviteStyle(a), y = parseInviteStyle(b);
  if (x.kind !== y.kind) return false;
  if (x.kind === 'palette') return x.key === y.key && x.arrangement === y.arrangement;
  if (x.kind === 'paper') return x.key === y.key && x.foil === y.foil && x.metal === y.metal && x.press === y.press;
  return x.kind === 'legacy' ? x.value === y.value : true;
}

/** A paper look's foil: On and Off, as the card's "Foil ⌄" menu; none for other looks. */
export function lookFoils(value) {
  const st = parseInviteStyle(value);
  if (st.kind !== 'paper') return [];
  // Round 3 (2c): the paper's gold under its own name, Silver (Pewter on
  // Ivory), Rose gold, then Off; each keeps the finish she has.
  return [...paperFoils(st.key).map((f) => ({ value: formatPaper(st.key, true, f.metal, st.press), name: f.name })),
    { value: formatPaper(st.key, false, 'gold', st.press), name: 'Off' }];
}

/** A paper card's Finish menu (Flat / Embossed / Debossed), or [] for a palette. */
export function lookFinishes(value) {
  const st = parseInviteStyle(value);
  if (st.kind !== 'paper') return [];
  // A stock: letters with no relief of their own (owner, 12/10/2026), so Embossed is no second finish for
  // plain ink; the unpressed look is "Embossed" with foil (foil letters, no relief) and "Flat" without,
  // and Debossed only where the stock offers it (lib/inviteTone INVITE_STOCKS).
  const stock = paperByKey(st.key);
  if (stock && stock.stock) {
    if (!stock.deboss) return [];
    return [['embossed', st.foil ? 'Embossed' : 'Flat'], ['debossed', 'Debossed']]
      .map(([press, name]) => ({ value: formatPaper(st.key, st.foil, st.metal, press), name }));
  }
  return PAPER_PRESSES.map(([press, name]) => ({ value: formatPaper(st.key, st.foil, st.metal, press), name }));
}
