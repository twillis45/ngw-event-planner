// ─── Glyphs: the one home of every mark the shell draws ──────────────────────
//
// Owner, 12/7/2026 (glyph audit, W0): a mark is drawn once, here, and every
// screen renders it. Until now the family lived in two files (the section rail's
// icons, the weather's glyphs) while 22 hand-drawn <svg> in nine files sat
// outside it on a 24 grid with six different strokes, and about 200 lines used a
// text character as a mark (›, ▾, ✓). glyphGate.test.mjs ratchets both toward
// this file: a new <svg> or a new mark character anywhere else fails, and each
// wave of migration lowers its baseline.
//
//   sectionIcons.jsx and weatherGlyphs.jsx are thin re-exports of this module,
//   so the call sites that import them did not move.
//
// THE FAMILY. 16 viewBox, 1.5 stroke, round caps and joins, no fills, drawn in
// currentColor. That one stroke scales with the box, so it is 1.5px at 16, 1.9px
// at 20 and 2.25px at 24 with nothing to maintain: the weight is the viewBox's,
// never a per-glyph number. Geometry over illustration: at 16px a detailed glyph
// turns to mud, so these read as one family because they share a grid.
//
// SIZES (px). 16 on rows and chips, 20 on a list's leading mark and on a
// control, 24 on the tab bar. 12 exists for one job: the dots row of a month
// cell, where the late ring replaces a dot (see CalendarSheet).
//
// TONE. A glyph takes the ink of the line it sits in unless it names a tone, and
// a tone is a TOKEN, never a color: structural --muted, done --ok, attention
// --warn, selected or maybe --steel-soft, declined --danger. Never bare --steel
// (about 2.9:1 on the dark ground). styles.css paints each tone once
// (.gl[data-tone="…"]); glyphTonesClearTheirGrounds.test.mjs pins that table to
// this one and holds every tone to 3:1 on its grounds, in both themes.
//
// A GLYPH IS NEVER THE HIT TARGET. The 44x44 belongs to the button or row that
// holds it (UX_11 rule 9); the glyph is drawn inside and never sized to it.
//
// ACCESSIBLE NAME. A glyph beside words is decoration: aria-hidden and
// focusable=false, and the word names the thing. Only where no word fits does
// it take `label` and become role="img" (a close button's × has the button's
// aria-label instead, so even that glyph stays hidden). Color and shape both
// carry meaning, never color alone.
//
// CARET AND CHEVRON ARE TWO MARKS (UX_11 rule 6). A chevron points right and
// appears only on a row that ROUTES. A caret points down and opens or folds IN
// PLACE; folded, it points down, open, `open` turns it up.
//
// NO EMOJI. Standing rule. Not artwork either: the "Artwork Glyphs" rule governs
// EVENT glyphs (the real PD artwork that identifies an event); these are UI
// affordances for navigation and state, a different job entirely.

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

/** The sizes a glyph is drawn at (see the header). */
export const GLYPH_SIZES = Object.freeze({ dot: 12, row: 16, lead: 20, bar: 24 });

/** tone -> the token styles.css paints it with. The one table; the stylesheet
 *  and the contrast test are both checked against it. */
export const GLYPH_TONES = Object.freeze({
  muted: '--muted',
  ok: '--ok',
  warn: '--warn',
  steel: '--steel-soft',
  danger: '--danger',
});

// The one <svg> every glyph here is drawn in. aria-hidden by default; a `label`
// makes it an image with a name.
function Svg({ size = 16, label, tone, className, children, ...rest }) {
  const name = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' };
  return (
    <svg className={className} viewBox="0 0 16 16" width={size} height={size} {...name} focusable="false" data-tone={tone} {...rest} {...STROKE}>
      {children}
    </svg>
  );
}

// ── Section rail marks (were sectionIcons.jsx) ────────────────────────────────
//
// Host directive 2026-08-07: "for desktop, tablet widescreen, I like the
// blink.global icons for the menu options. good for collapse."
//
// The collapse point is the reason these exist rather than decoration: a rail
// that can drop to icons-only needs a mark per door that survives losing its
// label. That is the shape every leader in the viewport ruling uses.
//
// RULES THIS OBEYS:
//  - NO EMOJI. Standing rule; product copy and chrome carry none. These are
//    inline strokes on `currentColor`, so a row's icon inherits its own state
//    (muted / ink / active) and no icon needs its own palette entry — UX_02's
//    colour budget is spent on state, never on ornament.
//  - Geometry over illustration. 16px box, 1.5 stroke, round caps, no fills.
//    At 16px a detailed glyph turns to mud; these read as one family because
//    they are drawn on the same grid, not because they share a style.
//  - EVERY door in sectionDirectory has one. A rail that collapses to icons
//    cannot have a hole in it, so `icon()` falls back to a neutral dot rather
//    than rendering nothing and leaving an unlabelled, unhittable gap.
//
// Not artwork: the "Artwork Glyphs" rule governs EVENT glyphs (the real PD
// artwork that identifies an event and must be the same image at every size).
// These are UI affordances for navigation, a different job entirely.

// The map pin, drawn once: the `map` mark and "Feeling stuck?".
const PIN = <><path d="M8 14.5s4.5-3.9 4.5-7.5a4.5 4.5 0 0 0-9 0c0 3.6 4.5 7.5 4.5 7.5z" /><circle cx="8" cy="7" r="1.6" /></>;

const SECTION = {
  // Your plan
  guests:    <><circle cx="6" cy="6.5" r="2.5" /><path d="M1.5 14c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" /><path d="M11 4.6a2.4 2.4 0 0 1 0 4.3" /><path d="M12.4 13.9c0-2 .6-3.2-.6-4.2" /></>,
  food:      <><path d="M3 1.5v5.2a1.8 1.8 0 0 0 3.6 0V1.5" /><path d="M4.8 6.7V14.5" /><path d="M12 1.5c-1.4 1-2 2.6-2 4.4 0 1.3.7 2.1 2 2.3v6.3" /></>,
  budget:    <><path d="M8 1.6v12.8" /><path d="M10.9 4H6.6a2.1 2.1 0 0 0 0 4.2h2.8a2.1 2.1 0 0 1 0 4.2H4.8" /></>,
  vendors:   <><rect x="1.8" y="4.8" width="12.4" height="8.6" rx="1.4" /><path d="M5.6 4.8V3.4A1.4 1.4 0 0 1 7 2h2a1.4 1.4 0 0 1 1.4 1.4v1.4" /><path d="M1.8 8.6h12.4" /></>,
  // Helpers (owner 12/19/2026): the same wrench the helping badge draws, at door size.
  helpers:   <path d="M10.4 2a3.4 3.4 0 0 0-3.1 4.6L2.7 11.2a1.5 1.5 0 0 0 2.1 2.1l4.6-4.6A3.4 3.4 0 0 0 14 5.6l-2.1 2.1-1.8-.4-.4-1.8 2.1-2.1A3.4 3.4 0 0 0 10.4 2z" />,
  space:     <><rect x="1.8" y="2.4" width="12.4" height="11.2" rx="1.3" /><path d="M1.8 6.4h12.4" /><path d="M6.2 6.4v7.2" /></>,
  // The three non-section doors folded into the rail (2026-08-21): switching
  // events, search, help. Marks, not the dot fallback — ICON_KINDS pins that.
  events:    <><rect x="2" y="3.2" width="12" height="9.6" rx="1.4" /><path d="M2 6.4h12" /><path d="M5.6 9.4h4.8" /></>,
  search:    <><circle cx="7.2" cy="7.2" r="4.2" /><path d="M10.4 10.4l3.1 3.1" /></>,
  // "Feeling stuck?" opens where you stand, so it wears the pin (the `map` mark), not a second question mark beside Ask (owner 1/2/2027).
  help:      PIN,
  // "Your days" (span-gated door, 2026-08-21): calendar with day ticks —
  // distinct from `space`'s floor-plan grid at 16px.
  days:      <><rect x="1.8" y="3" width="12.4" height="10.6" rx="1.3" /><path d="M1.8 6.2h12.4" /><path d="M4.6 1.6v2.6" /><path d="M11.4 1.6v2.6" /><path d="M4.4 9h2" /><path d="M9.6 9h2" /><path d="M4.4 11.4h2" /></>,
  seating:   <><path d="M3.4 6.6V3.9a1.5 1.5 0 0 1 1.5-1.5h6.2a1.5 1.5 0 0 1 1.5 1.5v2.7" /><path d="M2.2 6.6h11.6v3.9H2.2z" /><path d="M3.6 10.5v3.1" /><path d="M12.4 10.5v3.1" /></>,
  tasks:     <><path d="M2 4.4l1.6 1.6L6.4 3" /><path d="M2 11.1l1.6 1.6 2.8-3" /><path d="M8.6 4.6h5.4" /><path d="M8.6 11.4h5.4" /></>,
  // Four doors that rendered the dot (tall iPad index, owner 11/22/2026):
  // Calendar (a month grid, distinct from `days`' day ticks), Split the costs
  // (a receipt torn down the middle), Share with family (a shared link's three
  // nodes), Co-hosts (two people side by side, equal).
  calendar:  <><rect x="1.8" y="3" width="12.4" height="10.6" rx="1.3" /><path d="M1.8 6.2h12.4" /><path d="M4.6 1.6v2.6" /><path d="M11.4 1.6v2.6" /><path d="M4.8 9h.01M8 9h.01M11.2 9h.01M4.8 11.4h.01M8 11.4h.01" /></>,
  split:     <><path d="M3.2 1.8h9.6v12.4l-1.6-1-1.6 1-1.6-1-1.6 1-1.6-1-1.6 1z" /><path d="M8 4.2v6.6" /></>,
  external:  <><path d="M6.4 3H3.8a1.3 1.3 0 0 0-1.3 1.3v7.9a1.3 1.3 0 0 0 1.3 1.3h7.9a1.3 1.3 0 0 0 1.3-1.3V9.6" /><path d="M9 2.5h4.5V7" /><path d="M13.5 2.5L7.6 8.4" /></>,
  family:    <><circle cx="4" cy="8" r="1.8" /><circle cx="12" cy="3.8" r="1.8" /><circle cx="12" cy="12.2" r="1.8" /><path d="M5.6 7.1l4.8-2.4" /><path d="M5.6 8.9l4.8 2.4" /></>,
  cohosts:   <><circle cx="5" cy="5.4" r="2.2" /><circle cx="11" cy="5.4" r="2.2" /><path d="M1.4 13.6c0-2.2 1.6-3.6 3.6-3.6s3.6 1.4 3.6 3.6" /><path d="M7.4 13.6c0-2.2 1.6-3.6 3.6-3.6s3.6 1.4 3.6 3.6" /></>,
  // The tall iPad bar's "All sections" (11/22/2026): the index, as a grid.
  sections:  <><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" /></>,
  decisions: <><path d="M8 1.8v3.1" /><circle cx="8" cy="6.6" r="1.7" /><path d="M6.5 7.9L3.2 13.9" /><path d="M9.5 7.9l3.3 6" /></>,

  // Keep it on track
  // Messages (11/20/2026): an envelope.
  messages:  <><rect x="1.8" y="3.4" width="12.4" height="9.2" rx="1.4" /><path d="M2.2 4.4L8 8.8l5.8-4.4" /></>,
  risks:     <><path d="M8 2.2l6 10.4H2z" /><path d="M8 6.4v3" /><path d="M8 11.4h.01" /></>,
  rain:      <><path d="M4.6 9.4a3.1 3.1 0 0 1 .4-6.1 4 4 0 0 1 7.5 1.3 2.6 2.6 0 0 1-.6 4.8" /><path d="M5.6 11.6l-.8 2.2" /><path d="M8.3 11.6l-.8 2.2" /><path d="M11 11.6l-.8 2.2" /></>,
  lodging:   <><path d="M1.9 13.6V7.2L8 2.4l6.1 4.8v6.4" /><path d="M6.1 13.6V9.4h3.8v4.2" /></>,
  air:       <><path d="M1.8 8.6l12.4-4.2-2.1 4.2 2.1 4.2z" /><path d="M5.2 9.6l1.1 3.1" /></>,
  ground:    <><rect x="1.8" y="5.6" width="12.4" height="5.4" rx="1.5" /><path d="M4.6 11v1.7" /><path d="M11.4 11v1.7" /><path d="M1.8 8.2h12.4" /></>,
  crabs:     <><circle cx="8" cy="8.4" r="3.1" /><path d="M4.9 6.6L2.2 4.8" /><path d="M11.1 6.6l2.7-1.8" /><path d="M4.9 10.2l-2.7 1.8" /><path d="M11.1 10.2l2.7 1.8" /></>,
  costshare: <><circle cx="4.9" cy="5.2" r="2.4" /><circle cx="11.1" cy="10.8" r="2.4" /><path d="M13.4 3.2L2.6 12.8" /></>,

  // More
  meaning:   <><path d="M8 13.4S2.2 10 2.2 5.9A3.1 3.1 0 0 1 8 4.3a3.1 3.1 0 0 1 5.8 1.6c0 4.1-5.8 7.5-5.8 7.5z" /></>,
  ask:       <><circle cx="8" cy="8" r="6.1" /><path d="M6.2 6.3a1.85 1.85 0 0 1 3.6.6c0 1.2-1.8 1.5-1.8 2.7" /><path d="M8 11.7h.01" /></>,
  pass:      <><rect x="1.8" y="3.6" width="12.4" height="8.8" rx="1.4" /><path d="M1.8 6.8h12.4" /><path d="M4.4 9.9h2.4" /></>,
  settings:  <><circle cx="8" cy="8" r="2.2" /><path d="M8 1.9v1.6M8 12.5v1.6M14.1 8h-1.6M3.5 8H1.9M12.3 3.7l-1.1 1.1M4.8 11.2l-1.1 1.1M12.3 12.3l-1.1-1.1M4.8 4.8L3.7 3.7" /></>,
};



// The marks of state, route and control (glyph audit, 12/7/2026). Drawn once so
// a "done" tick, a "needs you" ring and a route's chevron are the same shape on
// every screen. The rings are one family on purpose: the SHAPE inside the ring
// says the state (empty = open, tick = done, a center = needs you, a dash =
// maybe, a cross = no), so a state survives with the color taken away.
const MARKS = {
  // A plane seen from above, nose to the right (the flights route line mirrors it for the leg that flies back).
  plane:     <path d="M14.4 8 9.3 6.5 6.6 2.4H5.1l1.3 4.2-3.1.5-1-1.1H1l.7 2L1 10h1.3l1-1.1 3.1.5-1.3 4.2h1.5l2.7-4.1z" />,
  tick:      <path d="M3.4 8.6l3 3 6.2-6.8" />,
  ring:      <circle cx="8" cy="8" r="6.2" />,
  ringDone:  <><circle cx="8" cy="8" r="6.2" /><path d="M5.1 8.2l2 2 3.8-4.2" /></>,
  ringNow:   <><circle cx="8" cy="8" r="6.2" /><circle cx="8" cy="8" r="2.1" /></>,
  ringMaybe: <><circle cx="8" cy="8" r="6.2" /><path d="M5.4 8h5.2" /></>,
  ringNo:    <><circle cx="8" cy="8" r="6.2" /><path d="M5.9 5.9l4.2 4.2M10.1 5.9l-4.2 4.2" /></>,
  clock:     <><circle cx="8" cy="8" r="6.2" /><path d="M8 4.6V8l2.4 1.6" /></>,
  // Routes: a row that goes somewhere. Folds in place use `caret`.
  chevron:   <path d="M6 3.4L10.6 8 6 12.6" />,
  // Opens or folds in place. Points down; `open` turns it up.
  caret:     <path d="M3.6 6l4.4 4.4L12.4 6" />,
  close:     <path d="M4 4l8 8M12 4l-8 8" />,
  plus:      <path d="M8 3.2v9.6M3.2 8h9.6" />,
  // The Return key, on the calm entry's "opens it" hint.
  enter:     <path d="M12.6 3.4v4.2a1.4 1.4 0 0 1-1.4 1.4H3.6M6 6.4L3.2 9 6 11.6" />,
  pencil:    <path d="M10.6 2.6l2.8 2.8-7.8 7.8-3.5.7.7-3.5z" />,
  more:      <path d="M3.5 8h.01M8 8h.01M12.5 8h.01" />,
  // The Day on a big screen (canvas TD5-D): the key that stands the day up as a board (its Return hint is the shell's `enter`).
  board:     <><rect x="1.8" y="2.4" width="12.4" height="8.6" rx="1.3" /><path d="M8 11v2.6M5 13.6h6" /></>,
  // The honoree's mark (the two-pane screens: the floor plan); the add mark is `plus`, above.
  star:      <path d="M8 1.9l1.9 3.9 4.2.6-3.1 3 .8 4.2L8 11.5l-3.8 2.1.8-4.2-3.1-3 4.2-.6z" />,
  // The rail's "Icons only" toggle: a panel with its side column. It was drawn
  // inline in HostShellV2 on this same grid; here so it is one of the family.
  railToggle: <><rect x="1.8" y="2.6" width="12.4" height="10.8" rx="1.4" /><path d="M6.2 2.6v10.8" /></>,
  // Ways to reach a person or a place (contact glyphs, owner-approved 12/8/2026).
  // They open the phone's own app and nothing more: call (a handset), text (a
  // speech bubble), email (an envelope), web (a globe), map (a pin). Shown only
  // through ContactLink, beside the word that names the act.
  call:      <path d="M3.2 2h2.4l1 3-1.5 1a8 8 0 0 0 3.9 3.9l1-1.5 3 1v2.4a1.3 1.3 0 0 1-1.4 1.3A10.8 10.8 0 0 1 2 3.4 1.3 1.3 0 0 1 3.2 2z" />,
  text:      <path d="M3.5 2.5h9a1.5 1.5 0 0 1 1.5 1.5v5.5a1.5 1.5 0 0 1-1.5 1.5H7l-3.5 3v-3a1.5 1.5 0 0 1-1.5-1.5V4a1.5 1.5 0 0 1 1.5-1.5z" />,
  email:     <><rect x="2" y="3.5" width="12" height="9" rx="1.5" /><path d="m2.6 5 5.4 4 5.4-4" /></>,
  web:       <><circle cx="8" cy="8" r="6" /><path d="M2 8h12" /><path d="M8 2c1.8 1.7 2.7 3.7 2.7 6S9.8 12.3 8 14c-1.8-1.7-2.7-3.7-2.7-6S6.2 3.7 8 2z" /></>,
  map:       PIN,
  // After (canvas AF2): a gift on a guest's token. The canvas drew it as an emoji, which is not one of the family, so it is a mark here.
  // Helping (12/19/2026): a wrench, the mark on a guest who has a job on the plan (Guests: token, row, the Helping key).
  helping:   <path d="M10.4 2a3.4 3.4 0 0 0-3.1 4.6L2.7 11.2a1.5 1.5 0 0 0 2.1 2.1l4.6-4.6A3.4 3.4 0 0 0 14 5.6l-2.1 2.1-1.8-.4-.4-1.8 2.1-2.1A3.4 3.4 0 0 0 10.4 2z" />,
  gift:      <><rect x="2.2" y="6.2" width="11.6" height="7.4" rx="1.2" /><path d="M1.8 6.2h12.4M8 6.2v7.4" /><path d="M8 6.2C6.6 6.2 5.2 5.5 5.2 4.4S6.3 2.9 8 6.2zM8 6.2c1.4 0 2.8-.7 2.8-1.8S9.7 2.9 8 6.2z" /></>,
};

/** The new marks, for the test that every one of them is drawn. */
export const MARK_NAMES = Object.freeze(Object.keys(MARKS));

const ALL = { ...SECTION, ...MARKS };

/** Every name Glyph draws: the section rail's marks and the marks of state. */
export const GLYPH_NAMES = Object.freeze(Object.keys(ALL));

/**
 * <Glyph name="tick" size={16} tone="ok" /> -> one mark of the family.
 *  - `size`: one of GLYPH_SIZES (default 16).
 *  - `tone`: a key of GLYPH_TONES; omitted, the glyph takes the ink it sits in.
 *  - `label`: only where no word fits; the glyph is then an image with a name.
 *  - `open`: a caret turned up (the fold is open).
 *  - `back`: a chevron pointing left (a step back, never a route).
 *  - `className`: added to the base .gl, for the caller's own layout.
 * An unknown name draws the neutral dot, never nothing: a hole in a row is an
 * unlabelled, unhittable gap.
 */
export function Glyph({ name, size = 16, tone, label, open, back, className, ...rest }) {
  return (
    <Svg size={size} label={label} tone={tone} className={'gl' + (className ? ' ' + className : '')} data-glyph={ALL[name] ? name : 'dot'} data-open={open ? 'true' : undefined} data-back={back ? 'true' : undefined} {...rest}>
      {ALL[name] || <circle cx="8" cy="8" r="2.2" />}
    </Svg>
  );
}

/** glyphMask('tick') -> the same mark as a CSS mask image, for a stylesheet that has no element to render it in (one-path marks only). */
export function glyphMask(name) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='${STROKE.fill}' stroke='${STROKE.stroke}' stroke-width='${STROKE.strokeWidth}' stroke-linecap='${STROKE.strokeLinecap}' stroke-linejoin='${STROKE.strokeLinejoin}'><path d='${MARKS[name].props.d}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** icon(kind) -> an <svg> for a section door. Never returns null: a collapsed,
 *  icons-only rail with a missing mark would be an unlabelled dead target. */
export function sectionIcon(kind) {
  const d = SECTION[kind === 'venue' ? 'lodging' : kind];
  return (
    <Svg className="srail-i">
      {d || <circle cx="8" cy="8" r="2.2" />}
    </Svg>
  );
}

/** Exported for the test that proves every door has a real mark, not the dot. */
export const ICON_KINDS = Object.freeze([...Object.keys(SECTION), 'venue']);

// ── Weather glyphs (were weatherGlyphs.jsx) ───────────────────────────────────
// Owner, 11/18/2026: "Need beautiful glyphs for weather made for the studio
// matte".
//
// One family with the section rail (the section marks above): a 16px grid, 1.5
// stroke, round caps and joins, no fills, drawn in currentColor so a glyph
// takes the ink of the line it sits in (muted in a forecast line, the pill's
// own tone in the weather pill) — UX_01: an icon is muted or it is semantic,
// never ornament. No emoji (standing rule).
//
// ONE CLOUD. Fog, drizzle, rain, storm, snow and sleet draw the same cloud,
// lifted to make room for what falls from it, so the set reads as one sky
// rather than ten clip-arts. Cloudy and partly draw the same lobes larger and
// lower, because alone in the box (or tucked behind the sun) they carry the
// whole mark.

// The cloud: flat base, a small left lobe, a tall crown, a right shoulder —
// lifted to the top of the box so what falls from it has room below.
const CLOUD_UP = 'M4.6 9.6h6.9a2.75 2.75 0 0 0 .35-5.48 4.05 4.05 0 0 0-7.82-.78A3.15 3.15 0 0 0 4.6 9.6z';

const G = {
  clear: (
    <>
      <circle className="wx-sun" cx="8" cy="8" r="2.9" />
      <path className="wx-sun" d="M8 1.4v1.3M8 13.3v1.3M1.4 8h1.3M13.3 8h1.3M3.33 3.33l.92.92M11.75 11.75l.92.92M3.33 12.67l.92-.92M11.75 4.25l.92-.92" />
    </>
  ),
  // The sun stands behind the cloud: its disc is an arc that stops where the
  // cloud begins, so no line crosses another (no fills means no hiding).
  partly: (
    <>
      <path className="wx-sun" d="M8.35 5.1A2.35 2.35 0 1 0 4.05 6.9" />
      <path className="wx-sun" d="M6 1.3v1M1.3 6h1M2.65 2.65l.7.7M9.35 2.65l-.7.7" />
      <path d="M6.3 13.8h5.5a2.35 2.35 0 0 0 .3-4.68 3.45 3.45 0 0 0-6.65-.66A2.69 2.69 0 0 0 6.3 13.8z" />
    </>
  ),
  // The standalone cloud is drawn larger: alone in its box it must hold the
  // same visual weight as the sun beside it.
  cloudy: <path className="wx-drift" d="M4.3 13.1h7.6a3.05 3.05 0 0 0 .4-6.07 4.45 4.45 0 0 0-8.6-.86A3.47 3.47 0 0 0 4.3 13.1z" />,
  // Fog: the cloud, with mist lying under it (three bare lines read as a
  // text-align control, not weather).
  fog: (
    <>
      <path d={CLOUD_UP} />
      <path className="wx-drift" d="M2.6 12.2h10.8M4.6 14.6h6.8" />
    </>
  ),
  drizzle: (
    <>
      <path d={CLOUD_UP} />
      <path className="wx-fall" d="M5.4 12.2v.9" />
      <path className="wx-fall wx-d2" d="M8 13.2v.9" />
      <path className="wx-fall wx-d3" d="M10.6 12.2v.9" />
    </>
  ),
  rain: (
    <>
      <path d={CLOUD_UP} />
      <path className="wx-fall" d="M5.6 11.6l-.9 2.6" />
      <path className="wx-fall wx-d2" d="M8.4 11.6l-.9 2.6" />
      <path className="wx-fall wx-d3" d="M11.2 11.6l-.9 2.6" />
    </>
  ),
  storm: (
    <>
      <path d={CLOUD_UP} />
      <path className="wx-sun" d="M8.7 10.6l-1.9 2.5h2.4l-1.9 2.5" />
    </>
  ),
  snow: (
    <>
      <path d={CLOUD_UP} />
      <path className="wx-fall" d="M5.3 12h.01M6.65 14.4h.01" />
      <path className="wx-fall wx-d2" d="M8 12h.01M9.35 14.4h.01" />
      <path className="wx-fall wx-d3" d="M10.7 12h.01" />
    </>
  ),
  sleet: (
    <>
      <path d={CLOUD_UP} />
      <path className="wx-fall" d="M5.6 11.6l-.7 2" />
      <path className="wx-fall wx-d2" d="M7.9 12.6h.01M10.1 11.6l-.7 2" />
      <path className="wx-fall wx-d3" d="M12.1 12.6h.01" />
    </>
  ),
  wind: (
    <>
      <path className="wx-drift" d="M1.8 6.2h8.1a2 2 0 1 0-2-2" />
      <path className="wx-drift" d="M1.8 9.4h10.6a1.9 1.9 0 1 1-1.9 1.9" />
      <path className="wx-drift" d="M1.8 12.4h4.4" />
    </>
  ),
};

export const WEATHER_GLYPH_KINDS = Object.keys(G);

/** weatherGlyph(kind, size) -> an inline <svg>, aria-hidden: the words beside
 *  it carry the meaning. An unknown kind draws the plain cloud. */
//
// MOTION (owner 12/28/2026: "loop 5 to 10 times then stop"): every kind moves, one rule in neu.css keyed on the part
// (wx-fall, wx-sun, wx-drift). `still` is for calendar list rows, which stay still.
//
// COLOR (owner, 11/18/2026: "Ok for some color"). Two tones from the existing
// vocabulary — no new hue: the cloud, mist and wind keep the line's own ink;
// what the sky is DOING takes color — the sun and the lightning amber
// (--wx-sun), rain, drizzle, snow and sleet steel (--wx-fall). Both are set in
// theme.js per mode: the palette's amber and steel hues, saturated for a
// graphic's 3:1 floor rather than darkened for text (plain --steel runs about
// 2.9:1 on the dark ground). Identification like the event-type dot, not a
// status signal, so it does not count against UX_02's 3-color budget. `mono`
// keeps one tone where the glyph sits inside a status surface (the weather
// pill speaks in its alert tone alone).
export function weatherGlyph(kind, { size = 16, className = 'wx-g', mono = false, still = false } = {}) {
  return (
    <Svg size={size} className={className + (mono ? '' : ' wx-color') + (still ? ' wx-still' : '')} data-wx-glyph={G[kind] ? kind : 'cloudy'}>
      {G[kind] || G.cloudy}
    </Svg>
  );
}
