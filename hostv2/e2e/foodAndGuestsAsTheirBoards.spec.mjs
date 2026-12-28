// ─── FOOD AND GUESTS AT 1440x900 AND 1180x820 AS THEIR CANVAS BOARDS (?neu=1; FD-D, FD-IL, BX-guests-D, BX-guests-IL) ──────
// Owner's standing complaint: desktop screens are a reskin of the phone. An independent reviewer measured Food's question as one
// narrow column beside an empty area with the headline at the plate's edge, and Guests (invites not sent yet) as a list beside "Pick a name".
// Measured here in a real browser against neuTokens.json: the headline sits inside its plate with the inset, the one lit key is INSIDE its
// plate, the panes exist at the board's widths, controls are 44px or more, nothing is covered, nothing scrolls sideways.
// Screens go to review-shots/desk-fg/. Made-up plans only.
import fs from 'node:fs';
import { test, expect, settled, quietDateIn, dateIn, openSectionByName, sheetSettled, railColumns } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/desk-fg/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VPS = [{ name: '1440x900', width: 1440, height: 900, col: TOK.size.colMain }, { name: '1180x820', width: 1180, height: 820, col: TOK.size.colMainIl }];
const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const FOOD = { id: 'e2e-fg-food', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true, allergiesNoted: true, hostName: 'Pat Example' };
const g = (n, name, rsvp) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com' });
const GUESTS = { id: 'e2e-fg-guests', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(9), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(5), vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
  guests: [g(1, 'Jordan Hale', 'Pending'), g(2, 'Dee Park', 'Pending'), g(3, 'Ana Ruiz', 'Pending'), g(4, 'Sam Ortiz', 'Pending')] };
const px = (n) => n + 'px';

const boot = async (page, vp, plan, area) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
  await openSectionByName(page, area); await sheetSettled(page);
  await page.waitForTimeout(700);
};
const box = (page, sel) => page.locator(sel).first().evaluate((el) => el.getBoundingClientRect().toJSON());
/** The inset of a child inside the plate that holds it, on every side. */
const inset = async (page, childSel, plateSel) => {
  const c = await box(page, childSel), p = await box(page, plateSel);
  return Math.round(Math.min(c.left - p.left, p.right - c.right, c.top - p.top, p.bottom - c.bottom));
};
const inside = async (page, childSel, plateSel) => {
  const c = await box(page, childSel), p = await box(page, plateSel);
  return c.left >= p.left && c.right <= p.right && c.top >= p.top && c.bottom <= p.bottom;
};
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
const reachable = async (page, scope) => {
  const small = await page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href], input, textarea, select')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44));
  expect(small, 'controls under 44px high in ' + scope).toEqual([]);
};
const audit = (page, scope, what) => expect.poll(() => neuAudit(page, scope), { message: 'neumorphism standards on ' + what, timeout: 12_000 }).toEqual([]);
const shot = async (page, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + name + '.png' }); };

for (const vp of VPS) {
  test('Food asking its question, at ' + vp.name + ': a composed plate, not a phone column', async ({ page }) => {
    await boot(page, vp, FOOD, 'Food');
    const cols = page.locator('[data-vp="food"]');
    await expect(cols, 'the question draws the board composition').toBeVisible();
    const plate = '[data-vp="food"] [data-vp-step]';
    await expect(page.locator('[data-fg-question] [data-choice]').first()).toBeVisible();
    // the headline is INSIDE the plate with the canvas inset, and so is every answer and the one lit key
    expect(await inset(page, plate + ' .neu-vp-title', plate), 'headline inset in its plate').toBeGreaterThanOrEqual(10);
    expect(await inset(page, plate + ' [data-fg-answers]', plate), 'answers inset in the plate').toBeGreaterThanOrEqual(10);
    await expect(page.locator('.neu-af-cta:visible')).toHaveCount(1);
    expect(await inside(page, '[data-vp-key]', plate), 'the lit key is inside the plate').toBe(true);
    expect(await inset(page, '[data-vp-key]', plate), 'lit key inset').toBeGreaterThanOrEqual(10);
    expect(await page.locator('[data-vp-key]').evaluate((el) => getComputedStyle(el).height)).toBe(px(TOK.size.cta));
    const answers = await page.locator('[data-fg-question] [data-choice]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(Math.min(...answers), 'answers are at least the answer size').toBeGreaterThanOrEqual(TOK.size.answer);
    // the step column at the column rule's width (owner 12/26/2026, "Keep new, update tests"), the second column beside it at the token gap, and it is not empty
    const a = await box(page, '[data-vp="food"] > .neu-vp-a'), b = await box(page, '[data-vp="food"] > .neu-vp-b');
    const col = await railColumns(page, vp.width);
    expect(Math.abs(a.width - col.first), 'step column (' + a.width + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(b.width - col.second), 'second column (' + b.width + ' vs ' + col.second + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(a.left - col.left) + Math.abs(b.right - col.right), 'the two columns fill the frame').toBeLessThanOrEqual(0.5);
    expect(Math.round(b.left - a.right), 'gap between the columns').toBe(TOK.space.gapWide);
    expect(b.height, 'the second column holds the plan, not a void').toBeGreaterThan(200);
    expect(await cols.locator('> .neu-vp-b > *').count(), 'the second column has its sections').toBeGreaterThanOrEqual(2);
    expect(await cols.locator('[data-vp-path] [data-step]').count(), 'Start to finish is there').toBeGreaterThanOrEqual(4);
    await noSideScroll(page);
    await reachable(page, '[data-vp="food"]');
    await audit(page, plate, 'the question plate');
    await audit(page, '[data-vp-path]', 'Start to finish');
    await shot(page, 'food-question-' + vp.name);
    // the lit key takes the engine's pick, and the page moves on to the three-pane composition
    await page.locator('[data-vp-key]').click();
    await expect(page.locator('[data-fg-question]')).toHaveCount(0);
    await expect(page.locator('[data-vp="food"] [data-vp-step]')).toBeVisible();
  });

  test('Food past the question, at ' + vp.name + ': the board’s three panes, the headline inside its plate', async ({ page }) => {
    await boot(page, vp, { ...FOOD, id: 'e2e-fg-food2', foodChoices: FC }, 'Food');
    const plate = '[data-vp="food"] [data-vp-step]';
    expect(await inset(page, plate + ' .neu-vp-title', plate), 'headline inset in its plate').toBeGreaterThanOrEqual(10);
    expect(await inside(page, '[data-vp-key]', plate), 'the lit key is inside the plate').toBe(true);
    await expect(page.locator('.neu-af-cta:visible')).toHaveCount(1);
    const a = await box(page, '[data-vp="food"] > .neu-vp-a'), b = await box(page, '[data-vp="food"] > .neu-vp-b');
    const col = await railColumns(page, vp.width);   // owner 12/26/2026, "Keep new, update tests": the column rule's widths (fixtures.mjs)
    expect(Math.abs(a.width - col.first), 'step plate width (' + a.width + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(b.width - col.second), 'list plate width (' + b.width + ' vs ' + col.second + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(a.left - col.left) + Math.abs(b.right - col.right), 'the two plates fill the frame').toBeLessThanOrEqual(0.5);
    expect(Math.round(b.left - a.right)).toBe(TOK.space.gapWide);
    expect(Math.abs(a.top - b.top), 'columns start on one line').toBeLessThan(2);
    await noSideScroll(page);
    await reachable(page, '[data-vp="food"]');
    await audit(page, plate, 'the step plate');
    await shot(page, 'food-later-' + vp.name);
  });

  test('Guests with the invites not sent, at ' + vp.name + ': the ring and Updates on two plates, not a list beside "Pick a name"', async ({ page }) => {
    await boot(page, vp, GUESTS, 'Guests');
    const here = page.locator('[data-neu-guests-pair]');
    await expect(here, 'the replies pair draws before any invite is out').toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Pick a name')).toHaveCount(0);
    const left = '[data-gp-pane="replies"]', right = '[data-gp-pane="updates"]';
    const a = await box(page, left), b = await box(page, right);
    expect(Math.round(b.left - a.right), 'gap between the plates').toBe(TOK.space.gapWide);
    expect(Math.abs(a.width - b.width), 'equal plates').toBeLessThanOrEqual(1);
    // 12/18/2026: the left plate has no eyebrow (UX_12: no eyebrows); the ring heads it, so the ring is what is inset.
    expect(await inset(page, '[data-gp-ring]', left), 'ring inset').toBeGreaterThanOrEqual(10);
    expect(await inset(page, right + ' .neu-bx-ask', right), 'headline inset').toBeGreaterThanOrEqual(10);
    expect(await box(page, '[data-gp-ring]')).toMatchObject({ width: TOK.size.ring, height: TOK.size.ring });
    await expect(page.locator(left + ' [data-stat="No reply"] b')).toHaveText('4');
    await expect(page.locator(left + ' [data-stat="Coming"] b')).toHaveText('0');
    // one lit key, inside its plate: the step the list is on (send the invite), not a nudge nobody can act on yet
    // 12/18/2026: the lit key is the page's action in the top bar (UX_13 §2), not the foot of the left plate: one on screen, outside both plates.
    await expect(page.locator('.action [data-gp-key]:visible')).toHaveCount(1);
    expect(await inside(page, '[data-gp-key]', left), 'the lit key is in the top bar, not the left plate').toBe(false);
    await expect(page.locator('[data-gp-nudge]')).toHaveCount(0);
    await noSideScroll(page);
    await reachable(page, '[data-neu-guests-pair]');
    await audit(page, left, 'the replies plate');
    await audit(page, right, 'the updates plate');
    await shot(page, 'guests-unsent-' + vp.name);
  });
}
