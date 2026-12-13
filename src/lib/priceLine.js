// ─── THE ONE PRICE LINE of an opened shopping line (amount → meter → price) ─────
// "$4.50 a lb × 10 lb = $45" and where it came from: found, typed, paid or estimate. PURE.
// `it` is one line of playbookFoodPlan(event).list. opts: { real, perTyped, paidAt }
//   real      the counted figure is what she paid (event.foodReal)
//   perTyped  the per-unit price she typed in the found form this session, or null
//   paidAt    { qty, total } the amount and total when the paid figure was written, or null (a receipt, an older save)
// A per-unit figure is only ever said for a weight unit and a real amount; never invented for anything else.
const num = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const WEIGHT = { lb: 'lb', lbs: 'lb', oz: 'oz', kg: 'kg', g: 'g' };
const usd = (n) => '$' + (Math.abs(n - Math.round(n)) < 0.005 ? String(Math.round(n)) : n.toFixed(2));
const per = (n) => '$' + n.toFixed(2);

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
    return { src: 'paid', total: locked, per: p, mismatch, note: mismatch ? 'The amount no longer matches what was paid.' : null,
      text: usd(locked) + ' paid' + (p != null ? ' · about ' + per(p) + ' a ' + wu : '') };
  }
  const typed = num(o.perTyped);
  const exact = perOK && typed != null && typed >= 0 && Math.round(typed * qty) === locked;
  if (!perOK) return { src: 'typed', total: locked, per: null, mismatch: false, note: null, text: usd(locked) };
  const p = exact ? typed : locked / qty;
  return { src: exact ? 'found' : 'typed', total: locked, per: p, mismatch: false, note: null,
    text: (exact ? '' : 'about ') + per(p) + ' a ' + wu + ' × ' + amount + ' = ' + usd(locked) };
}
