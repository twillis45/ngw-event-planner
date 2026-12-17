// ─── HOLD TO CONFIRM (the depth look, ?neu=1; P1 approved by the owner 12/8/2026) ──
// For money and acts that cannot be taken back, a hold replaces the tap: press
// and keep pressing for 1.2 s (HOLD_MS); letting go early cancels. A finger, a
// mouse, Enter or Space all hold the same way (holdKey ignores auto-repeat), so
// the keyboard is never locked out. The label says it is a hold, and the line
// under it says how to cancel. It confirms once, then calls onConfirm: the
// caller's own write (writeVendor's balancePaid, the same field and receipt as
// the tap it replaces), so nothing about what is saved changes.
import { useEffect, useRef, useState } from 'react';
import { HOLD_MS, holdProgress, holdKey } from './neuMode.js';
import './neu.css';
// Haptics follow the one switch in Look & sound, at a strength you can feel (owner 12/11/2026).
import { buzz } from './neuPress.js';
import { VIBE_BANDS } from '@app/lib/feedback';
import { planPartsCount, planPartsWord } from '@app/lib/planProgress';

export default function HoldToConfirm({ label, hint = 'Hold to confirm · let go to cancel', onConfirm, ms = HOLD_MS }) {
  const [p, setP] = useState(0);
  const start = useRef(null);
  const raf = useRef(0);
  const fired = useRef(false);
  const reset = useRef(0);
  const btn = useRef(null);
  // A LONG PRESS IS NOT A TEXT SELECTION (owner, Galaxy S25, 12/9/2026 8:32 AM):
  // holding turned the whole vendor section blue. Chrome on Android starts a
  // word-selection on a long press even when the button itself is unselectable,
  // and it lands on the text around it. A non-passive touchstart that cancels
  // the default stops the selection and the callout; the pointer events still
  // drive the hold. Any selection already started is cleared as the hold begins.
  useEffect(() => {
    const el = btn.current;
    if (!el) return undefined;
    const stop = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchstart', stop, { passive: false });
    return () => el.removeEventListener('touchstart', stop);
  }, []);

  const tick = (t) => {
    if (start.current == null) return;
    const pr = holdProgress(t - start.current, ms);
    setP(pr);
    if (pr >= 1) {
      start.current = null;
      fired.current = true;
      buzz(VIBE_BANDS.commit);
      if (onConfirm) onConfirm();
      // If the caller's write leaves this button mounted, it can be held again.
      reset.current = setTimeout(() => { fired.current = false; setP(0); }, 1500);
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (start.current != null || fired.current) return;
    start.current = performance.now();
    try { const sel = window.getSelection && window.getSelection(); if (sel && sel.removeAllRanges) sel.removeAllRanges(); } catch { /* no selection API */ }
    raf.current = requestAnimationFrame(tick);
  };
  const cancel = () => {
    cancelAnimationFrame(raf.current);
    if (start.current != null) { start.current = null; setP(0); }
  };
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(reset.current); }, []);

  const holding = p > 0 && p < 1;
  return (
    <span className="neu-hold-wrap">
      <button
        ref={btn}
        type="button"
        className={'neu-hold' + (holding ? ' is-holding' : '') + (p >= 1 ? ' is-done' : '')}
        data-neu-hold
        aria-label={label + ', press and hold'}
        style={{ '--neu-hold': p }}
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } begin(); }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => { if (holdKey(e)) { e.preventDefault(); begin(); } }}
        onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') cancel(); }}
        onBlur={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => e.preventDefault()}
      >
        <span className="neu-hold-fill" aria-hidden="true" />
        <span className="neu-led" aria-hidden="true" />
        <span className="neu-hold-label">{holding ? 'Keep holding' : label}</span>
      </button>
      <span className="neu-hold-hint" aria-hidden="true">{hint}</span>
    </span>
  );
}

/** The plan's lights under the step (planLights). Tapping opens Your plan. */
export function PlanLights({ lights, done, total, phase, openName, onOpen }) {
  if (!total) return null;
  const word = { done: 'done', needs: 'needs you', late: 'late', open: 'open' };
  // The count's words come from the one reader: "7 of 8 basics set" / "All 8 set" before the day, and the one open part named beside it.
  const prog = { done, total, phase };
  return (
    <button type="button" className="neu-strip" data-neu-lights onClick={onOpen}
      aria-label={`Plan parts: ${done} of ${total} ${planPartsWord(prog)}.${openName ? ` ${openName}${/[.?!]$/.test(openName) ? '' : '.'}` : ''} Open Your plan`}>
      {/* “Plan parts”, not “Your plan”: the sidebar's “Your plan · N of 13
          sections” counts SECTIONS; this counts the ledger's parts (owner 12/9). */}
      <span className="neu-strip-row">
      <span className="neu-strip-t">Plan parts</span>
      {/* ALL DONE IS ONE LIGHT (owner 12/9 1:41 PM, "yes" to one "All 8 done" light): eight green LEDs at once
          broke the one-light rule. Until then each part keeps its own light, so what still needs you shows. */}
      {total > 0 && done >= total ? (
        <span className="neu-strip-all" data-neu-all-done><span className="neu-light is-done" aria-hidden="true" />{planPartsCount(prog)}</span>
      ) : (<>
        <span className="neu-strip-lights" aria-hidden="true">
          {lights.map((l) => <span key={l.id} className={'neu-light is-' + l.light} title={l.label + ', ' + word[l.light]} />)}
        </span>
        <span className="neu-strip-n">{planPartsCount(prog)}</span>
      </>)}
      </span>
      {openName && <span className="neu-strip-open" data-neu-strip-open>{openName}</span>}
    </button>
  );
}
