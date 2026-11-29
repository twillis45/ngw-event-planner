// THE FOOD SECTION SAYS WHAT IT IS (owner, 11/29/2026). A host who ran the app
// live found "The spread & shopping" confusing: "spread" is a word for the food
// on the table, but not one every host uses. "Food & drinks" was next, but the
// list also holds decor, cleanup and rentals (about a third of the playbooks'
// shopping lines), so the section is "Food, drinks & supplies" (owner, 11/29/2026:
// "Use your recommendations"), and its line says what's inside. Search still finds it by the old word (the
// Jump-to entry, HostShellV2), so a returning host isn't lost.
import { sectionGroups } from '../sectionDirectory';

test('the food door is "Food, drinks & supplies", with what is inside it', () => {
  const rows = sectionGroups({ event: { type: 'Thanksgiving' } }).flatMap((g) => g.rows);
  const food = rows.find((r) => r.k === 'food');
  expect(food).toEqual({ k: 'food', label: 'Food, drinks & supplies', sub: 'Menu, shopping list and who brings what' });
  expect(rows.some((r) => /spread/i.test(r.label + ' ' + (r.sub || '')))).toBe(false);
});

// The Plan hero's late-decisions line named the old section too, for one late
// decision and for several. Both now say "menu". Found on the main merge, 11/29.
test('the late-decisions line on the Plan hero never says "spread"', () => {
  const { planHeroCopy } = require('../planHeroCopy');
  const { playbookDecisionBoard } = require('../playbooks');
  const iso = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
  const ev = { id: 'fd-1', name: 'Cookout', type: 'juneteenth cookout', date: iso(5), guestMode: 'count', guestCount: 30,
    venueKind: 'venue', venue: 'VFW Post 3150 — Alexandria, VA', guests: [], vendors: [], timeline: [] };
  expect(playbookDecisionBoard(ev).open.filter((r) => r.status === 'overdue').length).toBeGreaterThan(1);
  const copy = planHeroCopy(ev);
  expect(copy.state).toBe('settle_overdue');
  expect(copy.line).toMatch(/menu and shopping list/);
  expect(copy.line).not.toMatch(/spread/i);
});

// The board's next-step card (CommandCenter's consequence, shown under the
// step in hostv2) carried the same "the spread and shopping list" phrase, which
// names the section. Playbook text that calls the food "the spread" (a cookout's
// spread) is the dish, not the section, and stays.
test('no host copy names the section "the spread and shopping list"', () => {
  const fs = require('fs'); const path = require('path');
  const roots = [path.join(__dirname, '..', '..')];                  // src/: where the shared copy lives
  const hits = [];
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!/__tests__|node_modules/.test(f.name)) walk(p); continue; }
    if (!/\.(js|jsx)$/.test(f.name) || p.endsWith('App.js')) continue;
    fs.readFileSync(p, 'utf8').split('\n').forEach((line, n) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;                     // comments are not copy
      if (/spread (&|and) shopping list/i.test(line)) hits.push(`${path.basename(p)}:${n + 1}`);
    });
  } };
  roots.forEach(walk);
  expect(hits).toEqual([]);
});
