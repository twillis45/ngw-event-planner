// Email is offered only when this draft's mint succeeded for the helper asked (review HP2 F3, 12/25/2026): ONE predicate.
import { helperEmailOffered } from '../helperJob';

test('only a successful mint offers Email; every other result, and no mint at all, does not', () => {
  expect(helperEmailOffered({ ok: true, code: 'c', helperKey: 'g1' })).toBe(true);
  for (const r of [{ ok: false, kind: 'mismatch', status: 200 }, { ok: false, kind: 'failed', status: 500 }, { ok: false, kind: 'network', status: null },
    { ok: false, kind: 'not-found', status: 404 }, { ok: false, kind: 'signed-out', status: 401 }, { ok: false, kind: 'not-configured', status: null }, null, undefined]) {
    expect(helperEmailOffered(r)).toBe(false);
  }
});
