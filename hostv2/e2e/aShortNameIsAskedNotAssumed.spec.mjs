// ─── A SHORT NAME IS ASKED ABOUT, NEVER ASSUMED ──────────────────────────────
//
// Gold run (11/5/2026): a reply signed "eve" became a new guest and Eve Brooks
// still read no reply. Owner ruling (option 3): never attach it on a guess — the
// lib flags the row (`maybeSameAs`) and the Guests sheet asks the host. Rail
// viewports only, as theCouplesSheSaidReachTheList explains.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

const RAIL = /tablet-land|tablet-tall|desktop|wide/;
const EV = {
  id: 'E2E_short', type: 'Get-Together', name: 'Book club', date: '2027-03-12',
  guestMode: 'list', guestEstimate: 3, budget: [], vendors: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Eve Brooks', rsvp: '' },
    { id: 'g2', name: 'Ana Rivera', rsvp: '' },
    { id: 'g-rsvp-k1', name: 'eve', rsvp: 'Yes', meal: 'Fish', maybeSameAs: 'g1' },
  ],
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests);

const open = async (page) => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('./');
  // The Guests door wherever this viewport has it: the rail, or on a tall
  // iPad (no rail, 11/22/2026) the bar's All sections index.
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 0 });
  const ask = page.getByRole('group', { name: 'Is eve Eve Brooks?' });
  await expect(ask).toBeVisible({ timeout: 20000 });
  return ask;
};

test('"Same person" moves the reply onto Eve Brooks and the row goes', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const ask = await open(page);
  await ask.getByRole('button', { name: 'Same person' }).click();
  await expect.poll(async () => (await stored(page)).length).toBe(2);
  const eve = (await stored(page)).find((g) => g.id === 'g1');
  expect(eve).toMatchObject({ rsvp: 'Yes', meal: 'Fish', aka: ['eve'] });
  await expect(page.getByRole('group', { name: 'Is eve Eve Brooks?' })).toHaveCount(0);
});

test('"Different people" keeps both and does not ask again', async ({ page }, testInfo) => {
  test.skip(!RAIL.test(testInfo.project.name), 'one tap to Guests: the rail from tablet-land, the bar’s index on a tall iPad');
  const ask = await open(page);
  await ask.getByRole('button', { name: 'Different people' }).click();
  await expect.poll(async () => (await stored(page)).find((g) => g.id === 'g-rsvp-k1').maybeSameAs).toBeUndefined();
  expect((await stored(page)).length).toBe(3);
  await page.reload();
  await settled(page);
  await openSectionByName(page, 'Guests', { settle: 0 });
  await page.getByLabel(/Add guest names/i).waitFor({ state: 'visible', timeout: 20000 });
  await expect(page.getByRole('group', { name: 'Is eve Eve Brooks?' })).toHaveCount(0);
});

// The question is also said WHEN THE REPLY LANDS, in the replies-came-in toast,
// so the host hears it without opening Guests. Driven through the same-browser
// reply outbox (ngw-rsvp-queue-<id>), which runs through the same merge and
// the same announcement as the server read-back.
test('the replies-came-in toast names the short-name question', async ({ page }) => {
  const ev = { ...EV, id: 'E2E_short_toast', guests: EV.guests.slice(0, 2) };
  await page.addInitScript((e) => {
    window.__t = [];
    new MutationObserver(() => document.querySelectorAll('[role=status]').forEach((n) => {
      const x = (n.innerText || '').trim(); if (x && window.__t[window.__t.length - 1] !== x) window.__t.push(x);
    })).observe(document, { subtree: true, childList: true, characterData: true });
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-rsvp-queue-' + e.id, JSON.stringify([{ name: 'eve', rsvp: 'Yes', idempotencyKey: 'k1', submittedAt: Date.now() }]));
  }, ev);
  await page.goto('./');
  await expect.poll(() => page.evaluate(() => window.__t), { timeout: 20000 })
    .toContainEqual(expect.stringMatching(/A reply signed “eve” may be Eve Brooks — check Guests\./));
  // …and its Check button opens Guests on the question itself.
  await page.getByRole('status').getByRole('button', { name: 'Check' }).first().click();
  await expect(page.getByRole('group', { name: 'Is eve Eve Brooks?' })).toBeVisible({ timeout: 10000 });
});

test('CONTROL — a reply with no question carries no Check button', async ({ page }) => {
  const ev = { ...EV, id: 'E2E_short_none', guests: EV.guests.slice(0, 2) };
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-rsvp-queue-' + e.id, JSON.stringify([{ name: 'Zora Neale', rsvp: 'Yes', idempotencyKey: 'k2', submittedAt: Date.now() }]));
  }, ev);
  await page.goto('./');
  await expect(page.getByRole('status').filter({ hasText: 'came in from your invite link' }).first()).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('status').getByRole('button', { name: 'Check' })).toHaveCount(0);
});
