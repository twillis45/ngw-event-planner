import { runOfShowSource } from '../runOfShowSource';
import { playbookRunOfShow } from '../playbooks';

const ev = (o = {}) => ({ id: 'e1', name: 'Cookout', type: 'Cookout', date: '2026-12-12', startTime: '3:00 PM', guestEstimate: 12, ...o });

test('says which playbook, which anchor and what time, with nothing moved', () => {
  const r = runOfShowSource(ev());
  expect(r.text).toBe('The cookout playbook, timed back from doors at 3:00 PM');
  expect(r.moved).toBe(0);
});

test('a trip never says doors', () => {
  const r = runOfShowSource(ev({ type: 'Group Trip' }));
  expect(r.text).not.toMatch(/doors/i);
  expect(r.text).toMatch(/^The group trip playbook, timed back from when everyone arrives at 3:00 PM/);
});

test('counts the playbook rows she moved, in words', () => {
  const base = ev();
  const rows = (playbookRunOfShow(base) || []).filter((r) => r && r.time);
  expect(rows.length).toBeGreaterThan(2);
  const stored = rows.map((r, i) => (i < 2 ? { ...r, time: '23:45' } : r));
  const r = runOfShowSource({ ...base, ros: stored, rosEdited: true });
  expect(r.moved).toBe(2);
  expect(r.text).toMatch(/; you moved two$/);
});

test('no start time, no claim', () => {
  expect(runOfShowSource(ev({ startTime: '' }))).toBeNull();
});
