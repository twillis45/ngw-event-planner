// A day that says "two hours" for packing the food keeps to it (audit F2-3, 12/29/2026; USDA FSIS, fsis-leftovers).
// The row that packs the leftovers is read against the row that puts the food out.
import { ALL_PLAYBOOKS } from '../playbooks';
import thanksgiving from '../playbooks/data/thanksgivingHosting';

const mins = (when) => {
  const m = /^T0(?:\s*([+-])\s*(?:(\d+):(\d+)|(\d+)h|(\d+)m))?/.exec(String(when || ''));
  if (!m) return null;
  const v = m[2] != null ? Number(m[2]) * 60 + Number(m[3]) : m[4] != null ? Number(m[4]) * 60 : Number(m[5] || 0);
  return m[1] === '-' ? -v : v;
};
const text = (r) => String(r.what || r.label || '');
const PACKS = /^(leftovers\b|pack leftovers)/i;
const SERVES = /^(dinner:|the buffet opens)/i;
const all = (pb) => {
  const out = [];
  const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.when && (x.what || x.label)) out.push(x); else Object.values(x).forEach(walk); } };
  walk(pb);
  return out;
};
// The days that name the two hours anywhere, and put food out on a timed row.
const promised = ALL_PLAYBOOKS.filter((pb) => all(pb).some((r) => /within two hours|two-hour safety/i.test(text(r))) && all(pb).some((r) => SERVES.test(text(r))));

test('the sweep sees the days that promise it', () => {
  expect(promised.map((p) => p.id || p.label).length).toBeGreaterThanOrEqual(3);
});

test('every row that packs leftovers on those days is within two hours of the food going out', () => {
  const late = [];
  for (const pb of promised) {
    const served = Math.min(...all(pb).filter((r) => SERVES.test(text(r))).map((r) => mins(r.when)));
    for (const r of all(pb)) {
      const at = mins(r.when);
      if (PACKS.test(text(r)) && at != null && at > served && at < 24 * 60 && at - served > 120) late.push(`${pb.id || pb.label}: ${r.when} ${text(r).slice(0, 40)}`);
    }
  }
  expect(late).toEqual([]);
});

test('a guest’s dish left out from arrival is held hot or cold until dinner', () => {
  const dishes = all(thanksgiving).filter((r) => /arriving dish/i.test(text(r)));
  expect(dishes.length).toBe(2);
  for (const r of dishes) expect(text(r)).toMatch(/keep hot food hot and cold food cold until dinner/i);
});
