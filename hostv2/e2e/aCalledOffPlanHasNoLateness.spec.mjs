// Owner, 1/1/2027 ("hide them"): a called-off plan shows no late items and no risk rows, on Your plan, Calls to make, People
// you're hiring, the checklist, the money and the calendar. The records stay. Turned back on, the lateness returns.
// One page per test, so each fits the suite's 30,000 ms.
import { test, expect, dateIn, openSectionByName } from './fixtures.mjs';

const EV = (off) => ({
  id: 'cust-off', name: 'Maya’s birthday', type: 'Birthday', createdAt: '2026-10-01', date: dateIn(10), startTime: '15:00', startTimeSource: 'host',
  guestMode: 'list', guests: [{ id: 'g1', name: 'Ana', phone: '303-555-0101' }], totalBudget: 900, budget: [],
  timeline: [{ id: 't1', task: 'Order the cake', done: false, leadDays: -30 }],
  venueAccessTime: '14:00',
  // Certificates asked for, lapsing and unchecked; a second open vendor contacted 25 days ago; one arriving before the venue opens.
  vendors: [{ id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', cost: 400, phone: '303-555-0102', depositAmt: 100, depositDueDate: dateIn(-9), payDueDate: dateIn(-3),
    contractSigned: true, coiStatus: 'requested', arrivalTime: '12:00',
    promises: [{ key: 'p1', promiseKey: 'p1', promiseText: 'send the menu', dueDate: dateIn(-6), status: 'promised' }] },
  { id: 'v2', name: 'Sam’s Photos', category: 'Photography', status: 'Quoted', phone: '303-555-0103', lastContactedAt: dateIn(-25), lastContactSource: 'host-logged' },
  { id: 'v3', name: 'Lapsed Cakes', category: 'Catering', status: 'Booked', contractSigned: true, coiStatus: 'received', coiExpiryDate: dateIn(2) },
  { id: 'v4', name: 'Unchecked Ices', category: 'Catering', status: 'Booked', contractSigned: true, coiStatus: 'received' },
  // The head count moved since this one was told. With the sixth, the list is long enough for its filter.
  { id: 'v5', name: 'Toasty Trays', category: 'Catering', status: 'Booked', toldWas: { guests: 40 } },
  { id: 'v6', name: 'Chair Barn', category: 'Rentals', status: 'Booked' }],
  ...(off ? { calledOff: { at: '2027-01-01T00:00:00Z', words: '' } } : {}),
});
const LATE = /\b\d+ late\b|days? late\b|\blate \(|\bLate\b|overdue|past due|was due|Worth having a plan|What could go wrong|\bRisks\b|\bIf (guest|a guest|food|final|a vendor|bad)|Needs you|(?<!Less than 30 )days? out\b|Insurance still needed|Check with them|Settled\s+\d|\bSilent \d|\bblocked\b|needs? a look|\d+ needs? you\b|time-sensitive|COI verified|insurance proof|Lapses |not verified|Insurance checked|Insurance\s+All set|Where it stands\s+Safe|All set\b/;
// The control: what the live plan must show, by page, or the check above proves nothing. The vendor marks sit on the
// opened vendor's card, so they are read from the card test below.
const LIVE = {
  'People you’re hiring': [/Get proof of insurance/, /conflicts/],
  'Your checklist': [/days? late|\d+ late|\bLate\b/],
};
const CARDS = {
  'Bay Catering': [/Where it stands\s+Critical/],
  'Sam’s Photos': [/Silent \d+ days/],
  'Toasty Trays': [/Check with them/],
};
// The filter, the group tiles and the between-vendors bar: at 1440 the open card takes their place.
const BESIDE = [/Needs you\s+\d/, /Settled\s+\d/, /\bblocked\b/, /\d+ needs? you\b/, /needs? a look/];
const PAGES = ['Your plan', 'Calls to make', 'People you’re hiring', 'Your checklist', 'Your money', 'Calendar'];

async function read(page, url, width, name) {
  await page.goto(url);
  await expect(page.locator('.splash')).toHaveCount(0);
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  // A late plan in the depth look opens on its "One thing first" cover, which can arrive a moment later: close it too.
  const calm = page.locator('[data-neu-calm]');
  if (url.includes('neu=1')) await calm.waitFor({ timeout: 3000 }).catch(() => {});
  if (await calm.count()) await expect(async () => { await page.keyboard.press('Escape'); await expect(calm).toHaveCount(0, { timeout: 1000 }); }).toPass({ timeout: 8000 });
  const places = page.getByRole('button', { name: 'Show places' });
  if (await places.isVisible()) await places.click();
  const yourPlan = page.getByRole('button', { name: 'Your plan', exact: true }).first();
  if (name === 'Your plan') await yourPlan.click();
  else if (await page.locator('.srail-row').filter({ hasText: name }).filter({ visible: true }).count() || width < 600) await openSectionByName(page, name);
  else { await yourPlan.click(); await page.getByRole('button', { name: new RegExp('^' + name) }).filter({ visible: true }).first().click(); }
  if (name !== 'Your plan') await expect(page.locator('#sheet-title, [data-parts-kit], [role="complementary"], aside').filter({ visible: true }).first()).toBeVisible();
  await page.waitForTimeout(600);
  return page.locator('body').innerText();
}

for (const [look, url] of [['default', '?elegant=1'], ['depth', '?elegant=1&neu=1']]) {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    for (const state of ['called off', 'on', 'back on']) {
      for (const name of PAGES) {
        test(`${state}, ${name}, ${look}, ${width}`, async ({ page }) => {
          await page.setViewportSize({ width, height });
          await page.emulateMedia({ reducedMotion: 'reduce' });   // the late plan's lights pulse; a pulsing key is never "stable"
          page.setDefaultTimeout(10_000);
          await page.addInitScript((e) => {
            if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
            localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
            localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
          }, EV(state !== 'on'));
          if (state === 'back on') {   // called off, then put back on through the buttons
            await page.goto(url); await expect(page.locator('[data-plan-off]').first()).toBeVisible();
            await page.keyboard.press('Escape');
            await page.getByRole('button', { name: 'It’s back on' }).first().click();
            await page.getByRole('button', { name: 'Put it back on' }).click();
            await expect(page.locator('[data-plan-off]')).toHaveCount(0);
          }
          const text = await read(page, url, width, name);
          if (state === 'called off') {
            if (name === 'People you’re hiring') expect(text).toMatch(/Bay Catering|Sam’s Photos/);   // the record stays: she still has to cancel
            expect(text.split('\n').filter((l) => LATE.test(l))).toEqual([]);
            return;
          }
          // The depth look on a phone opens this page on one open vendor, not the list.
          const one = look === 'depth' && width === 390 && name === 'People you’re hiring';
          for (const want of one ? [/isn’t booked yet/] : LIVE[name] || []) expect(text).toMatch(want);
        });
      }
    }
  }
}

for (const width of [390, 1440]) {
  for (const state of ['called off', 'on']) {
    for (const [vendor, marks] of Object.entries(CARDS)) {
      test(`${state}, the ${vendor} card, ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        page.setDefaultTimeout(10_000);
        await page.addInitScript((e) => {
          localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
          localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
        }, EV(state !== 'on'));
        await read(page, '?elegant=1', width, 'People you’re hiring');
        await page.locator('[data-part-rows="vendors"] button').filter({ hasText: vendor }).first().click();
        await expect(page.getByText('Where it stands').filter({ visible: true }).first()).toBeVisible();
        const text = await page.locator('body').innerText();
        if (state === 'called off') expect(text.split('\n').filter((l) => LATE.test(l))).toEqual([]);
        if (state === 'called off') expect(text).not.toMatch(/Where it stands\s+(Safe|Critical|Needs follow-up)/);
        else for (const want of width < 600 && vendor === 'Bay Catering' ? [...marks, ...BESIDE] : marks) expect(text).toMatch(want);
      });
    }
  }
}
