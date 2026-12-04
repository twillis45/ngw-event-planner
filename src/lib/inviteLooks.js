// ─── THE LOOKS, ONE WAY (owner-approved invite renders, frame r2-1, 12/4/2026) ─
// Design this page's deck, its "See them all" grid and the saved value read
// the looks here, so the order, the card the deck opens on, what each card
// wears and the page dots are decided in one place. PURE.
//   - "Match my event" first, then every palette, the best fits first (the
//     occasion's, then the month's), each once;
//   - her saved arrangement rides on her palette's card; a palette's
//     arrangements are its card's "Colors ⌄" menu (coordinator, 12/4/2026:
//     "don't drop it"), each named from its actual order: which of the
//     palette's paper, ink and accent becomes the paper and the words;
//   - an older plan with no look (or "bright"/"elegant") keeps that look as
//     its own first card, so the deck opens on what guests see today and she
//     can keep it (code fact: a blank inviteStyle is today's cream);
//   - the page dots stop at 7: a window that always holds the current card.
import { INVITE_PALETTES, paletteByKey, parseInviteStyle, inviteStyleLabel, autoInvitePalette, monthPalette,
  invitePaletteFor, invitePalette, TODAY_CREAM, arrangementsFor, formatInviteStyle } from './inviteTone';

export const DOTS_MAX = 7;

/** Every look the deck offers, in order: [{ value, name }]. */
export function inviteLooks(event) {
  const ev = event || {};
  const stored = parseInviteStyle(ev.inviteStyle);
  const own = stored.kind === 'legacy' ? [{ value: stored.value, name: inviteStyleLabel(stored.value) }] : [];
  const fits = [autoInvitePalette(ev), monthPalette(ev.date)].filter((k) => paletteByKey(k));
  const keys = [...fits, ...INVITE_PALETTES.map((p) => p.key)].filter((k, i, all) => all.indexOf(k) === i);
  const valueOf = (k) => (stored.kind === 'palette' && stored.key === k ? String(ev.inviteStyle).trim() : k);
  return [...own, { value: 'auto', name: 'Match my event' }, ...keys.map((k) => ({ value: valueOf(k), name: paletteByKey(k).name }))];
}

/** The card for a saved value: its palette's card, whatever the arrangement; else the first. */
export function lookIndexFor(looks, stored) {
  const st = parseInviteStyle(stored);
  const i = looks.findIndex((l) => {
    const c = parseInviteStyle(l.value);
    if (c.kind !== st.kind) return false;
    return st.kind === 'palette' ? c.key === st.key : st.kind === 'legacy' ? c.value === st.value : true;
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

/** An arrangement's name, read from its order ([paper, words, accent] roles). */
export function arrangementName(order) {
  const [paper, words] = order || [];
  if (paper === 'paper') return words === 'ink' ? 'As designed' : 'Accent words';
  if (paper === 'ink') return words === 'accent' ? 'Ink paper, accent words' : 'Ink paper';
  if (paper === 'accent') return words === 'ink' ? 'Accent paper, ink words' : 'Accent paper';
  return 'As designed';
}

/** A palette look's arrangements that pass the gate: [{ value, name }]; none for other looks. */
export function lookArrangements(value) {
  const st = parseInviteStyle(value);
  if (st.kind !== 'palette') return [];
  return arrangementsFor(st.key).map((a) => ({ value: formatInviteStyle(st.key, a.index), name: arrangementName(a.order) }));
}

/** Two stored values are the same look: one kind, one palette, one arrangement. */
export function sameLook(a, b) {
  const x = parseInviteStyle(a), y = parseInviteStyle(b);
  if (x.kind !== y.kind) return false;
  if (x.kind === 'palette') return x.key === y.key && x.arrangement === y.arrangement;
  return x.kind === 'legacy' ? x.value === y.value : true;
}
