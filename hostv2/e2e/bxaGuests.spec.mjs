// ─── GUESTS ON A WIDE SCREEN: REPLIES BESIDE UPDATES AND QUESTIONS (?neu=1; canvas BX-guests-D 1440x900 and BX-guests-IL 1180x820) ──────
// The canvas puts the reply ring (GI13) beside Updates and questions (GA1). The ring, its four readouts and the one lit key are measured
// against neuTokens.json and against the plan's own guests (nothing is invented: the numbers are the list's); the guests themselves are the left plate
// (12/17/2026: no "Open the room" key), each a token, and a guest tapped there opens on the right. Each screen is saved to review-shots/bxa-guests/ and the
// neumorphism audit (R7: nothing covers a control) runs on both plates. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/bxa-guests/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ name: '1440x900', width: 1440, height: 900 }, { name: '1180x820', width: 1180, height: 820 }];
const g = (n, name, rsvp) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com' });
const EV = {
  id: 'e2e-bxa-guests', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01',
  date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  guests: [g(1, 'Jordan Hale', 'Yes'), g(2, 'Dee Park', 'Yes'), g(3, 'Ana Ruiz', 'Yes'), g(7, 'Rob Wu', 'Yes'), { ...g(4, 'Sam Ortiz', 'Pending'), phone: '555-0104' }, { ...g(5, 'Lena Cho', 'Pending'), phone: '555-0105' }, g(6, 'Kim Nash', 'No')],
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
};
const px = (n) => n + 'px';
const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
};
const css = (page, sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
const shot = async (page, vp, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + vp.name + '-' + name + '.png' }); };
const audit = (page, scope, what) => expect.poll(() => neuAudit(page, scope), { message: 'neumorphism standards on ' + what, timeout: 12_000 }).toEqual([]);

for (const vp of VIEWPORTS) test('Guests, replies beside updates and questions, at ' + vp.name, async ({ page }) => {
  await boot(page, vp);
  const here = page.locator('[data-neu-guests-pair]');
  await expect(here).toBeVisible({ timeout: 15_000 });
  const left = page.locator('[data-gp-pane="replies"]'), right = page.locator('[data-gp-pane="updates"]');

  await test.step('two plates side by side, on the tokens', async () => {
    await expect(here.locator('.neu-bxp')).toHaveCount(2);
    const [a, b] = await here.locator('.neu-bxp').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width }; }));
    expect(Math.abs(a.t - b.t), 'the plates share a top').toBeLessThanOrEqual(1);
    expect(Math.round(b.l - a.r), 'the gap between the plates is the token').toBe(TOK.space.gapWide);
    expect(Math.abs(a.w - b.w), 'equal plates').toBeLessThanOrEqual(1);
    expect(await css(page, '[data-neu-guests-pair] .neu-bxp', 'borderTopLeftRadius')).toBe(px(TOK.radius.pane));
    expect(await css(page, '[data-neu-guests-pair] .neu-bxp', 'paddingLeft')).toBe(px(TOK.space.panePad));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  await test.step('GI13 · the ring, its readouts and its one lit key are the list’s own numbers, at the token sizes', async () => {
    const ring = left.locator('[data-gp-ring]');
    expect(await ring.evaluate((el) => el.getBoundingClientRect().width)).toBe(TOK.size.ring);
    expect(await ring.evaluate((el) => el.getBoundingClientRect().height)).toBe(TOK.size.ring);
    expect(await css(page, '.neu-gp-core', 'width')).toBe(px(TOK.size.ring - 2 * TOK.size.ringCore));
    await expect(left.locator('.neu-gp-core b')).toHaveText('4');
    await expect(left.locator('.neu-gp-core small')).toHaveText('coming of 12');
    await expect(left.locator('[data-stat="Coming"] b')).toHaveText('4');
    await expect(left.locator('[data-stat="No reply"] b')).toHaveText('2');
    await expect(left.locator('[data-stat="Can’t"] b')).toHaveText('1');
    // 12/18/2026 (tablet pair): the "Open" readout is the plate's own "5 seats open" line (12 planned, 7 named, 1 said no: a "no" frees its seat, owner 12/28/2026 "yes open"), said once; a readout is a key's height (statKey).
    await expect(left.locator('[data-neu-g-counts], [data-gp-pane="replies"]').first()).toContainText('6 seats open');
    expect(await css(page, '[data-stat="No reply"]', 'minHeight')).toBe(px(TOK.size.statKey));
    // the arcs paint: the ring's gradient names the status tokens, never a colour of its own
    expect(await left.locator('.neu-gp-arcs').evaluate((el) => el.getAttribute('style'))).toMatch(/var\(--neu-status-done\)[\s\S]*var\(--neu-status-now\)/);
    // 12/18/2026: the one lit key is the page's action in the top bar (UX_13 §2), not the foot of the left plate.
    await expect(page.locator('.action [data-gp-nudge]')).toHaveCount(1);                  // ONE lit key on the screen
    await expect(page.locator('.action [data-gp-nudge]')).toHaveText('Nudge the 2 you can reach');   // the approved top-bar key: the count, no names (the old plate-foot key added " · Sam and Lena")
    await expect(left.locator('[data-gp-nudge]')).toHaveCount(0);
    await audit(page, '[data-gp-pane="replies"]', 'the replies plate');
    await shot(page, vp, '1-replies-and-updates');
  });

  await test.step('GA1 · Updates and questions stand on the right plate, not behind a tap', async () => {
    await expect(right.getByRole('heading', { name: 'Updates and questions' })).toBeVisible();
    await expect(right.locator('[data-gp-updates] [data-view="updates"]')).toBeVisible();
    expect.soft(await neuAudit(page, '[data-gp-pane="updates"]'), 'the updates plate').toEqual([]);
  });

  await test.step('the guests are on the left plate without a tap: every guest is a token, and one tap on a guest opens them on the right', async () => {
    await expect(left.locator('[data-gp-list] [data-neu-g-room] .neu-g-tok')).toHaveCount(7);
    await expect(left.getByText('Open the room')).toHaveCount(0);
    await left.locator('.neu-g-tok', { hasText: 'Ana' }).first().click();
    await expect(right.locator('[data-gp-detail]')).toContainText('Ana Ruiz');
    await expect(left.locator('[data-gp-ring]')).toBeVisible();
    await shot(page, vp, '2-a-guest-opened');
  });
});
