// ─── A HOST TURNS THE MONOGRAM OFF (owner, 12/6/2026: hosts need a switch) ───
// On Design this page (the Guests kit, the default), beside Artwork: a
// "Monogram" switch, shown only on a paper that carries one (Ivory, Plum).
// Off, the card's mark slot shows nothing (no ring, no crest) and leaves no
// gap: the title sits where it does on a card with no mark. It saves like the
// page's other settings (inviteMonogram 'off', lib/inviteDesign), survives a
// reload, and the guest's invite honors it. Made-up event; every request to
// the API is answered here, and nothing is sent.
import { test, expect, openInviteDesign } from './fixtures.mjs';
import { dateIn } from './fixtures.mjs';

test.use({ viewport: { width: 390, height: 844 } });
const API = 'https://e2e-mock.invalid';
const CODE = 'mono-switch-code-0000001';
const EVENT = (over = {}) => ({
  id: 'cust-mono-switch', rsvpCode: CODE, name: 'Sam’s Winter Cookout', type: 'Cookout', date: dateIn(30),
  startTime: '17:00', startTimeSource: 'host', venueAddress: '100 Example St', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', inviteStyle: 'ivory-paper', guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [], ...over,
});
const seed = async (page, ev) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
};
const openDesign = async (page, over) => {
  await seed(page, EVENT(over));
  await page.goto('?open=invite');
  await openInviteDesign(page);
  await expect(page.locator('[data-view="invite-design"]')).toBeVisible();
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {});
// The title's distance below the masthead on the guest's invite.
const guestGap = async (page) => {
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.inv2 .rv')].every((el) => getComputedStyle(el).opacity === '1')), { timeout: 10_000 }).toBe(true);
  return page.evaluate(() => Math.round(document.querySelector('.inv2-name').getBoundingClientRect().top - document.querySelector('.inv2-mast').getBoundingClientRect().bottom));
};

test('the switch turns the ring off on the card, saves, and is still off after a reload', async ({ page }) => {
  await openDesign(page);
  const group = page.getByRole('group', { name: 'Monogram' });
  await expect(group).toBeVisible();
  await expect(group.getByRole('button', { name: 'On the invite' })).toHaveAttribute('aria-pressed', 'true');
  const card = page.frameLocator('[data-invite-preview]').first();
  await expect(card.locator('.inv2-mono').first()).toBeVisible({ timeout: 10_000 });
  await group.getByRole('button', { name: 'Off' }).click();
  await expect(group.getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await stored(page)).inviteMonogram).toBe('off');
  await expect(card.locator('.inv2-mono')).toHaveCount(0, { timeout: 10_000 });
  await expect(card.locator('.inv2-face .inv2-crest')).toHaveCount(0);
  await page.reload();
  // The reload opens the event's board (the app drops ?open); she goes back to
  // Your invite and Design this page. The seed runs once, so this is what was saved.
  await page.goto('?open=invite');
  await openInviteDesign(page, 15_000);
  await expect(page.locator('[data-view="invite-design"]')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Monogram' }).getByRole('button', { name: 'Off' })).toHaveAttribute('aria-pressed', 'true');
  expect((await stored(page)).inviteMonogram).toBe('off');
  await expect(page.frameLocator('[data-invite-preview]').first().locator('.inv2-mono')).toHaveCount(0, { timeout: 10_000 });
});

test('no switch on a paper without a monogram', async ({ page }) => {
  await openDesign(page, { inviteStyle: 'taupe-suede' });
  await expect(page.locator('[data-view="invite-design"] h3', { hasText: 'Your message' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Monogram' })).toHaveCount(0);
});

test('the guest’s invite honors it: no ring, no crest, and no gap left behind', async ({ page, browser }) => {
  const guest = async (p, over) => {
    await p.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
    await p.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
    await p.route(`${API}/api/public/invite/${CODE}*`, (r) => r.fulfill({ status: 200, json: { ok: true, event: EVENT(over) } }));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto('./?rsvp=' + CODE);
    return guestGap(p);
  };
  const off = await guest(page, { inviteMonogram: 'off' });
  await expect(page.locator('.inv2-mono')).toHaveCount(0);
  await expect(page.locator('.inv2-face .inv2-crest')).toHaveCount(0);
  const other = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const bare = await guest(other, { inviteCrest: 'off' });
  await other.close();
  expect(off, 'the title sits where it does on a card with no mark').toBe(bare);
});

// ARTWORK "WORDS ONLY" REACHES THE GUEST (coordinator, 12/6/2026): her
// preview drops the event's artwork when she picks Words only (inviteCrest
// 'off'); the guest's invite, which now receives the choice (the public
// invite payload, backend routers/rsvp.py), drops it too. A crab feast has
// artwork; today's cream paper keeps the crest slot (no monogram).
test('a guest invite with the artwork off shows no artwork; on, it does', async ({ page, browser }) => {
  const guest = async (p, over) => {
    await p.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
    await p.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
    await p.route(`${API}/api/public/invite/${CODE}*`, (r) => r.fulfill({ status: 200, json: { ok: true, event: EVENT({ type: 'Crab Feast', name: 'Sam’s Crab Feast', inviteStyle: '', ...over }) } }));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto('./?rsvp=' + CODE);
    await guestGap(p);
  };
  await guest(page, {});
  await expect(page.locator('.inv2-face .inv2-crest img')).toHaveCount(1);
  const other = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await guest(other, { inviteCrest: 'off' });
  await expect(other.locator('.inv2-face .inv2-crest')).toHaveCount(0);
  await expect(other.locator('.inv2-mono')).toHaveCount(0);
  await other.close();
});
