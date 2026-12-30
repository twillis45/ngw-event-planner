// ─── THE ONE PRICE LINE of an opened shopping line (amount → meter → price) ─────
// "$4.50 a lb × 10 lb = $45" and where it came from: found, typed, paid or estimate. PURE.
// `it` is one line of playbookFoodPlan(event).list. opts: { real, perTyped, paidAt }
//   real      the counted figure is what she paid (event.foodReal)
//   perUnit   the per-unit price she typed in the found form (kept on the event), or null
//   paidAt    { qty, total } the amount and total when the paid figure was written, or null (a receipt, an older save)
// `perUnit` is the per-unit price she typed (event.foodPerUnit[id]); it counts only while per x amount still makes the counted total.
// A per-unit figure is only ever said for a weight unit and a real amount; never invented for anything else.
const num = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const WEIGHT = { lb: 'lb', lbs: 'lb', oz: 'oz', kg: 'kg', g: 'g' };
const usd = (n) => '$' + (Math.abs(n - Math.round(n)) < 0.005 ? String(Math.round(n)) : n.toFixed(2));
const per = (n) => '$' + n.toFixed(2);

const cents = (n) => Math.round(n * 100) / 100;
/** The counted total for a typed per-unit price: to the cent, so per x amount is the total. */
export function foundTotal(per, qty) { return cents(Number(per) * Number(qty)); }
const holds = (it, per) => { const p = num(per); const q = num(it && it.qty); const l = num(it && it.locked); return p != null && p >= 0 && q > 0 && l != null && foundTotal(p, q) === l; };
/** What the counted total becomes when the amount changes to q: the typed price x the new amount (exact, so changing it back restores the line); a total with no such price follows by proportion. */
export function lockAfterAmount(it, o, q) {
  const l = num(it && it.locked); const oq = num(it && it.qty);
  if (l == null || !(oq > 0) || !(q > 0)) return l;
  return holds(it, o && o.perUnit) ? foundTotal(o.perUnit, q) : cents(l / oq * q);
}

export function priceLine(it, opts) {
  if (!it) return null;
  const o = opts || {};
  const qty = num(it.qty) > 0 ? num(it.qty) : null;
  const unitRaw = String(it.unit || '').trim().toLowerCase();
  const wu = WEIGHT[unitRaw] || null;
  const perOK = !!(wu && qty);
  const amount = qty ? qty + ' ' + wu : '';
  const locked = num(it.locked);
  if (locked == null) {
    const lo = num(it.low); const hi = num(it.high);
    if (!(lo > 0 || hi > 0)) return null;
    const a = Math.round(lo || 0); const b = Math.round(hi || 0);
    return { src: 'estimate', total: null, per: null, mismatch: false, note: null, text: a === b ? usd(a) : usd(a) + '–' + usd(b) };
  }
  if (o.real) {
    const at = o.paidAt && num(o.paidAt.total) === locked ? o.paidAt : null;
    const mismatch = !!(at && qty && num(at.qty) !== qty);
    const p = perOK && !mismatch ? locked / qty : null;
    const perText = p != null ? 'about ' + per(p) + ' a ' + wu : null;
    return { src: 'paid', total: locked, per: p, perText, mismatch, note: mismatch ? 'The amount no longer matches what was paid.' : null,
      text: usd(locked) + ' paid' + (perText ? ' · ' + perText : '') };
  }
  const typed = num(o.perUnit);
  const exact = perOK && holds(it, typed);
  if (!perOK) return { src: 'typed', total: locked, per: null, mismatch: false, note: null, text: usd(locked) };
  const p = exact ? typed : locked / qty;
  return { src: exact ? 'found' : 'typed', total: locked, per: p, mismatch: false, note: null,
    text: (exact ? '' : 'about ') + per(p) + ' a ' + wu + ' × ' + amount + ' = ' + usd(locked) };
}
