// ─── THE FIELD SHE IS TYPING IN STAYS IN SIGHT (owner, 12/25/2026) ───────────
// "Make sure user can see text field when keyboard is open on devices", from
// the owner's Android phone on the address ask. ONE rule for every text input
// and textarea in the app, installed once (main.jsx); no screen carries its own.
//
// A keyboard reaches the page in one of two ways, and both are read from the
// visible area (visualViewport):
//   · it shrinks the layout viewport (Chrome on Android, via index.html's
//     interactive-widget=resizes-content);
//   · it lies OVER an unchanged layout (iOS). There the covered strip is written
//     to --kb-cover and the stage stops above it (styles.css, html[data-kb]),
//     so iOS behaves like the first case.
// While a text field is focused and the visible area has lost a keyboard's worth
// of the height it has had at this width, <html data-kb> is set (the bottom bars step aside) and
// the field is centered in what is left.
//
// A BAR PINNED TO THE FOOT YIELDS TO THE FIELD (owner, 12/25/2026: the Create
// button covered the box being typed in). A bar marked data-kb-pin pins, while
// the keyboard is up, only as far down as its key (data-kb-key): its notes hang
// below the edge. Where the field and that part do not both fit, the bar goes
// back into the page's flow until the keyboard closes. Measured, no pixel written.
//
// Nothing changes on blur: a tap on a suggestion blurs the field first, and a
// layout that moved then would move the row out from under the finger. The
// keyboard closing is itself a resize, and that is what clears the state.
//
// NOT PROVEN ON A DEVICE: a real iOS or Android keyboard.

import { KEYBOARD_ATTR } from '@app/lib/viewport';

// How much of the screen has to go before it is a keyboard: a keyboard takes well over this share of the height, a browser's
// own bars (the address bar sliding back) take well under it. Without it, a bar sliding in after the keyboard closed would
// keep the state on while the field still has focus.
const KEYBOARD_SHARE = 0.2;

const NOT_TYPED = /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/;
export const isTextField = (el) => !!el && (el.tagName === 'TEXTAREA' || el.isContentEditable
  || (el.tagName === 'INPUT' && !NOT_TYPED.test(el.type)));

/** She is entering something: a text box or a picker. A focused checkbox is not (the press tap's hidden switch takes
    focus in WebKit, and reading it as typing took "Update now" off the screen mid-tap; 12/25/2026). */
export const isEntryField = (el) => isTextField(el) || !!el && el.tagName === 'SELECT';

export function watchKeyboardSight(win = typeof window === 'undefined' ? null : window) {
  if (!win || !win.document) return null;
  const doc = win.document;
  const root = doc.documentElement;
  const tallest = new Map();   // visible height, per viewport width, with no keyboard
  let watched = null;          // the block around the focused field (its suggestions live in it)

  const vv = () => win.visualViewport;
  const zoomed = () => !!vv() && Math.abs((vv().scale || 1) - 1) > 0.01;   // a pinch zoom is her own choice
  const visible = () => (vv() ? vv().height : win.innerHeight);

  // How far each pinned bar sinks, and the room the field leaves for what stays pinned.
  function yieldBars(el) {
    el.style.scrollMarginBottom = '';
    for (const bar of doc.querySelectorAll('[data-kb-pin]')) {
      bar.style.position = '';
      if (bar.contains(el) || win.getComputedStyle(bar).position !== 'sticky') continue;
      const key = bar.querySelector('[data-kb-key]');
      const tail = key ? bar.getBoundingClientRect().bottom - key.getBoundingClientRect().bottom : 0;
      const pinned = bar.offsetHeight - tail;
      const fits = !!key && el.offsetHeight + pinned <= visible();
      if (!fits) { bar.style.position = 'static'; continue; }   // back into the page's own flow, where it covers nothing
      bar.style.setProperty('--kb-tail', `${tail}px`);
      el.style.scrollMarginBottom = `${pinned}px`;
    }
  }
  function center() {
    const el = doc.activeElement;
    if (!root.hasAttribute(KEYBOARD_ATTR) || !isTextField(el)) return;
    yieldBars(el);
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  const later = () => win.requestAnimationFrame(center);
  const grown = win.ResizeObserver ? new win.ResizeObserver(later) : null;

  function sync() {
    if (zoomed()) return;
    const width = root.clientWidth;
    const h = visible();
    tallest.set(width, Math.max(tallest.get(width) || 0, h));
    const el = doc.activeElement;
    const up = isTextField(el) && h < tallest.get(width) * (1 - KEYBOARD_SHARE);
    const cover = up && vv() ? Math.max(0, root.clientHeight - (vv().offsetTop + h)) : 0;
    root.toggleAttribute(KEYBOARD_ATTR, up);
    if (!up) doc.querySelectorAll('[data-kb-pin]').forEach((b) => { b.style.removeProperty('--kb-tail'); b.style.position = ''; });
    if (cover) root.style.setProperty('--kb-cover', `${cover}px`); else root.style.removeProperty('--kb-cover');
    const block = up ? el.closest('[data-kb-block]') || el.parentElement : null;
    if (grown && block !== watched) {
      grown.disconnect();
      watched = block;
      if (block) grown.observe(block);
    }
    if (up) later();
  }

  win.addEventListener('resize', sync);
  if (vv()) { vv().addEventListener('resize', sync); vv().addEventListener('scroll', sync); }
  // Focus moved while the keyboard is already up (Next on the keyboard, or a tap on the field below).
  doc.addEventListener('focusin', (e) => { if (isTextField(e.target)) sync(); });
  // A pinned bar can appear or grow with what she types (the Create key arrives with the first word).
  doc.addEventListener('input', () => { if (doc.querySelector('[data-kb-pin]')) later(); });
  sync();
  return { sync };
}
