// A FAILED SEND SAYS WHY (seen in the signed-in real-delivery check, 11/28/2026,
// on 2732b601): with the network down, the invite sheet said the guests "didn't
// go out — try their phone instead, or fix the address" when the addresses were
// fine. Each failure already carries its reason (lib/inviteSend); the line now
// says it, per guest, in the kit and in hostv2's own send. Made-up names only.
import { sendFailedLine } from '../inviteBatch';

test('nothing when nothing failed', () => {
  expect(sendFailedLine([])).toBe('');
});

test('one guest, the reason the send gave', () => {
  expect(sendFailedLine([{ name: 'Ada Pine', email: 'ada@example.com', error: 'no connection' }]))
    .toBe('Ada Pine didn’t get it: no connection.');
});

test('the same reason for several is said once', () => {
  expect(sendFailedLine([{ name: 'Ada Pine', error: 'no connection' }, { name: 'Bo Reed', error: 'no connection' }]))
    .toBe('2 didn’t get it — Ada Pine and Bo Reed: no connection.');
});

test('different reasons are each named', () => {
  expect(sendFailedLine([
    { name: 'Ada Pine', error: 'no connection' },
    { email: 'bo@example.com', error: 'they asked not to get emails about this event — text them instead' },
  ])).toBe('2 didn’t get it — Ada Pine: no connection; bo@example.com: they asked not to get emails about this event — text them instead.');
});

test('never blames the address it did not check', () => {
  expect(sendFailedLine([{ name: 'Ada Pine', error: 'no connection' }])).not.toMatch(/fix the address|their phone/);
});
