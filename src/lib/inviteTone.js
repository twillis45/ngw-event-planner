// ─── Invite tone + palettes (extracted from App.js) ───────────────────────────
// The guest invite speaks the EVENT'S mood, not the host's app theme (board
// verdict): light & warm paper by default (the category norm); formal types
// → dark & elegant (owner ruling 11/19/2026: the hour no longer decides);
// somber (Repast) → quiet/muted. A host
// override (event.inviteStyle = 'bright' | 'elegant' | a palette, below) ALWAYS wins, so the
// engine never silently guesses the soul of the party wrong (Rams' dissent).
// Used only on the guest-facing invite, never the app.
//
// Extracted so BOTH invite surfaces (the production app's RSVPFormView and the
// V2 prototype's InviteV2) read one tone truth. The one App-specific piece —
// the EVT_IDENT quiet-mark check — is injectable via opts.isQuiet(event); the
// built-in default recognises the somber types by name.

import { TITLE_GROUND } from './inviteTitleGround.js';
import { occasionHit } from './inviteOccasions';

const SOMBER_DEFAULT = (event) =>
  /memorial|remembrance|funeral|repast|celebration of life/i
    .test(String((event && event.type) || '') + ' ' + String((event && event.name) || ''));

const FORMAL = /gala|client dinner|award|cocktail|board meeting|conference|product launch|networking|fundraiser|corporate/;

export const inviteTone = (event, opts = {}) => {
  if (event && event.inviteStyle === 'elegant') return 'dark';
  if (event && event.inviteStyle === 'bright') return 'light';
  // A palette (11/24/2026) is light stock unless its arrangement puts a dark
  // color on the paper; "Match my event" may resolve to today's muted or dark.
  const st = parseInviteStyle(event && event.inviteStyle);
  if (st.kind === 'auto') {
    const a = autoInvitePalette(event, opts);
    if (a === 'muted' || a === 'dark') return a;
    const pal = invitePaletteFor(event, opts);
    return pal && pal.dark ? 'dark' : 'light';
  }
  if (st.kind === 'paper') return isDarkHex(PAPER_BY_KEY[st.key].paper) ? 'dark' : 'light';
  if (st.kind === 'palette') { const pal = invitePaletteFor(event, opts); return pal && pal.dark ? 'dark' : 'light'; }
  const isQuiet = opts.isQuiet || SOMBER_DEFAULT;
  if (isQuiet(event)) return 'muted';
  // CREAM BY DEFAULT, DARK ONLY FOR FORMAL (owner ruling, 11/19/2026). The hour
  // used to darken an invite too, so a 7 PM dinner at home went out on the
  // black stationery ("That dark invite sent is gross"). Only a formal TYPE is
  // dark now; a host who wants dark for anything else picks Elegant.
  const t = ((event && event.type) || '').toLowerCase();
  const formal = FORMAL.test(t);
  return formal ? 'dark' : 'light';
};

// ─── THE INVITE'S COLORS (owner-approved palettes, 11/24/2026: "build it") ───
// Eleven palettes (eight from 11/24/2026, three deep ones from 12/2/2026), each a paper, an ink and an accent (with the accent's
// ornament hue and a muted line), stored in the SAME field as the old paper
// choice: event.inviteStyle. One parser reads every value:
//   ''             today's tone engine (cream, dark when formal, muted when
//                  somber) — every event made before the palettes keeps it;
//   'bright'       today's cream;  'elegant' today's dark;
//   'auto'         "Match my event": the resolver below picks (new events);
//   '<key>'        a palette in its own order;
//   '<key>:<n>'    the same palette with its colors rearranged (arrangement n
//                  of arrangementsFor, the ones that pass the contrast gate).
// The page sets seven variables from it (inviteSheetVars): --stock-paper,
// --stock-ink, --stock-sub, --hue, --hue-deep, --stock-line, --on-hue.
// Hex values from the palette study (renders-palettes/pal.js), measured with
// the same WCAG math as below.
export const INVITE_PALETTES = [
  { key: 'cloud-clay', name: 'Cloud & Clay', paper: '#fbfaf7', ink: '#2f2b28', sub: '#625b55', hue: '#c4673f', accent: '#a3482a', onAccent: '#ffffff', line: '#ddd6cc' },
  { key: 'ecru-sky', name: 'Ecru & Sky', paper: '#f4eee1', ink: '#3d2617', sub: '#6a5444', hue: '#7fa9c9', accent: '#2e5d82', onAccent: '#ffffff', line: '#d9cfbd' },
  { key: 'butter-berry', name: 'Butter & Berry', paper: '#fcf3cf', ink: '#3b2417', sub: '#6b5141', hue: '#c42a78', accent: '#a01a5c', onAccent: '#ffffff', line: '#e6d9a6' },
  { key: 'sage-mauve', name: 'Sage & Mauve', paper: '#ebefe6', ink: '#263646', sub: '#505b65', hue: '#a87e93', accent: '#7c4c64', onAccent: '#ffffff', line: '#cdd5c6' },
  { key: 'clay-blush', name: 'Clay & Blush', paper: '#f7e7e1', ink: '#1f1c1b', sub: '#5e5352', hue: '#b8674a', accent: '#8c412c', onAccent: '#ffffff', line: '#e3cbc2' },
  { key: 'midnight-gold', name: 'Midnight & Gold', paper: '#fbf7ec', ink: '#18213d', sub: '#535a6e', hue: '#c5a04c', accent: '#22305e', onAccent: '#fbf7ec', line: '#ddd2b4' },
  { key: 'forest-oxblood', name: 'Forest & Oxblood', paper: '#f7f1e3', ink: '#1f3a2c', sub: '#58604f', hue: '#8b3a3f', accent: '#6e1f26', onAccent: '#ffffff', line: '#dcd2bc' },
  { key: 'dusty-silver', name: 'Dusty Blue & Silver', paper: '#fcfcfd', ink: '#2b3a4c', sub: '#5a6470', hue: '#a7b0bb', accent: '#4a6585', onAccent: '#ffffff', line: '#dde1e6' },
  // THE DEEP ONES (owner, 12/2/2026: "make sure we have rich burgundy, deep purple,
  // deep orange paper too"). Each is a cream paper with its deep color as ink,
  // and that color is also offered as a dark paper (arrangement 2); the accent
  // is a second dark paper where it clears the gate (arrangement 4) — burnt
  // orange is Teal & Burnt Orange's. Measured with the gate below.
  { key: 'burgundy-champagne', name: 'Burgundy & Champagne', paper: '#f8f1e8', ink: '#5a1426', sub: '#6b5058', hue: '#c9a35b', accent: '#7a5a1e', onAccent: '#ffffff', line: '#e2d3c3' },
  { key: 'aubergine-lilac', name: 'Aubergine & Lilac', paper: '#f5f1f8', ink: '#2e1650', sub: '#5d5268', hue: '#b39ddb', accent: '#5b3a91', onAccent: '#ffffff', line: '#dcd3e6' },
  { key: 'teal-orange', name: 'Teal & Burnt Orange', paper: '#fbf4ea', ink: '#123d3f', sub: '#4e5b59', hue: '#e0782c', accent: '#a3420c', onAccent: '#ffffff', line: '#e4d6c4' },
];
const PALETTE_BY_KEY = Object.fromEntries(INVITE_PALETTES.map((p) => [p.key, p]));
export const paletteByKey = (key) => PALETTE_BY_KEY[key] || null;

// ─── THE PAPERS (owner-approved invite renders r2b and the foil spec, round 3,
// 12/4/2026) ──────────────────────────────────────────────────────────────────
// Three cards with a finish and foil. Stored in event.inviteStyle as
// '<key>' (foil on, the default) or '<key>:flat' (foil off). Values verbatim
// from the foil spec (motion/m2.html .st-m, m2-ivory.html .st-ivory):
//   paper, ink (the words), sub (the quieter words), foil (the foil's ONE flat
//   ink: the spec's label gold; the TITLE always wears it, and so does every
//   foil part wherever foil cannot be drawn: foil off, the email's picture,
//   print, forced colors), and the foil gradient for the rules and ornaments.
// THE TITLE IS FOIL, AS PLANNED (the approved "Invite Foil Renders", round 3;
// restored 12/6/2026, owner: "make sure we're adhering to what we had actually
// planned"). 95ed1dff4 (12/4) flattened it to the foil ink, citing the 12/2
// "one ink" rule, over the owner's later explicit pick of Ivory's d3: "the
// title and monogram letter in a brighter gold gated at 3:1 as large text;
// the thin foil keeps option (a)". titleGradient is the title's foil (Ivory
// d3; Plum its own gold), foilBand the plan's light band over the foil
// (moved by --bx), fieldSolid a field under reduced transparency. The flat
// foil ink stays wherever foil cannot be drawn.
// TAUPE (coordinator, 12/4/2026): the spec carries no CSS for it. Paper, words
// and foil ink are sampled from its render; it has no gradient ("don't invent
// one"), so its foil is the flat ink, foil on or off. No quieter-words color
// was sampled, so its sub is its ink.
export const INVITE_PAPERS = [
  { key: 'plum-suede', name: 'Plum suede', finish: 'suede', paper: '#4A2A40', ink: '#F5EEE8', sub: '#D9C9D2', foil: '#E8D3A0',
    foilGradient: 'linear-gradient(115deg,#C8A05A 0%,#E6CC8E 22%,#F4E3AE 40%,#D8B56C 55%,#CBA45E 78%,#EAD39A 100%)',
    foilBand: { layers: 'linear-gradient(112deg, rgba(255,247,222,0) 0 48.9%, rgba(255,247,222,.78) 49.7%, rgba(255,247,222,.78) 50.3%, rgba(255,247,222,0) 51.1% 100%), linear-gradient(112deg, rgba(255,240,205,0) 0 52%, rgba(255,240,205,.28) 55%, rgba(255,240,205,0) 58% 100%), linear-gradient(180deg, rgba(214,170,90,.32), rgba(255,240,200,0) 45%, rgba(190,150,80,.22))',
      size: '300% 100%, 300% 100%, 100% 100%', pos: 'var(--bx) 0, var(--bx) 0, 0 0', blend: 'normal, screen, multiply', grain: 'soft-light' },
    fieldSolid: '#563748' },
  { key: 'taupe-suede', name: 'Taupe suede', finish: 'suede', paper: '#4D423A', ink: '#F6F0E9', sub: '#F6F0E9', foil: '#EBD6A6',
    foilGradient: null },
  { key: 'ivory-paper', name: 'Ivory paper', finish: 'paper', paper: '#F7F1E4', ink: '#241F18', sub: '#5D5A62', foil: '#6E5212',
    foilGradient: 'linear-gradient(115deg,#846310 0%,#9A7413 22%,#9F7714 40%,#916D12 55%,#76590F 78%,#97740C 100%)',
    titleGradient: 'linear-gradient(115deg,#AF890D 0%,#BC930E 22%,#B7900E 40%,#B68E0E 55%,#A4810C 78%,#BC930E 100%)',
    // Special case, from the plan's m2-ivory.html: on light paper a light band
    // would vanish, so Ivory's band is a darker gold line, multiplied, alone.
    foilBand: { layers: 'linear-gradient(112deg, rgba(150,112,44,0) 0 48.9%, rgba(120,88,20,.5) 49.7%, rgba(120,88,20,.5) 50.3%, rgba(150,112,44,0) 51.1% 100%)',
      size: '300% 100%', pos: 'var(--bx) 0', blend: 'normal', grain: 'multiply' },
    fieldSolid: '#FCF9F3' },
].map((p) => ({ ...p, titleGradient: p.titleGradient || p.foilGradient || null }));
const PAPER_BY_KEY = Object.fromEntries(INVITE_PAPERS.map((p) => [p.key, p]));

// ─── EACH PAPER'S FOILS (round 3, 2c: owner-approved renders, "Round 3: Foil
// colors and finish", 12/4/2026). Gold is the paper's own (above, unchanged),
// under its own name. Silver (Pewter on Ivory: "silver bright enough to look
// like silver is about 1.3:1 on this paper") and Rose gold carry the renders'
// inks verbatim, because LABELS FOLLOW THE FOIL (owner, 12/4/2026): the
// labels, link and focus ring (label), the Yes button's fill and words, the
// outlined buttons and the field borders. Their title and rules are the label
// ink, one flat ink (the owner's 12/2 rule). The rules wear a gradient the
// renders describe but do not give as CSS ("the same six stop positions, each
// tint moved to its metal"), derived and gated per the coordinator (12/4/2026):
// each stop is its gold stop's lightness shifted by the metal's measured mean,
// in the metal's hue (Taupe borrows Plum's suede stops; it has no gold
// gradient), and every stop clears its paper's foil gate (3.3 suede, 3.0
// Ivory; lowest 4.09 and 3.97). All nine pairings pass, so every paper offers
// every foil; thePaperFoilsAndFinish.test.js measures each.
const METALS = {
  'plum-suede': {
    gold: 'Gold',
    silver: { name: 'Silver', label: '#D0D5DD', yes: '#EDEFF2', onYes: '#26292E', outline: '#99A5B5', field: '#8B98AB',
      gradient: 'linear-gradient(115deg,#B4BCC4 0%,#E2E5E8 22%,#fcfcfd 40%,#C7CDD3 55%,#B8BFC7 78%,#EBEDF0 100%)' },
    rose: { name: 'Rose gold', label: '#ECCEC7', yes: '#F8ECEA', onYes: '#3D221C', outline: '#D69383', field: '#CF8370',
      gradient: 'linear-gradient(115deg,#D7957C 0%,#EBC8BB 22%,#F5E5DF 40%,#DFAA96 55%,#D99982 78%,#EED2C8 100%)' } },
  'taupe-suede': {
    gold: 'Champagne',
    silver: { name: 'Silver', label: '#D3D8DF', yes: '#EFF1F4', onYes: '#2E3238', outline: '#9EA9B8', field: '#96A2B3',
      gradient: 'linear-gradient(115deg,#B8C0C7 0%,#E6E9EC 22%,#ffffff 40%,#CBD1D6 55%,#BCC3CA 78%,#EFF1F3 100%)' },
    rose: { name: 'Rose gold', label: '#EDD1CA', yes: '#F9EEEC', onYes: '#4A2921', outline: '#D89889', field: '#D59180',
      gradient: 'linear-gradient(115deg,#DB9881 0%,#EDCCC1 22%,#F7E9E4 40%,#E3AE9B 55%,#DD9D86 78%,#F1D6CD 100%)' } },
  'ivory-paper': {
    gold: 'Antique gold',
    silver: { name: 'Pewter', label: '#505761', yes: '#2D3137', onYes: '#F7F7F9', outline: '#778190', field: '#778190',
      gradient: 'linear-gradient(115deg,#636870 0%,#6F747D 22%,#727780 40%,#6A7078 55%,#5C6168 78%,#6A7078 100%)' },
    rose: { name: 'Rose gold', label: '#804739', yes: '#482821', onYes: '#FCF6F5', outline: '#B56D5B', field: '#B56D5B',
      gradient: 'linear-gradient(115deg,#915A58 0%,#A06561 22%,#A26865 40%,#9A605D 55%,#875552 78%,#9A605D 100%)' } },
};
/** The foils a paper offers, in menu order: [{metal, name}]. */
export const paperFoils = (key) => {
  const m = METALS[key];
  return m ? [{ metal: 'gold', name: m.gold }, ...['silver', 'rose', 'copper'].filter((x) => m[x]).map((x) => ({ metal: x, name: m[x].name }))] : [];
};
// Finish (renders B1/B2): Flat / Embossed / Debossed; Embossed is what the
// papers wore before round 3, so it is the default and is not written.
export const PAPER_PRESSES = [['flat', 'Flat', 'unpressed'], ['embossed', 'Embossed', ''], ['debossed', 'Debossed', 'debossed']];
export const paperByKey = (key) => PAPER_BY_KEY[key] || null;
/** A paper, flat: its color, its words, and its foil as one ink. */
export const paperFlat = (key) => { const p = PAPER_BY_KEY[key]; return p ? { paper: p.paper, ink: p.ink, foil: p.foil } : null; };
// A metal a paper or stock does not offer is that paper's own foil (never written, never an error).
const offeredMetal = (key, metal) => (metal === 'silver' || metal === 'rose' || metal === 'copper') && METALS[key] && METALS[key][metal] ? metal : 'gold';
export const formatPaper = (key, foil, metal = 'gold', press = 'embossed') => {
  const f = !foil ? ':flat' : offeredMetal(key, metal) !== 'gold' ? `:${offeredMetal(key, metal)}` : '';
  const pr = (PAPER_PRESSES.find((x) => x[0] === press) || PAPER_PRESSES[1])[2];
  return `${key}${f}${pr ? `:${pr}` : ''}`;
};

// ── WCAG math (the palette study's, verbatim in effect) ──────────────────────
const rgbOf = (h) => { const x = String(h).replace('#', ''); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); };
const hexOf = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mixHex = (a, b, t) => { const A = rgbOf(a), B = rgbOf(b); return hexOf(A.map((v, i) => v + (B[i] - v) * t)); };
/** A color toward white (t>0) or toward black (t<0), by |t|. */
export const tintHex = (h, t) => mixHex(h, t >= 0 ? '#ffffff' : '#000000', Math.abs(t));
const lumOf = (h) => rgbOf(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrastRatio = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// The sheet is a gradient: a lit top and a shaded foot. Text is measured
// against the paper and both ends, and the WORST number counts.
// A dark paper's lit top is a faint sheen, not 45% white (the dark stock's own
// gradient: .inv2-dark .inv2-sheet), so it is measured at 8%.
// The gate keeps its stricter estimate of the lit top (45% light, 8% dark) even
// though the paper is drawn flatter since 12/2/2026 (12% and 3%, inviteSheetVars):
// a gate stricter than the page only ever errs toward more contrast, and it
// keeps the set of offered arrangements the one the owner approved.
export const paperTop = (paper) => mixHex(paper, '#ffffff', lumOf(paper) < 0.18 ? 0.08 : 0.45);
export const paperFoot = (paper) => mixHex(paper, '#000000', 0.06);
export const worstOnPaper = (fg, paper) => Math.min(contrastRatio(fg, paper), contrastRatio(fg, paperTop(paper)), contrastRatio(fg, paperFoot(paper)));
// The dark paper exactly as drawn (inviteSheetVars: 3% lit top, 5% shaded foot).
// The cream-ink dark papers (owner, 12/2/2026) were designed and measured on
// it, so they are gated on it; every other arrangement keeps the stricter
// estimate above.
export const worstOnDrawnDark = (fg, paper) => Math.min(contrastRatio(fg, paper), contrastRatio(fg, tintHex(paper, 0.03)), contrastRatio(fg, tintHex(paper, -0.05)));
export const GATE = { ink: 4.5, inkTarget: 7, text: 4.5 };
const isDarkHex = (h) => lumOf(h) < 0.18;

// ─── THE STOCKS (owner-approved texture study, 12/8–12/10/2026) ──────────────
// A stock is a PAPER with a textured ground: it rides the papers' whole
// mechanism (one stored value, '<key>' foil on or '<key>:flat' off, ':silver',
// ':rose', ':debossed'; the same parse, label, tone, deck, foil menu, flat
// email picture and print), and adds only a pre-rendered tile the page draws
// under the copy (styles.css THE STOCKS; hostv2/src/assets/stocks, docs/STOCKS.md).
//   linen   Rough Linen (Poly Haven rough_linen, CC0): brown, navy, cream
//   pebble  Pebble leather (ambientCG Leather037, CC0): oxblood, navy
//   heavy   Heavy ivory paper (ambientCG Paper001, CC0)
// `paper` is the stock's ground color: the tile's mean, the page's fallback color
// and the flat picture's ground. Every value below is the study's measured flat
// output (finish12/14/16 contrast tables, flat_ink on the Gold ramp), and
// theInviteStocks.test.js measures each pair again. `foil` is the ONE flat foil
// ink (the title, the labels and, wherever foil cannot be drawn, the foil);
// `foilGradient` is the rules' foil where the page can draw it. A stock's flat
// picture is the ground, the ink and that one ink: no gradient, no texture.
// `deboss`: the stock offers Debossed (pressed letters with a stamped zone,
// drawn in CSS). Embossed has NO relief on the letters (owner, 12/10/2026): it
// is the stock as it is, so it is not a second finish; on a stock the default is
// the one unpressed look.
const goldRules = (ink, dark) => {
  const at = ['0%', '22%', '40%', '55%', '78%', '100%'];
  const stops = dark ? [ink, '#D9A83C', '#EEC862', '#D9A83C', ink, '#E4B84F']
    : [0, 0.3, 0.1, 0.25, 0.35, 0.05].map((t) => mixHex(ink, '#4F3510', t));
  return `linear-gradient(115deg,${stops.map((s, i) => `${s} ${at[i]}`).join(',')})`;
};
const STOCK_DARK_INK = { ink: '#F2DBBB', sub: '#D9C4A8' };
const STOCK_LIGHT_INK = { ink: '#2A1D14', sub: '#5E4B3C' };
// `foilName` is what the stock's own foil is called in the Foil menu: Gold or Antique gold where the ink really is a gold (the six
// approved stocks), otherwise the palette's own color name (Marigold, Cashmere, Neon pink, Blush, Caramel, Mocha, Clay).
const makeStock = (key, name, family, paper, foil, tone, deboss, foilName) => ({
  key, name, finish: family, stock: family, paper, ...tone, foil, foilGradient: goldRules(foil, isDarkHex(paper)), deboss,
  foilName: foilName || (isDarkHex(paper) ? 'Gold' : 'Antique gold'),
});
export const INVITE_STOCKS = [
  makeStock('linen-brown', 'Brown linen', 'linen', '#402B22', '#C0912E', STOCK_DARK_INK, true),
  makeStock('linen-navy', 'Navy linen', 'linen', '#1E2C52', '#BD8E2C', STOCK_DARK_INK, true),
  makeStock('linen-cream', 'Cream linen', 'linen', '#D1CABA', '#6F4E19', STOCK_LIGHT_INK, false),
  makeStock('pebble-oxblood', 'Oxblood leather', 'pebble', '#401C1D', '#B98A2A', STOCK_DARK_INK, true),
  makeStock('pebble-navy', 'Navy leather', 'pebble', '#1E2C52', '#BD8E2C', STOCK_DARK_INK, true),
  makeStock('heavy-ivory', 'Heavy ivory paper', 'heavy', '#F0E5CF', '#855F1F', STOCK_LIGHT_INK, false),
];
// ─── STOCK COLORS (owner, 12/11/2026): approved palettes on the textures ─────────
// A palette on a stock: the palette supplies the ground (the tile's color), its words and
// its foil ink; the stock supplies the texture. ONE table, ONE rule: each row below makes
// one stock per texture it is offered on, key `<texture>-<palette key>`, named "<palette> <noun>".
// A row may name its own textures (default linen and leather), its own ink and its own quiet words `sub` (default the
// palettes' cream): ['paper'] is Heavy paper (the Heavy ivory tile method, key `heavy-<palette key>`).
//   texture   key prefix   noun      family
//   linen     linen        linen     Rough linen
//   leather   pebble       leather   Pebble leather
//   paper     heavy        paper     Heavy ivory paper (the picker's Paper group)
// To add a palette later: list its row here, add its tiles (docs/STOCKS.md, "Stock colors")
// and their styles.css lines; theStockColors.test.js fails until all three exist.
// The words are the palette's cream (#F8F1E4) and its quiet words that cream eased 20% toward
// the ground (the palettes' own rule); a light ground names its dark ink (#2A1D14), eased the same way.
// Values are copied from the palettes' table on origin/invite-deep-palettes (INVITE_DEEP, INVITE_WINES),
// which is not merged here: deep-graphite-pink and wine-cherry-blush (deepPaper / winePaper rows),
// wine-champagne-mocha (winePaper with DEEP_BROWN_INK). The other palettes of that table are parked.
// Debossed is not offered (never shown on these grounds), and a light ground has no small-copy impression.
// Measured on the rendered textured ground (docs/STOCKS.md): every entry clears ink p5 4.5 and foil p5 3.0.
const STOCK_COLOR_INK = '#F8F1E4';
const STOCK_COLOR_TEXTURES = { linen: ['linen', 'linen'], leather: ['pebble', 'leather'], paper: ['heavy', 'paper'] };
export const STOCK_COLORS = [
  ['deep-forest-marigold', 'Deep Forest & Marigold', '#172619', '#E09E25', { foilName: 'Marigold' }],
  ['deep-plum-marigold', 'Plum & Marigold', '#490839', '#E09E25', { foilName: 'Marigold' }],
  ['deep-navy-marigold', 'Navy & Marigold', '#1B2C3B', '#E09E25', { foilName: 'Marigold' }],
  ['wine-merlot-cashmere', 'Merlot & Cashmere', '#51121A', '#A4B9CE', { foilName: 'Cashmere' }],
  ['deep-graphite-pink', 'Graphite & Neon Pink', '#303030', '#F860A3', { foilName: 'Neon pink' }],
  ['wine-cherry-blush', 'Cherry & Blush', '#670626', '#E8B7C2', { foilName: 'Blush' }],
  ['wine-champagne-mocha', 'Champagne & Mocha', '#D8C2A8', '#5A4A3E', { textures: ['paper'], ink: '#2A1D14', foilName: 'Mocha' }],
  // Noir & Caramel (palette wine-noir-caramel, "Eclipse Noir & Caramel"): the GROUND IS NOT the palette's #151311 (L* 6.0: the weave
  // has no room to show, grain 1.07 on linen). It is the LIFTED ground #231F1B (L* 12), found by the study's options sheet
  // (stock-colors/options, black_L12) with a hue-preserving search of 8-bit sRGB (Lab hue 73 deg held). Ink, quiet words and the
  // caramel foil are the palette's own literals (#F8F1E4, #CBC5BA, #A9855F). dE2000 6.2 from Graphite & Neon Pink leather (bar 6.7).
  ['wine-noir-caramel', 'Noir & Caramel', '#231F1B', '#A9855F', { sub: '#CBC5BA', foilName: 'Caramel' }],
  // Clay & Blush (palette clay-blush, base palettes): paper #F7E7E1, ink #1F1C1B, quiet #5E5352; the palette's hue #B8674A is only
  // 3.44:1 on its ground, so the foil is ADJUSTED to #9B573E (4.57:1) by easing it toward black in 2% steps (the app's `clearing`).
  ['clay-blush', 'Clay & Blush', '#F7E7E1', '#9B573E', { textures: ['paper'], ink: '#1F1C1B', sub: '#5E5352', foilName: 'Clay' }],
];
/** The textures a table row is offered on (default linen and leather). */
export const stockTextures = (row) => (row[4] && row[4].textures) || ['linen', 'leather'];
['linen', 'leather', 'paper'].forEach((t) => STOCK_COLORS.filter((row) => stockTextures(row).includes(t)).forEach(([pk, name, ground, foil, opt = {}]) => {
  const [prefix, noun] = STOCK_COLOR_TEXTURES[t], ink = opt.ink || STOCK_COLOR_INK;
  INVITE_STOCKS.push({ ...makeStock(`${prefix}-${pk}`, `${name} ${noun}`, prefix, ground, foil,
    { ink, sub: opt.sub || mixHex(ink, ground, 0.2) }, false, opt.foilName), palette: pk });
}));
/** The stocks as the picker names them: a stock, then its grounds. `short` heads the picker's group. */
export const INVITE_STOCK_FAMILIES = [
  { key: 'linen', name: 'Rough linen', short: 'Linen' }, { key: 'pebble', name: 'Pebble leather', short: 'Leather' }, { key: 'heavy', name: 'Heavy ivory paper', short: 'Paper' },
].map((f) => ({ ...f, stocks: INVITE_STOCKS.filter((s) => s.stock === f.key) }));
// Each stock's silver and rose gold: the papers' own metals (plum's on the dark
// stocks, ivory's on the light), each color eased until it clears the same gates
// on THIS ground (label 4.5, edges 3.3, rules 3.3 dark / 3.0 light).
const clearing = (c, paper, gate) => {
  if (contrastRatio(c, paper) >= gate) return c.toUpperCase();
  const to = isDarkHex(paper) ? '#ffffff' : '#000000';
  for (let t = 0.02; t <= 1.0001; t += 0.02) { const m = mixHex(c, to, t); if (contrastRatio(m, paper) >= gate) return m.toUpperCase(); }
  return to;
};
// Copper (the study's finish12 metal; not a paper's): a dark stock's lit copper and a light stock's deep copper, eased by the same fit.
const COPPER = {
  dark: { name: 'Copper', label: '#E8A878', yes: '#F4D2B6', onYes: '#3A1D0C', outline: '#C9824F', field: '#C57A47',
    gradient: 'linear-gradient(115deg,#C8803F 0%,#E8A876 22%,#F6CDA6 40%,#D58D55 55%,#C77C42 78%,#EDB88A 100%)' },
  light: { name: 'Copper', label: '#8A4620', yes: '#5E2C0E', onYes: '#FDF3EA', outline: '#B0622B', field: '#B0622B',
    gradient: 'linear-gradient(115deg,#9A5226 0%,#AA5E2D 22%,#B0622B 40%,#A25828 55%,#8B4A20 78%,#A45A29 100%)' },
};
// What the audit of 12/11/2026 changed (docs/STOCKS.md, "Foils and metals"; the study tools measured the label ink's p5 on each textured
// ground, bar 3.0): a metal's label ink eased toward white (dark ground) or black (light ground), at most 45% from the metal's own ink
// (STOCK_METAL_EASED, label ink as hex), or left out of that stock's menu (STOCK_METAL_OMITTED). Written by the audit, one literal each.
// Result of the audit: nothing needed easing (every metal clears p5 3.0 on every stock but one), so EASED is empty. Cream linen's weave
// puts dark threads under the copy (its own approved gold measures p5 1.54); Silver, Rose gold and Copper would need 54 to 55% easing,
// which is near black and no longer reads as the metal, so they are left out of its menu. A saved ':silver' / ':rose' / ':copper' there
// reads as its own Antique gold (parseInviteStyle / offeredMetal).
const STOCK_METAL_EASED = {};
const STOCK_METAL_OMITTED = { 'linen-cream': ['silver', 'rose', 'copper'] };
const stocksMetal = (p) => {
  const dark = isDarkHex(p.paper), src = METALS[dark ? 'plum-suede' : 'ivory-paper'], rules = dark ? 3.3 : 3.0;
  const fit = (m, metal) => ({ ...m, label: (STOCK_METAL_EASED[p.key] || {})[metal] || clearing(m.label, p.paper, GATE.text), outline: clearing(m.outline, p.paper, 3.3), field: clearing(m.field, p.paper, 3.3),
    yes: m.yes, gradient: m.gradient.replace(/#[0-9a-fA-F]{6}/g, (h) => clearing(h, p.paper, rules).toLowerCase()) });
  const out = { gold: p.foilName };
  [['silver', src.silver], ['rose', src.rose], ['copper', COPPER[dark ? 'dark' : 'light']]].forEach(([metal, m]) => {
    if (!(STOCK_METAL_OMITTED[p.key] || []).includes(metal)) out[metal] = fit(m, metal);
  });
  return out;
};
INVITE_STOCKS.forEach((p) => { PAPER_BY_KEY[p.key] = p; METALS[p.key] = stocksMetal(p); });

// ─── DEEP AND BRIGHT (owner, 12/8/2026: "Build all 16 into the app") ─────────
// Sixteen dark grounds, each with cream words and ONE hot accent, offered as
// their own group in the picker. They are papers (the same stored value, the
// same page, picture and email path as Taupe suede), added BESIDE the old
// palettes and papers: nothing saved before changes. FLAT: no foil gradient
// (foilGradient null, so the page draws foil off and the picture draws the
// accent as one ink) and no texture (finish 'matte' has none in styles.css).
//   - words: cream on every ground (13.6 to 8.2:1 measured);
//   - quiet words: that cream eased 20% toward the ground (5.9:1 or better);
//   - the accent is the labels, links, rules, the name and the Yes fill (the
//     owner's comparison page measured it 4.51 to 7.51:1 on its ground);
//   - the Yes button's words (onAccent): the GROUND, which is the accent's own
//     ratio read the other way (the same 4.5:1 floor the accent already
//     clears). Special case, kept for a future palette: where the ground does
//     not clear 4.5:1 on the accent, dark ink is used. None needs it today
//     (theDeepAndBrightPapers.test.mjs measures every one).
// One list: the picker, the page, the picture and the email all read it.
export const DEEP_CREAM = '#F8F1E4';
const DEEP_DARK_INK = '#1A1412';
// A light ground (Champagne, Warm Ivory) takes dark ink for its words, as the
// owner specified (12/8/2026); the quiet words ease the words 20% toward the ground.
export const DEEP_BROWN_INK = '#2A1D14';
const flatPaper = (group, key, name, ground, accent, ink = DEEP_CREAM) => ({
  key, name, group, finish: 'matte', paper: ground, ink, sub: mixHex(ink, ground, 0.2),
  foil: accent, foilGradient: null, onAccent: contrastRatio(ground, accent) >= 4.5 ? ground : DEEP_DARK_INK,
});
const deepPaper = (...a) => flatPaper('deep', ...a);
const winePaper = (...a) => flatPaper('wines', ...a);
export const INVITE_DEEP = [
  deepPaper('deep-plum-carrot', 'Plum & Carrot', '#490839', '#FF4A04'),
  deepPaper('deep-plum-marigold', 'Plum & Marigold', '#490839', '#E09E25'),
  deepPaper('deep-tyrian-fulvous', 'Tyrian & Fulvous', '#601938', '#EE810C'),
  deepPaper('deep-tyrian-mandarin', 'Tyrian & Mandarin', '#601938', '#EB8341'),
  deepPaper('deep-merlot-mandarin', 'Merlot & Mandarin', '#51121A', '#EB8341'),
  deepPaper('deep-ruby-rajah', 'Dark Ruby & Rajah', '#63001F', '#F5B55A'),
  deepPaper('deep-wine-orange', 'Vintage Wine & Orange', '#3F1521', '#F57E1E'),
  deepPaper('deep-forest-marigold', 'Deep Forest & Marigold', '#172619', '#E09E25'),
  deepPaper('deep-forest-bubblegum', 'Forest & Bubblegum', '#25503D', '#F89ABC'),
  deepPaper('deep-eucalyptus-pink', 'Eucalyptus & Persian Pink', '#3D4533', '#E895C6'),
  deepPaper('deep-peacock-mandarin', 'Peacock & Mandarin', '#194244', '#ED8E51'),
  deepPaper('deep-peacock-candy', 'Peacock & Candy', '#194244', '#FFA7EC'),
  deepPaper('deep-navy-carrot', 'Navy & Carrot', '#1B2C3B', '#FF5716'),
  deepPaper('deep-navy-marigold', 'Navy & Marigold', '#1B2C3B', '#E09E25'),
  deepPaper('deep-graphite-pink', 'Graphite & Neon Pink', '#303030', '#F860A3'),
  deepPaper('deep-oxblood-mauve', 'Oxblood & French Mauve', '#391B1D', '#C970CE'),
];
// WINES AND NEUTRALS (owner, 12/8/2026: ten more, the same mechanism, their own
// picker group). Accents tuned only where the printed one missed 4.5:1 on its
// ground, in HSL lightness with the hue kept, in 0.5% steps, just enough:
//   Dark Ruby & Raspberry   #B95F7D -> #C88198 (3.22 -> 4.55:1)
//   Vintage Wine & Cypress  #7D7F2E -> #8E9034 (3.69 -> 4.62:1)
//   Deep Forest & Raspberry #B95F7D -> #C1718B (3.76 -> 4.52:1)
// Espresso Suede's words are cream (6.39:1; dark ink is 2.28:1): one of two papers (Tobacco & Gold, 6.40, is the other)
// under the 7:1 ink target, over the 4.5:1 floor, so the test names it.
export const INVITE_WINES = [
  winePaper('wine-merlot-cashmere', 'Merlot & Cashmere', '#51121A', '#A4B9CE'),
  winePaper('wine-cherry-blush', 'Cherry & Blush', '#670626', '#E8B7C2'),
  winePaper('wine-ruby-raspberry', 'Dark Ruby & Raspberry', '#63001F', '#C88198'),
  winePaper('wine-vintage-cypress', 'Vintage Wine & Cypress', '#3F1521', '#8E9034'),
  winePaper('wine-forest-raspberry', 'Deep Forest & Raspberry', '#172619', '#C1718B'),
  winePaper('wine-tyrian-pink', 'Tyrian & Persian Pink', '#601938', '#E480BB'),
  winePaper('wine-champagne-mocha', 'Champagne & Mocha', '#D8C2A8', '#5A4A3E', DEEP_BROWN_INK),
  winePaper('wine-ivory-mocha', 'Warm Ivory & Mocha', '#F2E8DD', '#5A4A3E', DEEP_BROWN_INK),
  winePaper('wine-noir-caramel', 'Eclipse Noir & Caramel', '#151311', '#A9855F'),
  winePaper('wine-espresso-lace', 'Espresso Suede & Ivory Lace', '#635549', '#DAD6CD'),
];
// GOLD FOIL (owner, 12/8/2026: eleven more, from the comparison page): a ground
// with GOLD as its accent, the one flat gold ink (labels, link, the name, the
// Yes fill) and the gold gradient on the rules, the page's existing foil
// mechanism (foilGradient, data-foil on). The picture and the email draw the
// flat gold, as for every paper (a picture cannot carry foil honestly).
// Eight deep grounds share one gold; three creams share a deeper one.
//   words/quiet words/gold are the page's own values, verbatim;
//   `line` is the rule's translucent gold (stock line).
// SPECIAL CASE, Oyster (#D9C4A8): the creams' shared gold (#7A5714) gives only
// 3.88:1 on it, under the 4.5:1 floor, so Oyster's gold is deeper: flat
// #6B4A0E (4.75:1), with its own gradient and rule. Measured in
// theDeepAndBrightPapers.test.mjs. Foil stops: the darkest stop is the flat
// gold (4.5:1 or better on every ground); on the creams the lightest stop
// (#B48A2B, #A27624) reads 2.27 to 2.41:1, a decorative rule and ornament
// (never words), so the test pins that floor rather than gating it at 3:1.
const GOLD_DEEP = { ink: '#F2DBBB', sub: '#D9C4A8', gold: '#E3CB8F', line: 'rgba(227,203,143,.55)',
  gradient: 'linear-gradient(115deg,#C9A05A 0%,#E6CC8E 22%,#F4E3AE 40%,#D8B56C 55%,#CBA45E 78%,#EAD39A 100%)' };
const GOLD_CREAM = { ink: '#2A1D14', sub: '#5E4B3C', gold: '#7A5714', line: 'rgba(122,87,20,.5)',
  gradient: 'linear-gradient(115deg,#7A5714 0%,#A57C22 24%,#B48A2B 42%,#8F6A1B 60%,#7A5714 100%)' };
const GOLD_OYSTER = { ...GOLD_CREAM, gold: '#6B4A0E', line: 'rgba(107,74,14,.5)',
  gradient: 'linear-gradient(115deg,#6B4A0E 0%,#94691B 24%,#A27624 42%,#7D5A14 60%,#6B4A0E 100%)' };
const goldPaper = (key, name, ground, g) => ({
  key, name, group: 'gold', finish: 'matte', paper: ground, ink: g.ink, sub: g.sub, foil: g.gold, foilGradient: g.gradient, line: g.line,
  onAccent: contrastRatio(ground, g.gold) >= 4.5 ? ground : DEEP_DARK_INK,
});
export const INVITE_GOLD = [
  goldPaper('gold-navy', 'Navy & Gold', '#1B2C3B', GOLD_DEEP),
  goldPaper('gold-peacock', 'Peacock & Gold', '#194244', GOLD_DEEP),
  goldPaper('gold-eucalyptus', 'Eucalyptus & Gold', '#3D4533', GOLD_DEEP),
  goldPaper('gold-oxblood', 'Oxblood & Gold', '#391B1D', GOLD_DEEP),
  goldPaper('gold-plum', 'Plum & Gold', '#472533', GOLD_DEEP),
  goldPaper('gold-graphite', 'Graphite & Gold', '#303030', GOLD_DEEP),
  goldPaper('gold-slate', 'Slate & Gold', '#2F3841', GOLD_DEEP),
  goldPaper('gold-tobacco', 'Tobacco & Gold', '#753D1E', GOLD_DEEP),
  goldPaper('gold-ivory', 'Ivory & Gold', '#EFDDC1', GOLD_CREAM),
  goldPaper('gold-alabaster', 'Alabaster & Gold', '#EBD7BF', GOLD_CREAM),
  goldPaper('gold-oyster', 'Oyster & Gold', '#D9C4A8', GOLD_OYSTER),
];
// They are papers to every reader (parse, tone, page, picture): registered here.
[...INVITE_DEEP, ...INVITE_WINES, ...INVITE_GOLD].forEach((p) => { PAPER_BY_KEY[p.key] = p; });
const isDeepKey = (key) => !!(PAPER_BY_KEY[key] && PAPER_BY_KEY[key].group);

// ── A DARK PAPER IS A REAL COLOR (owner, 12/1/2026: "Darker color papers
// don't have enough saturation, too washed") ─────────────────────────────────
// A dark paper keeps its hue and lightness and gains saturation: x1.7 or +25
// points, whichever is more, up to 62%. A color already more saturated than
// that (a vivid deep orange) keeps its own: this only ever deepens.
const hslOf = (h) => {
  const [r, g, b] = rgbOf(h).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const hh = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
  return [hh * 60, s, l];
};
const hexOfHsl = ([h, s, l]) => {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return hexOf([f(0), f(8), f(4)].map((v) => v * 255));
};
export const deepenPaper = (hex) => {
  const [h, s, l] = hslOf(hex);
  return hexOfHsl([h, Math.max(s, Math.min(0.62, Math.max(s * 1.7, s + 0.25))), l]);
};

/** The text pairs of one set of colors, each at its worst on the paper. */
export function measureColors(c, worst = worstOnPaper) {
  return {
    ink: worst(c.ink, c.paper), accent: worst(c.accent, c.paper),
    sub: worst(c.sub, c.paper), yes: contrastRatio(c.onAccent, c.accent),
  };
}
export const passesGate = (c, worst = worstOnPaper) => { const m = measureColors(c, worst); return m.ink >= GATE.ink && m.accent >= GATE.text && m.sub >= GATE.text && m.yes >= GATE.text; };

// A color made text on a paper it does not clear: deepened (light paper) or
// lightened (dark paper) in small steps, at most 45% of the way, so it still
// reads as that palette's color (the way the gold ornament's text is navy).
// On a dark paper whose ink is the palette's own cream (the palette's light
// paper), the accent and muted text may lift up to 80% (owner, 12/2/2026: "offer
// all of them"): a mid-dark accent paper (oxblood, berry, navy) needs more than
// 45% to clear 4.5:1, and a lifted accent still reads as its family on it.
function textGrade(color, paper, most = 0.45, worst = worstOnPaper) {
  if (worst(color, paper) >= GATE.text) return color;
  const to = isDarkHex(paper) ? '#ffffff' : '#000000';
  for (let t = 0.05; t <= most + 0.0001; t += 0.05) {
    const c = mixHex(color, to, t);
    if (worst(c, paper) >= GATE.text) return c;
  }
  return null;
}

// The six ways paper, ink and accent can change places; 0 is the palette's own.
const ORDERS = [['paper', 'ink', 'accent'], ['paper', 'accent', 'ink'], ['ink', 'paper', 'accent'],
  ['ink', 'accent', 'paper'], ['accent', 'paper', 'ink'], ['accent', 'ink', 'paper']];

/** One arrangement's colors, before the gate. Exported for the test. */
export function arrange(p, order) {
  const base = { paper: p.paper, ink: p.ink, accent: p.accent };
  if (order[0] === 'paper' && order[1] === 'ink') return { paper: p.paper, ink: p.ink, accent: p.accent, sub: p.sub, hue: p.hue, onAccent: p.onAccent, line: p.line };
  const dark = isDarkHex(base[order[0]]);
  const paper = dark ? deepenPaper(base[order[0]]) : base[order[0]];
  const build = (most, worst, accentBase, hueFor) => {
    const ink = textGrade(base[order[1]], paper, most, worst);
    const accent = textGrade(accentBase, paper, most, worst);
    if (!ink || !accent) return null;
    const sub = textGrade(mixHex(ink, paper, 0.3), paper, most, worst);
    // Text on the accent fill (the Yes button): whichever of paper, ink or white reads best.
    const onAccent = [paper, ink, '#ffffff'].sort((a, b) => contrastRatio(b, accent) - contrastRatio(a, accent))[0];
    return { paper, ink, accent, sub: sub || ink, hue: hueFor(accent), onAccent, line: mixHex(paper, ink, 0.18) };
  };
  // Today's rule: a lift of at most 45%, measured on the strict estimate. The
  // accent keeps its family: its ornament hue when that clears the paper.
  const strict = build(0.45, worstOnPaper, order[2] === 'accent' && dark ? p.hue : base[order[2]], (accent) => (order[2] === 'accent' ? p.hue : accent));
  if (strict && passesGate(strict)) return strict;
  // CREAM ON A DARK PAPER (owner, 12/2/2026: "offer all of them"): where today's
  // rule turns a dark paper away, the palette's own cream as ink, its hue as the
  // accent, lifted up to 80% and measured on the paper as drawn. Marked so the
  // gate measures it the same way.
  if (dark && order[1] === 'paper' && order[2] !== 'paper') {
    const wide = build(0.8, worstOnDrawnDark, p.hue, (accent) => (contrastRatio(p.hue, paper) >= 3 ? p.hue : accent));
    if (wide) return { ...wide, gate: 'drawn' };
  }
  return strict;
}

/** The arrangements a palette offers: only those that pass the gate, each with
 *  its index in ORDERS (the number stored after the colon). */
export function arrangementsFor(paletteOrKey) {
  const p = typeof paletteOrKey === 'string' ? paletteByKey(paletteOrKey) : paletteOrKey;
  if (!p) return [];
  const out = [];
  ORDERS.forEach((order, index) => {
    const c = arrange(p, order);
    if (c && passesGate(c, c.gate === 'drawn' ? worstOnDrawnDark : worstOnPaper)) out.push({ index, order, ...c, dark: isDarkHex(c.paper) });
  });
  return out;
}

/** Every inviteStyle value, old and new, through one parser. */
export function parseInviteStyle(value) {
  const v = String(value == null ? '' : value).trim();
  if (!v) return { kind: 'legacy', value: '' };
  if (v === 'bright' || v === 'elegant') return { kind: 'legacy', value: v };
  if (v === 'auto') return { kind: 'auto' };
  const pm = /^([a-z-]+)(?::(flat|silver|rose|copper))?(?::(debossed|unpressed))?$/.exec(v);
  // ':copper' is a stock's metal only: on a paper it stays the unknown value it always was (today's engine).
  // A deep and bright paper is flat: it has no foil or finish to suffix, so a suffixed value is unknown.
  if (pm && PAPER_BY_KEY[pm[1]] && !(pm[2] === 'copper' && !PAPER_BY_KEY[pm[1]].stock) && !(isDeepKey(pm[1]) && (pm[2] || pm[3]))) {
    const press = pm[3] === 'debossed' ? 'debossed' : pm[3] === 'unpressed' ? 'flat' : 'embossed';
    // A stock's letters have no relief of their own (owner, 12/10/2026): only Debossed, and only
    // where the stock offers it, presses them; any other value reads as the stock as it is.
    const st = PAPER_BY_KEY[pm[1]];
    return { kind: 'paper', key: pm[1], foil: pm[2] !== 'flat', metal: offeredMetal(pm[1], pm[2]),
      press: st.stock ? (press === 'debossed' && st.deboss ? 'debossed' : 'embossed') : press };
  }
  const m = /^([a-z-]+)(?::(\d+))?$/.exec(v);
  if (m && PALETTE_BY_KEY[m[1]]) return { kind: 'palette', key: m[1], arrangement: m[2] ? Number(m[2]) : 0 };
  return { kind: 'legacy', value: '' };   // an unknown value: today's engine, never a crash
}
/** What the host's panel and rows call an inviteStyle value. */
export function inviteStyleLabel(value) {
  const st = parseInviteStyle(value);
  if (st.kind === 'auto') return 'Match my event';
  if (st.kind === 'palette') return PALETTE_BY_KEY[st.key].name;
  if (st.kind === 'paper') {
    const m = st.foil && st.metal !== 'gold' ? METALS[st.key][st.metal].name : null;
    return m ? `${PAPER_BY_KEY[st.key].name} · ${m}` : PAPER_BY_KEY[st.key].name;
  }
  return st.value === 'elegant' ? 'Elegant dark' : st.value === 'bright' ? 'Bright paper' : 'Today’s cream';
}
export const formatInviteStyle = (key, arrangement) => (arrangement ? `${key}:${arrangement}` : key);

// "Match my event" (owner's mapping, 11/24/2026). PURE. Returns 'muted',
// 'dark' or a palette key. The occasion -> palette rows live in
// lib/inviteOccasions, the one table the suggested line reads too.
export function monthPalette(dateIso) {
  const m = /^\d{4}-(\d{2})/.exec(String(dateIso || ''));
  if (!m) return 'cloud-clay';
  const mo = Number(m[1]);
  if (mo === 12) return 'forest-oxblood';
  if (mo <= 2) return 'dusty-silver';
  if (mo <= 5) return 'sage-mauve';
  if (mo <= 8) return 'butter-berry';
  return 'cloud-clay';
}
export function autoInvitePalette(event, opts = {}) {
  const ev = event || {};
  const isQuiet = opts.isQuiet || SOMBER_DEFAULT;
  if (isQuiet(ev)) return 'muted';
  if (FORMAL.test(String(ev.type || '').toLowerCase())) return 'dark';
  const text = String(ev.type || '') + ' ' + String(ev.name || '');
  const hit = occasionHit(text, 'palette');
  return hit ? hit.palette : monthPalette(ev.date);
}

// Today's cream, with the contrast-passing rust (11/24/2026).
export const TODAY_CREAM = { paper: '#f9f4ea', ink: '#241f18', sub: '#62626d', hue: '#D9622B', accent: '#9c4426', onAccent: '#ffffff', line: '#d8cbb4' };

/** A paper as the page reads a palette: flat paper, its words, the foil ink as
 *  the accent (labels, links, rules, the Yes fill with the paper's color on it). */
// A quiet edge (a field's border): the ink eased toward the paper while it
// still clears `gate` against it. One source for every paper's field edge.
const edgeOn = (ink, paper, gate = 3.5) => {
  let t = 0;
  while (t < 0.9 && contrastRatio(mixHex(ink, paper, t + 0.02), paper) >= gate) t += 0.02;
  return mixHex(ink, paper, t).toUpperCase();
};


// ─── THE TITLE'S FOIL: a metal gradient on the title only (PROTOTYPE, owner 12/11/2026, "Yes title") ──────
// The owner's 12/1 to 12/2 ruling ("Don't want copy to have gradient on top") stands for every other line of
// copy. For the TITLE of a stock (and no other element) a foil-on invite may draw the metal as a gradient
// clipped to the letters: on a DARK stock a mirror (bright highlight bands over darker bands), on a LIGHT stock
// a restrained leaf/satin (the same shape at half the swing). It is derived from the stock's own metal for the
// chosen metal: the metal's gradient stops (Gold = the stock's gold ramp, Silver and Rose gold = METALS) plus
// the one flat foil ink, which stays the `color` fallback and the email picture's, print's and the flat card's
// one ink. Static: no animation.
// The gate (measured, not by eye): every stop of the drawn gradient holds TITLE_BAR (3:1, the large-text bar)
// against the stock's textured ground under the title at the worst 5% of it (TITLE_GROUND, measured by
// hostv2/scripts/measureTitleGround.py on the rendered tile), and the gradient's mean holds the flat foil
// ink's own ratio on the flat ground. A stop that misses is eased toward the flat ink until it clears
// (ADJUSTED); if the metal would then read as flat (swing under TITLE_MIN_SWING) or the flat ink itself cannot
// clear the bar, the title stays one solid ink (SOLID FALLBACK). Matte is solid: that is what foil Off draws.
export const TITLE_BAR = 3.0;
const TITLE_MIN_SWING = 1.25;       // highlight against shadow, WCAG ratio; under it the band reads as one flat ink
const TITLE_LIGHT_SWING = 0.5;      // a light stock's leaf: the metal's own swing, halved
const MIRROR = [['lo', 0], ['mid', 12], ['hi', 26], ['lo', 38], ['mid', 56], ['hi', 72], ['mid', 82], ['lo', 100]];
const LEAF = [['lo', 0], ['mid', 34], ['hi', 52], ['mid', 70], ['lo', 100]];
const hexList = (g) => (String(g || '').match(/#[0-9a-fA-F]{6}/g) || []).map((h) => h.toUpperCase());
const GOLD_HUE = hslOf('#D9A83C')[0], GOLD_SAT = 0.5;   // a gold ink is warm AND saturated (the gold stocks' foils are 0.62 to 0.76); a tan (Noir & Caramel, 0.30) is not

const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
// A WCAG ratio of a stop against the title's worst textured ground (a dark stock: the brightest 5% of it).
export const titleWorst = (stop, key, dark) => {
  const g = TITLE_GROUND[key], y = lumOf(stop);
  return dark ? (y + 0.05) / (g.p95 + 0.05) : (g.p5 + 0.05) / (y + 0.05);
};
const gradientMean = (stops) => {            // the exact mean of the drawn stops along the gradient (sRGB-interpolated, as the page draws it)
  const sum = [0, 0, 0];
  for (let i = 1; i < stops.length; i++) {
    const w = (stops[i][1] - stops[i - 1][1]) / 100, a = rgbOf(stops[i - 1][0]), b = rgbOf(stops[i][0]);
    for (let k = 0; k < 3; k++) sum[k] += w * (a[k] + b[k]) / 2;
  }
  return hexOf(sum);
};
const titleCache = {};
/** The title's foil for a stock and metal: { status: 'pass'|'adjusted'|'solid', eased ('gate' and/or 'mean': what moved a tone), gradient, tones, worst, mean, meanRatio, flatRatio, swing, flatWorst }. */
export function titleFoil(key, metal = 'gold') {
  const ck = key + '|' + metal;
  if (titleCache[ck]) return titleCache[ck];
  const p = PAPER_BY_KEY[key];
  if (!p || !p.stock || !TITLE_GROUND[key]) return null;
  const dark = isDarkHex(p.paper), m = metal !== 'gold' && METALS[key] && METALS[key][metal] ? METALS[key][metal] : null;
  const flat = (m ? m.label : p.foil).toUpperCase(), src = m ? m.gradient : p.foilGradient;
  // The metal's own stops. A palette's gold is its own foil hue, and the gold ramp's literal highlights suit a saturated gold ink only.
  let stops = hexList(src);
  if (!m && dark && (hueGap(hslOf(flat)[0], GOLD_HUE) > 30 || hslOf(flat)[1] < GOLD_SAT)) {
    const ref = '#BD8E2C', k = (to) => { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const t = (lo + hi) / 2; if (lumOf(mixHex(ref, '#ffffff', t)) < lumOf(to)) lo = t; else hi = t; } return hi; };
    stops = [flat, mixHex(flat, '#ffffff', k('#D9A83C')), mixHex(flat, '#ffffff', k('#EEC862'))];
  }
  // Tones: the highlight and the shadow. The shadow toward the opposite pole of the highlight (a dark stock's shadow
  // is the metal eased toward the ground, a light stock's toward black) by 0.35, the most the gold ramp's own light
  // shades mix (goldRules), and a light stock's whole swing is halved (TITLE_LIGHT_SWING).
  const part = dark ? 1 : TITLE_LIGHT_SWING;
  const ease = (c) => (part === 1 ? c : mixHex(flat, c, part));
  const shade = mixHex(flat, dark ? p.paper : '#000000', 0.35 * part), tint = mixHex(flat, dark ? '#ffffff' : p.paper, 0.35 * part);
  const pool = [...stops.map(ease), flat];
  const byLum = (a, b) => lumOf(a) - lumOf(b);
  let t = { lo: [...pool, shade].sort(byLum)[0], mid: flat, hi: [...pool, ...(dark ? [] : [tint])].sort(byLum).slice(-1)[0] };
  if (!dark) t.hi = [...pool, tint].sort(byLum).slice(-1)[0];
  const eased = [];
  const clear = (c) => { if (titleWorst(c, key, dark) >= TITLE_BAR) return c; if (!eased.includes('gate')) eased.push('gate');
    for (let e = 0.02; e <= 1.0001; e += 0.02) { const x = mixHex(c, flat, e); if (titleWorst(x, key, dark) >= TITLE_BAR) return x; } return flat; };
  t = { lo: clear(t.lo), mid: t.mid, hi: clear(t.hi) };
  const flatRatio = contrastRatio(flat, p.paper), pat = dark ? MIRROR : LEAF;
  const build = (tt) => pat.map(([n, at]) => [tt[n].toLowerCase(), at]);
  let drawn = build(t), meanHex = gradientMean(drawn);
  // The mean holds the flat ink's ratio: ease the tone that works against it (a dark stock's shadow, a light stock's
  // highlight) toward the flat ink until it does.
  const against = dark ? 'lo' : 'hi', base = t[against];
  for (let e = 0.05; contrastRatio(meanHex, p.paper) < flatRatio - 1e-6 && e <= 1.0001; e += 0.05) {
    if (!eased.includes('mean')) eased.push('mean'); t = { ...t, [against]: mixHex(base, flat, e) }; drawn = build(t); meanHex = gradientMean(drawn);
  }
  const worst = Math.min(...Object.values(t).map((c) => titleWorst(c, key, dark)));
  const swing = contrastRatio(t.hi, t.lo), meanRatio = contrastRatio(meanHex, p.paper), flatWorst = titleWorst(flat, key, dark);
  const ok = flatWorst >= TITLE_BAR && worst >= TITLE_BAR && meanRatio >= flatRatio - 1e-6 && swing >= TITLE_MIN_SWING;
  return (titleCache[ck] = { status: !ok ? 'solid' : eased.length ? 'adjusted' : 'pass', eased,
    gradient: ok ? `linear-gradient(115deg,${drawn.map(([c, a]) => `${c} ${a}%`).join(',')})` : null,
    tones: t, worst, mean: meanHex, meanRatio, flatRatio, swing, flatWorst });
}

export function paperPalette(key, foil = true, metal = 'gold', press = 'embossed') {
  const p = PAPER_BY_KEY[key];
  if (!p) return null;
  const base = { key, name: p.name, index: 0, paper: p.paper, ink: p.ink, sub: p.sub, dark: isDarkHex(p.paper), finish: p.finish,
    foil: !!foil, press, ...(p.stock ? { stock: p.stock } : {}) };
  const om = offeredMetal(key, metal);
  const m = foil && om !== 'gold' && METALS[key] ? METALS[key][om] : null;
  // The title's own metal gradient (a stock with foil on, not Debossed, and a metal that passed its gate): the page's
  // title only. Everything else, the flat card included, reads foilInk, the one flat ink.
  const tf = foil && p.stock && press !== 'debossed' ? titleFoil(key, om) : null;
  const title = tf && tf.gradient ? { titleFoil: tf.gradient, titleFoilStatus: tf.status } : {};
  if (m) {
    return { ...base, ...title, metal: om, hue: m.label, accent: m.yes, onAccent: m.onYes, line: m.label, outline: m.outline, field: m.field,
      foilInk: m.label, foilGradient: m.gradient };
  }
  // Gold (and foil off): the outlines are the foil ink, as before; the field
  // edge, a translucent cream at 1.43–1.83:1 until 12/4/2026 (WCAG 1.4.11),
  // is the foil ink eased toward the paper, held at 3.5:1 or better.
  return { ...base, ...title, metal: 'gold', hue: p.foil, accent: p.foil, onAccent: p.onAccent || p.paper, line: p.line || p.foil, outline: p.foil,
    field: edgeOn(p.foil, p.paper), foilInk: p.foil, foilGradient: p.foilGradient,
    titleGradient: foil ? p.titleGradient : null, foilBand: foil ? p.foilBand || null : null, fieldSolid: p.fieldSolid || null };
}

/** The palette an event's invite wears, or null for today's tone classes. */
export function invitePaletteFor(event, opts = {}) {
  const st = parseInviteStyle(event && event.inviteStyle);
  if (st.kind === 'paper') return paperPalette(st.key, st.foil, st.metal, st.press);
  let key = null, arrangement = 0;
  if (st.kind === 'palette') { key = st.key; arrangement = st.arrangement; }
  else if (st.kind === 'auto') {
    const a = autoInvitePalette(event, opts);
    if (a === 'muted' || a === 'dark') return null;   // today's muted / dark stock
    key = a;
  } else return null;
  const offered = arrangementsFor(key);
  const pick = offered.find((o) => o.index === arrangement) || offered[0];
  return pick ? { key, name: PALETTE_BY_KEY[key].name, ...pick } : null;
}

// A paper carries the plan's monogram when its title is foil (Ivory, Plum):
// the one test the invite and Design this page's Monogram switch share.
export function carriesMonogram(c) {
  return !!(c && c.finish && c.foil && c.foilGradient && c.titleGradient);
}

/** The seven variables .inv2-sheet reads. */
export const inviteSheetVars = (c) => ({
  // The paper's lit top and shaded foot, in the stock's own shape (styles.css
  // .inv2-sheet reads them). Flatter since 12/2/2026 (owner: "more consistency
  // in the color across the paper"): a light paper lit 12% (was 45%), a dark
  // one 3% (was 6%) and shaded 5% at the foot (was 10%).
  '--paper-top': tintHex(c.paper, c.dark ? 0.03 : 0.12), '--paper-foot': tintHex(c.paper, c.dark ? -0.05 : -0.035),
  '--stock-paper': c.paper, '--stock-ink': c.ink, '--stock-sub': c.sub,
  '--hue': c.hue, '--hue-deep': c.accent, '--stock-line': c.line, '--on-hue': c.onAccent,
});

// Secondary/muted text values were darkened (light) / brightened (dark) to
// clear WCAG AA after MEASURING each pair (a11y P2, item 6) — see App.js
// history for the measured ratios. Values verbatim.
export const invitePalette = (tone) => tone === 'dark'
  ? { dark: true,  bg: '#0d0f12', panel: '#15181c', surface: '#1a1e23', border: '#262b31', text: '#ffffff', sub: 'rgba(132,158,184,0.95)', muted: 'rgba(150,174,198,0.88)' }
  : tone === 'muted'
  ? { dark: false, bg: '#edeae5', panel: '#f6f4f0', surface: '#ffffff', border: '#ddd7cd', text: '#2a2a2e', sub: '#62626d', muted: '#6d6d78' }
  : { dark: false, bg: '#faf6f0', panel: '#ffffff', surface: '#ffffff', border: '#ece5d9', text: '#1a1a1a', sub: '#62626d', muted: '#6d6d78' };

// Deepen an event hue for use as a LIGHT-tone accent. The identity hues are
// tuned to sing on a dark panel; on cream they read pale/washed-out (esp. the
// steel-blues). This pushes saturation up and lightness down just enough that
// the same hue reads as a confident, richer accent on paper — without becoming
// muddy or losing its identity. Pure hex→HSL→hex; returns the input unchanged
// if it can't parse (never throws on the invite).
export const deepenForLight = (hex) => {
  try {
    let h = String(hex || '').trim();
    if (h[0] === '#') h = h.slice(1);
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (h.length !== 6) return hex;
    let r = parseInt(h.slice(0, 2), 16) / 255;
    let g = parseInt(h.slice(2, 4), 16) / 255;
    let b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hue = 0, s = 0, l = (max + min) / 2;
    const d = max - min;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r)      hue = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) hue = ((b - r) / d + 2);
      else                hue = ((r - g) / d + 4);
      hue /= 6;
    }
    s = Math.min(1, s * 1.35 + 0.16);
    l = Math.max(0.30, Math.min(l, 0.46));
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    let R, G, B;
    if (s === 0) { R = G = B = l; }
    else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      R = hue2rgb(p, q, hue + 1 / 3);
      G = hue2rgb(p, q, hue);
      B = hue2rgb(p, q, hue - 1 / 3);
    }
    const toHex = (x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0');
    return `#${toHex(R)}${toHex(G)}${toHex(B)}`;
  } catch { return hex; }
};
