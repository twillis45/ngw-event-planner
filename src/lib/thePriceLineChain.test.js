// The opened line's ONE price line: "$4.50 a lb × 10 lb = $45" and where it came from. PURE.
import { priceLine, foundTotal, lockAfterAmount } from './priceLine';

const lb = (o) => ({ qty: 10, unit: 'lb', ...o });
describe('priceLine', () => {
  it('a per-unit price she typed and we count: per x amount = total, tagged found', () => {
    const p = priceLine(lb({ locked: 45 }), { real: false, perUnit: 4.5 });
    expect(p.src).toBe('found');
    expect(p.text).toBe('$4.50 a lb × 10 lb = $45');
  });
  it('a counted total with no exact per-unit price says "about" and is tagged typed', () => {
    const p = priceLine(lb({ locked: 45 }), { real: false });
    expect(p.src).toBe('typed');
    expect(p.text).toBe('about $4.50 a lb × 10 lb = $45');
  });
  it('a stale typed price that no longer makes the counted total is not shown as exact', () => {
    expect(priceLine(lb({ locked: 63 }), { real: false, perUnit: 4.5 }).text).toBe('about $6.30 a lb × 10 lb = $63');
  });
  it('once paid the paid total is what counts and the per-unit price is derived, labeled about', () => {
    const p = priceLine(lb({ locked: 42.5 }), { real: true, perUnit: 4.5 });
    expect(p.src).toBe('paid');
    expect(p.text).toBe('$42.50 paid · about $4.25 a lb');
    expect(p.mismatch).toBe(false);
  });
  it('changing the amount after paying does not rescale the paid figure, and says the amount no longer matches', () => {
    const p = priceLine(lb({ qty: 12, locked: 42.5 }), { real: true, paidAt: { qty: 10, total: 42.5 } });
    expect(p.text).toBe('$42.50 paid');
    expect(p.mismatch).toBe(true);
    expect(p.note).toBe('The amount no longer matches what was paid.');
  });
  it('a paid-at record for a different total is stale and ignored', () => {
    expect(priceLine(lb({ qty: 12, locked: 50 }), { real: true, paidAt: { qty: 10, total: 42.5 } }).mismatch).toBe(false);
  });
  it('no per-unit figure where the unit is not a weight, or the line has no amount', () => {
    expect(priceLine({ qty: 3, unit: 'bags', locked: 21 }, { real: false, perUnit: 7 }).text).toBe('$21');
    expect(priceLine({ qty: 3, unit: 'bags', locked: 21 }, { real: true }).text).toBe('$21 paid');
    expect(priceLine({ unit: 'lb', locked: 21 }, { real: false }).text).toBe('$21');
  });
  it('an estimate shows its range and no per-unit price', () => {
    const p = priceLine(lb({ low: 35, high: 56 }), { real: false });
    expect(p.src).toBe('estimate');
    expect(p.text).toBe('$35–$56');
    expect(priceLine(lb({ low: 40, high: 40 }), { real: false }).text).toBe('$40');
  });
  it('says nothing when there is no price and no estimate', () => {
    expect(priceLine(lb({}), { real: false })).toBeNull();
    expect(priceLine(null, {})).toBeNull();
  });
});

// FALSE ARITHMETIC (re-score 12/13): a line never prints a product that is not the product.
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
describe('the line never prints false arithmetic', () => {
  it('keeps cents: $4.99 x 3 lb = $14.97 and $4.50 x 7 lb = $31.50', () => {
    expect(priceLine(lb({ qty: 3, locked: foundTotal(4.99, 3) }), { real: false, perUnit: 4.99 }).text).toBe('$4.99 a lb × 3 lb = $14.97');
    expect(priceLine(lb({ qty: 7, locked: foundTotal(4.5, 7) }), { real: false, perUnit: 4.5 }).text).toBe('$4.50 a lb × 7 lb = $31.50');
  });
  it('20 random price and amount pairs: per x amount equals the printed total to half a cent, or the line says about', () => {
    const rnd = seeded(7);
    for (let i = 0; i < 20; i++) {
      const per = Math.round((0.5 + rnd() * 20) * 100) / 100;
      const qty = Math.round((1 + rnd() * 30) * 2) / 2;
      const p = priceLine({ qty, unit: 'lb', locked: foundTotal(per, qty) }, { real: false, perUnit: per });
      const m = p.text.match(/^\$([\d.]+) a lb × ([\d.]+) lb = \$([\d.]+)$/);
      if (/^about/.test(p.text)) continue;
      expect(m).toBeTruthy();
      expect(Math.abs(Number(m[1]) * Number(m[2]) - Number(m[3]))).toBeLessThan(0.005 + 1e-9);
    }
  });
});
describe('the amount round trip', () => {
  it('changing the amount and changing it back restores the exact line and tag', () => {
    const per = 4.5; const it = lb({ qty: 10, locked: foundTotal(per, 10) });
    const first = priceLine(it, { real: false, perUnit: per });
    const l7 = lockAfterAmount(it, { perUnit: per }, 7);
    expect(l7).toBe(31.5);
    const back = lockAfterAmount({ ...it, qty: 7, locked: l7 }, { perUnit: per }, 10);
    expect(back).toBe(45);
    expect(priceLine({ ...it, locked: back }, { real: false, perUnit: per })).toEqual(first);
    expect(first.src).toBe('found');
  });
  it('a total that is not per x amount (an end of the range) follows by proportion, and a stale price is ignored', () => {
    expect(lockAfterAmount(lb({ qty: 10, locked: 40 }), { perUnit: 4.5 }, 5)).toBe(20);
  });
});

