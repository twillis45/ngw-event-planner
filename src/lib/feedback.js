// ─── Tactile + audible feedback ────────────────────────────────────────────
// One primitive for the app's COMMIT / SEAL / ADVANCE moments so a lock feels
// physical, not just visual. Restrained by design — feedback fires only on the
// meaningful state changes (lock a count, set the budget, mark the one thing
// done, the engine advances you), never on every tap.
//
// Honest + safe:
//   • Haptics use navigator.vibrate — gesture-gated by browsers, a silent no-op
//     where unsupported (desktop, iOS Safari ignores it). Never throws.
//   • Tones synthesize via Web Audio (no asset, no network); the context only
//     resumes inside the user gesture that triggered the commit.
//   • Respects prefers-reduced-motion ("keep it calm" → no tones, no haptics)
//     and explicit toggles: localStorage `ngw-haptics` / `ngw-sounds` ('0' = off).
//   • Mirrors the Magic Moments motion bands — feedback is the same language in
//     a different sense.

// Exported so a consumer's intent map can be checked against the real bands
// instead of a test restating them. `VIBE` stays the internal name.
// THE HAPTIC ROLE LADDER — ONE source (owner 12/15/2026: "I don't feel any feedback on samsung for haptic").
// Canvas: board M1 "light tap on press; success on hold complete", board FL1 tick [8,40,8] ms. Those durations are
// below what an Android motor renders, so each role KEEPS the canvas shape (tick-gap-tick, light vs success) with
// durations scaled to HAPTIC_FLOOR_MS or more. Undo = lower the numbers here; nothing else holds a literal.
// A pattern alternates vibrate, pause, vibrate...: the old "[0, 28, 45, 55]" roles were a LEADING PAUSE then ONE
// buzz, so "a firm double" and "a rising triplet" were single buzzes. Every even slot below is a real pulse.
export const HAPTIC_FLOOR_MS = 25;
export const VIBE_BANDS = {
  tap:     28,                 // PRESS: a light acknowledgement (canvas M1 "light tap on press"; the sunken swap)
  select:  26,                 // a light scan-a-choice tick (Create/Invite/Menus, dial notch, swipe)
  tick:    [26, 40, 26],       // canvas FL1 tick-gap-tick ([8,40,8] scaled): a state change landed
  commit:  42,                 // a value committed
  lock:    [30, 50, 45],       // a decision locked: a firm double
  seal:    [30, 50, 45, 50, 60], // the one thing done: a rising triplet
  success: [26, 40, 26],       // a positive lift, hold-to-send complete (canvas M1 "success on hold complete")
  warning: [40, 60, 40],       // a longer double: gets the eyes (alert / over-budget / weather)
  soft:    26,                 // a single soft pulse settling (settings toggle-slide-settle)
  advance: 28,                 // the engine moved you to what's next
  error:   [40, 40, 40],
};

function reducedMotion() {
  try { return typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}
function enabled(key) {
  try { return typeof localStorage === 'undefined' || localStorage.getItem(key) !== '0'; }
  catch (e) { return true; }
}

export function haptic(kind = 'tap') {
  if (reducedMotion() || !enabled('ngw-haptics')) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBE_BANDS[kind] || VIBE_BANDS.tap);
    }
  } catch (e) { /* non-critical */ }
}

// ── Web Audio tones (only the SEAL-class moments earn a sound) ────────────────
let _ctx = null;
function getCtx() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!_ctx) { try { _ctx = new AC(); } catch (e) { return null; } }
  return _ctx;
}
// Soft sine notes — a quiet, premium confirmation, never a game chime.
// Mirrors the Sound Notification Map: SIGNATURE / POSITIVE / COMMIT / DAY-OF / ALERT.
const TONE = {
  // Very soft, short ticks so a SELECT/COMMIT is perceptible on iOS (no web vibration)
  // without becoming a chime. Played at reduced gain (see tone()'s gain arg).
  select:    [{ f: 660, t: 0 }],                  // a light scan tick
  commit:    [{ f: 560, t: 0 }],                  // a warm acknowledgement
  lock:      [{ f: 540, t: 0 }],                  // COMMIT — one warm note
  seal:      [{ f: 620, t: 0 }, { f: 820, t: 0.10 }], // the one thing done — ascending two-note
  // SIGNATURE — a warm 3-note ascending resolve, "someone competent finished this."
  signature: [{ f: 523, t: 0 }, { f: 659, t: 0.10 }, { f: 784, t: 0.20 }],
  // POSITIVE / RECEIPT — a soft bright single lift (sent / copied / shared).
  positive:  [{ f: 700, t: 0 }, { f: 880, t: 0.06 }],
  // POSITIVE — a calm warm exhale chord; the reward for an empty, handled screen.
  exhale:    [{ f: 392, t: 0 }, { f: 523, t: 0 }],
  // DAY-OF — a gentle awakening tone; the day is here, calmly.
  dayStart:  [{ f: 440, t: 0 }, { f: 587, t: 0.14 }],
  // DAY-OF — a warm, intimate tone for the moment that matters.
  heart:     [{ f: 523, t: 0 }, { f: 659, t: 0.16 }],
  // DAY-OF — a soft, short pop; present but never insistent (message received).
  message:   [{ f: 660, t: 0 }],
  // ALERT — a distinct but non-alarming low double-tone; eyes without dread.
  alert:     [{ f: 300, t: 0 }, { f: 300, t: 0.16 }],
  // ALERT — a single soft low "take note", one beat only (over-budget warning).
  budget:    [{ f: 360, t: 0 }],
};
function tone(kind, gainScale = 1) {
  if (reducedMotion() || !enabled('ngw-sounds')) return;
  const notes = TONE[kind];
  if (!notes) return;
  const ac = getCtx();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') ac.resume();
    const now = ac.currentTime;
    const peak = 0.10 * gainScale;
    notes.forEach(({ f, t }) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, now + t);
      gain.gain.linearRampToValueAtTime(peak, now + t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.20);
      osc.connect(gain).connect(ac.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.22);
    });
  } catch (e) { /* sound is non-critical */ }
}

// The public moments. Pair haptic + tone per the moment's weight, mapped 1:1 to
// the Haptic Feedback Map + Sound Notification Map (Figma 1677 / 1724). Restraint
// still rules: these fire on meaningful state changes, never on every tap.
//
// LIGHT — felt but uncommitted
export function feedbackTap()     { haptic('tap'); }
export function feedbackSelect()  { haptic('select'); tone('select', 0.45); } // scan a choice — soft tick (audible on iOS where vibration is absent)
export function feedbackAdvance() { haptic('advance'); }            // the engine moved you to what's next
export function feedbackSettle()  { haptic('soft'); }              // settings toggle-slide-settle
// MEDIUM — a value committed
export function feedbackCommit()  { haptic('commit'); tone('commit', 0.55); } // dietary saved · dish added · item bought
// HEAVY — the one thing done / something irreversible left the plan
export function feedbackSeal()    { haptic('seal'); tone('seal'); }
// SIGNATURE — the plan assembled / reveal complete
export function feedbackReveal()  { haptic('seal'); tone('signature'); }
// COMMIT — a decision locked
export function feedbackLock()    { haptic('lock'); tone('lock'); }
// SUCCESS / RECEIPT — it left the host's hands (sent · copied · shared · RSVP sent)
export function feedbackSuccess() { haptic('success'); tone('positive'); }
// RECEIPT (incoming) — a new RSVP / a message arrived: soft, never insistent
export function feedbackReceived(){ haptic('tap'); tone('message'); }
// POSITIVE — a calm exhale: caught-up / all-set
export function feedbackExhale()  { haptic('tap'); tone('exhale'); }
// WARNING — over-budget crossed: a sharper double + a soft low "take note"
export function feedbackBudget()  { haptic('warning'); tone('budget'); }
// WARNING — a critical alert / weather risk surfaces: eyes-now, no dread
export function feedbackAlert()   { haptic('warning'); tone('alert'); }
// DAY-OF — go-time, the day is here
export function feedbackDayStart(){ haptic('commit'); tone('dayStart'); }
// DAY-OF — the heart moment
export function feedbackHeart()   { haptic('commit'); tone('heart'); }

// ── ONE SHELL INTENT MAP, OWNED HERE (2026-09-24) ───────────────────────────
//
// hostv2's shell speaks three intents — a payoff, a committed act, a light tick
// — and until this date it translated them into durations of its own, with a
// 10ms default that sits BELOW the perceptible floor documented above. Eight of
// its thirteen feedback calls used that default: they fired, and nobody felt
// them. It also missed both guards in `haptic()` — reduced-motion and the
// `ngw-haptics` opt-out.
//
// The map lives with the bands rather than in the shell so the two cannot drift,
// and so a guard can check it against the real table instead of restating it.
// Each row is justified by the band's own comment above:
//
//   magic → seal    "the one thing done — a rising triplet"
//   act   → commit  "a value committed"
//   tick  → select  "a light scan-a-choice tick"
//   error → error
export const FEEDBACK_BAND = Object.freeze({
  magic: 'seal',
  act:   'commit',
  tick:  'select',
  error: 'error',
});
