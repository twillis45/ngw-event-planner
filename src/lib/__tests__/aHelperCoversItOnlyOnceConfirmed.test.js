// ─── A HELPER COVERS A RENTAL ONLY ONCE CONFIRMED (owner live check D7;
// owner ruling 12/5/2026) ─────────────────────────────────────────────────────
// "Maria is bringing 2" is not covered until Maria confirms. Before, the line
// reads "Not confirmed", is still to get and stays in the estimate, as Who's
// helping says. Once confirmed (the one helper-answer seam, helperStatusFor:
// event.helperConfirmed), the line is covered: it leaves "still to get" and
// leaves the cost estimate everywhere that totals it, because every screen
// totals from playbookCapacity (the Space sheet, hostSpending's Rentals, the
// budget's cut suggestions, the day-before gear count).
// A sweep: every playbook with a rentals list, a helper on every line.
// Made-up plans and people only.
import { ALL_PLAYBOOKS, playbookCapacity } from '../playbooks';
import { bringRows, bringRowFor } from '../bringRows';
import { spacePathState, SPACE_PART } from '../partPathsB';
import { deriveHelperResponsibilities } from '../helperResponsibility';
import { hostSpending } from '../hostSpending';

const base = (type, extra = {}) => ({ id: 'E2E_TEST_d7_' + type, type, name: 'Made-up ' + type, date: '2099-06-10', guestCount: 18, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], timeline: [], ...extra });
const withCap = ALL_PLAYBOOKS.map((pb) => pb.type).filter((t) => { const c = playbookCapacity(base(t)); return c && c.items.some((i) => i.costLow > 0); });
const priced = (cap) => cap.items.find((i) => i.costLow > 0 && !i.owned);

describe('a named helper covers a line only once she confirms', () => {
  test('the sweep covers the playbooks that rent', () => { expect(withCap.length).toBeGreaterThanOrEqual(20); });

  test.each(withCap)('%s', (type) => {
    const plain = playbookCapacity(base(type));
    const it = priced(plain);
    const named = base(type, { capacityHelpers: { [it.key]: 'Maria Lopez' } });
    const conf = { ...named, helperConfirmed: { [it.key]: true } };

    // Named, not confirmed: nothing changes but the words.
    const capN = playbookCapacity(named);
    const lineN = capN.items.find((i) => i.key === it.key);
    expect(lineN.covered).toBe(false);
    expect(lineN.helperStatus).toBe('assigned');
    expect([capN.costLow, capN.costHigh]).toEqual([plain.costLow, plain.costHigh]);
    const rowN = bringRowFor(named, lineN);
    expect(rowN).toMatchObject({ helper: 'Maria Lopez', covered: false, remaining: it.qty, helperBrings: it.qty });
    expect(spacePathState(named, { capacity: capN }).bring.left).toBe(spacePathState(base(type), { capacity: plain }).bring.left);

    // Confirmed: covered, out of still-to-get and out of every total.
    const capC = playbookCapacity(conf);
    const lineC = capC.items.find((i) => i.key === it.key);
    expect(lineC.covered).toBe(true);
    expect(lineC.helperStatus).toBe('confirmed');
    expect(capC.costLow).toBe(plain.costLow - it.costLow);
    expect(capC.costHigh).toBe(plain.costHigh - it.costHigh);
    const g = (cap) => cap.groups.find((x) => x.items.some((i) => i.key === it.key));
    expect(g(capC).costLow).toBe(g(plain).costLow - it.costLow);
    const rowC = bringRows(conf, capC).find((r) => r.key === it.key);
    expect(rowC).toMatchObject({ covered: true, remaining: 0, helperBrings: it.qty, helper: 'Maria Lopez' });
    expect(spacePathState(conf, { capacity: capC }).bring.left).toBe(spacePathState(base(type), { capacity: plain }).bring.left - 1);

    // Who's helping reads the same answer.
    const supply = (ev) => deriveHelperResponsibilities(ev).responsibilities.find((r) => r.itemType === 'supply' && r.itemId === it.key);
    expect(supply(named).status).toBe('assigned');
    expect(supply(conf).status).toBe('confirmed');
  });

  test('the money screens total the same way (hostSpending Rentals)', () => {
    const type = withCap[0];
    const plain = playbookCapacity(base(type));
    const it = priced(plain);
    const named = base(type, { capacityHelpers: { [it.key]: 'Maria Lopez' } });
    const conf = { ...named, helperConfirmed: { [it.key]: true } };
    expect(hostSpending(named).capacityEstimate).toBe(hostSpending(base(type)).capacityEstimate);
    // Out of the estimate exactly as a skipped line is (the one rule, playbookCapacity).
    expect(hostSpending(conf).capacityEstimate).toBe(hostSpending(base(type, { capacitySkip: { [it.key]: true } })).capacityEstimate);
    expect(hostSpending(conf).capacityEstimate).toBeLessThan(hostSpending(base(type)).capacityEstimate);
  });

  test('the button never says "Get the tables" while a helper is bringing them: it confirms her', () => {
    const rows = [{ key: 'tables', label: 'tables', remaining: 2, helperBrings: 2, helper: 'Maria Lopez' }];
    const s = { bring: { rows, total: 1, left: 1 } };
    expect(SPACE_PART.action(s, 'bring')).toEqual({ step: 'bring', kind: 'helper', label: 'Mark Maria Lopez confirmed', itemId: 'tables', name: 'Maria Lopez' });
    const mixed = { bring: { rows: [...rows, { key: 'chairs', label: 'folding chairs', remaining: 15, helperBrings: 0, helper: '' }], total: 2, left: 2 } };
    expect(SPACE_PART.action(mixed, 'bring')).toMatchObject({ kind: 'bring', label: 'Get the folding chairs', key: 'chairs' });
  });

  test('the host is never her own helper: "me" does not cover a line', () => {
    const type = withCap[0];
    const it = priced(playbookCapacity(base(type)));
    const me = base(type, { capacityHelpers: { [it.key]: 'me' }, helperConfirmed: { [it.key]: true } });
    const line = playbookCapacity(me).items.find((i) => i.key === it.key);
    expect(line.covered).toBe(false);
    expect(line.helperStatus).toBeNull();
  });
});
