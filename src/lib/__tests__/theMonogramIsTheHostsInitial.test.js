// THE MONOGRAM IS THE HOST'S INITIAL (owner, 12/6/2026: "Add monogram ring";
// the approved "Invite Foil Renders" round 3 shows a "V" for its host, Vida).
// One helper: the first letter of the host line the invite already shows
// (hostNameFor), else the event name's first letter. Made-up names only.
import { monogramFor, inviteMonogramOn } from '../hostNameFor';
import { inviteDesignEdit } from '../inviteDesign';
import { carriesMonogram, invitePaletteFor } from '../inviteTone';

test('the host line wins, uppercased', () => {
  expect(monogramFor({ hostName: 'sam Example', name: 'Winter Cookout' })).toBe('S');
  expect(monogramFor({ hostNames: 'Robin & Lee', name: 'Winter Cookout' })).toBe('R');
});
test('no host: the event name’s first letter, past any quote or number sign', () => {
  expect(monogramFor({ name: '“Lantern Night”' })).toBe('L');
  expect(monogramFor({ hostName: '  ', name: 'élan Supper' })).toBe('É');
});
test('nothing to draw: empty', () => {
  expect(monogramFor({})).toBe('');
  expect(monogramFor(null)).toBe('');
  expect(monogramFor({ name: '!!!' })).toBe('');
});

// THE HOST'S SWITCH (owner, 12/6/2026): the monogram is on unless she turns it
// off (inviteMonogram 'off'); turning the artwork off still takes it too.
test('on by default; inviteMonogram "off" hides it; crest off still hides it', () => {
  expect(inviteMonogramOn({ name: 'Winter Cookout' })).toBe(true);
  expect(inviteMonogramOn({ inviteMonogram: '' })).toBe(true);
  expect(inviteMonogramOn({ inviteMonogram: 'off' })).toBe(false);
  expect(inviteMonogramOn({ inviteCrest: 'off' })).toBe(false);
  expect(inviteMonogramOn(null)).toBe(false);
});
test('it saves through the invite design rule, as "off" or empty', () => {
  expect(inviteDesignEdit({}, { inviteMonogram: 'off' }).patch).toEqual({ inviteMonogram: 'off' });
  expect(inviteDesignEdit({}, { inviteMonogram: 'yes' }).patch).toEqual({ inviteMonogram: '' });
});
test('only the papers whose title is foil carry a monogram (Ivory, Plum)', () => {
  const on = (style) => carriesMonogram(invitePaletteFor({ inviteStyle: style }));
  expect(on('ivory-paper')).toBe(true);
  expect(on('plum-suede')).toBe(true);
  expect(on('taupe-suede')).toBe(false);
  expect(on('')).toBe(false);
  expect(carriesMonogram(null)).toBe(false);
});
