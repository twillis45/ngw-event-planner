// ── PRESS FEEDBACK IN THE DEPTH LOOK (owner 12/11/2026) ──────────────────────
// "Sound on key press, and a settings option with haptic feedback also." In the
// depth look every key is a raised, physical thing, so a press now answers back:
// a short, soft click (synthesised, no audio file) and a light tap you feel.
//
// Two switches, both under You & settings → Look & sound:
//   • Key clicks  — localStorage `ngw-keysound` ('0' = off). Also silent whenever
//                   the app's Sound switch is off (`ngw-hostv2-muted` = '1'):
//                   Sound off means no sound at all.
//   • Haptics     — localStorage `ngw-haptics` ('0' = off). This is the SAME key
//                   @app/lib/feedback reads, so one switch turns off every
//                   vibration in the app, not only the press tap.
// Both stay quiet when the phone asks to reduce motion, as feedback.js does.
//
// Honest about devices: Android vibrates through navigator.vibrate. iPhone
// Safari has no vibrate(); there the tap comes from toggling a hidden native
// switch (iOS 18+ gives that a system haptic). Computers do neither, silently.
import { VIBE_BANDS } from '@app/lib/feedback';
import { isEntryField } from './keyboardSight.js';

const KEY_SOUND = 'ngw-keysound';
const HAPTICS = 'ngw-haptics';
const MUTED = 'ngw-hostv2-muted';

function read(k) { try { return localStorage.getItem(k); } catch { return null; } }
function write(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }

export function reduceMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; }
}

/** The two switches as stored. Default on. */
export function pressPrefs() {
  return { keys: read(KEY_SOUND) !== '0', haptics: read(HAPTICS) !== '0' };
}
/** which: 'keys' | 'haptics'. */
export function setPressPref(which, on) {
  write(which === 'keys' ? KEY_SOUND : HAPTICS, on ? '1' : '0');
}

// ── The click: a thunk, not a tick (owner 12/12/2026: "less treble, less
// staccato, more of a thick thunk"). Two parts, both low:
//   • the body: a sine that falls from 170 Hz to 70 Hz over ~90 ms, eased in
//     over 4 ms so it has no hard edge and out over ~120 ms so it rings;
//   • the contact: 25 ms of noise through a 500 Hz low-pass, so there is a felt
//     "knock" at the start with nothing above the mids.
// Phone speakers give up below ~150 Hz, so the body starts at 170, not 60.
// One shared context, resumed inside the press itself.
let ac = null;
let noise = null;
function ctx() {
  if (ac) return ac;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ac = new AC();
    const n = Math.floor(ac.sampleRate * 0.025);
    noise = ac.createBuffer(1, n, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  } catch { ac = null; }
  return ac;
}

export function keyClick() {
  if (reduceMotion() || read(KEY_SOUND) === '0' || read(MUTED) === '1') return;
  const a = ctx();
  if (!a || !noise) return;
  try {
    if (a.state === 'suspended') a.resume();
    const t = a.currentTime;
    // The body.
    const osc = a.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    const body = a.createGain();
    body.gain.setValueAtTime(0.0001, t);
    body.gain.linearRampToValueAtTime(0.55, t + 0.004);
    body.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(body).connect(a.destination);
    osc.start(t);
    osc.stop(t + 0.13);
    // The contact.
    const src = a.createBufferSource();
    src.buffer = noise;
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    lp.Q.value = 0.7;
    const g = a.createGain();
    g.gain.value = 0.3;
    src.connect(lp).connect(g).connect(a.destination);
    src.start(t);
  } catch { /* sound is never critical */ }
}

// ── The tap. iPhone path: a hidden native switch, clicked inside the press.
let sw = null;
function iosTap() {
  if (typeof document === 'undefined' || !document.body) return;
  if (!sw) {
    sw = document.createElement('label');
    sw.setAttribute('aria-hidden', 'true');
    sw.dataset.neuPressTap = '';
    sw.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.setAttribute('switch', '');
    i.tabIndex = -1;
    sw.appendChild(i);
    // Its own clicks must never reach the app's click handlers.
    sw.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(sw);
  }
  const had = document.activeElement;
  try { sw.click(); } catch { /* fine */ }
  // WebKit leaves keyboard focus on the hidden switch after a click. The tap never moves focus: take it off the switch
  // (a focused INPUT reads as "she is typing", so Enter and "/" went dead) and put it back where it was.
  try { const f = sw.firstChild; if (document.activeElement === f) { f.blur(); if (had && had !== f && had !== document.body) had.focus({ preventScroll: true }); } } catch { /* fine */ }
}

/** One haptic tap, honouring the Haptics switch and reduce-motion. */
export function buzz(pattern = VIBE_BANDS.tap) {
  if (reduceMotion() || read(HAPTICS) === '0') return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') { navigator.vibrate(pattern); return; }
  } catch { /* fall through */ }
  iosTap();
}

// What counts as a key: anything you press. Text fields and pickers are not keys, nor is a label that names one.
const KEYS = 'button, [role="button"], [role="tab"], [role="option"], [role="switch"], [role="menuitem"], [role="radio"], [role="checkbox"], a[href], summary, input[type="checkbox"], input[type="radio"], label';

/** Listen for presses across the page. Returns the uninstall. */
export function installPress() {
  if (typeof document === 'undefined') return () => {};
  let last = 0;
  const on = (e) => {
    const t = e.target;
    if (!t || !t.closest || (sw && sw.contains(t)) || isEntryField(t)) return;
    const k = t.closest(KEYS);
    if (!k || k.disabled || k.getAttribute('aria-disabled') === 'true' || isEntryField(k.control)) return;
    // A label and the box it wraps fire two clicks for one press.
    const now = Date.now();
    if (now - last < 60) return;
    last = now;
    keyClick();
    buzz();
  };
  document.addEventListener('click', on, true);
  return () => document.removeEventListener('click', on, true);
}
