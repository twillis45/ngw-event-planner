// The opened line's ONE price line: "$4.50 a lb × 10 lb = $45" and where it came from. PURE.
import { priceLine } from './priceLine';

const lb = (o) => ({ qty: 10, unit: 'lb', ...o });
describe('priceLine', () => {
  it('a per-unit price she typed and we count: per x amount = total, tagged found', () => {
    const p = priceLine(lb({ locked: 45 }), { real: false, perTyped: 4.5 });
    expect(p.src).toBe('found');
    expect(p.text).toBe('$4.50 a lb × 10 lb = $45');
  });
  it('a counted total with no exact per-unit price says "about" and is tagged typed', () => {
    const p = priceLine(lb({ locked: 45 }), { real: false });
    expect(p.src).toBe('typed');
    expect(p.text).toBe('about $4.50 a lb × 10 lb = $45');
  });
  it('a stale typed price that no longer makes the counted total is not shown as exact', () => {
    expect(priceLine(lb({ locked: 63 }), { real: false, perTyped: 4.5 }).text).toBe('about $6.30 a lb × 10 lb = $63');
  });
  it('once paid the paid total is what counts and the per-unit price is derived, labeled about', () => {
    const p = priceLine(lb({ locked: 42.5 }), { real: true, perTyped: 4.5 });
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
    expect(priceLine({ qty: 3, unit: 'bags', locked: 21 }, { real: false, perTyped: 7 }).text).toBe('$21');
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
