// ── WHAT MOVED (owner, 12/8/2026) ───────────────────────────────────────────
// A headcount change ripples into the money, the seats and the food, and the
// host used to have to go and find each one. This reads the SAME engines the
// sections render — hostSpending (expected cost), playbookCapacity + bringRows
// (chairs, tables, coolers…), playbookFoodPlan (quantities) — once before the
// write and once after, and says what changed. No new math: a number that is
// not on a section is not in this line.
import { expectedLabel } from './moneyFigures';
import { hostSpending } from './hostSpending';
import { playbookCapacity, playbookFoodPlan } from './playbooks';
import { bringRows } from './bringRows';

const GUEST_KEYS = ['guestCount', 'guestEstimate', 'guests'];

/** True when this write can change the headcount the engines size from. */
export function movesHeadcount(patch) {
  return !!patch && GUEST_KEYS.some((k) => Object.prototype.hasOwnProperty.call(patch, k));
}

function safe(fn, fallback) { try { return fn(); } catch { return fallback; } }

function snapshot(event, priceFactor, itemFactors) {
  const sp = safe(() => hostSpending(event, priceFactor, itemFactors), null);
  const cap = safe(() => playbookCapacity(event), null);
  const rows = safe(() => bringRows(event, cap), []) || [];
  const fp = safe(() => playbookFoodPlan(event, { priceFactor, itemFactors }), null);
  const food = ((fp && fp.effectiveItems) || []).filter((i) => i && i.visible !== false && Number(i.qty) > 0);
  return {
    money: expectedLabel({ notPriced: ((sp && sp.leftOut) || []).length, listOnly: !!(sp && sp.listOnly) }, 'Expected cost'),
    expected: sp && Number(sp.expected) > 0 ? Math.round(sp.expected) : null,
    bring: rows.map((r) => ({ key: r.label, label: r.label, qty: Number(r.need) || 0 })),
    food: food.map((i) => ({ key: i.id || i.name, label: i.displayName || i.name, qty: Number(i.qty) || 0, unit: i.unit || '' })),
  };
}

function diffList(a, b, kind) {
  const was = new Map(a.map((x) => [x.key, x]));
  const out = [];
  for (const x of b) {
    const p = was.get(x.key);
    if (p && p.qty !== x.qty) out.push({ kind, label: x.label, from: p.qty, to: x.qty, unit: x.unit || '' });
  }
  return out;
}

/**
 * What a write moved, in the order a host feels it: money, then what to bring
 * (seats first), then food. Empty when nothing the sections show changed.
 */
export function whatMoved(before, after, priceFactor = 1, itemFactors) {
  if (!before || !after) return [];
  const a = snapshot(before, priceFactor, itemFactors);
  const b = snapshot(after, priceFactor, itemFactors);
  const out = [];
  if (a.expected != null && b.expected != null && a.expected !== b.expected) {
    out.push({ kind: 'money', label: b.money, from: a.expected, to: b.expected, unit: '$' });
  }
  const seatsFirst = (x) => (/chair|table/i.test(x.label) ? 0 : 1);
  out.push(...diffList(a.bring, b.bring, 'bring').sort((x, y) => seatsFirst(x) - seatsFirst(y)));
  out.push(...diffList(a.food, b.food, 'food'));
  return out;
}

const fmt = (m, v) => (m.unit === '$' ? '$' + v.toLocaleString('en-US') : String(v) + (m.unit ? ' ' + m.unit : ''));

/**
 * One short line for the receipt: money and what to bring by name (up to
 * `max`), then the food as a count — a toast can't hold thirty quantities, and
 * the food list itself already shows each one.
 */
export function whatMovedLine(moves, max = 3) {
  if (!Array.isArray(moves) || !moves.length) return '';
  const named = moves.filter((m) => m.kind !== 'food');
  const food = moves.length - named.length;
  const parts = named.slice(0, max).map((m) => `${m.label} ${fmt(m, m.from)} → ${fmt(m, m.to)}`);
  const restNamed = named.length - parts.length;
  if (restNamed > 0) parts.push(`${restNamed} more to bring`);
  if (food > 0) parts.push(`${food} food amount${food === 1 ? '' : 's'} resized`);
  return 'What moved: ' + parts.join(' · ') + '.';
}
