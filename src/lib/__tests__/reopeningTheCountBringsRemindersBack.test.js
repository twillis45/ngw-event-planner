// Locking the count turns a guest list into a headcount; "Reopen the count" gives the list back, so reply reminders return
// (owner, 12/28/2026). A headcount she chose herself stays a headcount.
import { lockCountEdit, lockHeadcountEdit, reopenCountEdit, modeEdit } from '../guestEdits';
import { showsReplyTracking } from '../guestMode';

const list = { guestMode: 'list', guestModeSource: 'host', guests: [{ id: 'g', name: 'Rosa' }] };
const apply = (ev, ed) => ({ ...ev, ...ed.patch });

test('a guest list locked and reopened is a guest list again, with its reminders', () => {
  for (const lock of [(e) => lockCountEdit(12, 'yes', e), (e) => lockHeadcountEdit(12, e)]) {
    const locked = apply(list, lock(list));
    expect(showsReplyTracking(locked)).toBe(false);
    const relocked = apply(locked, lockCountEdit(14, 'planned', locked));
    const open = apply(relocked, reopenCountEdit(relocked));
    expect([open.guestMode, showsReplyTracking(open), open.guestCountLocked]).toEqual(['list', true, false]);
  }
});

test('a plan that only had names, no mode chosen, is left as it was', () => {
  const ev = { guests: [{ id: 'g', name: 'Rosa' }] };
  const locked = apply(ev, lockCountEdit(5, 'yes', ev));
  expect(showsReplyTracking(apply(locked, reopenCountEdit(locked)))).toBe(true);
});

test('a headcount she chose stays a headcount, before the lock or after it', () => {
  const count = { guestMode: 'count', guestModeSource: 'host' };
  const a = apply(count, lockCountEdit(9, 'planned', count));
  expect(apply(a, reopenCountEdit(a)).guestMode).toBe('count');
  const locked = apply(list, lockCountEdit(9, 'planned', list));
  const chose = apply(locked, modeEdit('count'));
  expect(apply(chose, reopenCountEdit(chose)).guestMode).toBe('count');
});
