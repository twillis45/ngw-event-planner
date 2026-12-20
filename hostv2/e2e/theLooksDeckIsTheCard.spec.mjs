// ─── THE LOOKS DECK IS THE CARD (owner-approved invite renders, frames r2-1,
// r2-3 and R8, 12/4/2026) ─────────────────────────────────────────────────────
// Design this page's colors are a deck of the invite card itself: the guest's
// own page wearing each look, swiped side to side, opening on her look.
//   - the card is the whole page, limited by width or by height (12/5/2026):
//     limited by width, it is 85% of its column (83-87%); limited by height,
//     its height is the room above the deck's controls (to the view's bottom
//     less 16px) within 2px, and it is under 87% wide. Its neighbors peek in their own paper;
//   - under it: the look's name, ‹ the dots ›, "Layout: Classic ⌄", "See them all";
//   - every swipe has a tap (‹ ›), and on a keyboard ← → step and Enter uses;
//   - one lit "Use <look>" while the card is not her look, 44px, 4.5:1; nothing
//     is saved until Use (lib/inviteDesign through the kit's save);
//   - the page dots stop at 7;
//   - "See them all" is a 3-column grid, her look marked, no lit button; a tap
//     moves the deck there and closes it.
// Made-up names only; nothing leaves the browser (every non-GET is aborted).
import { test, expect, settled, dateIn, pinToday, contrastOf, openInviteDesign, layoutSettled } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

// How many looks the deck deals is the app's own list (lib/inviteLooks), read here rather than counted by hand again: it moved 15 -> 21 (the
// stocks, 12/10/2026) -> 31 (the Deep and bright colors, NEW_INVITE_COLORS on, owner 12/12/2026), and the textures are a switch (inviteNewLooks).
const { inviteLooks } = await loadRootLib('inviteLooks.js', { bundle: true });

// The month's palette is part of this spec's premise ("A December Thanksgiving"),
// and the event's month moved with the real clock: on 12/12/2026 dateIn(20) was
// Jan 1, whose palette is dusty-silver, so the looks order went red with no code
// change. quietDateIn does not help (it moves the date, not the month). So the
// browser's clock is pinned (pinToday) and the event is counted from that same
// day: a December date on every real day.
const PINNED_TODAY = '2026-12-10';
const EVENT = (over = {}) => ({
  id: 'cust-looks-deck', rsvpCode: 'looks-deck-code-000000001', name: 'Mom Linda’s Thanksgiving', type: 'Thanksgiving',
  date: dateIn(20, PINNED_TODAY), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Example', guestEstimate: 12, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
  inviteStyle: 'auto', ...over,
});

const open = async (page, over, theme = 'dark') => {
  await pinToday(page, PINNED_TODAY);
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EVENT(over), theme]);
  await page.goto('?open=invite');
  await settled(page);
  await openInviteDesign(page);
  await expect(page.locator('[data-looks-deck] [data-invite-preview]')).toBeVisible({ timeout: 10_000 });
  // Every test here measures or touches the deck by its box, so none starts
  // mid push-in: a swipe aimed at the moving grip missed it (tablet-land,
  // 12/5/2026), the same race the 44px check hit on 12/4.
  await layoutSettled(page, { timeout: 10_000 });
};
const deck = (page) => page.locator('[data-looks-deck]');
const name = (page) => page.locator('[data-look-name]');
const pal = (page) => page.frameLocator('[data-looks-deck] [data-invite-preview]').locator('.inv2-sheet');
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const lit = (page) => page.locator('[data-guests-kit] .primary:visible:not([disabled])');

for (const theme of ['dark', 'light']) {
  test(`${theme}: it opens on her look; › tries the next on, one lit Use saves it`, async ({ page }) => {
    await open(page, {}, theme);
    await expect(name(page)).toHaveText('Match my event');
    await expect(page.locator('[data-look-in-use]')).toContainText('Match my event is on your invite.');
    await expect(lit(page), 'on her own look, nothing to use').toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Previous look' })).toBeDisabled();

    await page.getByRole('button', { name: 'Next look' }).click();
    await expect(name(page)).toHaveText('Cloud & Clay');
    await expect(pal(page)).toHaveAttribute('data-pal', 'cloud-clay', { timeout: 10_000 });
    expect((await stored(page)).inviteStyle, 'tried on, not saved').toBe('auto');
    await expect(lit(page)).toHaveCount(1);
    await expect(lit(page)).toHaveText('Use Cloud & Clay');
    const box = await lit(page).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    const c = await contrastOf(lit(page));
    expect(c.ratio, JSON.stringify(c)).toBeGreaterThanOrEqual(4.5);

    await lit(page).click();
    await expect.poll(async () => (await stored(page)).inviteStyle).toBe('cloud-clay');
    await expect(page.locator('[data-guests-kit] [data-done]')).toContainText('Your invite page is saved');
    await expect(page.locator('[data-look-in-use]')).toContainText('Cloud & Clay is on your invite.');
    await expect(lit(page)).toHaveCount(0);
  });
}

test('the card is 85% of its column or the room\'s full height, its neighbors peek in their own paper, and every control is 44px', async ({ page }) => {
  await open(page, { inviteStyle: 'cloud-clay' });
  // Measured at rest: mid push-in (gk-push, a translate) the ‹ arrow read
  // 43.99994px wide under load, a rounding of the moving box, not its size
  // (tablet-tall, 12/4/2026). layoutSettled (#475) waits for the push to end;
  // the 44px rule below is unchanged.
  await layoutSettled(page, { timeout: 10_000 });
  const m = await page.evaluate(() => {
    const d = document.querySelector('[data-looks-deck]');
    const stage = d.querySelector('.lk-stage').getBoundingClientRect();
    const card = d.querySelector('.lk-card').getBoundingClientRect();
    const peeks = [...d.querySelectorAll('.lk-peek')].map((p) => {
      const r = p.getBoundingClientRect();
      return { look: p.getAttribute('data-peek'), shown: Math.round(Math.min(r.right, stage.right) - Math.max(r.left, stage.left)), bg: getComputedStyle(p).backgroundColor };
    });
    const small = [...d.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => ({ t: b.textContent.trim() || b.getAttribute('aria-label'), h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width }))
      .filter((b) => b.h < 44 || b.w < 44);
    const caps = [...d.querySelectorAll('*')].filter((el) => getComputedStyle(el).textTransform === 'uppercase').length;
    // Which limit binds: the card at 85% of its column, at the page's own
    // height (the frame's unscaled height), either fits above the floor (width
    // limits it) or does not (height limits it). Measured with the view at its top.
    const view = d.closest('.view');
    const frame = d.querySelector('.lk-card [data-preview-frame]').getBoundingClientRect();
    const pageH = d.querySelector('.lk-card iframe[data-invite-preview]').offsetHeight;
    const floor = Math.min(innerHeight, view ? view.getBoundingClientRect().bottom : innerHeight) - 16;
    const controls = d.getBoundingClientRect().bottom - frame.bottom;
    const at85 = 0.85 * (stage.width - 8) / 390 * pageH;
    const limit = frame.top + at85 + controls <= floor ? 'width' : 'height';
    return { ratio: card.width / (stage.width - 8), peeks, small, caps, limit, room: Math.round(floor - controls - frame.top), cardH: Math.round(frame.height), gap: Math.round((floor - controls - frame.top - frame.height) * 10) / 10, scrollTop: view ? view.scrollTop : 0 };
  });
  expect(m.scrollTop, 'measured at the top').toBe(0);
  if (m.limit === 'width') {
    expect(m.ratio, JSON.stringify(m)).toBeGreaterThan(0.83);
    expect(m.ratio, JSON.stringify(m)).toBeLessThan(0.87);
  } else {
    expect(Math.abs(m.gap), 'the card is the room\'s full height above the controls ' + JSON.stringify(m)).toBeLessThanOrEqual(2);
    expect(m.ratio, JSON.stringify(m)).toBeLessThan(0.87);
  }
  // A December Thanksgiving: the occasion's palette, then the month's.
  expect(m.peeks.map((p) => p.look)).toEqual(['auto', 'forest-oxblood']);
  for (const p of m.peeks) expect(p.shown, JSON.stringify(m.peeks)).toBeGreaterThan(4);
  expect(m.peeks[1].bg).not.toBe(m.peeks[0].bg);
  expect(m.small, 'every control is 44px').toEqual([]);
  expect(m.caps, 'no uppercase eyebrows').toBe(0);
});

test('a finger swipe steps one look either way; a short drag springs back', async ({ page }) => {
  await open(page);
  // A real touch, through the browser's own input (CDP), so touch-action and
  // the page's scrolling are in play as on a phone.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const swipe = async (from, to) => {
    const b = await page.locator('[data-looks-deck] .lk-grip').boundingBox();
    const y = b.y + b.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width * from, y }] });
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + b.width * (from + ((to - from) * i) / 8), y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await swipe(0.8, 0.2);
  await expect(name(page)).toHaveText('Cloud & Clay');
  await swipe(0.5, 0.44);
  await expect(name(page)).toHaveText('Cloud & Clay');
  await swipe(0.2, 0.8);
  await expect(name(page)).toHaveText('Match my event');
  expect((await stored(page)).inviteStyle).toBe('auto');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways page scroll').toBe(true);
});

test('on a keyboard, → and ← step through the looks and Enter uses the one shown', async ({ page }) => {
  await open(page);
  await page.locator('h1.lt').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(name(page)).toHaveText('Forest & Oxblood');
  await page.keyboard.press('ArrowLeft');
  await expect(name(page)).toHaveText('Cloud & Clay');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('cloud-clay');
  // Typing in a field is never a step.
  const box = page.getByLabel('Your message', { exact: true });
  await box.focus();
  await page.keyboard.press('ArrowRight');
  await expect(name(page)).toHaveText('Cloud & Clay');
});

test('the page dots stop at 7, and the current one is always among them', async ({ page }) => {
  await open(page);
  const dots = page.locator('[data-look-dots] .lk-dot');
  // MIGRATED (round 2b, 12/4/2026): 15 looks now (the three papers), so 14 steps.
  // MIGRATED (invite stocks, 12/10/2026): 21 looks, so 20 steps; (Deep and bright, 12/12/2026) the app's list says how many now.
  const steps = inviteLooks(EVENT()).length - 1;
  expect(steps, 'the deck has looks to step through').toBeGreaterThan(6);
  for (let i = 0; i < steps; i++) {
    await expect(dots).toHaveCount(7);
    await expect(page.locator('[data-look-dots] .lk-dot.on')).toHaveCount(1);
    await page.getByRole('button', { name: 'Next look' }).click();
  }
  await expect(page.getByRole('button', { name: 'Next look' })).toBeDisabled();
});

test('"See them all" is a grid of three columns with her look marked and nothing lit; a tap moves the deck there', async ({ page }) => {
  await open(page, { inviteStyle: 'sage-mauve' });
  await page.locator('[data-see-all]').click();
  const sheet = page.getByRole('dialog', { name: 'All looks' });
  await expect(sheet).toBeVisible();
  const cols = await sheet.locator('[data-looks-grid]').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(3);
  // MIGRATED (round 2b, 12/4/2026): "Match my event", 11 palettes, 3 papers.
  // MIGRATED (invite stocks, 12/10/2026): and the six stocks, 21.
  await expect(sheet.locator('[data-look-tile]')).toHaveCount(inviteLooks(EVENT({ inviteStyle: 'sage-mauve' })).length);
  await expect(sheet.locator('[aria-current="true"]')).toHaveAccessibleName('Sage & Mauve, on your invite');
  await expect(sheet.locator('.primary:visible')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Teal & Burnt Orange' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(name(page)).toHaveText('Teal & Burnt Orange');
  await expect(lit(page)).toHaveText('Use Teal & Burnt Orange');
  expect((await stored(page)).inviteStyle, 'a tap in the grid tries it on').toBe('sage-mauve');
});

test('"Layout: Classic ⌄" is a menu of two; a pick saves and the card shows it', async ({ page }) => {
  await open(page);
  const btn = page.locator('[data-layout-menu]');
  await expect(btn).toHaveText(/^Layout: Classic/);
  await btn.click();
  const menu = page.getByRole('menu', { name: 'Layout' });
  await expect(menu.getByRole('menuitemradio', { name: /Classic/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(menu).toHaveCount(0);
  await expect(btn).toHaveText(/^Layout: At a glance/);
  await expect.poll(async () => (await stored(page)).inviteLayout).toBe('glance');
  await expect(pal(page)).toHaveAttribute('data-invite-layout', 'glance', { timeout: 10_000 });
  await btn.click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(btn).toBeFocused();
});

test('an older plan opens on today’s cream; using "Match my event" keeps the deck on it', async ({ page }) => {
  await open(page, { inviteStyle: '' });
  await expect(name(page)).toHaveText('Today’s cream');
  await expect(page.locator('[data-look-in-use]')).toBeVisible();
  await page.getByRole('button', { name: 'Next look' }).click();
  await expect(name(page)).toHaveText('Match my event');
  await lit(page).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('auto');
  await expect(name(page)).toHaveText('Match my event');
  await expect(page.locator('[data-look-in-use]')).toContainText('Match my event is on your invite.');
  await expect(page.getByRole('button', { name: 'Previous look' })).toBeDisabled();
});

test('on another palette, "Colors ⌄" tries an arrangement on with the card, and Use saves the look in it', async ({ page }) => {
  await open(page, { inviteStyle: 'auto' });
  await page.locator('[data-see-all]').click();
  await page.getByRole('dialog', { name: 'All looks' }).getByRole('button', { name: 'Forest & Oxblood' }).click();
  await expect(page.locator('[data-colors-menu]')).toHaveText(/^Colors: As designed/);
  await page.locator('[data-colors-menu]').click();
  await page.getByRole('menu', { name: 'Colors' }).getByRole('menuitemradio', { name: 'Option 2' }).click();
  await expect(pal(page)).toHaveAttribute('data-pal', 'forest-oxblood:1', { timeout: 10_000 });
  expect((await stored(page)).inviteStyle, 'tried on, not saved').toBe('auto');
  await expect(lit(page)).toHaveText('Use Forest & Oxblood');
  await lit(page).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('forest-oxblood:1');
  await expect(page.locator('[data-look-in-use]')).toBeVisible();
  // "Match my event" has no arrangements: no Colors menu on its card.
  await page.locator('[data-see-all]').click();
  await page.getByRole('dialog', { name: 'All looks' }).getByRole('button', { name: 'Match my event' }).click();
  await expect(page.locator('[data-colors-menu]')).toHaveCount(0);
});
