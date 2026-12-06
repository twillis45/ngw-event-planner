// ─── THE FOIL CATCHES THE LIGHT, AS PLANNED (approved "Invite Foil Renders",
// round 3; owner 12/6/2026: "make sure we're adhering to what we had actually
// planned") ──────────────────────────────────────────────────────────────────
// A paper with foil on. The light band's position is --bx on the card
// (styles.css "THE FOIL, AS PLANNED"):
//   · M2, the plan's recommended default: one slow pass, 1.6 s, then rest
//     (CSS, data-light="glint"). Never an endless drift (M3, not recommended).
//   · TILT, "our ask, then Apple's": where the browser needs motion permission
//     (iOS), a quiet line on the card asks, and ONLY a tap on that line calls
//     DeviceOrientationEvent.requestPermission(). After Allow, or wherever
//     orientation events arrive without asking (Android), the band follows the
//     tilt (data-light="tilt"). Refused: the line goes, the light rests.
//   · Reduce Motion: still (data-light="still"), no line.
// Returns { mode, ask }: ask is the line's tap handler, or null when no line.
import { useEffect, useRef, useState } from 'react';

const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};
// The plan's rest is 52.5%; the glint starts at 85%. A ±45° left-right tilt
// sweeps the band 20%–85%, centered on the rest.
const bxFor = (gamma) => Math.max(20, Math.min(85, 52.5 + gamma * (32.5 / 45)));

export function useFoilLight(sheetRef, on, { asks = true } = {}) {
  const [mode, setMode] = useState('still');
  const [asking, setAsking] = useState(false);
  const listenRef = useRef(null);
  useEffect(() => {
    if (!on || typeof window === 'undefined' || reducedMotion()) { setMode('still'); setAsking(false); return undefined; }
    setMode('glint');
    const Orientation = window.DeviceOrientationEvent;
    if (!Orientation) return undefined;
    let frame = 0, gamma = null;
    const paint = () => {
      frame = 0;
      const sheet = sheetRef.current;
      if (sheet && gamma != null) sheet.style.setProperty('--bx', bxFor(gamma).toFixed(1) + '%');
    };
    const onTilt = (e) => {
      if (e.gamma == null) return;
      gamma = e.gamma;
      setMode('tilt');
      setAsking(false);   // motion arrives without asking: no line needed
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const listen = () => window.addEventListener('deviceorientation', onTilt);
    listenRef.current = listen;
    listen();
    // The line shows only where a permission API exists on a touch device
    // (iOS); desktop browsers with the API have no tilt to offer.
    const touch = (navigator.maxTouchPoints || 0) > 0;
    setAsking(asks && touch && typeof Orientation.requestPermission === 'function');
    return () => {
      window.removeEventListener('deviceorientation', onTilt);
      listenRef.current = null;
      if (frame) cancelAnimationFrame(frame);
    };
  }, [on, sheetRef, asks]);

  // Called from the line's own tap, synchronously: iOS refuses a request made
  // after the gesture has ended. Whatever the answer, the line goes.
  const ask = () => {
    setAsking(false);
    let answer;
    try { answer = window.DeviceOrientationEvent.requestPermission(); } catch { return; }
    Promise.resolve(answer).then((r) => { if (r === 'granted' && listenRef.current) listenRef.current(); }).catch(() => {});
  };
  return { mode, ask: asking ? ask : null };
}
