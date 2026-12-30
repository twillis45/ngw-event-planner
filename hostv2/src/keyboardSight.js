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
//     as --kb-foot (where the visible area ends) and the stage stops there (styles.css, html[data-kb]),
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
// A SECOND ADDRESS ANSWER that a centered field would leave under the keyboard
// (a small phone) pulls the field up by that much, as far as its scroller's top.
//
// A FIELD TALLER THAN THE ROOM shows its end while she types at the end. Typing
// higher up, nothing here scrolls it: the browser keeps the caret in sight. A
// change of the room (the keyboard, a turn, another field) centers it again.
//
// A NEW WIDTH (a turn, a split view) takes what is visible there as its height,
// keyboard or not: sizes alone cannot tell a turn that kept the keyboard from a
// window that changed as it closed, and a guess left the bars hidden for good.
// So a turn onto a width not yet seen whole reads as no keyboard until it closes
// and opens again.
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
  let typedIn = null;          // the field she has typed in since the room last changed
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
    const foot = (vv() ? vv().offsetTop : 0) + visible();
    if (atEnd(el) && el.getBoundingClientRect().bottom > foot + 0.5) show(el, 'end');
    showAnswers(el, foot);
  }
  // The second answer below a centered field can run under the keyboard: move up by what is hidden of it, never past the field's scroller's top.
  function showAnswers(el, foot) {
    const block = el.closest('[data-kb-block]');
    const second = block && block.querySelectorAll('[data-venue-suggestion]')[1];
    const over = second ? second.getBoundingClientRect().bottom - foot : 0;
    let sc = el.parentElement;
    while (sc && !(sc.scrollHeight > sc.clientHeight && /auto|scroll/.test(win.getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (over > 0 && sc) sc.scrollTop += Math.min(over, el.getBoundingClientRect().top - sc.getBoundingClientRect().top);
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
    if (up) root.setAttribute(KEYBOARD_ATTR, String(tallest.get(width)));
    else { root.removeAttribute(KEYBOARD_ATTR); freeBars(); }
    // The visible foot itself, not "the full height less the cover": a browser may shrink its height units with the keyboard, and the cover would come off twice.
    if (cover) root.style.setProperty('--kb-foot', `${vv().offsetTop + h}px`); else root.style.removeProperty('--kb-foot');
    // Watch the field's block and every box around it: a line that arrives above (the saved line after an add) or a list that grows
    // moves the field inside its panel with no resize of the window (owner 12/30/2026, the iPad's add box).
    const block = up ? el.closest('[data-kb-block]') || el.parentElement : null;
    if (grown && (block !== watched || !up)) {
      grown.disconnect();
      watched = block;
      for (let n = block; n && n !== doc.body; n = n.parentElement) grown.observe(n);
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
