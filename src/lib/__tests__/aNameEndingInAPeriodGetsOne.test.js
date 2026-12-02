// ─── A NAME ENDING IN A PERIOD GETS ONE (12/2/2026) ──────────────────────────
// "Send payment to Hearthstone Catering Co.." — the overdue-payment title added
// its own period after a name that already ended in one. Your plan's panel now
// names what is past its date, so the double period reached the screen. Both
// copies of the title (the ladder in CommandCenter, the registry here) must stay
// word for word the same, so they collapse into one item.
import { raiseAll } from '../surfaceRegistry';
const fs = require('fs');
const path = require('path');

const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const plan = (name) => ({ id: 'p', name: 'Party', type: 'Birthday', date: inDays(20), guests: [], budget: [], timeline: [],
  vendors: [{ id: 'v1', name, category: 'Catering', cost: 900, payDueDate: inDays(-3), balancePaid: false, status: 'booked' }] });
const titles = (ev) => raiseAll(ev).map((r) => r.title).filter((t) => /^Send payment to /.test(t || ''));

test('a name ending in a period gets one period', () => {
  const ev = plan('Hearthstone Catering Co.');
  expect(titles(ev)).toEqual(['Send payment to Hearthstone Catering Co.']);
});

test('a name without one still gets its period (negative control)', () => {
  const ev = plan('Fired Up BBQ');
  expect(titles(ev)).toEqual(['Send payment to Fired Up BBQ.']);
});

// The ladder's copy is its top action only when the payment outranks everything
// else, so its words are held to the registry's here, line for line.
test('the ladder and the registry build the title the same way', () => {
  const line = (f) => fs.readFileSync(path.resolve(__dirname, f), 'utf8').split('\n').find((l) => /title: `Send payment to \$\{v\.name/.test(l)).trim();
  expect(line('../../CommandCenter.jsx')).toBe(line('../surfaceRegistry.js'));
});
