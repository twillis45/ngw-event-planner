// Studio Matte doctrine wiring — every color below comes from the LOCKED
// palette source (demo/src/theme/palette.js) and the motion choreography
// system (demo/src/design/motion.js). No raw hex literals in this app:
// host surfaces = the palette's Light mode, The Day = the Dark carbon ramp,
// identity/CTAs = the locked steel-blue gradient. Change the doctrine file,
// this prototype follows.
//
// TYPE is NOT set here. The host-app type scale lives as static CSS custom
// properties (--t-*) in styles.css's :root block — that's the single type
// source (UX_01 type-scale table names the tokens). theme.js stays colors
// and motion only; do not mirror or move the type tokens into JS.
import { dark, light, carbonNeutral } from '@app/theme/palette';
import { durations, easings } from '@app/design/motion';
import { color as dsColor } from '@app/design/tokens';
import { LINEN, DARK_TEXT, DARK_STATUS_B } from './textInks.js';
import NEU_TOKENS from './neuTokens.json';
import { STATUS } from './statusLegend.js';
import { GLYPH_SIZES, glyphMask } from './glyphs.jsx';

export { LINEN, DARK_TEXT };

// Alpha helper — tints derive from doctrine anchors, never new hues.
const tint = (hex, a) => {
  const s = String(hex).replace('#', '');
  const n = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${a})`;
};

// ── LIGHT, AND HOW IT TURNS ON (host, 2026-09-28) ─────────────────────────
// Flipping ACTIVE_MODE never worked here because this file imported `dark`
// and `carbonNeutral.mid` by name — the mode bundle was never consulted, so
// the text went near-black and the surfaces stayed dark. Both ends are
// selected by mode now, and the surface ramp finally has a light step to
// select (palette.js carbonNeutral.light, added the same day).
//
// The switch is the URL and one stored key, not a rebuild: ?theme=light or
// ?theme=dark sets it and it persists. Read defensively — a blocked or empty
// store is dark, which is what every host has today.
import { THEME_KEY } from './storageKeys.js';
export { THEME_KEY };

export function currentTheme(search) {
  try {
    const q = new URLSearchParams(search != null ? search : window.location.search).get('theme');
    if (q === 'light' || q === 'dark') {
      try { localStorage.setItem(THEME_KEY, q); } catch (_) { /* private mode: this load still honours it */ }
      return q;
    }
  } catch (_) { /* no URL: fall through to the stored answer */ }
  try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch (_) { return 'dark'; }
}

// Write the host's choice and make the page follow it immediately.
//
// THE URL HAS TO GO. currentTheme() reads the query string FIRST and only then
// the stored key — correct for a link someone opens, wrong the moment there is
// a control on screen: the only way a host can reach light today IS ?theme=,
// so their very first tap would be made with that parameter still in the
// address bar, and the next read would hand the old answer straight back. The
// toggle would work and then silently undo itself on reload. Dropping the
// param with replaceState leaves one source of truth — the stored key — and
// keeps the link behaviour intact for anyone arriving fresh.
export function setStoredTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, t); } catch (_) { /* private mode: this session still follows it */ }
  try {
    const u = new URL(window.location.href);
    if (u.searchParams.has('theme')) {
      u.searchParams.delete('theme');
      window.history.replaceState({}, '', u.pathname + (u.search || '') + u.hash);
    }
  } catch (_) { /* no history API: the stored key still wins on the next load */ }
  applyStudioMatte(t);
  return t;
}

export function applyStudioMatte(override) {
  const r = document.documentElement.style;
  // setProperty stringifies whatever it is handed, so a palette key that does not
  // exist writes the literal string "undefined" as the token's value. That is not
  // an error anywhere: CSS parses it as an invalid value, the declaration is
  // dropped, and the element simply paints nothing — which reads on screen as a
  // design choice rather than a bug. --danger-solid shipped that way (2026-07-30).
  // Refuse the write instead, so the token falls back to its stylesheet default
  // and the console names the token that is missing.
  const set = (k, v) => {
    if (v == null || v === 'undefined') {
      console.warn('[theme] refusing to set ' + k + ' — palette value is missing');
      return;
    }
    r.setProperty(k, v);
    // The theme's own depth-look value, under a name nothing re-points: a stage that must follow the theme (the
    // reveal, 12/11) re-reads it after a rule that pins --neu-c-* to the dark canvas.
    if (k.indexOf('--neu-c-') === 0) r.setProperty('--neu-t-' + k.slice(8), v);
  };

  // ── Host surfaces: the de-blued NEUTRAL CARBON ramp (the carbon gray the
  // production shell runs — palette.js carbonNeutral, user-locked 2026-06-23).
  // An explicit argument is the host tapping the control this instant; with no
  // argument this is a page load and the URL/stored answer stands.
  const theme = (override === 'light' || override === 'dark') ? override : currentTheme();
  const isLight = theme === 'light';
  // `mid` is the production default and stays the dark answer; `light` is the
  // step added 2026-09-28, built by inverting this ramp's own neutral
  // character rather than importing the blue-led Figma values.
  const c = isLight ? carbonNeutral.light : carbonNeutral.mid;
  // The text/status bundle has to move with the surfaces or the two disagree
  // — which is exactly the unreadable half-flip of 2026-09-27.
  const bundle = isLight ? light : dark;
  // LIGHT IS WARM LINEN (owner, 11/22/2026): the values and their reasons
  // live in textInks.js (LINEN), so the tests read the shipped values.
  // ── DARK STATUS INKS UNDER THE STEEL GLOW (audit 2, lane F, P1-1) ─────────
  // Ruling 30 brightened dark's gray text for the glow's top stop and left
  // the colored inks: the green, red and steel labels on their own tints read
  // 3.72 / 3.83 / 4.08:1 there (the RSVP "Yes", "Worth planning now", the
  // board pills, the filter chips). Each is the same hue and saturation one
  // HSL lightness step up, to the first value clearing 4.6 on its tint over
  // every ground and glow stop. Surfaces and tints do not move.
  // ok and the link steel moved to textInks.js DARK_STATUS_B (option B, 12/5/2026).
  const DARK_STATUS = { danger: '#f59891', progress: '#c0b1d5' };
  try {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.setProperty('color-scheme', theme);
  } catch (_) { /* attribute is cosmetic; the vars below are the theme */ }
  set('--bg', isLight ? LINEN.page : c.bg);
  // Light: the band IS the page (linen, B): two surfaces, not four.
  set('--bg-band', isLight ? LINEN.page : c.surface2);
  // ── --field: the ground BEHIND the stage at >=1024 (host, 2026-08-07) ──────
  // "need more of my carbon in the tablet, desktop, widescreens."
  //
  // It is the DEEPEST step of the same de-blued carbonNeutral ramp the shell
  // already runs — NOT the --carbon* family. Those are two different ramps:
  // carbonBody is blue-tinted (#070809/#121518) and carbonNeutral is de-blued
  // (#141518/#1E1F22), and styles.css:793 already records what mixing them
  // looks like ("a visible shift on a blue-grey pill"). A rail painted from the
  // blue ramp against a de-blued content ground is that same clash at the scale
  // of a whole screen, which is why this token exists rather than reusing
  // --carbon.
  //
  // Declared here AND bundled, deliberately: --danger-solid was declared in
  // TOKENS and never added to bundleForMode(), so it reached the DOM as the
  // literal string "undefined" and no layer treated that as an error.
  //
  // AND IT HAS TO FLIP (2026-09-29). This was the ONE token in the bundle that
  // did not branch on isLight — every line around it goes through `c` or
  // `bundle` and this one was pinned to the dark ramp. Below 1024 the body
  // takes --bg-band and light mode looked right; at 1024 and up the body takes
  // THIS, so light mode painted dark-page-with-light-content on tablet-land,
  // tablet-tall, desktop and wide. The exact unreadable half-flip the comment
  // eight lines up says this bundle exists to prevent, reintroduced by the one
  // line that opted out of it.
  //
  // The light value is the same relationship, inverted, in the ramp's own
  // steps and with no new colour: the field is the MOST RECESSIVE plane, which
  // on light is surface2 (#EDEEF1), and the composition still reads in three —
  // field #EDEEF1 -> content ground #F7F8FA -> panel #FFFFFF — exactly as deep
  // -> mid -> panel does in the dark.
  set('--field', isLight ? LINEN.field : carbonNeutral.deep.bg);
  set('--card', isLight ? LINEN.panel : c.panel);
  // ── PANELS ON A GROUND (owner ruling 25, 11/21/2026: "W1") ────────────────
  // In light a sheet's ground is the page (--bg) and each section sits on a
  // white --card panel with a soft warm shadow. Dark keeps its sheet on --card
  // and casts no panel shadow, so dark renders as it did.
  // PANELS IN DARK TOO (owner, 11/22/2026: "screen section panel parity from
  // the light theme in the dark theme too"): a dark sheet's ground is now the
  // canvas --bg, and its sections sit on the raised --card it always had, the
  // same structure light has. The canvas itself does not move.
  set('--sheet-ground', isLight ? LINEN.page : c.bg);
  // Linen (B): a real edge plus an umber lift, so a panel reads as an object.
  set('--panel-shadow', isLight ? `0 1px 0 ${tint('#46341E', 0.05)}, 0 8px 18px -12px ${tint('#46341E', 0.22)}` : 'none');
  set('--ink', isLight ? LINEN.ink : bundle.textPrimary);
  // DARK UNDER THE STEEL GLOW (owner, 11/21/2026, option C "brighter secondary
  // text"): every stop of --canvas-glow is a ground. At its top stop
  // (α .30 steel over the sheet's #1E1F22) #849eb8 read 4.26, and 3.59 on the
  // amber chip tint; #98b2cc is 5.40 and 4.54. Host shell only: the shared
  // palette's textSecondary (CRA, DOCTRINE LOCKED in tokens.js) is untouched.
  set('--ink-soft', isLight ? LINEN.steelInk : DARK_TEXT.inkSoft);
  // --muted was aliased to the SAME textSecondary as --ink-soft (and both
  // sit in the steel-blue hue family) — indistinguishable from each other
  // and from the identity accent everywhere they appear together (e.g. the
  // home quiet-index rows' label/value, found 2026-07-11). textMuted is now
  // a genuinely de-blued neutral gray in the palette — use it here so
  // "de-emphasized" reads as a different tone, not a dimmer blue.
  // Color re-audit (path to 10): --muted (bundle.textMuted #9a9ca0, L 0.332) and
  // --ink-soft (#849eb8, L 0.328) had IDENTICAL luminance — the two text tiers
  // ranked by hue only, so in grayscale / for a colorblind host they read as one
  // tier. Darkened --muted to #909296 (L 0.287) so "de-emphasized meta" recedes a
  // real luminance step below "secondary body" (card 5.29 vs 5.94), still AA on
  // the tight band (4.85). Scoped to the host shell here — the shared palette is
  // left alone so nothing else shifts.
  //
  // AND IT IS THE SECOND TOKEN THAT OPTED OUT OF THE MODE (2026-09-29). Same
  // class as --field above: a literal, no isLight branch. On the light ground
  // it reads 2.93:1 and on a card 3.12:1, and it is the single cause of 52 of
  // the 57 sub-AA text nodes measured on the rendered light page — every rail
  // label, every shelf heading, every chevron. Dark measured zero.
  //
  // The light value is solved, not picked: the LIGHTEST neutral holding this
  // ramp's character (blue = red + 4) that still clears 4.5:1 on BOTH text
  // planes — 4.55 on --bg, 4.83 on --card. Lightest, because in light mode
  // de-emphasis runs upward, and this has to sit a real step ABOVE --ink-soft
  // (#527088, 4.90 on --bg) in exactly the way the dark value sits below it.
  // ── TUNED FOR THE BAND, USED ON THE CARD (measured 2026-09-30) ──────────
  // #707274 was chosen against --bg-band and clears there. It does NOT clear
  // on .lc-card, whose background is a translucent rgba(...,0.1) over the page
  // — a lighter ground in light mode — where it measures 4.04:1. That is not
  // new and it is not the provenance block's doing: .lc-pv-src and
  // .lc-card-was have sat at 4.04 on that card since they shipped. It only
  // came to light because a gate finally composited the alpha instead of
  // reading the translucent layer as opaque.
  //
  // #686A6C measures 4.54:1 on the same composited ground — headroom over the
  // floor rather than sitting on it. Darkening can only raise contrast, so no
  // existing >=4.5 gate can regress on it.
  //
  // WARM GROUND (owner ruling 25, 11/21/2026): light --muted is #5d5a56, a warm
  // gray at 6.03:1 on the new --bg #F2F0EC, 5.66 on --bg-band, 5.46 on the light
  // glow's top stop. #686A6C was solved against the old cool --bg.
  // DARK UNDER THE STEEL GLOW (owner, 11/21/2026, option C): #909296 read 3.80
  // at the glow's top stop over a sheet, 4.21 over the board; #a0a2a6 is 4.63
  // and 5.13. It still sits a real step under the new --ink-soft #98b2cc
  // (1.17 by luminance, was 1.12).
  // Linen (B): #5A534A, 6.54:1 on the page, 7.51 on a panel.
  const mutedInk = isLight ? LINEN.muted : DARK_TEXT.muted;
  set('--muted', mutedInk);
  // --faint carries small text (section labels, form-field labels, chevrons). A
  // tint of the now-darker --muted base; α 0.98 keeps it AA on the tight band
  // (≈4.7:1) while sitting a hair below --muted. (The 4.5:1 floor on the band
  // surface physically prevents three widely-spaced grey tiers — the important
  // fix is muted now ranking below ink-soft, above.)
  //
  // In light the alpha step is not available: --muted is already ON the floor
  // there, and α 0.98 over --bg lands at 4.35. So light runs TWO grey tiers,
  // not three — which is the same conclusion the parenthetical above reaches
  // for dark, stated outright instead of hidden behind an imperceptible 2%.
  // A third tier that fails AA is not a third tier.
  // ...and in light it is LITERALLY --muted, which is why it moves with it.
  // It was written out as #707274 rather than referencing the base, so
  // darkening --muted above silently split the two apart and left --faint
  // alone at 4.04:1 on the card. Same value, stated once.
  set('--faint', isLight ? mutedInk : tint(mutedInk, 0.98));
  set('--line', isLight ? LINEN.line : c.border);
  set('--line-soft', isLight ? tint(LINEN.line, 0.7) : tint(c.border, 0.55));
  // The one secondary button's edge in light (Linen, B), a step deeper than
  // a panel's so a recessed button reads on its panel. Dark has no such
  // recipe; it is --line there so the token is never undefined.
  set('--line-strong', isLight ? '#CBC1B1' : c.border);
  // ── The segmented switch (Jump to's Create / Plan / The Day / After) ──
  // Its track and lit segment were hex in styles.css (#17181b, #33363b), so
  // light theme kept a dark track under moded ink: "Plan" 1.58:1, the rest
  // 3.27:1 (design audit 2, 11/20/2026). Both come from the neutral ramp now.
  // Dark is within a step of what it painted; light is the recessive surface2
  // track. The lit segment wears the one selected state (--sel-bg, styles.css;
  // design batch 4), so --seg-on is gone.
  set('--seg-track', isLight ? LINEN.field : carbonNeutral.deep.panel);
  // The one selected state (styles.css :root --sel-*). Linen (B): selection
  // is a warm-white chip with a steel line, never the steel wash an ordinary
  // button wears, so the selected tab and "Copy the list" stop looking alike.
  set('--sel-bg', isLight ? LINEN.panel : 'var(--steel-tint)');
  set('--sel-line', isLight ? bundle.steelBlue : 'var(--steel-soft)');

  // ── Identity: locked steel-blue (mode-independent) + the CTA gradient ──
  set('--steel', bundle.steelBlue);
  set('--steel-dark', bundle.steelBlueDark);
  // --steel-soft carries vendor/logistics status pill TEXT on --steel-tint;
  // at the palette's #6F8794 that ran ≈3.8:1 (fails 4.5). Overridden here to a
  // lighter steel that clears 4.5 on the tint — set as a literal (not the
  // palette base) on purpose, so the shared --sheen material detail, which also
  // derives from steelBlueMuted, is left untouched (per-screen audit + brand-lock).
  //
  // "ON CARBON" IS THE WHOLE PROBLEM IN LIGHT (2026-09-29). The comment above
  // names its ground and it is a dark one; on the light page this literal read
  // 2.49:1. It is the fifth token that never branched on the mode, and the one
  // that survived the first sweep because the other four accounted for 54 of
  // the 57 failures and this one for 3.
  //
  // In light the correction runs the OTHER WAY. Legible-on-the-tint means
  // LIGHTER against carbon and DARKER against a pale steel tint (#dce1e5),
  // so light takes a deeper steel rather than a softer one. Measured 5.27:1
  // on the tint over --bg and 6.53:1 on --bg itself — chosen for margin, not
  // for the first value that squeaked past: the nearest passing candidate
  // cleared the tint by 0.02, which is a rounding error, not a floor.
  // Warm ground (ruling 25): #455d6a read 4.45 on its tint over the light
  // glow's top stop; #435a67 is 4.62 there, 6.36 on --bg.
  // Dark (owner, 11/21/2026, option C): #8AA3B0 read 4.48 at the steel glow's
  // top stop over a sheet; one unit up, #8BA4B1, is 4.53. Only --steel-soft
  // moves: dsColor.text.onTint stays for its other consumers.
  // Linen (B): one secondary steel, the same value as --ink-soft. Dark: see
  // DARK_STATUS (#8BA4B1 read 4.08 on its tint under the glow's top stop).
  // STATUS IN SOLID CHIPS (owner, 12/5/2026, option B): the link steel is its
  // own color again, split from --ink-soft (textInks.js LINEN.link).
  set('--steel-soft', isLight ? LINEN.link : DARK_STATUS_B.link);
  // Light takes a lighter wash (owner ruling 25, warm ground): the identity
  // steel on its own α .16 tint read 4.31:1 over the warm --bg; α .12 is 4.55
  // there and 5.14 on a white panel. The steel itself does not move.
  // Light: a solid chip (option B), 7.01 under the link steel.
  set('--steel-tint', isLight ? LINEN.linkChip : tint(bundle.steelBlue, 0.16));
  // A LETTER BADGE IS NOT A LINK (owner, PR #504): the shopping list's group
  // monograms (F, S) keep the pre-split look, the secondary steel on the
  // steel wash, instead of the link blue on its solid chip.
  set('--badge-ink', isLight ? LINEN.steelInk : DARK_STATUS_B.badgeInk);
  set('--badge-tint', tint(bundle.steelBlue, isLight ? 0.10 : 0.16));
  // Audit S1: steel was doing triple duty — identity, selection, AND the
  // "in progress" status tier (booked / renting / vendor-mid …), so a host
  // couldn't tell a status pill from a selected chip. --progress carries ONLY
  // the in-progress tier, freeing steel to mean identity + selection. A muted
  // LAVENDER (not a warm slate — that read too close to the steel blue): clearly
  // violet, distinct from steel/green/amber/red/grey, and matte enough for the
  // palette. Clears 4.5:1 on card (6.9), tint-over-card (5.4), and band (4.9).
  // Promoted to the design system 2026-08-18 as color.status.inProgress —
  // read from there rather than re-declaring the literal here, so the tier has
  // one source. The reasoning above stays: it is why the token exists.
  // LIGHT THEME (live axe 11/13/2026): the same lavender measured 2.18:1 on
  // light surfaces — the one token PR #117's light pass missed. A deeper
  // violet of the same hue clears 5.5:1 there; dark keeps the system value.
  // Warm ground (ruling 25): #6E5A8A read 4.12 on its own tint over the light
  // glow's top stop; #65537f is 4.61 there.
  const progress = isLight ? LINEN.progress : DARK_STATUS.progress;
  set('--progress', progress);
  set('--progress-tint', isLight ? LINEN.progressChip : tint(progress, 0.12));
  // Overhead-light material response (brand direction, splash work 2026-07-11):
  // surfaces catch the canvas's top glow as a 1px top sheen. Derived from the
  // steel anchor — same light source as the canvas glow (--canvas-glow).
  set('--sheen', tint(bundle.steelBlueMuted, 0.10));
  // ── THE CANVAS GLOW (owner ruling 11/20/2026; design batch 3, 11/21/2026) ──
  // One steel glow from the top of the screen, sized to the screen height.
  // Doctrine: docs/claude-skills/02_STUDIO_MATTE_UI_STANDARD.md § Canvas glow
  // and § Gradients. .app paints it on every stage and .sheet lets it read
  // through. It is the board's glow as it shipped (styles.css .app-elegant,
  // 150% x 500px at a 844px-tall phone); 500px became 59vh so it scales with
  // the screen. The hue is that glow's own steel, #56748C. The Day and the
  // ?elegant=0 board used a weaker 300px glow and now take this one too.
  //
  // LIGHT IS A WARM WASH (owner ruling 25, 11/21/2026, "W1"): the light canvas
  // is warm, and its glow is a faint warm wash in the same one token. Dark keeps
  // the steel glow above.
  set('--canvas-glow', isLight
    ? 'radial-gradient(150% 59vh at 50% -80px, rgba(196,170,130,.10) 0%, rgba(196,170,130,.03) 45%, transparent 75%)'
    : `radial-gradient(150% 59vh at 50% -70px, ${tint('#56748C', 0.30)} 0%, ${tint('#56748C', 0.09)} 40%, transparent 74%)`);
  // ── THE PRIMARY IS LIT FROM THE TOP (owner, 11/20/2026) ─────────────────────
  // The owner chose this over the flat fill from a rendered comparison on the
  // live site. Doctrine: docs/claude-skills/02_STUDIO_MATTE_UI_STANDARD.md
  // § "Gradients — exactly three, each a named token". Amend the standard, not
  // this comment. --cta-lift is its edge: a top highlight and a small shadow.
  set('--cta-grad', `linear-gradient(180deg, ${bundle.steelBlueCtaLight} 0%, ${bundle.steelBlueGradientTop} 52%, ${bundle.steelBlueCtaDeep} 100%)`);
  set('--cta-lift', `inset 0 1px 0 ${tint(dark.textPrimary, 0.14)}, 0 1px 2px ${tint(bundle.carbonBody, 0.35)}`);
  // The LABEL on any steel fill (--cta-grad, --steel). Both fills are the same
  // in both themes, so their label must be too: the moded --carbon-text / --ink
  // went to #0d0f12 in light and read 3.26:1 on the primary (3.17 on --steel).
  // Dark's textPrimary, the value dark already painted: 5.16 on #4E6877, 5.31
  // on #4c6675, 5.32 under the .cta hover's brightness(1.07) (measured).
  set('--on-steel', dark.textPrimary);

  // ── Status anchors (Dark calibrations) ──
  set('--ok', isLight ? LINEN.ok : DARK_STATUS_B.ok);
  // Dark green-ink for text ON the --ok fill (the all-quiet NEXT tile). Tokenized
  // (was a #0d2018 literal) — 6.2:1 on the green. (Color audit T2.)
  // Light (option B, 12/5/2026): the deep --ok fill takes the panel's warm
  // white, 8.75:1; the dark ink there read 2.28 (the checked-off toast).
  set('--on-ok', isLight ? LINEN.panel : '#0d2018');
  // THE TOAST'S OWN PAIR (owner, PR #504: "slightly too dark"): a lighter
  // green than the --ok text green, its text and the Undo's chip in
  // --toast-ink, the Undo's label in --toast-bg. 7.02 light, 9.83 dark.
  set('--toast-bg', isLight ? LINEN.toastBg : DARK_STATUS_B.toastBg);
  set('--toast-ink', isLight ? LINEN.panel : DARK_STATUS_B.toastInk);
  // ── THE PROGRESS STRIPS (owner, 11/22/2026: "Green should pop more for the
  // progress") ──────────────────────────────────────────────────────────────
  // The seven strips under the board's ask ("5 of 7 · Food and Vendors open")
  // were --ok at .95 for done and --steel-soft at .75 for open: in dark both
  // sat near one lightness, so done and open differed by hue alone. Done is
  // now a fuller green (green = done only), open a recessive neutral that
  // still shows the denominator. Gate: statusInkClearsItsTint (done 3:1 on
  // every ground, 2:1 against open; open 1.3:1 on its ground).
  // ONE BAR GREEN (option B, 12/5/2026): every done segment, the budget
  // bar's bought part, its legend dot and a checked box read this one token.
  set('--seg-done', isLight ? LINEN.barGreen : DARK_STATUS_B.barGreen);
  set('--seg-open', isLight ? LINEN.segOpen : tint(mutedInk, 0.35));
  // YOU ARE HERE: the segment the Next step is about, a steel bar with a
  // caret under it, in place of the ink bar (option B).
  set('--seg-now', isLight ? LINEN.now : DARK_STATUS_B.now);
  // What is still to come on a bar (the budget bar's still-expected part,
  // an open part's outline): a cool hue-true track, not the warm meta gray.
  set('--bar-track', isLight ? LINEN.track : DARK_STATUS_B.track);
  // Status-pill TEXT (--ok on --ok-tint) ran 4.35:1 at α=0.14 — large-text-only.
  // Lightened the tint to α=0.10 (a subtler wash) → 4.64:1, clearing small-text
  // AA for the pill label without touching the green itself (2026-07-13 audit).
  // Dark α .10 -> .07: the meta gray on the green "Free while in preview"
  // panel read 4.39:1 at the glow's top stop (lane F re-run, 11/22/2026).
  // Solid chips in both themes (option B, 12/5/2026).
  set('--ok-tint', isLight ? LINEN.okChip : DARK_STATUS_B.okChip);
  set('--warn', isLight ? LINEN.warn : DARK_STATUS_B.warn);
  // Audit I2: was α 0.15 while --ok-tint/--danger-tint are 0.10 — amber chips
  // rendered visibly denser than green/red beside them. Normalized to 0.10.
  // Light: the honey chip is OPAQUE, so it reads the same on a panel and on
  // the page (Linen, B). Dark keeps the 10% wash.
  set('--warn-tint', isLight ? LINEN.honey : DARK_STATUS_B.warnChip);
  // WEATHER GLYPH TONES (owner, 11/18/2026: "Color on light is dirty or
  // muted", then "Still a bit dark"; picked B from a four-step ladder). The
  // glyphs first borrowed --warn and --steel-soft, which light mode darkens
  // for TEXT (4.5:1): a brown amber and a slate steel. On light they now take
  // the same two hues bright: #E89A2C amber (2.17:1 on --bg) and #5294BF steel
  // (3.11:1). The amber sits under the 3:1 graphics floor (WCAG 1.4.11) on
  // purpose: the color is not what carries the meaning — every glyph is
  // aria-hidden beside words that say the forecast, and its cloud and
  // outlines stay in --muted (5.11:1), so the shape reads without the color.
  // Dark keeps the amber and the light steel it already reads in (8.46 /
  // 6.91 on --bg). Glyphs only: never text, never a status fill.
  set('--wx-sun', isLight ? '#E89A2C' : bundle.amber);
  set('--wx-fall', isLight ? '#5294BF' : dsColor.text.onTint);
  // --danger is the danger TEXT/accent color (severity tags, alert headlines,
  // risk labels, the danger pill). dangerRed was lightened in the palette so
  // this clears 4.5:1 on --danger-tint and on the card. --danger-solid keeps the
  // original deep red for the ONE place danger is a solid fill behind light text
  // (the alert banner) — lightening that fill would have dropped its white-text
  // contrast (per-screen audit cross-cutting fix).
  set('--danger', isLight ? LINEN.brick : DARK_STATUS.danger);
  // Same small-text fix as --ok-tint: the tint dropped α 0.14 → 0.10 for the
  // danger pill/label text. WAVE-6 CORRECTION: the "4.42:1 → 4.78:1" figures
  // this comment used to carry did not reproduce. Measured (WCAG relative
  // luminance, dangerRed #F27A70, α=0.10 composited): 5.27:1 over --card,
  // 4.82:1 over --bg-band, 6.71:1 over --carbon — all clear 4.5:1.
  set('--danger-tint', isLight ? LINEN.brickChip : tint(bundle.dangerRed, 0.10));
  // Light: risk is SOLID brick under white (Linen, B), 7.64:1.
  set('--danger-solid', isLight ? LINEN.brick : bundle.dangerSolid);
  // THE HONEY CHIP, ONE VALUE IN BOTH THEMES (owner, 11/22/2026): where a
  // warning sits inside calm copy (the create screen's type guess), the
  // signal is an umber-on-honey chip, not orange body text. 7.65:1.
  set('--honey', LINEN.honey);
  set('--on-honey', LINEN.warn);
  // The "9" count badge in "Then, in order": dark's own #1a2228 (unchanged),
  // and warm black under a warm-white label in light, where the dark literal
  // read 2.22:1 (Linen, B).
  set('--count-badge', isLight ? LINEN.ink : '#1a2228');
  // The sheet and search scrims. Dark keeps its black washes; light's are a
  // warm umber, so a scrim over linen reads warm, not gray (owner, 11/22).
  set('--scrim', isLight ? tint('#2E2214', 0.42) : 'rgba(0,0,0,.42)');
  set('--scrim-deep', isLight ? tint('#2E2214', 0.55) : 'rgba(6,9,12,.55)');
  // The label on that solid risk fill: warm white, 7.6:1 on brick. Dark's
  // banner already labels its fill with --ink, which is this value there.
  set('--on-danger', isLight ? LINEN.panel : bundle.textPrimary);
  // WAVE-6 AA REPAIR: danger TEXT on dark grounds gets its OWN token so text
  // legibility never rides on the fill anchors (--danger/--danger-solid are
  // fills/accents and stay untouched — dimming them would break the alert
  // banner's white-on-red). The day-of stack's critical text (the tier word
  // chip on --bg-band, the critical alert headline on --danger-tint) reads
  // this. A literal on purpose, one step lighter than dangerRed — same move
  // as --steel-soft above. Measured: 6.40:1 on --bg-band; on danger-tint(.10)
  // 6.01:1 over --card, 5.50:1 over --bg-band, 7.66:1 over --carbon — every
  // ground clears small-text AA (4.5:1) with margin.
  //
  // Every measurement in the paragraph above is a DARK measurement — --bg-band
  // and --carbon are dark grounds, and a literal chosen against them reads
  // 2.36:1 on the light page. Light takes the danger accent itself (5.11 on
  // --bg, 4.68 on --bg-band): the "one step lighter" refinement is a
  // dark-ramp move, and repeating it in light would soften the value in the
  // direction that costs contrast rather than the one that adds it.
  set('--danger-text', isLight ? LINEN.brick : DARK_STATUS.danger);

  // ── The Day: Dark Standard Carbon ramp ──
  // Light: The Day reads linen too (owner, 11/22/2026: "Light theme is
  // blue"). The carbon ramp's light step was cool (#e4ecf3 page, #b9cedf
  // edge); it now takes the same page, panel and edge as every other view.
  set('--carbon', isLight ? LINEN.page : bundle.carbonBody);
  set('--carbon-panel', isLight ? LINEN.panel : bundle.carbonPanel);
  set('--carbon-line', isLight ? LINEN.line : bundle.carbonBorder);
  set('--carbon-text', bundle.textPrimary);
  // Light: The Day's eyebrows and "ongoing" read #6b6f74 on the light carbon
  // body #e4ecf3, 4.24:1 (design audit 2). They take --muted's light ink,
  // 4.55:1 there; dark is unchanged.
  set('--carbon-muted', isLight ? mutedInk : DARK_TEXT.carbonMuted);
  // ── THE CARBON PANEL (doctrine 02 § Gradients, the third of exactly three;
  // design batch 3, 11/21/2026). Was written inline on .day-node. It reads
  // the two carbon tokens above, so it follows the theme with them.
  set('--carbon-panel-grad', 'linear-gradient(150deg, var(--carbon-panel) 0%, var(--carbon) 70%)');
  set('--steel-muted', bundle.steelBlueMuted);
  // Secondary text ON A FIXED CARBON STAGE — the creation reveal, whose ground
  // is #0d1014 in BOTH themes. Deliberately not moded: every moded text token
  // goes dark in light and lands ~2.7-3.5:1 there. 6.87:1 on the stage base,
  // 5.44:1 on its glow peak (stage-4 P1, M1).
  set('--carbon-ink-soft', dsColor.text.secondary);
  // The rest of the reveal's text, on the same fixed stage and for the same
  // reason. Both are the values dark already painted, so dark is unchanged and
  // light stops painting dark ink on carbon (name 1.01:1, buttons 2.75-3.26:1).
  set('--carbon-ink', dark.textPrimary);          // event name, primary button label
  set('--carbon-steel-soft', dsColor.text.onTint); // eyebrow, quiet button labels
  // The steel wash on the same fixed stage (the reveal's Skip, a quiet
  // button's hover, here and on the welcome): dark's --steel-tint in both
  // themes. Light's --steel-tint is a solid light chip (option B, PR #504),
  // which put --carbon-steel-soft at 2.05:1 under a hovered "Check and share
  // invite" (revealTextLegible) and the Skip at 1.13:1.
  set('--carbon-steel-tint', tint(dark.steelBlue, 0.16));

  // ── FIXED VALUES, NAMED AT WHAT THEY PAINT TODAY (design batch 3b, 11/21/2026)
  // Each was a literal repeated across styles.css and the JSX, in one role. They
  // are named at their exact values, so nothing on screen moved, and none is
  // moded: every one painted the same in light and dark before it had a name.
  // Change a value here and every site follows; do not add a near value beside
  // one of these, snap to it.
  //
  // The shadow scale: black at the four alphas the drop and inner shadows use.
  set('--shadow-40', 'rgba(0,0,0,.4)');
  set('--shadow-50', 'rgba(0,0,0,.5)');
  set('--shadow-55', 'rgba(0,0,0,.55)');
  set('--shadow-60', 'rgba(0,0,0,.6)');
  // White hairlines: a 1px light line or top highlight on a dark surface.
  set('--hair-05', 'rgba(255,255,255,.05)');
  set('--hair-07', 'rgba(255,255,255,.07)');
  set('--hair-08', 'rgba(255,255,255,.08)');
  set('--hair-14', 'rgba(255,255,255,.14)');
  // The raised key's dark bottom edge (the board's primary and the pick).
  set('--key-edge', '#06080b');
  // ── THE DEPTH LOOK'S OWN SURFACES (owner, 12/9/2026 7:32 AM) ──────────────
  // "We must not be using the same tokens for color, shadow, etc." The ?neu=1
  // rules built depth from the app's carbon (--bg #141518 under a --card
  // #1E1F22) and a white-mixed highlight, with the slate --steel as the light:
  // not the approved canvas. These are the canvas's own values (gen/build.py
  // .rz/.in/.pulse; gen/light.py for light), read only under [data-neu]
  // (neu.css), so the app without the flag is untouched.
  // One source (owner 12/9 9:09 AM, "tokenizing as we build"): neuTokens.json, which the design canvas reads too.
  const NEU = NEU_TOKENS.color[isLight ? 'light' : 'dark'];
  const NEU_DARK = NEU_TOKENS.color.dark;
  // THE DAY'S PHASES, AS TINTS (owner 12/11: the dial's inlay is coloured by the kind of step). One hue per phase
  // lib/dayPhases derives (Setup, Doors, The event, Send-off); the inlay mixes it faintly into the well.
  // Owner 12/11: the same hues on the same LIGHT base in both themes, so a phase reads as one colour in light and
  // dark. The inlay is a lit disc set into the dial; its words use the light ink so they still read on it in dark.
  // THE DAY'S OWN LIGHT (owner screenshot 12/11 02:51, "wrong color", "gradient in direction of day"): the hues run
  // like the day itself, morning gold → daylight blue → evening violet → night slate. The old setup #B06400 read brown
  // on the dark page; this gold stays clean in both themes. The dial draws them as ONE gradient along the ring.
  const PHASE = { setup: '#E5A21C', doors: '#2F8CFF', program: '#8A5CF0', wrap: '#6B7380' };
  const DIAL_BASE = NEU_TOKENS.color.light;
  set('--neu-dial-base', DIAL_BASE.well);
  set('--neu-dial-ink', DIAL_BASE.ink);
  set('--neu-dial-ink2', DIAL_BASE.ink2);
  set('--neu-dial-muted', DIAL_BASE.muted);
  set('--neu-dial-spec', DIAL_BASE.spec);
  set('--neu-dial-sh', DIAL_BASE.shDark);
  set('--neu-dial-hi', DIAL_BASE.shLight);
  set('--neu-phase-setup', PHASE.setup);
  set('--neu-phase-doors', PHASE.doors);
  set('--neu-phase-program', PHASE.program);
  set('--neu-phase-wrap', PHASE.wrap);
  set('--neu-c-page', NEU.page);
  set('--neu-c-well', NEU.well);
  set('--neu-c-sh-dark', NEU.shDark);
  set('--neu-c-sh-light', NEU.shLight);
  set('--neu-c-sh-deep', NEU.shDeep);
  set('--neu-c-sh-light2', NEU.shLight2);
  // The parts bar and the plate of Next step on a desktop (canvas NV1-D): done and open segments, the plate's shadow, the brightest ink.
  set('--neu-c-seg-open', NEU.segOpen);
  set('--neu-c-seg-done', NEU.segDone);
  set('--neu-c-sh-hero', NEU.shHero);
  set('--neu-c-ink-hi', NEU.inkHi);
  set('--neu-c-edge', NEU.edge);
  set('--neu-c-edge-hi', NEU.edgeHi);
  // The specular point on a light's lens (owner 12/10, "still not real"): white in both themes.
  set('--neu-c-spec', NEU.spec || NEU.edgeHi);
  // THE LOWER RIM (owner 12/10 5:34 AM, canvas C1 light: "more dimension on edge"): in light a raised key has a dark
  // 1px rim on its lower right as well as the white one on its upper left; dark has only the upper one.
  set('--neu-c-rim-lo', isLight ? NEU.edge : 'transparent');
  // THE RIMS (neuTokens.json rim): which side of a plate or a well carries the 1px line, per theme.
  // A rim is a FAN of inset offsets, one per direction in rim.fan (unit vectors), not one (d, d) offset: a single diagonal offset
  // is d thick on a straight edge but d*sqrt(2) on the diagonal of a rounded corner, so the hairline swelled into a sharp bright
  // spot at every raised corner (owner 12/15). The union of the fan is d*max(cos) thick at every angle (within ~3.5% with the four in rim.fan).
  { const R = NEU_TOKENS.rim[isLight ? 'light' : 'dark'];
    const fan = (d, color) => NEU_TOKENS.rim.fan.map(([ux, uy]) => `inset ${+(d * ux).toFixed(3)}px ${+(d * uy).toFixed(3)}px 0 ${color}`).join(', ');
    const rim = (list) => list.map(([d, c]) => fan(d, NEU[c])).join(', ');
    set('--neu-c-rim-raise', rim(R.raise)); set('--neu-c-rim-carve', rim(R.carve));
    // The same hairlines for the state recipes (neu-states.css, neu-over.css, neu.css) that used to spell `inset 1px 1px 0 <color>` themselves:
    // the lit top-left line, its 70% form, the light-only lower-right shade line, and the plain edge line.
    set('--neu-c-rim-hi', fan(1, NEU.edgeHi)); set('--neu-c-rim-hi-soft', fan(1, `color-mix(in srgb, ${NEU.edgeHi} 70%, transparent)`));
    // the dark bottom lip: a straight inset line at the bottom edge (rim.dark.bottom), NOT in rim-raise (a lit key's accent lip sits there)
    const bottom = (R.bottom || []).map(([d, c]) => `inset 0 ${+(-d).toFixed(3)}px 0 ${NEU[c]}`).join(', ');
    set('--neu-c-rim-bottom', bottom || 'inset 0 0 0 0 transparent');
    // the neutral lip's band is as wide as the dark shade line (rim.dark.bottom); light keeps the status lip width (--neu-lip-w)
    set('--neu-lip-neutral-w', R.bottom ? `${Math.max(...R.bottom.map(([d]) => d))}px` : 'var(--neu-lip-w, 3px)');   // the band is as wide as the widest line (the 1px catch line paints over the band's last row)
    set('--neu-c-rim-lo-line', isLight ? fan(-1, NEU.edge) : (bottom || 'inset 0 0 0 0 transparent')); set('--neu-c-rim-edge', [fan(1, isLight ? NEU.edge : NEU.edgeSoft), bottom].filter(Boolean).join(', ')); }
  set('--neu-c-line', NEU.line);
  set('--neu-c-ink', NEU.ink);
  // THE LIT KEY'S FACE (owner 12/11, Light-NV1): a 145deg keyTop→keyBottom gradient, so the one next thing reads as a lifted key, not a flat panel.
  set('--neu-c-key-face', `linear-gradient(145deg, ${NEU.keyTop}, ${NEU.keyBottom})`);
  set('--neu-c-ink2', NEU.ink2);
  set('--neu-c-muted', NEU.muted);
  set('--neu-c-faint', NEU.faint);
  set('--neu-c-accent', NEU.accent);
  // Every selection / current bar (neuTokens.bar.color names the color key; default accent): one variable, so the accent moves every bar.
  set('--neu-c-bar', NEU[NEU_TOKENS.bar.color]);
  // THE BIG CONTROL'S GLOW (neuTokens.selGlow; owner 12/19/2026): light is stronger than dark, so it reads as clearly on the light plate.
  // DIRECTIONAL RING (owner 12/24/2026): positive offsets draw the top and left lines at the weak mix, negative offsets the bottom and right lines at the strong mix; an outer spill layer only when selGlow.spill.blur > 0 (variant B).
  { const G = NEU_TOKENS.selGlow, th = isLight ? 'light' : 'dark', bar = NEU[G.color[th]], cm = (pct) => `color-mix(in srgb, ${bar} ${pct}%, transparent)`;
    // --neu-sel-glow: the side rail, Your plan and the phone tab pill. --neu-sel-glow-key: chosen buttons (selGlow.key, owner 12/28/2026).
    const layers = (spread, glowMix) => [`inset ${G.ring}px ${G.ring}px 0 0 ${cm(G.ringMix[th].weak)}`, `inset -${G.ring}px -${G.ring}px 0 0 ${cm(G.ringMix[th].strong)}`, `inset 0 0 ${G.blur[th]}px ${spread}px ${cm(glowMix)}`,
      ...(G.spill.blur > 0 ? [`0 0 ${G.spill.blur}px ${G.spill.spread}px ${cm(G.spill.mix)}`] : [])].join(', ');
    set('--neu-sel-glow', layers(G.spread[th], G.glowMix[th]));
    set('--neu-sel-glow-key', layers(G.key.spread[th], G.key.glowMix[th])); }
  // Words on a filled accent pill (owner 12/11 pop-up card): deep ink, 7:1 on the accent.
  set('--neu-c-on-accent', NEU.onAccent);
  // Focus rings draw in the focus token itself: ONE colour, so the ring that renders is the one the 3:1 gate (theDepthLookIsAccessible) measures.
  // (Light's old #087FFF ring measured 2.56 to 3.0 on the lit key, dock tab, tokens, Search and Mark all, 12/12.)
  set('--neu-c-focus-ring', NEU.focus);
  set('--neu-c-accent-40', `rgba(${NEU.accentRgb},.4)`);
  set('--neu-c-accent-80', `rgba(${NEU.accentRgb},.8)`);
  set('--neu-c-accent-30', `rgba(${NEU.accentRgb},.3)`);
  set('--neu-c-accent-70', `rgba(${NEU.accentRgb},.7)`);
  // The lip along a lit key's bottom edge: the accent at neuTokens.lit.lip (light .85, dark .4). Light's .4 composited to 1.36:1 on the key face (owner 12/14, "desaturated").
  set('--neu-c-accent-lip', `rgba(${NEU.accentRgb},${NEU_TOKENS.lit.lip[isLight ? 'light' : 'dark']})`);
  // THE ONE LIT KEY, from the tokens (neuTokens.json lit + motion.dur.litBreath; owner 12/9 7:59 PM "needs tokenized").
  const LIT = NEU_TOKENS.lit;
  set('--neu-lit-breath', NEU_TOKENS.motion.dur.litBreath + 'ms');
  set('--neu-led-size', LIT.led.size + 'px');
  set('--neu-glow-op-min', String(LIT.glow.opacityMin[isLight ? 'light' : 'dark']));
  set('--neu-glow-op-max', String(LIT.glow.opacityMax));
  set('--neu-glow-blur', LIT.glow.blur + 'px');
  set('--neu-glow-h', LIT.glow.height + 'px');
  set('--neu-glow-inset', LIT.glow.inset);
  set('--neu-glow-drop', '-' + LIT.glow.drop + 'px');
  set('--neu-rm-op-min', String(LIT.reducedMotion.opacityMin));
  set('--neu-rm-op-max', String(LIT.reducedMotion.opacityMax));
  // WEATHER MOTION AND THE ALERT'S EDGE (neuTokens motion.dur.wx*, glyph.weather; owner 12/28/2026).
  { const D = NEU_TOKENS.motion.dur, W = NEU_TOKENS.glyph.weather;
    set('--neu-wx-loop', D.wxLoop + 'ms'); set('--neu-wx-after', D.wxAfter + 'ms'); set('--neu-wx-step', D.wxStep + 'ms');
    set('--neu-wx-loops', String(W.loops)); set('--neu-wx-drop', W.drop + 'px'); set('--neu-wx-ring-w', W.ringW[isLight ? 'light' : 'dark'] + 'px'); }
  set('--neu-c-ok', NEU.ok);
  set('--neu-c-warn', NEU.warn);
  set('--neu-c-warn-light', NEU.warnLight);
  set('--neu-c-danger', NEU.danger);
  set('--neu-c-night', NEU.night);
  // SCREEN OFF IS BLACK IN BOTH THEMES (canvas 07 Screensaver; NeuScreenOff.jsx): the dark canvas's night and inks,
  // whatever the theme, because the screen is "off" on the table.
  set('--neu-c-off', NEU_DARK.night);
  // THE CARBON STAGE IS DARK IN BOTH THEMES (owner screenshot 12/9 10:25 PM, light theme: the creation reveal's keys
  // were light-plate keys on the dark stage, words gone). The dark canvas tokens, always, as --neu-d-*; neu.css points
  // the stage's own --neu-c-* at them, so a key on the stage is a dark-plate key whatever the theme.
  set('--neu-d-page', NEU_DARK.page);
  set('--neu-d-well', NEU_DARK.well);
  set('--neu-d-night', NEU_DARK.night);
  set('--neu-d-sh-dark', NEU_DARK.shDark);
  set('--neu-d-sh-light', NEU_DARK.shLight);
  set('--neu-d-sh-deep', NEU_DARK.shDeep);
  set('--neu-d-sh-light2', NEU_DARK.shLight2);
  set('--neu-d-edge', NEU_DARK.edge);
  set('--neu-d-edge-hi', NEU_DARK.edgeHi);
  set('--neu-d-edge-soft', NEU_DARK.edgeSoft);
  set('--neu-d-line', NEU_DARK.line);
  set('--neu-d-ink', NEU_DARK.ink);
  set('--neu-d-ink2', NEU_DARK.ink2);
  set('--neu-d-muted', NEU_DARK.muted);
  set('--neu-d-faint', NEU_DARK.faint);
  set('--neu-d-dim', NEU_DARK.dim);
  set('--neu-d-hint', NEU_DARK.hint);
  set('--neu-d-accent', NEU_DARK.accent);
  set('--neu-d-accent-ink', NEU_DARK.accentInk);
  set('--neu-d-accent-40', `rgba(${NEU_DARK.accentRgb},.4)`);
  set('--neu-d-accent-80', `rgba(${NEU_DARK.accentRgb},.8)`);
  set('--neu-d-accent-30', `rgba(${NEU_DARK.accentRgb},.3)`);
  set('--neu-d-accent-70', `rgba(${NEU_DARK.accentRgb},.7)`);
  set('--neu-c-off-ink', NEU_DARK.ink);
  set('--neu-c-off-muted', NEU_DARK.muted);
  set('--neu-c-off-line', NEU_DARK.line);
  set('--neu-c-dim', NEU.dim);
  set('--neu-c-hint', NEU.hint);
  set('--neu-c-accent-ink', NEU.accentInk);
  // THE SELECTED TILE'S INK (owner 12/15/2026 19:24, "tick the accent a tad lighter"): the icon and label of the selected rail place, rail tile and plan tile. One token; a theme with none (dark) keeps accentInk, which is already the bar's own blue.
  set('--neu-c-selected-ink', NEU.selectedInk || NEU.accentInk);
  // Focus rings and selected edges (3:1 on page and well, both themes); never the accent light.
  set('--neu-c-focus', NEU.focus);
  // GLYPH WEIGHT (canvas Glyphs board: 16 grid, 1.3 stroke): one token, read by `.gl` under [data-neu] (neu.css).
  set('--neu-gl-stroke', String(NEU_TOKENS.glyph.stroke.key));
  set('--neu-gl-stroke-mark', String(NEU_TOKENS.glyph.stroke.mark));
  set('--neu-gl-row', GLYPH_SIZES.row + 'px');
  set('--neu-gl-tick', glyphMask('tick'));
  // RADII, TYPE, SPACE AND CONTROL SIZES, ONE LOOP (neuTokens.radius / .type / .space / .size; owner 12/12 01:33,
  // "always systematic, one source, tokenize"). --neu-r-key, --neu-ty-body, --neu-sp-gap, --neu-sz-cta, … : a new
  // token in the JSON needs no code here. 999 is the pill, written as 999px.
  for (const [group, prefix] of [['radius', 'r'], ['type', 'ty'], ['space', 'sp'], ['size', 'sz']]) {
    for (const [k, v] of Object.entries(NEU_TOKENS[group] || {})) if (typeof v === 'number') set(`--neu-${prefix}-${k}`, v + 'px'); else if (k[0] !== '$') set(`--neu-${prefix}-${k}`, v);   // a string is a value with its own unit (rem)
  }
  // STACKING ORDER (neuTokens.layer): --neu-z-railPin and any later layer, unitless. Only the layers named in neuTokens.layer come from here (the rail's pinned doors today); the z-indexes elsewhere in the CSS are still raw.
  for (const [k, v] of Object.entries(NEU_TOKENS.layer || {})) if (typeof v === 'number') set(`--neu-z-${k}`, String(v));
  // The dock's frosted glass (neuTokens.glass): the plate's alpha, the blur behind it and how vivid it keeps what it frosts.
  { const G = NEU_TOKENS.glass; set('--neu-glass-alpha', G.alpha + '%'); set('--neu-glass-blur', G.blur + 'px'); set('--neu-glass-sat', G.saturate + '%'); }
  // THE LIGHTS ARE LIGHTS, NOT TEXT (owner screenshot, 12/9 7:41 AM, light):
  // the plan's dots wore the text inks (--ok #0A562C, --warn #532B04), built
  // for words on linen, so "needs you" read as a brown dot. The canvas's lights:
  // dark #5DBE8A / #E3A54A / #E5675E; light #1F7A4C / #F0A12E / #B3261E.
  set('--neu-c-led-ok', NEU.ok);
  set('--neu-c-led-warn', NEU.warnLight);
  // (B) the ring that keeps a full-amber light amber on the pale plate (light);
  // in dark the ring is the light itself, so nothing changes there.
  set('--neu-c-led-warn-ring', NEU.warnRing);
  set('--neu-c-led-danger', NEU.danger);
  // THE MONEY WELL'S GREYS (neuTokens.well; owner 12/10 9:41 PM, option Q): each layer is the ink mixed into the
  // page, from inkFrom at the bottom to inkTo at the top, so light and dark each read deep at the bottom.
  { const W = NEU_TOKENS.well[isLight ? 'light' : 'dark']; set('--neu-well-ink-from', W.inkFrom + '%'); set('--neu-well-ink-to', W.inkTo + '%'); set('--neu-well-h', NEU_TOKENS.well.height + 'px'); set('--neu-well-deep-label', NEU[W.deepLabel]); set('--neu-well-light-label', NEU.ink); }
  // STATUS, FROM ONE PLACE (neuTokens.status): done, needs you and now, each one token; the tints are the same hue
  // washed (status.tintPct) for fills behind ink words.
  const ST = NEU_TOKENS.status;
  set('--neu-status-done', NEU[ST.done]);
  set('--neu-status-needs', NEU[ST.needs]);
  set('--neu-status-now', NEU[ST.now]);
  // The status INK (neuTokens.status.ink / inkOn): the color of a status tile's icon and copy, one per STATUS word. A state's icon wears it only if it
  // clears inkIconMin (4.5:1; owner 12/17/2026 chose candidate F: light amber icon is the normal tile ink, amber stays on the dot and lip) on the page plate and its copy only if it clears inkTextMin (owner 12/16 02:41: light amber copy is the normal tile ink, no hairline); the lists go on <html> and neu-dot.css reads them.
  { const lumOf = (h) => { const f = (i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
    const ratioOn = (h) => { const a = lumOf(h), b = lumOf(NEU.page); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const icon = [], text = [];
    for (const st of Object.values(STATUS)) {
      const hex = NEU[ST.ink[st.key]]; set(st.ink, hex);
      if (ST.inkOn[st.key] && ratioOn(hex) >= ST.inkIconMin) icon.push(st.key);
      if (ST.inkOn[st.key] && ratioOn(hex) >= ST.inkTextMin) text.push(st.key);
    }
    const root = document.documentElement; root.setAttribute('data-status-ink-icon', icon.join(' ')); root.setAttribute('data-status-ink-text', text.join(' '));
  }
  // The reveal's status chip (neuTokens.status.chip; owner 12/25/2026): light fills solid, dark colors the word.
  for (const [k, word] of Object.entries(ST.chip.lightWord)) {
    set(`--neu-chip-${k}-fill`, isLight ? NEU[ST[k] || ST.ink[k]] : NEU.page);
    set(`--neu-chip-${k}-word`, NEU[isLight ? word : ST.ink[k]]);
  }
  set('--neu-status-done-tint', `color-mix(in srgb, ${NEU[ST.done]} ${ST.tintPct}%, transparent)`);
  set('--neu-status-needs-tint', `color-mix(in srgb, ${NEU[ST.needs]} ${ST.tintPct}%, transparent)`);
  // The status lip and the status LED (neuTokens.status.lip / .led): every key's bottom-edge light and every status dot.
  set('--neu-lip-w', ST.lip.width + 'px');
  set('--neu-lip-mix', ST.lip.mix + '%');
  set('--neu-lip-glow-mix', ST.lip.glowMix + '%');
  set('--neu-lip-glow-y', ST.lip.glowY + 'px');
  set('--neu-lip-glow-blur', ST.lip.glowBlur + 'px');
  set('--neu-lift-y', '-' + ST.lip.lift + 'px');
  set('--neu-led-size', ST.led.size + 'px');
  set('--neu-led-glow-mix', ST.led.glowMix + '%');
  set('--neu-led-glow-blur', ST.led.glowBlur + 'px');
  // THE STATUS MARK, ONE RECIPE (neuTokens.dot; owner 12/29/2026, mockup B: a well carved into the plate, color on the floor, no gloss, no glow).
  // --neu-dot-<state>-face is the glyph on the floor (done a check, now a ring and dot, late a "!", needs and open none), --neu-dot-<state>-shadow
  // the carve (the floor's edge, the inner shade and light, the plate's lip). The color is read from statusLegend STATUS.
  const D = NEU_TOKENS.dot, C = D.carve, T = C[isLight ? 'light' : 'dark'], G = D.glyph;
  const mixOf = (c, p) => `color-mix(in srgb, ${c} ${p}%, transparent)`;
  set('--neu-dot-bead', 'none');   // the plain floor: the lit keys' LEDs and the drawn checks carry no glyph layer of their own
  set('--neu-dot-mark-size', D.mark.size + 'px');
  set('--neu-dot-mark-inset', D.mark.inset + 'px');
  set('--neu-dot-min-delta', String(D.minDelta));
  set('--neu-dot-check-size', D.check.size + 'px');
  set('--neu-dot-check-stroke', (D.check.stroke * 16 / D.check.size).toFixed(3));   // the glyph's own viewBox is 16 wide
  set('--neu-dot-check-ink', 'var(--neu-c-page)');
  const pad = G.box * (1 - G.frac) / (2 * G.frac);
  const draw = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${-pad} ${-pad} ${G.box + 2 * pad} ${G.box + 2 * pad}'>${body}</svg>`)}")`;
  const line = (d, w, ink) => `<path d='${d}' fill='none' stroke='${ink}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round'/>`;
  set('--neu-dot-done-face', draw(line(G.doneD, G.doneStroke, NEU.page)));
  set('--neu-dot-late-face', draw(line(G.lateD, G.lateStroke, NEU[T.lateInk]) + `<circle cx='${G.box / 2}' cy='${G.lateDotY}' r='${G.lateDotR}' fill='${NEU[T.lateInk]}'/>`));
  { const half = G.box / (2 * G.frac); set('--neu-dot-now-face', draw(`<circle cx='${G.box / 2}' cy='${G.box / 2}' r='${half * (G.ring + G.dot) / 200}' fill='none' stroke='${NEU[T.lateInk]}' stroke-width='${half * (G.ring - G.dot) / 100}'/>`)); }
  set('--neu-dot-needs-face', 'none');
  set('--neu-dot-open-face', 'none');
  set('--neu-dot-said-face', 'none');
  const inner = `inset ${C.inX}px ${C.inX}px ${C.inBlur}px ${mixOf(C.inShade, C.inShadeMix)}, inset -${C.litX}px -${C.litX}px ${C.litBlur}px ${mixOf(C.litShade, C.litMix)}`;
  const lip = `${C.lip}px ${C.lip}px ${C.lipBlur}px var(--neu-c-sh-light), -${C.lip}px -${C.lip}px ${C.lipBlur}px var(--neu-c-sh-dark)`;
  for (const st of [...Object.values(STATUS), { key: 'danger', token: '--neu-c-led-danger' }]) {   // danger is not a status word: a remove key's light, a message that failed
    const name = st.key === 'next' ? 'now' : st.key;   // the vocabulary's "next" (blue) is the token's "now"
    const at = T.dir * C.rim;
    // A hairline all round in the state's ring color (to do: the steel), so every mark keeps its edge against the plate (WCAG 1.4.11); a filled
    // floor also catches the light along one side.
    const fill = st.token ? `var(${st.token})` : 'var(--neu-c-well, var(--neu-c-page))';
    const own = C.ringOwn[st.key] && (isLight || !C.ringOwnLightOnly.includes(st.key)) && NEU[C.ringOwn[st.key]];
    const ring = `inset 0 0 0 ${C.rim}px ${own || `color-mix(in srgb, ${st.token ? fill : `var(${st.ring || '--neu-c-muted'})`} ${C.ringMix[isLight ? 'light' : 'dark']}%, var(--neu-c-ink))`}`;
    // (with a rim of its own in light, the lit edge is that color too: a mix with ink would put the brown back)
    const edge = st.token ? `inset ${at}px ${at}px 0 0 ${own && isLight ? own : `color-mix(in srgb, ${fill} ${T.mix}%, var(--neu-c-${T.with}))`}, ${ring}` : ring;
    set('--neu-dot-' + name, fill);
    set('--neu-dot-' + name + '-shadow', `${edge}, ${inner}, ${lip}`);
  }
  // The fixed carbon stage the welcome, the creation reveal and the error
  // screen sit on, and the reveal's two quiet text tiers on it (the tier the
  // color audit T1 kept as a locked brand surface: named, not changed).
  set('--stage', '#0d1014');
  set('--carbon-ink-quiet', '#9aa7b2');
  set('--carbon-ink-faint', '#7a8792');
  // The reveal's bead: its unlit surface and its two shadows, at rest and lit.
  set('--bead', '#0a0d10');
  set('--bead-rest-shadow', '-1.7px -2.5px 3.4px rgba(255,255,255,.05), 2.5px 3.4px 5px rgba(0,0,0,.5)');
  set('--bead-lit-shadow', '-2.5px -3.4px 5.1px rgba(255,255,255,.3), 3.4px 5.1px 7.7px rgba(10,14,17,.44), 0 0 10px rgba(111,147,168,.32), 0 0 19px rgba(78,104,119,.18)');
  // Text and controls on a photo, in the full-screen photo viewer.
  set('--on-photo', '#f4f2ee');
  // The opaque stop of an edge-fade mask. A mask reads alpha only; the color
  // is never painted.
  set('--mask-solid', '#000');
  // The invite's picked reply or meal (owner 12/6/2026: "You had yes as green";
  // "for the color changes, we're tokenizing"): the one white-text-safe selected
  // green (audit B1) and its white words, 5.07:1. Same on every invite look.
  set('--inv-picked', '#3E7A5A');
  set('--inv-picked-ink', '#fff');

  // ── Motion: choreography timings, no bounce ever ──
  set('--ease-out', easings.out || 'cubic-bezier(0,0,.2,1)');
  set('--ease-standard', easings.standard || 'cubic-bezier(.2,0,0,1)');
  set('--ease-in-out', easings.inOut || 'cubic-bezier(.45,0,.2,1)');
  set('--ms-press', (durations.press || 120) + 'ms');
  set('--ms-ambient', (durations.ambient || 220) + 'ms');
  set('--ms-sheet', (durations.sheetRise || 260) + 'ms');
  set('--ms-escalation', (durations.escalation || 230) + 'ms');
  // Interaction-duration scale (audit 2026-07-22): styles.css hardcoded 100/140/200/
  // 240/420ms across ~40 sites while only press/ambient/sheet/escalation were tokenized —
  // two scales drifting apart. These name the actual common values (value-preserving), so
  // styles.css can consume the scale instead of literals. Same numbers, one source now.
  set('--ms-micro', (durations.micro || 100) + 'ms');   // fastest micro-feedback
  set('--ms-fast', (durations.fast || 140) + 'ms');     // hover / tint / press transitions
  set('--ms-base', (durations.base || 200) + 'ms');     // standard row/state transition
  set('--ms-enter', (durations.enter || 240) + 'ms');   // panel / ask enter (askin)
  set('--ms-reveal', (durations.reveal || 420) + 'ms'); // moderate reveal / receipt
  // ── THE SLOW BAND, NAMED (motion audit 2026-08-21) ────────────────────────
  // The 2026-07-22 pass tokenized everything up to 420ms and stopped there, so
  // a whole speed band above it stayed literal: .38s/.5s/.55s/.6s on
  // disclosure, .7s/.9s on progress fills, at 20-plus sites. Unnamed values
  // drift by definition — nothing tells the next author which of six spellings
  // is the house one, so they add a seventh. Two rungs cover the band.
  //
  // These are NOT value-preserving everywhere, deliberately: the 900ms fill
  // comes down to 700 and the 380ms disclosure goes up to 550. They move
  // TOWARD each other, which is the whole point of a ladder — two rungs that
  // read as one speed beat six literals that read as noise.
  set('--ms-slow', (durations.slow || 550) + 'ms');     // disclosure / fold open
  set('--ms-fill', (durations.fill || 700) + 'ms');     // a bar travelling its track
  // A landing ring is not an interaction speed — it is a dwell, long enough to
  // find with the eye after a scroll lands. It gets its own name so nobody
  // "corrects" it down to a transition duration.
  set('--ms-land', (durations.land || 3200) + 'ms');
}
