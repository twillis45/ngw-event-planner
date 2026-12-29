// ─── N1: FORTY PLANNED, SIX NAMED, ONE SIZE ──────────────────────────────────
//
// Stage-4 P1 finding N1 (11/11/2026, 390px). A ROSTER event with 40 planned
// guests and 6 named (mixed replies) read 40 on the Board, "likely 2–5 on the
// day" on Guests, "sized for 2–5 guests" on Money, and "Sized for 40 guests"
// in Ask. Headcount mode agreed everywhere. Engine proof:
// src/lib/__tests__/aPlannedCountOutranksAShortRoster.test.js — sizingRange is
// the one "sized for" label, and the planned count outranks a short roster
// (sizingGuests' own rule). The reply band stays a reply status.
import { test, expect, openSectionByName } from './fixtures.mjs';

// THE OLD GUESTS SHEET (G2c-2c): this spec drives the old Guests sheet. The
// shared kit is now the default Guests door; ?guests=old keeps the old sheet for
// one release, and this spec with it, until the old sheet retires. The kit
// reads the same guestCountFor for "Planning for N".
test.use({ guestsOld: true });


const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const SIX = [
  { id: 'g1', name: 'Ana Cole', rsvp: 'Yes' }, { id: 'g2', name: 'Ben Diaz', rsvp: 'Yes' },
  { id: 'g3', name: 'Cy Evans', rsvp: 'No' }, { id: 'g4', name: 'Di Fox', rsvp: 'Maybe' },
  { id: 'g5', name: 'Ed Gray', rsvp: '' }, { id: 'g6', name: 'Flo Hart', rsvp: 'Pending' },
];
const EV = (extra) => ({
  id: 'E2E_n1', type: 'Birthday', name: 'Forty for Ana', date: day(30), createdAt: new Date().toISOString(),
  guestCount: 40, totalBudget: 3000, budget: [], timeline: [], vendors: [], guests: SIX, ...extra,
});

const seed = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-welcomed', '1');
  }, ev);
  await page.goto('./');
};
// The shared door (fixtures.mjs): closes an open sheet, then walks the
// eyebrow -> Jump to a section path that a 390px stage has.
const openSection = (page, label) => openSectionByName(page, label, { settle: 800 });
const sheetText = (page) => page.evaluate(() => (([...document.querySelectorAll('[role=dialog], .sheet')].pop() || document.body).innerText || '').replace(/\s+/g, ' '));
const ask = async (page, q) => {
  await page.getByLabel('Your question').fill(q);
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await page.waitForTimeout(1200);
  return sheetText(page);
};

test('roster, 40 planned, 6 named: Board, Guests and Ask plan for 40; Money and the food size to its 34–42', async ({ page }) => {
  await seed(page, EV({}));
  // Board — the Guests tile's number.
  await expect.poll(() => page.locator('.tile-b .t-num').first().innerText(), { timeout: 20000 }).toBe('40');

  await openSection(page, 'Your money');
  const money = await sheetText(page);
  expect(money).toMatch(/sized for 34–42 guests/);   // the typed 40's own range, as with no names (batch 2 item 23, owner 12/29/2026)
  expect(money).not.toMatch(/sized for 2–5/);

  await openSection(page, 'Guests');
  const guests = await sheetText(page);
  expect(guests).toMatch(/planning for 40/);
  expect(guests).not.toMatch(/likely 2–5 on the day/);

  await openSection(page, 'Ask No Guesswork');
  // The answer now names the line it reads and says it mid-sentence ("For catering, your plan calls for 40 guests — sized for 40 guests.",
  // 8f4c6a51a, 12/11/2026: Ask reads a named list line), so the phrase is lower-case.
  expect(await ask(page, 'How much food do I need?')).toMatch(/sized for 42 guests/);   // food is bought to the top of that range, as with no names (item 23)
  const howMany = await ask(page, 'How many guests are coming?');
  expect(howMany).toMatch(/planning around 40/);
  expect(howMany).not.toMatch(/2–5/);
});

test('NEGATIVE CONTROL: headcount mode keeps its shift band, the same on Money and Guests', async ({ page }) => {
  await seed(page, EV({ guestMode: 'count' }));
  await openSection(page, 'Your money');
  const m = (await sheetText(page)).match(/sized for (\d+–\d+) guests/);
  expect(m).not.toBeNull();
  // In headcount mode the Guests sheet shows the people list and no band of
  // its own (measured 11/11). What must hold: it never states a DIFFERENT size.
  await openSection(page, 'Guests');
  const g = await sheetText(page);
  for (const other of g.matchAll(/(?:sized for|likely) (\d+–\d+)/g)) expect(other[1]).toBe(m[1]);
  expect(g).toContain('You went by headcount');   // premise: this is the headcount-mode sheet
});
