// ─── THE DEPTH LOOK, BEHIND ?neu=1 (owner, 12/8/2026) ────────────────────────
// The neumorphic redesign (design branch design/neumorphic in
// ngw-event-planner-workspace, docs/design/2026-12-08_neumorphic): P1 hold to
// pay, P2 The Day dial, P3 the calendar rail, approved by the owner 12/8/2026.
// It is OFF unless the link says ?neu=1. Like ?parts= and ?shell=, the flag is
// per link: nothing is saved per device, and every link without it lands on
// the app exactly as it is.
//
// HOLD FOR WEIGHT (design principle, owner "the hold is fine for now"): a hold
// is only for money and acts that cannot be taken back. Everything else stays
// one tap.

/** True only when the link asks for the depth look (?neu=1). */
export function neuOn(search) {
  try { return new URLSearchParams(search || '').get('neu') === '1'; } catch { return false; }
}

/** How long a hold takes to confirm, in ms (P1: 1.2 s). */
export const HOLD_MS = 1200;

/** How far a hold has filled, 0..1, after `elapsed` ms. */
export function holdProgress(elapsed, ms = HOLD_MS) {
  const e = Number(elapsed);
  if (!Number.isFinite(e) || e <= 0 || !(ms > 0)) return 0;
  return Math.min(1, e / ms);
}

/**
 * Whether a key press may drive a hold. Enter and Space hold like a finger;
 * the browser's auto-repeat of a held key is not a new press.
 */
export function holdKey(e) {
  if (!e || e.repeat) return false;
  return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
}

/**
 * The plan's lights for the Next step strip, read from the one ledger
 * (lib/eventOrientation planRibbon: parts [{ id, handled, now, cueLabel }]).
 * Nothing is guessed: handled is done, the hero's part needs you, the rest are
 * open. `late` (the hero is past its window) makes the hero's light red, not
 * amber, the three-state vocabulary.
 */
export function planLights(ribbon, { late = false } = {}) {
  const parts = (ribbon && Array.isArray(ribbon.parts)) ? ribbon.parts.filter(Boolean) : [];
  const lights = parts.map((p) => ({
    id: p.id,
    label: p.cueLabel || p.id,
    light: p.handled ? 'done' : p.now ? (late ? 'late' : 'needs') : 'open',
  }));
  const done = lights.filter((l) => l.light === 'done').length;
  return { lights, done, total: lights.length };
}

// ─── THE SURFACE SYSTEM (owner 12/8/2026, step 1 of the depth-look build) ───
// Three surfaces and one light, the grammar every neu screen is built from:
//   a KEY is raised (it can be pressed); pressed in = chosen / on;
//   a WELL is carved (it holds a value or fills with progress);
//   a TRAY is a raised plate that holds keys (a sheet's body, a ⋯ menu).
//   LIT is the one thing to do next — at most one per surface, by rule.
// Height is status: raised = available, pressed = chosen, carved = holds.

/** The class for a key: raised, pressed in when chosen, lit when it is the one. */
export function neuKeyClass({ pressed = false, lit = false, size = '' } = {}) {
  return ['neu-key', pressed ? 'is-pressed' : '', lit ? 'is-lit' : '', size ? 'is-' + size : '']
    .filter(Boolean).join(' ');
}

/** How full a well is, 0–1. No total, nothing to fill: 0, never a guess. */
export function wellFill(done, total) {
  const d = Number(done); const t = Number(total);
  if (!Number.isFinite(d) || !Number.isFinite(t) || t <= 0) return 0;
  return Math.max(0, Math.min(1, d / t));
}

/**
 * ONE LIT THING: given a list of "would light" flags, keep only the first.
 * Two lit keys on one surface is a bug in the screen, not a choice for it.
 */
export function oneLit(flags) {
  const list = Array.isArray(flags) ? flags : [];
  const first = list.findIndex(Boolean);
  return list.map((_, i) => i === first);
}
