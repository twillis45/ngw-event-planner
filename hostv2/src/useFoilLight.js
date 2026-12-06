// ─── THE FOIL CATCHES THE LIGHT (owner, real iPad, 12/6/2026: "doesn't show
// foil effects ... No light movement either") ───────────────────────────────
// A paper with foil on: the device's tilt moves the light across the foil
// (--foil-x on the card, read by the foil parts in styles.css). Until a tilt
// arrives, or where motion is refused or missing, a slow ambient sheen runs.
// Reduced motion: still, the foil stays. Returns 'still' | 'ambient' | 'tilt'
// for the card's data-light.
//
// iOS 13+ fires deviceorientation only after
// DeviceOrientationEvent.requestPermission() is called from a user gesture, so
// it is asked on the guest's first tap anywhere, once, silently: no button.
import { useEffect, useState } from 'react';

const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

export function useFoilLight(sheetRef, on) {
  const [mode, setMode] = useState('still');
  useEffect(() => {
    if (!on || typeof window === 'undefined' || reducedMotion()) { setMode('still'); return undefined; }
    setMode('ambient');
    let frame = 0, gamma = null;
    const paint = () => {
      frame = 0;
      const sheet = sheetRef.current;
      // Left-right tilt of ±45° sweeps the light across the foil, 0% to 100%.
      if (sheet && gamma != null) sheet.style.setProperty('--foil-x', Math.round(Math.max(0, Math.min(100, 50 + gamma * (50 / 45)))) + '%');
    };
    const onTilt = (e) => {
      if (e.gamma == null) return;
      gamma = e.gamma;
      setMode('tilt');
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const listen = () => window.addEventListener('deviceorientation', onTilt);
    const Orientation = window.DeviceOrientationEvent;
    let asked = false;
    const ask = () => {
      if (asked) return;
      asked = true;
      window.removeEventListener('click', ask, true);
      window.removeEventListener('touchend', ask, true);
      // Called synchronously, inside the tap: iOS refuses a request made
      // after the gesture has ended.
      let asking;
      try { asking = Orientation.requestPermission(); } catch { return; }
      Promise.resolve(asking).then((r) => { if (r === 'granted') listen(); })
        .catch(() => {});   // refused or unavailable: the ambient sheen stays
    };
    // Listen at once: where no permission is needed, tilts arrive now (adding
    // the same listener again after a grant is a no-op). Where the browser has
    // requestPermission (iOS, and recent Chromium), ask on the first tap too.
    if (Orientation) listen();
    if (Orientation && typeof Orientation.requestPermission === 'function') {
      window.addEventListener('click', ask, true);
      window.addEventListener('touchend', ask, true);
    }
    return () => {
      window.removeEventListener('deviceorientation', onTilt);
      window.removeEventListener('click', ask, true);
      window.removeEventListener('touchend', ask, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [on, sheetRef]);
  return mode;
}
