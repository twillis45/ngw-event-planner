// ─── THE NEXT-STEP HEADLINE'S SIZE: ONE CONTINUOUS FIT, NOT STEPS (owner 12/15/2026, "just deal with the size") ─────
// The headline is the step's own label, word for word, and a label can run 440 characters. It used to be one fixed
// display size, then (first pass) four steps by character count; the independent score found a one-character change
// moving the size 35 percent and a 41-character label cut from 46 to 30px where 46 fits. This is one size, a smooth
// function of how long the label is and how wide the column is: the largest that keeps the headline to 4 lines or 30
// percent of the screen (and above the bottom bar), never above the size the screen already gave it, never below the
// `count` role (20px, Apple's Title 3). TEXT IS NEVER CHANGED OR CLAMPED. Short labels are not touched at all.
// The size travels as a CSS custom property (--ask-fit) on the h2, read by one rule in styles.css and by the shell
// rules that set the ask's size with !important (neu-dn.css, neu-ip.css); no stylesheet carries a number.
import { createElement, Fragment } from 'react';
import TOK from './neuTokens.json';
import { HERO_HEAD_MAX } from '@app/lib/heroAsk';
import { ASK_MAX_LINES } from './askLimits.js';   // the cap's one home: a leaf module, so the e2e specs can import it too (this file pulls in a .json)
export { ASK_MAX_LINES };

export const ASK_FLOOR = TOK.type.count;
export const ASK_LINES = 4;      // the budget: at most 4 lines ...
export const ASK_SHARE = 0.30;   // ... or at most 30 percent of the screen's height
// THE HERO'S OWN CAP, THREE LINES (owner 12/16/2026, "does this copy fit nicely"): a headline is cut to HERO_HEAD_MAX (60) characters, which is three
// lines in the desktop plate (46px, 576 wide) but four at 390 (36px, 358 wide: 18 characters a line, so "Are you feeding everybody, or are guests bringing
// a dish?" wrapped to four lines). The 4-lines-or-30-percent budget above never binds on a phone (30 percent of 844 is six lines), so the size is
// fitted to this cap as well: the largest size at which the headline is at most three lines, down to the same floor. One rule, every screen.
const CHAR_EM = 0.55;            // bold 800 sans, one character's width in em, wrap loss included (measured: .45 to .68, mean .52)
const LINE = 1.1;                // the ask's line-height, unitless
// A LONG HEADLINE'S SIZE FOLLOWS ITS LENGTH (owner 1/2/2027, a step said whole). Past HERO_HEAD_MAX it has four lines, and the largest size that
// happens to wrap into them can hold high and then drop 3px on one character (48, 48, 45). So it is also held to the four-line model for its length
// (askFitSize's byLines), plus this much: the size comes down a pixel at a time, and a one-character change never steps it.
const LONG_SLACK = 1.04;

/**
 * The largest size (px) that keeps n characters inside `width` px to 4 lines or `share` of the screen, clamped to
 * [ASK_FLOOR, ceil]. `avail` is the height the headline may take before the keys would leave the first screen.
 * Pure and monotone non-increasing in n; the relative change for one more character is at most 1/n.
 */
export const askFitSize = ({ n, width, vh, ceil, avail = Infinity }) => {
  if (!(n > 0) || !(width > 0)) return ceil;
  const k = n * CHAR_EM;
  const byLines = (ASK_LINES * width) / k;                                   // 4 lines
  const h = Math.max(0, Math.min(ASK_SHARE * vh, avail));
  const byHeight = Math.sqrt((h * width) / (k * LINE));                      // the height share
  return Math.min(ceil, Math.max(ASK_FLOOR, byLines, byHeight));
};

// the top of the bottom bar when one covers the foot of the screen (the phone's tab bar, nav.shell-tabs, which is absolutely
// positioned over the page, so no "fixed" test finds it), else the screen's edge
const footTop = () => {
  let top = innerHeight;
  for (const e of document.querySelectorAll('.shell-tabs')) { const r = e.getBoundingClientRect(); if (r.height > 20 && r.width > innerWidth * 0.5 && r.top > innerHeight * 0.5) top = Math.min(top, r.top); }
  return top;
};
const scrollerOf = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight) return n; } return document.scrollingElement; };

/** Fit one headline element now: sets --ask-fit (and --ask-max-h when even the floor cannot fit above the bar). */
export const fitAsk = (el) => {
  el.removeAttribute('data-ask-fit'); el.removeAttribute('data-ask-box'); el.removeAttribute('tabindex');
  el.style.removeProperty('--ask-fit'); el.style.removeProperty('--ask-max-h');
  const n = (el.textContent || '').trim().length;
  const parent = el.parentElement;
  if (!n || !parent) return;
  const ceil = parseFloat(getComputedStyle(el).fontSize);       // today's size on this screen, read with nothing applied
  const pcs = getComputedStyle(parent);
  const width = parent.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight);
  const vh = innerHeight;
  const r = el.getBoundingClientRect();
  const sc = scrollerOf(el);
  // A headline inside a card with its own key (the day's step, [data-fit-box]) answers for that card only, not the list under it.
  const card = el.closest('[data-fit-box]') || el.closest('.escreen') || parent;
  let bottom = r.bottom;
  // the card's controls and lines, not its padded wrappers (a wrapper's bottom is the card's edge, not the content's)
  for (const e of card.querySelectorAll('button, a, p, span, small, li, kbd')) { if (e === el || el.contains(e)) continue; if (e.closest('details:not([open]) > :not(summary)')) continue;   // folded away, though Chrome still gives it a box
    const b = e.getBoundingClientRect(); if (b.height > 0 && b.width > 0 && b.bottom > bottom && getComputedStyle(e).position !== 'fixed') bottom = b.bottom; }
  const avail = footTop() - (r.top + (sc && sc !== document.scrollingElement ? sc.scrollTop : 0)) - (bottom - r.bottom);
  const lineMin = ASK_FLOOR * LINE * 3;
  const hMax = Math.max(lineMin, avail);
  const lh = parseFloat(getComputedStyle(el).lineHeight) / ceil || LINE;
  // the budget (4 lines or 30 percent), but never more than the room above the bar, and never more than three lines (ASK_MAX_LINES).
  // A headline past HERO_HEAD_MAX is a step said whole (owner 1/2/2027): it has the four lines of the budget.
  const cap = n > HERO_HEAD_MAX ? ASK_LINES : ASK_MAX_LINES;
  const budget = (px) => Math.min(Math.max(ASK_LINES * px * lh, ASK_SHARE * vh), hMax, cap * px * lh);
  const height = () => el.getBoundingClientRect().height;
  const top = n > HERO_HEAD_MAX ? Math.min(ceil, Math.max(ASK_FLOOR, Math.floor((ASK_LINES * width * LONG_SLACK) / (n * CHAR_EM)))) : ceil;
  // a label that already fits at the size the screen gave it is left exactly as it was
  if (top >= ceil && height() <= budget(ceil) + 1) return;
  const apply = (px) => { el.style.setProperty('--ask-fit', px + 'px'); el.setAttribute('data-ask-fit', ''); };
  const fits = (px) => { apply(px); return height() <= budget(px) + 1; };
  // start from the model, then settle on the largest whole pixel size that really fits (the model is an estimate)
  let s = Math.max(ASK_FLOOR, Math.min(top, Math.floor(askFitSize({ n, width, vh, ceil, avail: hMax }))));
  if (fits(s)) { for (let i = 0; i < 60 && s < top && fits(Math.min(top, s + 1)); i++) s = Math.min(top, s + 1); }
  else { for (let i = 0; i < 60 && s > ASK_FLOOR; i++) { s -= 1; if (fits(s)) break; } }
  apply(s);
  if (s >= ceil - 0.01) { el.removeAttribute('data-ask-fit'); el.style.removeProperty('--ask-fit'); }
  // at the floor and still too tall for the space above the bar: the headline keeps its space and scrolls inside it
  if (height() > hMax + 1) { el.style.setProperty('--ask-max-h', Math.floor(hMax) + 'px'); el.setAttribute('data-ask-box', ''); el.setAttribute('tabindex', '0'); }
};

/** Props for the headline element: fits it now, and again when its text, its column or the screen changes. */
export const askFitProps = () => ({
  ref: (el) => {
    if (!el) return;
    if (el.__askFit) return;
    const run = () => fitAsk(el);
    run();
    let w = el.parentElement ? el.parentElement.clientWidth : 0, raf = 0;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    const mo = new MutationObserver(run); mo.observe(el, { characterData: true, childList: true, subtree: true });
    const ro = new ResizeObserver(() => { const nw = el.parentElement ? el.parentElement.clientWidth : 0; if (nw !== w) { w = nw; later(); } });
    if (el.parentElement) ro.observe(el.parentElement);
    addEventListener('resize', later);
    el.__askFit = () => { mo.disconnect(); ro.disconnect(); removeEventListener('resize', later); cancelAnimationFrame(raf); delete el.__askFit; };
  },
});

// ─── A HYPHENATED WORD STAYS WHOLE (owner 12/16/2026: "plates- / for-sale", "self- / led", "co- / plan") ───────────────────────────────
// A browser may break a line after any hyphen, and no CSS property stops it (`hyphens` only adds breaks; `word-break: keep-all` leaves hyphens
// alone). Not a non-breaking hyphen (U+2011) in the string either: the headline's text is also the tab title, the aria label and the string
// the tests compare, and U+2011 is missing from some fonts (iOS Safari draws it from a fallback face). So the one place the headline is
// drawn wraps each hyphenated word in a nowrap span: the text is unchanged (textContent, copy, search, screen readers), and it works the same
// in Chromium and WebKit. The same span keeps a lone "/" with the word before it (Dinner Party: "or buffet / family-style?"). A word longer than HYPHEN_KEEP_MAX characters is left breakable (it could not fit a phone line whole).
export const HYPHEN_KEEP_MAX = 18;
export const keepHyphenatedWhole = (text) => {
  const s = String(text == null ? '' : text);
  if (!/\w-\w/.test(s) && !/\S \/ /.test(s)) return s;
  const parts = s.split(/(\s+)/);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    let t = parts[i];
    // A lone "/" between two words ("buffet / family-style") stays with the word before it: no line starts with a slash.
    if (parts[i + 2] === '/' && t.trim()) { t += parts[i + 1] + '/'; i += 2; }
    out.push(t.trim() && ((/\w-\w/.test(t) && t.length <= HYPHEN_KEEP_MAX) || t.includes(' /')) ? createElement('span', { key: i, className: 'ask-keep' }, t) : t);
  }
  return createElement(Fragment, null, out);
};
