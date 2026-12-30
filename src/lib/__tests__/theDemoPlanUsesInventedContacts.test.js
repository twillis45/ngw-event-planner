// The demo plan ships to everyone: its host, street and phones are made up (555-0100..0199 is set aside for that).
import fs from 'fs';
import path from 'path';
import W from '../../data/wandaGoldEvent';

test('the demo host is the invented one', () => {
  expect([W.host, W.honoree]).toEqual(['Renna Quill', 'Renna Quill']);
});

test('every street is the made-up one', () => {
  for (const l of W.lodging) expect(l.address).toMatch(/^7319 Lanternfern Way,/);
});

test('every phone is in the made-up range and every email is example.com', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../data/wandaGoldEvent.js'), 'utf8');
  for (const v of W.vendors) expect(v.phone).toMatch(/^(555-01\d\d)?$/);
  for (const m of src.match(/[\w.+-]+@[\w.-]+/g) || []) expect(m).toMatch(/@example\.com$/);
});
