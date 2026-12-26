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
// below the edge. If what stays pinned would still lie over the field, the bar
// goes back into the page's flow until the keyboard closes. Measured on the
// page, no pixel written.
//
// A FIELD TALLER THAN THE ROOM shows its end while she types at the end. Typing
// higher up, nothing here scrolls it: the browser keeps the caret in sight. A
// change of the room (the keyboard, a turn, another field) centers it again.
//
// A NEW WIDTH WITH THE KEYBOARD UP (a turn, a split view) has no height on
// record. The width it came from stands for it, until the keyboard is seen to
// go: the visible area gains a keyboard's worth and nothing is covered.
// Only while the visible area is shorter than that width's whole height was: at
// that height or more, the keyboard may have gone in the same event, so nothing
// is borrowed (a turn that leaves that much room loses the keyboard state).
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
  const lowest = new Map();    // per width whose height there is only a stand-in: the least seen visible
  let typedIn = null;          // the field she has typed in since the room last changed
  let lastWidth = 0;
  let watched = null;          // the block around the focused field (its suggestions live in it)

  const vv = () => win.visualViewport;
  const zoomed = () => !!vv() && Math.abs((vv().scale || 1) - 1) > 0.01;   // a pinch zoom is her own choice
  const visible = () => (vv() ? vv().height : win.innerHeight);

  const bars = () => doc.querySelectorAll('[data-kb-pin]');
  const freeBars = () => bars().forEach((b) => { b.style.removeProperty('--kb-tail'); b.style.position = ''; });
  const tall = (el) => el.getBoundingClientRect().height > visible();
  const atEnd = (el) => !el.value || el.selectionEnd === el.value.length;
  // Typing higher up in a field taller than the room: a scroll would take the typed line away.
  const show = (el, block) => { if (typedIn !== el || atEnd(el) || !tall(el)) el.scrollIntoView({ block, inline: 'nearest' }); };
  // Pin each bar only as far as its key, and leave the field that much room.
  function pinToKey(el) {
    freeBars();
    el.style.scrollMarginBottom = '';
    for (const bar of bars()) {
      const key = bar.querySelector('[data-kb-key]');
      if (!key || bar.contains(el) || win.getComputedStyle(bar).position !== 'sticky') continue;
      const tail = bar.getBoundingClientRect().bottom - key.getBoundingClientRect().bottom;
      bar.style.setProperty('--kb-tail', `${tail}px`);
      el.style.scrollMarginBottom = `${bar.offsetHeight - tail}px`;
    }
  }
  const covers = (bar, el) => {
    const b = bar.getBoundingClientRect(); const f = el.getBoundingClientRect();
    return Math.min(b.bottom, f.bottom) - Math.max(b.top, f.top) > 0.5;
  };
  function center() {
    const el = doc.activeElement;
    if (!root.hasAttribute(KEYBOARD_ATTR) || !isTextField(el)) return;
    pinToKey(el);
    show(el, 'center');
    const over = [...bars()].filter((bar) => !bar.contains(el) && covers(bar, el));
    if (over.length) {
      over.forEach((bar) => { bar.style.position = 'static'; });   // the page's own flow, where it covers nothing
      el.style.scrollMarginBottom = '';
      show(el, 'center');
    }
    if (atEnd(el) && el.getBoundingClientRect().bottom > (vv() ? vv().offsetTop : 0) + visible() + 0.5) show(el, 'end');
  }
  const later = () => win.requestAnimationFrame(center);
  const grown = win.ResizeObserver ? new win.ResizeObserver(later) : null;

  function sync() {
    if (zoomed()) return;
    const width = root.clientWidth;
    const h = visible();
    // A turn with the keyboard up (see the header): the old width is this way up's height.
    const turned = lastWidth && width !== lastWidth && !tallest.has(width) && root.hasAttribute(KEYBOARD_ATTR);
    if (turned && h + 0.5 < tallest.get(lastWidth)) { tallest.set(width, lastWidth); lowest.set(width, h); }
    lastWidth = width;
    if (lowest.has(width)) {
      // The stand-in can be taller than the real screen (a split view, a phone's own bars): the real height replaces it.
      if (h * (1 - KEYBOARD_SHARE) > lowest.get(width) && h + 0.5 >= root.clientHeight) { tallest.set(width, h); lowest.delete(width); }
      else lowest.set(width, Math.min(lowest.get(width), h));
    }
    tallest.set(width, Math.max(tallest.get(width) || 0, h));
    const el = doc.activeElement;
    const up = isTextField(el) && h < tallest.get(width) * (1 - KEYBOARD_SHARE);
    const cover = up && vv() ? Math.max(0, root.clientHeight - (vv().offsetTop + h)) : 0;
    if (up) root.setAttribute(KEYBOARD_ATTR, String(tallest.get(width)));
    else { root.removeAttribute(KEYBOARD_ATTR); freeBars(); }
    if (cover) root.style.setProperty('--kb-cover', `${cover}px`); else root.style.removeProperty('--kb-cover');
    const block = up ? el.closest('[data-kb-block]') || el.parentElement : null;
    if (grown && block !== watched) {
      grown.disconnect();
      watched = block;
      if (block) grown.observe(block);
    }
    if (up) later();
  }

  const roomChanged = () => { typedIn = null; sync(); };
  win.addEventListener('resize', roomChanged);
  if (vv()) { vv().addEventListener('resize', roomChanged); vv().addEventListener('scroll', sync); }
  // Focus moved while the keyboard is already up (Next on the keyboard, or a tap on the field below).
  doc.addEventListener('focusin', (e) => { if (isTextField(e.target)) roomChanged(); });
  // A pinned bar can appear or grow with what she types (the Create key arrives with the first word).
  doc.addEventListener('input', (e) => { typedIn = e.target; if (bars().length) later(); });
  sync();
  return { sync };
}
