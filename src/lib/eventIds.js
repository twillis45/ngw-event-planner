/* global globalThis */
// THE IDS A NEW EVENT IS MINTED WITH. Moved from hostv2/src/eventPool.js
// (which re-exports them) so both shells mint the same way.
// Unique id for a created event — prefixed so it can never collide with sample
// ids ('ev-*', 'test-*', 'my-crab-feast'), demo seeds ('demo-*'), or the app's
// own 6-char uid() ids.
export const mintEventId = () => 'cust-' + Date.now().toString(36) + '-' + randomId(6);
// EXACTLY n chars of [a-z0-9]. The idiom it replaces (slicing chars 2..n+2 off
// Math.random() printed in base 36) comes up SHORT whenever the fraction has
// fewer base-36 digits (0.5 is "0.i"). Every random id in both
// shells goes through here; randomIdsAreFullLength.test.js sweeps for strays.
export const randomId = (n) => {
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  const bytes = c && c.getRandomValues ? c.getRandomValues(new Uint8Array(n)) : null;
  let out = '';
  for (let i = 0; i < n; i++) out += (bytes ? bytes[i] % 36 : Math.floor(Math.random() * 36)).toString(36);
  return out;
};
// The PUBLIC invite secret (?rsvp=CODE) — the link is the only gate on the
// public invite and RSVP endpoints (backend/app/routers/rsvp.py, MIN_CODE_LEN).
// Gold run (11/5/2026): HostV2 used the event id, whose random part is about 31
// bits; the legacy shell already minted this 22-char token (rsvpToken, App.js).
export const mintRsvpToken = () => {
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const N = 22;
  const c = (typeof globalThis !== 'undefined' && globalThis.crypto) || null;
  if (c && c.getRandomValues) {
    const bytes = c.getRandomValues(new Uint8Array(N));
    let out = '';
    for (let i = 0; i < N; i++) out += ALPHA[bytes[i] % ALPHA.length];
    return out;
  }
  return randomId(N);
};
