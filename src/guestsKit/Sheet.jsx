// ─── THE KIT'S ONE SHEET ────────────────────────────────────────────────────
// Every Guests kit sheet (More, Add names, Import a list, Nudge, Lock the count,
// a guest, the invite's words, the send, a conversation, your answers) is this
// one, in hostv2 and hostv4 alike. Seen live 11/28/2026 by the live-check
// session: each sheet was a role="dialog" that took no focus, let Tab wander to
// the page behind (9 of 12 presses on More), dropped focus on the page body when
// closed, and ignored Escape in hostv4. One place now does what a sheet owes:
//   - it is a modal dialog (aria-modal) named by its label;
//   - opening moves focus to the sheet, so the next Tab is its first control;
//   - Tab and Shift+Tab stay inside it;
//   - Escape closes the top sheet only (from a field she typed in, it first
//     leaves the field);
//   - closing puts focus back where it was when the sheet opened.
// A tap on the scrim still closes it, and Back is the shell's (hostv2
// closeKitSheet), which closes the top sheet the same way.
// SWIPE DOWN (UX_12 §2): a drag down that starts on the grabber or the sheet's
// head follows the finger and closes the sheet past DISMISS_PX; a shorter one
// springs back. Rows and fields inside keep their own scrolling and taps.
import React, { useEffect, useRef } from 'react';

const open = [];                       // the open sheets, the top one last
const DISMISS_PX = 90;
const HANDLE = '.grabber, .sheethead, .cal-grabber, .cal-stepsheet-head';
const NOT_TEXT = ['file', 'checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'image'];
const isText = (n) => !!n && ((n.tagName === 'INPUT' && !NOT_TEXT.includes(String(n.type).toLowerCase())) || n.tagName === 'TEXTAREA' || n.isContentEditable);
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Sheet({ label, onDone, children, ...rest }) {
  const ref = useRef(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const el = ref.current;
    const opener = document.activeElement;
    open.push(el);
    try { el.focus({ preventScroll: true }); } catch { /* not focusable */ }
    const onKey = (e) => {
      if (open[open.length - 1] !== el) return;
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        // From a field she has typed in, the first Escape leaves the field and
        // keeps her words; the next closes. An empty field (Add names opens in
        // one) closes at once (live check of #342: one press seemed to do nothing).
        if (isText(e.target) && String(e.target.value || e.target.textContent || '').trim()) {
          e.target.blur(); el.focus({ preventScroll: true }); return;
        }
        done.current();
      } else if (e.key === 'Tab') {
        const nodes = [...el.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null || n === document.activeElement);
        if (!nodes.length) { e.preventDefault(); el.focus(); return; }
        const first = nodes[0], last = nodes[nodes.length - 1], a = document.activeElement;
        if (!el.contains(a) || a === el) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      const i = open.indexOf(el); if (i >= 0) open.splice(i, 1);
      if (opener && opener.isConnected && typeof opener.focus === 'function') {
        try { opener.focus({ preventScroll: true }); } catch { /* gone */ }
      }
    };
  }, []);
  const drag = useRef(null);
  const onPointerDown = (e) => {
    if (e.button > 0 || !e.target.closest(HANDLE) || e.target.closest('button, a, input, select, textarea')) return;
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    e.currentTarget.style.transform = d.dy ? `translateY(${d.dy}px)` : '';
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    e.currentTarget.style.transform = '';
    if (d.dy > DISMISS_PX) done.current();
  };
  return (
    <div className="scrim" onClick={onDone}>
      <div ref={ref} className="gk-sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} {...rest}>
        {children}
      </div>
    </div>
  );
}
