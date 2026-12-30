// ─── THE HELPERS SCREEN (?neu=1; HELPERS.md + HELPERS-proposed.png, owner approved 12/28/2026) ──────────────────────────────
// Its own door under Your plan, built like Guests. A phone is a list, then a sheet with Done and arrows; from 601 wide two panes.
// How many confirmed and who hasn't; one key that opens a message for each in turn (nothing sends by itself); tap a name for their jobs,
// a Not confirmed / Confirmed switch, their message, and Call, Text, Email. Made-up plan, @example.com, nothing is sent.
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootSpace, PLAN, stored } from './spaceSheetFixture.mjs';

const EV = PLAN({
  id: 'e2e-helpers-screen', name: 'Winter cookout', type: 'Cookout',
  guests: [
    { id: 'g1', name: 'Renee Carter', rsvp: 'Yes', email: 'renee@example.com', phone: '410-555-0101' },
    { id: 'g2', name: 'Jordan Ellis', rsvp: 'Yes', email: 'jordan@example.com', phone: '410-555-0102' },
  ],
  timeline: [
    { id: 't1', task: 'Bring the folding tables', owner: 'Renee Carter', week: 'Day of' },
    { id: 't2', task: 'Stuffing', owner: 'Jordan Ellis', week: 'Day of' },
    { id: 't3', task: 'Set up the tables', owner: 'Jordan Ellis', week: 'Day of' },
    { id: 't4', task: 'Mashed potatoes', owner: 'Jordan Ellis', week: 'Day of' },
    { id: 't5', task: 'Run the grill', owner: 'Sam Okafor', week: 'Day of' },
  ],
  helperConfirmed: { t1: true, t2: true },
});
const VPS = [[360, 780], [390, 844], [820, 1180], [1194, 834], [1440, 900]];
const open = async (page, [width, height], theme = 'light', plan = EV) => {
  await bootSpace(page, { vp: { width, height }, theme, plan });
  await openSectionByName(page, 'Helpers');
  await page.locator('[data-view="helpers"]').waitFor();
  await page.waitForTimeout(700);
};
const row = (page, name) => page.locator('[data-hp-person]').filter({ hasText: name });
const shot = async (page, name) => { if (process.env.HP_SHOTS) await page.screenshot({ path: process.env.HP_SHOTS + '/' + name + '.png' }); };

for (const vp of VPS) for (const theme of ['light', 'dark']) {
  test('Helpers at ' + vp[0] + ' ' + theme + ': counts, groups, one key, a helper with their switch', async ({ page }) => {
    await open(page, vp, theme);
    await expect(page.locator('[data-hp-person]')).toHaveCount(3);
    await expect(page.locator('[data-hp-list="waiting"] [data-hp-person]')).toHaveCount(2);
    await expect(page.locator('[data-hp-list="confirmed"] [data-hp-person]')).toHaveCount(1);
    await expect(row(page, 'Jordan Ellis')).toContainText('2 of 3 left');
    await expect(row(page, 'Sam Okafor')).toContainText('Run the grill · not a guest');
    await expect(row(page, 'Sam Okafor').locator('[data-hp-av="helper-only"]')).toHaveCount(1);
    await expect(row(page, 'Renee Carter').locator('[data-helping-mark]')).toHaveCount(1);
    await expect(page.locator('[data-hp-stat="waiting"]')).toContainText('2');
    await expect(page.locator('[data-hp-stat="cant"]')).toContainText('0');
    await expect(page.locator('[data-hp-message]')).toHaveText('Message the 2 not confirmed');
    await shot(page, 'list-' + vp[0] + '-' + theme);
    if (vp[0] <= 600) await row(page, 'Jordan Ellis').click();
    const d = page.locator('[data-hp-detail]');
    await expect(d).toBeVisible();
    await expect(page.locator('[data-hp-name]')).toHaveText('Jordan Ellis');
    await expect(page.locator('[data-sib-pos]')).toHaveText('1 of 3');
    await expect(d.locator('[data-hp-set="no"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(d.locator('[data-hp-mark-line]')).toHaveText('Mark it when Jordan tells you. Nobody is messaged.');
    await expect(d.locator('[data-hp-job]')).toHaveCount(3);
    await expect(d.locator('[data-hp-said]')).toHaveText('Jordan hasn’t answered. No link is made yet.');
    await expect(d.locator('[data-hp-send]')).toContainText('Send Jordan their job');
    await expect(d.locator('[data-hp-reach] a')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Every control on the screen is at least 44px tall.
    const small = await page.evaluate(() => [...document.querySelectorAll('[data-view="helpers"] button, [data-view="helpers"] a, [data-hp-message]')]
      .filter((n) => n.offsetParent && !n.closest('[data-sib-live]')).map((n) => ({ t: n.textContent.trim().slice(0, 30), h: n.getBoundingClientRect().height })).filter((x) => x.h < 44));
    expect(small).toEqual([]);
    await shot(page, 'one-' + vp[0] + '-' + theme);
    // The switch records the host's word on every open job, and takes it back; nobody is messaged.
    await d.locator('[data-hp-set="yes"]').click();
    await expect.poll(async () => (await stored(page)).helperConfirmed).toEqual({ t1: true, t2: true, t3: true, t4: true });
    await d.locator('[data-hp-set="no"]').click();
    await expect.poll(async () => (await stored(page)).helperConfirmed).toEqual({ t1: true });
    expect((await stored(page)).sendLedger || {}).toEqual({});
  });
}

test('a phone: the sheet has Done and arrows, and Done returns to the list', async ({ page }) => {
  await open(page, [390, 844]);
  await row(page, 'Jordan Ellis').click();
  await page.locator('[data-sib-next]').click();
  await expect(page.locator('[data-hp-name]')).toHaveText('Sam Okafor');
  await expect(page.locator('[data-hp-no-contact]')).toHaveText('No contact saved for Sam.');
  await page.locator('.gk-sheet').getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('[data-hp-detail]')).toHaveCount(0);
  await expect(page.locator('[data-hp-person]')).toHaveCount(3);
});

test('the key opens a message for the first person still not confirmed, and sends nothing', async ({ page }) => {
  await open(page, [390, 844]);
  await page.locator('[data-hp-message]').click();
  await expect(page.locator('.sheet textarea').first()).toHaveValue(/Jordan/);
  expect((await stored(page)).sendLedger || {}).toEqual({});
});

test('the More menu drafts messages to everyone', async ({ page }) => {
  await open(page, [390, 844]);
  await page.locator('[data-view="helpers"] .pageacts').getByRole('button', { name: 'More' }).click();
  await expect(page.locator('[data-helper-draft]')).toContainText('Draft helper messages');
});

test('+ gives a job: the real dish, saved on picking, with Undo; the people list runs helping, then guests, then someone new', async ({ page }) => {
  await open(page, [390, 844]);
  await page.locator('[data-hp-add]').click();
  const who = page.locator('#hp-helper-who');
  await expect(who.locator('optgroup').first()).toHaveAttribute('label', 'Already helping');
  await expect(who.locator('option').last()).toHaveText('Someone new…');
  const job = page.locator('[data-hp-jobpick]');
  await expect(job.locator('optgroup')).toHaveCount(3);
  await expect(job.locator('optgroup').first()).toHaveAttribute('label', 'Food nobody has yet');
  await expect(job.locator('optgroup').nth(1)).toHaveAttribute('label', 'Gear still to get');
  await expect(job.locator('option').last()).toHaveText('Something else…');
  const before = (await stored(page)).timeline.length;
  await who.selectOption({ value: 'g:g2' });
  await job.selectOption({ label: 'Cornbread' });
  await expect.poll(async () => ((await stored(page)).foodOwner || {}).p_cornbread).toBe('Jordan Ellis');
  await expect(page.locator('body')).toContainText('Jordan Ellis is bringing Cornbread.');
  await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();
  expect((await stored(page)).timeline).toHaveLength(before);
  await expect(row(page, 'Jordan Ellis')).toContainText('Cornbread');
});

test('something else is typed, becomes a checklist step, and says so', async ({ page }) => {
  await open(page, [390, 844]);
  await page.locator('[data-hp-add]').click();
  await page.locator('#hp-helper-who').selectOption({ value: 'g:g2' });
  await page.locator('[data-hp-jobpick]').selectOption('else');
  await page.getByLabel('The job, in your words').fill('Bring ice');
  await page.locator('[data-helper-add-save]').click();
  await expect.poll(async () => (await stored(page)).timeline.filter((t) => t.task === 'Bring ice' && t.owner === 'Jordan Ellis').length).toBe(1);
  await expect(page.locator('body')).toContainText('It’s on your checklist');
});

test('Gear: "A helper brings it" opens the people list right there, and a new person starts at Not confirmed', async ({ page }) => {
  const ev = { ...EV, capacityHelpers: { canopies: 'Renee Carter' }, helperConfirmed: { canopies: true, t2: true } };
  await bootSpace(page, { vp: { width: 390, height: 844 }, theme: 'light', plan: ev });
  await openSectionByName(page, 'Gear');
  await page.locator('[data-gear="g:canopies"]').click();
  const who = page.locator('[data-gear-who] select');
  await expect(who).toBeVisible();
  await who.selectOption({ value: 'g:g2' });
  await expect.poll(async () => (await stored(page)).capacityHelpers.canopies).toBe('Jordan Ellis');
  expect((await stored(page)).helperConfirmed).toEqual({ t2: true });
});

test('nobody helping yet: one key to add one, no counts', async ({ page }) => {
  await open(page, [390, 844], 'light', { ...EV, timeline: [], helperConfirmed: {} });
  await expect(page.locator('[data-hp-empty]')).toBeVisible();
  await expect(page.locator('[data-hp-counts]')).toHaveCount(0);
  await page.locator('[data-hp-first]').click();
  await expect(page.locator('[data-helper-form]')).toBeVisible();
});

test('a wide screen: two panes, ↑ ↓ move and N adds', async ({ page }) => {
  await open(page, [1194, 834]);
  await expect(page.locator('[data-hp-name]')).toHaveText('Jordan Ellis');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-hp-name]')).toHaveText('Sam Okafor');
  await page.keyboard.press('n');
  await expect(page.locator('[data-helper-form]')).toBeVisible();
});

test('the flat look draws the same screen with no sideways scroll', async ({ page }) => {
  await bootSpace(page, { vp: { width: 390, height: 844 }, theme: 'light', plan: EV, look: 'neu=0' });
  await openSectionByName(page, 'Helpers');
  await expect(page.locator('[data-hp-person]')).toHaveCount(3);
  await shot(page, 'flat-390-light');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

// The owner's four widths: + and ⋯ are on top of whatever is under them, and a real click lands (12/28: at 1194 and 1440 the list pane covered them).
for (const vp of [[390, 844], [820, 1180], [1194, 834], [1440, 900]]) {
  test('+ and ⋯ can be clicked at ' + vp[0], async ({ page }) => {
    await open(page, vp);
    for (const name of ['Add a helper', 'More']) {
      const b = page.locator('[data-view="helpers"] .pageacts').getByRole('button', { name });
      await expect(b).toBeVisible();
      expect(await b.evaluate((n) => { const r = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
    }
    await page.locator('[data-hp-add]').click({ timeout: 3000 });
    await expect(page.locator('[data-helper-form]')).toBeVisible();
  });
}

test('a person can be given another job from their own detail, with the same jobs list', async ({ page }) => {
  await open(page, [390, 844]);
  await row(page, 'Jordan Ellis').click();
  await expect(page.locator('[data-hp-detail] label[for="hp-more-job"]')).toHaveText('Give Jordan another job');
  await page.locator('#hp-more-job').selectOption({ label: 'Cornbread' });
  await expect.poll(async () => ((await stored(page)).foodOwner || {}).p_cornbread).toBe('Jordan Ellis');
  await expect(page.locator('[data-hp-job]').filter({ hasText: 'Cornbread' })).toHaveCount(1);
});

// Owner, 12/29/2026: helper jobs on two lines then "...", with all of them on opening the name.
const FIVE = ['Bake two sweet potato pies for the table', 'Set up the folding tables and chairs', 'Mashed potatoes for everyone', 'Bring ice and the big cooler', 'Run the grill through dinner'];
const BUSY = PLAN({ ...EV, timeline: ['Jordan Ellis', 'Sam Okafor'].flatMap((owner, p) => FIVE.map((task, i) => ({ id: 'j' + p + i, task, owner, week: 'Day of' }))), helperConfirmed: {} });
for (const vp of [[390, 844], [820, 1180], [1180, 820], [1440, 900]]) {
  test(`a helper’s jobs stop at two lines, all of them on opening the name · ${vp[0]}`, async ({ page }) => {
    await open(page, vp, 'light', BUSY);
    for (const name of ['Jordan Ellis', 'Sam Okafor']) {
      const sub = await row(page, name).locator('.nm small').evaluate((el) => ({ h: el.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(el).lineHeight) }));
      expect(sub.lh, 'the line height is a number').toBeGreaterThan(0);
      expect(Math.round(sub.h / sub.lh), name + ': lines of jobs').toBeLessThanOrEqual(2);
    }
    const tag = row(page, 'Sam Okafor').getByText('not a guest');
    await expect(tag).toBeVisible();
    expect(await tag.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= el.closest('button').getBoundingClientRect().right), '"not a guest" is not cut').toBe(true);
    await row(page, 'Jordan Ellis').click();
    for (const job of FIVE) await expect(page.locator('[data-hp-job]').filter({ hasText: job })).toBeVisible();
  });
}
