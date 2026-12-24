// A plan made from a sentence stores "5:30 PM"; a time field stores "17:30". Every place that shows or opens on a stored time reads both alike (the digits alone read "5:30 PM" as 5:30 AM).
import { clock12, clock24, clockShort, parseClock } from '../clock';
import { classifyReply } from '../vendorReplyParse';

describe('one stored time, one reading', () => {
  test.each([['5:30 PM', 1050], ['17:30', 1050], ['3:00 PM', 900], ['15:00', 900], ['12:00 AM', 0], ['9:05 AM', 545]])('parseClock(%s) = %i minutes', (t, min) => expect(parseClock(t)).toBe(min));
  test('every formatter agrees on the PM', () => {
    for (const t of ['5:30 PM', '17:30']) { expect(clock12(t)).toBe('5:30 PM'); expect(clock24(t)).toBe('17:30'); expect(clockShort(t)).toBe('5:30 PM'); }
  });
  test('the vendor reply compare says the stored arrival in PM (it said "was 3:00 AM")', () => {
    const rows = classifyReply({ arrival_time: { value: '16:00', evidence: 'x' } }, { arrivalTime: '3:00 PM' }, 'x');
    const r = rows.find((x) => x.key === 'arrival_time');
    expect(r.state).toBe('differs');
    expect(r.was).toBe('3:00 PM');
  });
});
