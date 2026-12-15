// ─── DRAGGING A NAME TO A TABLE (owner 12/15/2026, 10:52, live preview, neu) ──────────────────────────────────
// Owner, verbatim: "dragging name to table list table doesn't work."
// Seats has two places a name lives and a table is drawn: the Seats page (the tray of name tokens above the drawn tables; on a wide
// screen the floor plan beside it) and the "Who sits where" sheet behind "more" (names in a list, tables as list rows or as pucks).
// The page had NO drag at all (tap a name, then a table, was the only road) and the sheet's drag only found a floor-plan puck, never a
// table in the List view, which is the sheet's default. A drag that lands on nothing did nothing and said nothing.
// This spec drags with real input: a mouse on the desktop sizes, a finger (CDP touch events) on the tablet and phone sizes, dark and light.
// For each: the name lands under the table, the unseated count drops by one, the hero count and the stored plan agree (one source: the
// shell's seatGuestAt), it survives a reload, a full table is over, not refused, and tap-then-table works from the keyboard.
// Made-up plans (@example.com); nothing is sent, bought or deleted.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const g = (id, name, over = {}) => ({ id, name, rsvp: 'Yes', table: null, email: id + '@example.com', ...over });
const NAMES = ['Jordan Lee', 'Rae Reed', 'Rob Reed', 'Tia Moss', 'Ben Cole', 'Lena Park', 'Gus Hall', 'Ana Ruiz'];
const guestsOf = (over = {}) => NAMES.map((n, i) => g('g' + i, n, over['g' + i] || {}));
const plan = (extra = {}, gOver = {}) => ({ id: 'sd', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30), tables: 3, guestMode: 'list',
  guests: guestsOf(gOver), budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', foodChoices: { service_style: 'Sit-down — everyone at the table' }, ...extra });

// mouse at the desktop sizes, a finger at the tablet and phone sizes; 1180 is both (an iPad on a keyboard dock is a mouse)
const RUNS = [
  { name: '1440x900', w: 1440, h: 900, input: 'mouse' },
  { name: '1180x820', w: 1180, h: 820, input: 'mouse' },
  { name: '1180x820', w: 1180, h: 820, input: 'touch', touch: true },
  { name: '820x1180', w: 820, h: 1180, input: 'touch', touch: true },
  { name: '390x844', w: 390, h: 844, input: 'touch', touch: true, mobile: true },
];

async function boot(browser, { vp, ev, theme }) {
  const { ctx, page } = await newPage(browser, { w: vp.w, h: vp.h, touch: vp.touch, mobile: vp.mobile });
  const errors = []; page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, theme]);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=' + theme + '&noanalytics=1');
  await settled(page);
  await openSectionByName(page, 'Who sits where');
  await settled(page);
  return { ctx, page, errors };
}

const stored = (page) => page.evaluate(() => Object.fromEntries(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((x) => [x.id, x.table == null ? null : x.table])));
const unseated = async (page) => Object.values(await stored(page)).filter((t) => t == null).length;

// One drag, with real input: down on the source's center, eight intermediate moves, up on the target's center.
async function drag(page, ctx, input, from, to) {
  await from.scrollIntoViewIfNeeded(); await to.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(), b = await to.boundingBox();
  expect(a && b, 'both ends are on screen').toBeTruthy();
  const p = [a.x + a.width / 2, a.y + a.height / 2], q = [b.x + b.width / 2, b.y + b.height / 2];
  const at = (k) => [p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8];
  if (input === 'mouse') {
    await page.mouse.move(p[0], p[1]); await page.mouse.down();
    for (let k = 1; k <= 8; k++) { const [x, y] = at(k); await page.mouse.move(x, y); await page.waitForTimeout(16); }
    await page.mouse.up();
  } else {
    const cdp = await ctx.newCDPSession(page);
    const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await send('touchStart', p[0], p[1]);
    for (let k = 1; k <= 8; k++) { const [x, y] = at(k); await send('touchMove', x, y); await page.waitForTimeout(16); }
    await send('touchEnd', q[0], q[1]);
    await cdp.detach();
  }
  await page.waitForTimeout(250);
}

test.describe.configure({ timeout: 60_000 });

// The Seats page: a name token in the tray, a table drawn as a plate.
const token = (page, id) => page.locator('[data-seat-tray] [data-tok="' + id + '"]');
const plate = (page, n) => page.locator('[data-seat-table="' + n + '"] .neu-s-plate');
const heroSeated = (page) => page.locator('[data-parts-kit="seating"], .neu-bx-frame, body').first().innerText();

for (const theme of ['dark', 'light']) for (const vp of RUNS) {
  test(`a name dragged onto a table seats them: the Seats page, ${vp.name} ${vp.input}, ${theme}`, async ({ browser }) => {
    test.setTimeout(60_000);
    const { ctx, page, errors } = await boot(browser, { vp, ev: plan(), theme });
    try {
      expect(await unseated(page), 'PREMISE: nobody is seated').toBe(8);
      await drag(page, ctx, vp.input, token(page, 'g0'), plate(page, 2));
      const t = await stored(page);
      expect(t.g0, 'Jordan sits at table 2 in the stored plan (the one source): ' + JSON.stringify(t)).toBe(2);
      expect(await unseated(page), 'the unseated count dropped by one').toBe(7);
      await expect(page.locator('[data-seat-table="2"] .neu-s-n'), 'table 2 says one seated').toHaveText('1');
      await expect(page.locator('[data-seat-tray] [data-tok="g0"]'), 'Jordan has left the tray').toHaveCount(0);
      await expect(page.locator('[data-seat-tray] .neu-s-traylab'), 'the tray count agrees').toContainText('· 7');
      const hero = await page.evaluate(() => (document.querySelector('[data-parts-kit="seating"]') || document.body).innerText.replace(/\s+/g, ' '));
      expect(hero, 'the hero count agrees (1 of 8)').toMatch(/\b1 of 8\b/);
      await page.reload(); await settled(page);
      expect((await stored(page)).g0, 'it survives a reload').toBe(2);
      await openSectionByName(page, 'Who sits where'); await settled(page);
      expect(await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')), 'and the reopened Seats page still says 1 of 8').toMatch(/\b1 of 8\b/);
      expect(errors, 'no page errors').toEqual([]);
    } finally { await ctx.close(); }
  });
}

// On a wide screen the floor plan sits beside the names: a name dropped on a puck seats them too.
for (const vp of RUNS.filter((r) => r.w >= 1100)) {
  test(`a name dragged onto a puck on the floor plan seats them, ${vp.name} ${vp.input}`, async ({ browser }) => {
    test.setTimeout(60_000);
    const { ctx, page } = await boot(browser, { vp, ev: plan(), theme: 'dark' });
    try {
      await drag(page, ctx, vp.input, token(page, 'g1'), page.locator('[data-bx-puck="3"]'));
      expect((await stored(page)).g1, 'Rae sits at table 3').toBe(3);
      expect(await unseated(page)).toBe(7);
    } finally { await ctx.close(); }
  });
}

test('dragTo seats a name too (the Playwright drag, 1440x900)', async ({ browser }) => {
  const { ctx, page } = await boot(browser, { vp: RUNS[0], ev: plan(), theme: 'dark' });
  try {
    await token(page, 'g2').dragTo(plate(page, 1));
    expect((await stored(page)).g2).toBe(1);
  } finally { await ctx.close(); }
});

// The sheet behind "more": names as rows, tables as list rows (its default view) or pucks (the floor plan view).
const openSheet = async (page) => {
  await page.locator('[data-seat-more]').first().scrollIntoViewIfNeeded();
  await page.locator('[data-seat-more]').first().click();
  await settled(page);
  const sheet = page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: 'Who sits where' }) }).last();
  await expect(sheet).toBeVisible();
  return sheet;
};
const sheetName = (sheet, name) => sheet.locator('.seat-tray .frow').filter({ hasText: name });
const sheetTable = (sheet, n) => sheet.locator('button.frow[data-seat-drop="' + n + '"]');

for (const theme of ['dark', 'light']) for (const vp of RUNS) {
  test(`a name dragged onto a table in the sheet's list seats them, ${vp.name} ${vp.input}, ${theme}`, async ({ browser }) => {
    test.setTimeout(60_000);
    const { ctx, page, errors } = await boot(browser, { vp, ev: plan(), theme });
    try {
      const sheet = await openSheet(page);
      await drag(page, ctx, vp.input, sheetName(sheet, 'Jordan Lee'), sheetTable(sheet, 2));
      expect((await stored(page)).g0, 'Jordan sits at table 2').toBe(2);
      expect(await unseated(page)).toBe(7);
      expect(await sheetTable(sheet, 2).innerText(), 'table 2 now says 1 seated').toMatch(/1 seated/);
      await expect(sheet.locator('.frow').filter({ hasText: 'Jordan Lee' }).first(), 'Jordan is listed under table 2 in the sheet').toBeVisible();
      await expect(sheet.locator('.seat-tray .frow').filter({ hasText: 'Jordan Lee' }), 'and no longer in the still-need-a-seat tray').toHaveCount(0);
      await page.reload(); await settled(page);
      expect((await stored(page)).g0, 'it survives a reload').toBe(2);
      expect(errors).toEqual([]);
    } finally { await ctx.close(); }
  });
}

test('a name dragged onto a puck in the sheet seats them (the floor plan view, which worked before), 1440x900 mouse', async ({ browser }) => {
  const { ctx, page } = await boot(browser, { vp: RUNS[0], ev: plan(), theme: 'dark' });
  try {
    const sheet = await openSheet(page);
    await sheet.getByRole('button', { name: 'Floor plan', exact: true }).click();
    await drag(page, ctx, 'mouse', sheetName(sheet, 'Tia Moss'), sheet.locator('.tpuck[data-tnum="3"]'));
    expect((await stored(page)).g3).toBe(3);
  } finally { await ctx.close(); }
});

// A full table is NOT refused: seating past a table's seats is allowed on purpose and shown as "Over by N" (coordinator ruling 12/15/2026).
// Table 1 has two seats and two people on it; the third lands and the table says it is over. Red-proof: reintroducing a refusal toast fails these.
const FULL = () => plan({ seatsPerTable: 2 }, { g0: { table: 1 }, g1: { table: 1 } });
const noRefusal = (page) => expect(page.locator('body'), 'no refusal is raised').not.toContainText(/is full/i);
for (const vp of [RUNS[0], RUNS[4]]) {
  test(`a full table takes a dragged name and says it is over, the Seats page, ${vp.name} ${vp.input}`, async ({ browser }) => {
    const { ctx, page } = await boot(browser, { vp, ev: FULL(), theme: 'dark' });
    try {
      await drag(page, ctx, vp.input, token(page, 'g2'), plate(page, 1));
      expect((await stored(page)).g2, 'the third person sits at table 1 anyway').toBe(1);
      await expect(page.locator('[data-seat-table="1"].is-over'), 'table 1 is drawn over').toHaveCount(1);
      await expect(page.locator('[data-seat-table="1"] .neu-s-n')).toHaveText('3');
      if (vp.w >= 1100) {
        await page.locator('[data-bx-view="list"]').click();
        await expect(page.locator('[data-bx-table="1"]'), 'the table list says Over by 1').toContainText('Over by 1');
      }
      await noRefusal(page);
    } finally { await ctx.close(); }
  });
  test(`a full table takes a dragged name and says it is over, the sheet's list, ${vp.name} ${vp.input}`, async ({ browser }) => {
    const { ctx, page } = await boot(browser, { vp, ev: FULL(), theme: 'dark' });
    try {
      const sheet = await openSheet(page);
      await drag(page, ctx, vp.input, sheetName(sheet, 'Rob Reed'), sheetTable(sheet, 1));
      expect((await stored(page)).g2, 'Rob sits at table 1 anyway').toBe(1);
      await expect(sheet, 'the sheet says table 1 is over').toContainText(/3 seated where 2 fit/);
      await noRefusal(page);
    } finally { await ctx.close(); }
  });
}
test('a tap seats past a full table too (tap then table, the Seats page, 1440x900)', async ({ browser }) => {
  const { ctx, page } = await boot(browser, { vp: RUNS[0], ev: FULL(), theme: 'dark' });
  try {
    await token(page, 'g2').click(); await plate(page, 1).click();
    expect((await stored(page)).g2).toBe(1);
    await noRefusal(page);
  } finally { await ctx.close(); }
});

// The road that is not a drag: tap a name, then a table. Reachable by keyboard, and said out loud on the page.
for (const vp of [RUNS[0], RUNS[3]]) {
  test(`tap a name, then a table, works by keyboard (Enter, Space) and the page says drag is one way, ${vp.name}`, async ({ browser }) => {
    const { ctx, page } = await boot(browser, { vp, ev: plan(), theme: 'dark' });
    try {
      await expect(page.locator('[data-seat-hint]'), 'the hint names both roads').toContainText(/drag/i);
      await expect(page.locator('[data-seat-hint]')).toContainText(/tap a name/i);
      await token(page, 'g3').focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-seat-hint]'), 'the name is chosen').toContainText(/Tia Moss is chosen/);
      await plate(page, 3).focus();
      await page.keyboard.press('Space');
      expect((await stored(page)).g3, 'Enter on the name, Space on the table: Tia sits at table 3').toBe(3);
      await token(page, 'g2').focus();
      await page.keyboard.press('Space');
      await plate(page, 2).focus();
      await page.keyboard.press('Enter');
      expect((await stored(page)).g2, 'Space on the name, Enter on the table: Rob sits at table 2').toBe(2);
    } finally { await ctx.close(); }
  });
}
test('a tap (no movement) on a name still only chooses it; it does not seat anyone', async ({ browser }) => {
  const { ctx, page } = await boot(browser, { vp: RUNS[0], ev: plan(), theme: 'dark' });
  try {
    await token(page, 'g0').click();
    await expect(page.locator('[data-seat-hint]')).toContainText(/Jordan Lee is chosen/);
    expect(await unseated(page)).toBe(8);
  } finally { await ctx.close(); }
});
