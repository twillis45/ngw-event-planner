// ─── HOLD TO SEND (the depth look, ?neu=1; canvas SD2 "Hold to send") ─────────
// The invite's Send key under the flag: press and hold ~600 ms (SEND_HOLD_MS)
// and the key fills; only then does it call onSend, the caller's own existing
// send handler, unchanged. A tap that lets go early shows the hint "Hold to
// send". Keyboard and assistive-tech activation (Enter, Space, a screen
// reader's activate: a click with detail 0) still sends in one press, so
// nothing is locked away from the keyboard. Under reduced motion the hold
// still applies; only the fill is not drawn (neu.css).
import { useEffect, useRef, useState } from 'react';
import { SEND_HOLD_MS, holdProgress } from './neuMode.js';

export default function HoldToSend({ className, disabled, onSend, children }) {
  const [p, setP] = useState(0);
  const [hint, setHint] = useState(false);
  const start = useRef(null);
  const raf = useRef(0);
  const hintT = useRef(0);
  const btn = useRef(null);
  const sendRef = useRef(onSend);
  sendRef.current = onSend;

  // A long press is not a text selection (same fix as HoldToConfirm).
  useEffect(() => {
    const el = btn.current;
    if (!el) return undefined;
    const stop = (e) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener('touchstart', stop, { passive: false });
    return () => el.removeEventListener('touchstart', stop);
  }, []);
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(hintT.current); }, []);

  const tick = (t) => {
    if (start.current == null) return;
    const pr = holdProgress(t - start.current, SEND_HOLD_MS);
    setP(pr);
    if (pr >= 1) {
      start.current = null;
      try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* no haptics here */ }
      setP(0);
      if (sendRef.current) sendRef.current();
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (disabled || start.current != null) return;
    start.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };
  const release = () => {
    cancelAnimationFrame(raf.current);
    if (start.current == null) return;
    start.current = null;
    setP(0);
    setHint(true);
    clearTimeout(hintT.current);
    hintT.current = setTimeout(() => setHint(false), 2200);
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={className + ' neu-sendhold' + (p > 0 ? ' is-holding' : '')}
        data-invite-email-go
        data-neu-hold-send
        disabled={disabled}
        style={{ '--neu-hold': p }}
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } begin(); }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => { if (e.detail === 0 && !disabled && sendRef.current) sendRef.current(); }}
      >
        <span className="neu-sendhold-fill" aria-hidden="true" />
        <span className="neu-sendhold-label">{children}</span>
      </button>
      <span className="neu-sendhold-hint" role="status" data-neu-hold-hint>{hint ? 'Hold to send' : ''}</span>
    </>
  );
}
