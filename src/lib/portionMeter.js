// ─── IS IT ENOUGH? THE PORTION METER (canvas W15) ───────────────────────────────
// What an opened shopping line draws under its amount: a fill for the host's amount,
// a notch at the plan's aim (the line's baseQty), and one sentence in her words.
// PURE. `it` is one line of playbookFoodPlan(event).list; null when there is nothing
// honest to draw (no head count, no aim, no amount, no unit, not food or drink).
import { amountWords } from './itemHostVoice';

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
const round2 = (n) => String(Math.round(n * 100) / 100);

/** What the opened line says when it has an amount but the plan has no per-guest aim for it (nothing is drawn). */
export function noAimLine(it) {
  if (!measuresFood(it)) return null;
  const qty = num(it.qty); const base = num(it.baseQty);
  const unit = String(it.unit || '').trim().replace(/^lbs$/i, 'lb' + (qty === 1 ? '' : 's'));
  if (!qty || qty <= 0 || !unit || (base && base > 0)) return null;
  return round2(qty) + ' ' + unit + ' · no per-guest aim for this one yet';
}

// Only an amount of food or drink is measured a guest. Not a head count (the meal at a restaurant, "21 guests"), not a kit,
// a set, a coffee service or an urn, not a Supplies line, and not what holds the drink (`vessel`: the cups for the toast).
const NOT_FOOD_UNIT = /^(guests?|kits?|sets?|service|urn)\b/i;
const measuresFood = (it) => !!it && it.group !== 'Supplies' && !it.vessel && !NOT_FOOD_UNIT.test(String(it.unit || '').trim());

export function portionMeter(it, guests, opts) {
  if (!measuresFood(it)) return null;
  // The headcount the host planned for is the one she knows: the list is sized to the top of the band (14 for 12),
  // and her sentence says 12. A line sized for a part of the party (forGuests) says that part.
  const g = num(it.forGuests) || (opts && num(opts.planned) > 0 ? num(opts.planned) : num(guests));
  const qty = num(it.qty);
  const base = num(it.baseQty);
  const unit = String(it.unit || '').trim().replace(/^lbs$/i, 'lb');
  if (!g || g <= 0 || !qty || qty <= 0 || !base || base <= 0 || !unit) return null;
  const say = (n) => { const w = amountWords(n); return /^[\d.]+$/.test(w) ? round2(n) : w; };
  const ratio = qty / base;
  const kind = ratio >= 1.1 ? 'plenty' : ratio <= 0.9 ? 'short' : 'ok';
  const verdict = { plenty: 'plenty, and leftovers likely', short: 'it may run short', ok: 'about right' }[kind];
  const max = Math.max(qty, base) * 1.25;
  return {
    verdict: kind,
    fill: qty / max,
    notch: base / max,
    aim: 'aim ' + amountWords(base) + ' ' + unit,
    line: 'About ' + say(qty / g) + ' ' + unit + ' a guest. The aim is ' + say(base / g) + ' ' + unit + ' a guest for ' + g + ', so ' + verdict + '.'
      + (it.qtyOverridden ? ' That’s yours to keep: you set it.' : ''),
  };
}
