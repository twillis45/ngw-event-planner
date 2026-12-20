// Owner, 12/8/2026, on a phone: tapping a guest's name opened the guest sheet
// already inside its Allergies list. The row opened the sheet on pointerup;
// the browser's own click then landed on the sheet's Allergies row, which had
// just been drawn under the finger. A tap opens on the click, and a swipe never
// does. This guards the shape of the row's handlers.
import fs from 'fs';
import path from 'path';

const src = fs.readFileSync(path.join(__dirname, '../../guestsKit/GuestsPage.jsx'), 'utf8');
const row = src.slice(src.indexOf('function GuestRow('), src.indexOf('function ListRow('));
const up = row.slice(row.indexOf('const up = () =>'), row.indexOf('const tap = '));

test('lifting the finger never opens the guest', () => {
  expect(up).not.toMatch(/onOpen\s*\(/);
});

test('the row opens on its click, so Enter and Space open it too', () => {
  expect(row).toMatch(/const tap = \(\) =>.*else onOpen\(\)/);
  // Select mode (12/17/2026) gave the row a second branch (the check control); the ordinary branch still opens on onClick.
  expect(row).toMatch(/className=\{'row guest'[^>]*onClick: tap/);
});
