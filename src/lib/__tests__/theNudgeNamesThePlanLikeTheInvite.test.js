// THE NUDGE NAMES THE PLAN THE WAY THE INVITE DID (seen in the signed-in real
// delivery check, 11/28/2026, on 2732b601): the invite went out as "Thanksgiving
// at ours", and the nudge to the guest who hadn't replied read "Quick RSVP nudge
// — our thanksgiving hosting", the event type lowercased. The thank-you note
// built its name the same way. Both now use the plan's own name, as the invite
// does, and fall back to the type only when there is no name. Made-up names.
import { draftRsvpChase, draftThankYou } from '../doItForMe';

const EV = { id: 'n1', name: 'Thanksgiving at ours', type: 'Thanksgiving Hosting', date: '2027-11-25', startTime: '15:00' };

test('the nudge’s subject and body carry the plan’s name', () => {
  const d = draftRsvpChase(EV, { name: 'Vida Ramos' });
  expect(d.subject).toBe('Can you make it to Thanksgiving at ours?');
  expect(d.body).toContain('we’d love to have you at Thanksgiving at ours on');
  expect(d.body).not.toMatch(/thanksgiving hosting/);
});

test('"My Friendsgiving" reads "our Friendsgiving" in her sentence', () => {
  const d = draftRsvpChase({ ...EV, name: 'My Friendsgiving' }, null);
  expect(d.body).toContain('at our Friendsgiving on');
});

test('the thank-you note names the plan too', () => {
  const d = draftThankYou(EV, { name: 'Vida Ramos' });
  expect(d.subject).toBe('Thank you — Thanksgiving at ours');
  expect(d.body).toContain('celebrating Thanksgiving at ours with us');
});

test('with no name, the type still reads', () => {
  const { name, ...noName } = EV;
  expect(draftRsvpChase(noName, null).subject).toBe('Can you make it to our thanksgiving hosting?');
});

test('an honoree still leads', () => {
  expect(draftRsvpChase({ ...EV, honoree: 'Mia', type: 'Birthday' }, null).subject).toBe('Can you make it to Mia’s birthday?');
});

// THE NUDGE READS LIKE A NOTE FROM HER (owner decisions 12/1/2026): the nudge
// landed in Gmail's Promotions tab while the invite landed in Updates. Its
// subject asked like a campaign ("Quick RSVP nudge — ...") and its link line
// like an ad ("Tap here to let us know:"). Now it asks the way she would.
test('the nudge asks plainly, with no campaign words in the subject or the link line', () => {
  const d = draftRsvpChase(EV, { name: 'Vida Ramos' }, { rsvpUrl: 'https://x.example.com/?rsvp=abc' });
  expect(d.subject).not.toMatch(/nudge|rsvp|quick/i);
  expect(d.body).not.toMatch(/tap here|click/i);
  expect(d.body).toContain('You can reply here:\nhttps://x.example.com/?rsvp=abc');
  expect(d.body.match(/https?:\/\//g)).toHaveLength(1);
});
