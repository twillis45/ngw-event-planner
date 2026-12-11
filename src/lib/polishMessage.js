// ─── ✨ POLISH: the AI rewrite of a message the host sends (owner, 12/11/2026) ──
//
// "Bring the AI polish back" — Option 1: on for every SIGNED-IN host, through
// the server's allow-listed `message` feature (routers/ai.py: no client system
// prompt, per-minute and daily caps, key never in the browser).
//
// The server's prompt forbids new facts. This module does not take that on
// trust: a polish is KEPT only if every number in it was already in the
// draft, every number in the draft is still in it, and every phrase the
// caller says must survive (the vendor's name, the host's, the event's, the
// address) is still there word for word. Anything else is thrown away and the
// host's draft stands — "Couldn't polish it without changing a detail."
//
// The link is never sent to the model and never polished: the caller polishes
// the words and appends the link sentence after.

const NUM = /\d[\d,.:/%-]*\d|\d/g;
const nums = (s) => (String(s || '').match(NUM) || []).map((n) => n.replace(/[.,]$/, ''));

/** Did the polish keep every fact? `keep`: phrases that must survive verbatim. */
export function polishKeptFacts(before, after, keep = []) {
  const a = String(after || '').trim();
  if (a.length < 8) return false;
  if (/https?:\/\//i.test(a) && !/https?:\/\//i.test(String(before || ''))) return false;
  const was = nums(before), now = nums(a);
  if (now.some((n) => !was.includes(n))) return false;          // a number the draft never had
  if (was.some((n) => !now.includes(n))) return false;          // a number the draft had, dropped
  const low = a.toLowerCase();
  return (keep || []).filter((k) => String(k || '').trim()).every((k) => low.includes(String(k).trim().toLowerCase()));
}

/**
 * Polish `text` through `call(feature, prompt)` (lib/aiProxy callAiFeature).
 * @returns {Promise<{ ok: true, text: string } | { ok: false, reason: string }>}
 */
export async function polishMessage(text, { keep = [], audience = 'vendor', call } = {}) {
  const src = String(text || '').trim();
  if (!src || typeof call !== 'function') return { ok: false, reason: 'Couldn’t polish just now — your words are unchanged.' };
  const who = audience === 'vendor' ? 'someone they hired for their event' : 'people they know';
  const prompt = `Polish this text message a host will send from their own phone to ${who}. Keep it short.\n\n${src}`;
  let out;
  try {
    const r = await call('message', prompt, null);
    out = String((r && r.text) || '').trim().replace(/^["“]|["”]$/g, '').trim();
  } catch (e) {
    // Sign-in and slow-down are things she can act on; anything else is the service's failure, said plainly.
    const m = String((e && e.message) || '');
    return { ok: false, reason: /sign in|going a bit fast/i.test(m) ? m : 'Polish isn’t working right now. Your words are unchanged.' };
  }
  if (!polishKeptFacts(src, out, keep)) return { ok: false, reason: 'Couldn’t polish it without changing a detail — your words are unchanged.' };
  if (out === src) return { ok: false, reason: 'It already reads well — nothing to change.' };
  return { ok: true, text: out };
}
