// ─── HELPING, NOT ON THE LIST (?neu=1; owner 12/19/2026: "I added a helper who is not a guest and the helper doesn't show up in Guests list") ───────
// A person with a job and no guest record is listed at the end of Guests: a DASHED ring holding the helping mark (never initials, so it cannot read as a
// decline), "Helping · <job>", and "Not counted". They are not a guest: no reply key, headcount or token changes. Made-up plan, @example.com, nothing is sent.
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

const SHOTS = new URL('../review-artifacts/helper-only/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Park', 'Ivy Reed', 'Omar Haddad'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const EV = {
  id: 'e2e-ho', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  // Dana (a guest) has a job. Sam Whitfield has two and is NOT a guest; "sam whitfield" typed twice is one person.
  timeline: [
    { id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' },
    { id: 't-clean', task: 'Cleanup crew', owner: 'Sam Whitfield' },
    { id: 't-ice', task: 'Drinks and ice', owner: 'sam whitfield' },
  ],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })),
};
const WITHOUT = { ...EV, id: 'e2e-ho-0', timeline: EV.timeline.slice(0, 1) };
const boot = async (page, theme = 'dark', ev = EV) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
};
const row = (page) => page.locator('[data-helper-only-row]');

test('a helper who is not a guest is listed under "Helping, not on the list" with the dashed ring, the job and "Not counted"', async ({ page }) => {
  await boot(page);
  await expect(page.locator('[data-helper-only-title]')).toHaveText('Helping, not on the list');
  await expect(row(page)).toHaveCount(1);
  const r = row(page).first();
  await expect(r).toContainText('Sam Whitfield');
  await expect(r.locator('[data-helping-line]')).toHaveText('Helping · Cleanup crew, Drinks and ice');
  await expect(r.locator('[data-not-counted]')).toHaveText('Not counted');
  await expect(r.locator('[data-helper-only-token] svg')).toHaveCount(1);
  const st = await r.locator('[data-helper-only-token]').evaluate((el) => { const c = getComputedStyle(el); return { s: c.borderTopStyle, t: el.textContent.trim() }; });
  expect(st.s).toBe('dashed'); expect(st.t).toBe('');
  // The decline ring is solid and carries initials; the helper's is the other thing.
  await expect(page.locator('[data-tok]')).toHaveCount(NAMES.length);
});

test('nothing that counts people changes: the counts and the reply keys read the same with and without the helper', async ({ browser }) => {
  test.setTimeout(120_000);
  const read = async (ev) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
    await boot(page, 'dark', ev);
    const out = { counts: await page.locator('[data-neu-g-counts]').innerText(), keys: await page.locator('[data-reply-strip]').innerText(), toks: await page.locator('[data-tok]').count(), onlyRows: await page.locator('[data-helper-only-row]').count() };
    await ctx.close(); return out;
  };
  const a = await read(EV); const b = await read(WITHOUT);
  expect(a.onlyRows).toBe(1); expect(b.onlyRows).toBe(0);
  expect(a.counts).toBe(b.counts); expect(a.keys).toBe(b.keys); expect(a.toks).toBe(b.toks);
});

test('Find finds them by name or job, and a guest search hides them', async ({ page }) => {
  await boot(page);
  await page.locator('#findguest').fill('whitf'); await settled(page);
  await expect(row(page)).toHaveCount(1);
  await expect(page.getByText('No one here matches.')).toHaveCount(0);
  await page.locator('#findguest').fill('cleanup'); await settled(page);
  await expect(row(page)).toHaveCount(1);
  await page.locator('#findguest').fill('dana'); await settled(page);
  await expect(row(page)).toHaveCount(0);
  await expect(page.locator('[data-tok]')).toHaveCount(1);
});

test('the Helping key counts every person with a job, the helper off the list included, and keeps them in view', async ({ page }) => {
  await boot(page);
  const key = page.locator('[data-helping-key]');
  await expect(key).toContainText('2');   // Dana and Sam; nobody else has a job
  await key.click(); await settled(page);
  await expect(page.locator('[data-neu-rows] [data-guest]')).toHaveCount(1);
  await expect(row(page)).toHaveCount(1);
  await key.click(); await settled(page);
  await expect(page.locator('[data-tok]')).toHaveCount(NAMES.length);
});

test('a reply key hides them (they have no reply), and the key letting go brings them back', async ({ page }) => {
  test.skip(page.viewportSize().width > 600, 'the reply keys are the ring tiles from 601 up (the pair look)');
  await boot(page);
  await page.locator('[data-reply-strip] button').first().click(); await settled(page);
  await expect(row(page)).toHaveCount(0);
  await page.locator('[data-reply-strip] button[aria-pressed="true"]').first().click(); await settled(page);
  await expect(row(page)).toHaveCount(1);
});

test('tapping the row says what they help with, and that they are not on the list and not counted', async ({ page }) => {
  await boot(page);
  await row(page).first().click(); await settled(page);
  const d = page.locator('[data-helper-only-detail]');
  await expect(d).toContainText('Helping with');
  await expect(d).toContainText('Cleanup crew');
  await expect(d).toContainText('Drinks and ice');
  await expect(d).toContainText('Not on your guest list. Not counted.');
  await expect(d.getByRole('button')).toHaveCount(0);
});

for (const [w, h] of [[390, 844], [1440, 900]]) for (const theme of ['light', 'dark']) {
  test('renders ' + w + ' ' + theme + ': the row is whole, nothing overflows', async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page, theme);
    await row(page).first().scrollIntoViewIfNeeded();
    const m = await row(page).first().evaluate((el) => { const t = el.querySelector('[data-helper-only-token]').getBoundingClientRect(); const r = el.getBoundingClientRect(); const v = el.querySelector('[data-not-counted]').getBoundingClientRect(); return { tw: Math.round(t.width), th: Math.round(t.height), inside: v.right <= r.right + 1 && t.left >= r.left - 1, h: Math.round(r.height) }; });
    expect(m.tw).toBe(40); expect(m.th).toBe(40); expect(m.inside).toBe(true); expect(m.h).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await row(page).first().click(); await settled(page);
    await page.screenshot({ path: SHOTS + 'helper-only-' + w + '-' + theme + '.png' });
  });
}

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test('the dashed ring is the solid avatar ring\u2019s size and gap, ' + w, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await boot(page);
    await page.locator('[data-helping-key]').click(); await settled(page);
    const m = await page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, mr: c.marginRight }; };
      return { solid: box(document.querySelector('[data-neu-rows] .row.guest .tok')), dashed: box(document.querySelector('[data-helper-only-token]')) };
    });
    expect(m.dashed).toEqual(m.solid);
  });
}
