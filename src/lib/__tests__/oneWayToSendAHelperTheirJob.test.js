// ONE WAY TO SEND A HELPER THEIR JOB (B3 day crew, 11/26/2026). hostv2's
// sendHelperJob built the helper's message, picked text or share, recorded the
// handoff in the send ledger and which helpers have a link, and named a failed
// link in plain words. hostv4's "Your day crew" sends the same job, so the parts
// that are not the button live in lib/helperJob and both shells call them.
import { helperMessageFor, helperReach, helperLinkPatch, helperLinkNotice, helperPageUrl, crewRows, helperPageBase } from '../helperJob';
import { recordHandoff } from '../sendLedger';
import { useFrozenClock } from '../../testUtils/frozenClock';

// The fixtures' dates are ahead of this day: a passed date gets different words (batch 3, J7).
useFrozenClock('2026-11-01T12:00:00.000Z');
jest.useFakeTimers().setSystemTime(new Date('2026-11-01T12:00:00.000Z'));   // some drafts are written as the file loads

const EV = {
  id: 'e-crew', name: 'Thanksgiving', type: 'Thanksgiving', date: '2026-11-26', startTime: '15:00',
  venue: '12 Elm Street', guestMode: 'list',
  guests: [
    { id: 'g-maya', name: 'Maya Fenn', phone: '(240) 555-0101', rsvp: 'Yes' },
    { id: 'g-sam', name: 'Sam Ortiz', email: 'sam@example.com', rsvp: 'Yes' },
  ],
  vendors: [], budget: [],
  timeline: [
    { id: 't-ice', task: 'Drinks and ice', owner: 'Maya Fenn', done: false },
    { id: 't-coats', task: 'Coats and parking', owner: 'Sam Ortiz', done: false },
    { id: 't-dish', task: 'Dishes in shifts', owner: 'Jo', done: false },
  ],
};

// 12/18/2026 (ONE HELPER MESSAGE, ONE SHEET): helperJobMessage built a text for its
// own textarea and picked "text or share" itself; the checklist row, "Draft helper
// messages" and the email all open the comms sheet now, on helperMessageFor. This
// suite pinned the old shape (a text href, a channel, a hasEmail flag, a ledger
// patch built here); it pins the same FACTS on the new one: the helper's jobs and
// link in the message, how to reach them from their guest row, which helpers have
// a link, what a failed link says, and that a handoff is recorded under the helper.
describe('the message', () => {
  test('a helper with a phone: their jobs and link, and a number to text', () => {
    const link = helperPageUrl('https://x.test/hostv2/', 'abc');
    const m = helperMessageFor({ event: EV, profile: { name: 'Todd' }, helperId: 'g-maya', link });
    expect(m.first).toBe('Maya');
    expect(m.phone).toBe('2405550101');
    expect(m.email).toBe('');
    expect(m.body).toMatch(/Drinks and ice/);
    expect(m.body).toContain('https://x.test/hostv2/?helper=abc');
    expect(m.title).toBe('Maya Fenn’s job');
  });
  test('a helper with only an email: no number; an address for the app’s Email button', () => {
    const m = helperMessageFor({ event: EV, profile: {}, helperId: 'g-sam', link: '' });
    expect([m.phone, m.email]).toEqual(['', 'sam@example.com']);
    expect(m.body).not.toMatch(/helper=/);
  });
  test('how to reach a helper is read from their guest row, and a malformed address is no address', () => {
    expect(helperReach(EV, 'g-maya')).toMatchObject({ phone: '2405550101', email: '' });
    const bad = { ...EV, guests: [{ ...EV.guests[1], email: 'not an address' }, EV.guests[0]] };
    expect(helperReach(bad, 'g-sam').email).toBe('');
    expect(helperReach(EV, 'nobody')).toBe(null);
  });
});

describe('what a send records', () => {
  test('the link ledger: once per helper', () => {
    expect(helperLinkPatch(EV, 'g-maya')).toEqual({ helperLinkIds: ['g-maya'] });
    expect(helperLinkPatch({ ...EV, helperLinkIds: ['g-maya'] }, 'g-maya')).toEqual({});
  });
  test('the handoff: host-attested, by channel, under the helper, never "sent"', () => {
    // The sheet's recordSend: the helper's own title, `about` the helper.
    const m = helperMessageFor({ event: EV, profile: {}, helperId: 'g-maya', link: '' });
    const led = recordHandoff(EV.sendLedger, m.title, 'sms', '2026-11-26T13:00:00.000Z', { kind: 'helper', id: 'g-maya' });
    const [[key, row]] = Object.entries(led);
    expect(key).toMatch(/maya fenn/i);
    expect(row).toMatchObject({ status: 'handed_off', attested: true, channel: 'sms', about: { kind: 'helper', id: 'g-maya' } });
  });
  test('a failed link says why, and that the draft goes without it', () => {
    expect(helperLinkNotice('signed-out', 'Maya')).toBe('Sign in to make Maya’s link. This message goes without it.');
    expect(helperLinkNotice('not-found', 'Maya')).toMatch(/^Maya’s job hasn’t saved to your plan yet/);
    expect(helperLinkNotice('network', 'Maya')).toBe('Couldn’t make Maya’s link just now. This message goes without it.');
    expect(helperLinkNotice('not-configured', 'Maya')).toBe('Helper links aren’t switched on here. This message goes without it.');
  });
});

describe('the crew', () => {
  test('one row per helper: their jobs, and whether their link went out', () => {
    const rows = crewRows({ ...EV, helperLinkIds: ['g-sam'] });
    expect(rows.map((r) => [r.name, r.jobs, r.linkSent])).toEqual([
      ['Maya Fenn', ['Drinks and ice'], false],
      ['Sam Ortiz', ['Coats and parking'], true],
      ['Jo', ['Dishes in shifts'], false],
    ]);
    expect(rows[1].email).toBe(true);
    expect(rows[0].phone).toBe(true);
  });
  test('a helper’s own answer through their link rides on their row', () => {
    const rows = crewRows({ ...EV, helperLinkIds: ['g-maya', 'g-sam'] }, { 'g-maya': { state: 'confirmed' }, 'g-sam': { state: 'declined' } });
    expect(rows.map((r) => r.answer)).toEqual(['confirmed', 'declined', null]);
  });
});

// The helper's page lives in hostv2 (?helper=). Measured: the deploy sets no
// REACT_APP_PUBLIC_APP_URL.
test('a helper link always opens hostv2', () => {
  expect(helperPageBase('https://x.test/ngw-event-planner/hostv2/')).toBe('https://x.test/ngw-event-planner/hostv2/');
});
