// ─── A SKIPPED RENTAL STAYS LISTED AND COMES BACK (owner live check D8,
// approved renders 12/5/2026) ─────────────────────────────────────────────────
// "Skip folding chairs" writes capacitySkip through one writer (lib/bringRows
// bringSkipPatch), used by the sheet's Skip and by the row that brings it back.
// A skipped line leaves every total (playbookCapacity) but is still listed, in
// gray, from one reader (skippedBringRows) on the part page and the Space
// sheet. Unskipping puts back exactly what was there.
// A sweep: every line of every playbook that rents. Made-up plans only.
import { ALL_PLAYBOOKS, playbookCapacity } from '../playbooks';
import { bringRows, skippedBringRows, bringSkipPatch } from '../bringRows';
import { spacePathState } from '../partPathsB';

const base = (type, extra = {}) => ({ id: 'E2E_TEST_d8_' + type, type, name: 'Made-up ' + type, date: '2099-06-10', guestCount: 18, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], timeline: [], ...extra });
const withCap = ALL_PLAYBOOKS.map((pb) => pb.type).filter((t) => { const c = playbookCapacity(base(t)); return c && c.items.length; });
const apply = (ev, patch) => ({ ...ev, ...patch });

describe('the one capacitySkip writer', () => {
  test('skips one key, keeps the others, and unskips to no trace', () => {
    const ev = { capacitySkip: { tents: true } };
    expect(bringSkipPatch(ev, 'chairs', true)).toEqual({ capacitySkip: { tents: true, chairs: true } });
    expect(bringSkipPatch({ capacitySkip: { tents: true, chairs: true } }, 'chairs', false)).toEqual({ capacitySkip: { tents: true } });
    expect(bringSkipPatch({}, 'chairs', true)).toEqual({ capacitySkip: { chairs: true } });
    // never mutates the event it reads
    bringSkipPatch(ev, 'chairs', true);
    expect(ev).toEqual({ capacitySkip: { tents: true } });
  });

  test('the sweep covers the playbooks that rent', () => { expect(withCap.length).toBeGreaterThanOrEqual(20); });

  test.each(withCap)('%s: every line skips out of the totals and comes back', (type) => {
    const ev = base(type);
    const plain = playbookCapacity(ev);
    for (const it of plain.items) {
      const skipped = apply(ev, bringSkipPatch(ev, it.key, true));
      const cap = playbookCapacity(skipped);
      // out of every total and out of the live list…
      expect(cap.costLow).toBe(plain.costLow - (it.skipped ? 0 : (it.locked != null ? it.locked : (it.costLow || 0))));
      expect(bringRows(skipped, cap).map((r) => r.key)).not.toContain(it.key);
      expect(spacePathState(skipped, { capacity: cap }).bring.total).toBe(spacePathState(ev, { capacity: plain }).bring.total - 1);
      // …but still listed, from the one reader both screens use
      expect(skippedBringRows(skipped, cap).map((r) => r.key)).toEqual([it.key]);
      // tap it: back exactly as it was
      const back = apply(skipped, bringSkipPatch(skipped, it.key, false));
      const capBack = playbookCapacity(back);
      expect([capBack.costLow, capBack.costHigh, capBack.items.length]).toEqual([plain.costLow, plain.costHigh, plain.items.length]);
      expect(skippedBringRows(back, capBack)).toEqual([]);
      expect(bringRows(back, capBack)).toEqual(bringRows(ev, plain));
    }
  });
});
