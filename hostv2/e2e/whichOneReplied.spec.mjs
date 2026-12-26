// "Which Maria replied?" (owner: "Build it", 12/26/2026), measured on the built
// app with a real queued reply. A reply signed "Maria" with two Marias listed
// is asked about: at the top of Guests on a phone, on the right side when wide,
// with the page's bottom key stepped aside. One tap answers it, with Undo.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const EV = {
  id: 'E2E_which', type: 'Get-Together', name: 'Winter dinner', date: '2027-03-12',
  guestMode: 'list', guestEstimate: 3, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: '2027-03-01', invitesSentAt: '2026-12-01T10:00:00Z', budget: [], vendors: [], timeline: [],
  guests: [
    { id: 'g1', name: 'Maria Garcia', group: 'Family', rsvp: '', email: 'mg@example.com', invitedAt: '2026-12-01T10:00:00Z' },
    { id: 'g2', name: 'Maria Lopez', group: 'Work', rsvp: '', email: 'ml@example.com', invitedAt: '2026-12-01T10:00:00Z' },
    { id: 'g3', name: 'Dee Park', rsvp: '', email: 'dp@example.com', invitedAt: '2026-12-01T10:00:00Z' },
  ],
};
const REPLY = { name: 'Maria', rsvp: 'Yes', allergens: ['Peanut'], idempotencyKey: 'k1' };
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests);

const open = async (page, url) => {
  await page.addInitScript(([e, r]) => {
    if (localStorage.getItem('ngw-hostv2-last-event')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-rsvp-queue-' + e.id, JSON.stringify([r]));
  }, [EV, REPLY]);
  // The notice stays up (it leaves by itself after 6.5 s), so its words can be read before and on Guests.
  await page.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 6500 ? 600000 : ms, ...a); });
  await page.goto(url);
  await settled(page);
  // The depth look opens on its one-thing-first screen; she taps through it.
  if (url === '?neu=1') await page.locator('[data-neu-calm-go]').click();
  // Away from Guests the notice says where to look; on Guests it does not (owner 12/26/2026).
  const notice = page.getByRole('status').filter({ hasText: 'could be Maria Garcia or Maria Lopez' }).filter({ visible: true }).first();
  await expect(notice).toContainText('— check Guests.');
  await expect(notice.getByRole('button', { name: 'Check' })).toBeVisible();
  await openSectionByName(page, 'Guests', { settle: 0 });
  const ask = page.getByRole('group', { name: 'Which Maria replied?' });
  await expect(ask).toBeVisible({ timeout: 20000 });
  await expect(notice).toContainText('could be Maria Garcia or Maria Lopez.');
  await expect(notice).not.toContainText('check Guests');
  await expect(notice.getByRole('button', { name: 'Check' })).toHaveCount(0);
  return ask;
};
const bottomKey = (page) => page.locator('.action button:visible, .action a:visible');
const fit = (page, ask) => ask.evaluate((el) => ({
  words: el.innerText.split(/\s+/).filter((w) => /\w/.test(w)).length,
  keys: [...el.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height),
  wide: document.documentElement.scrollWidth - window.innerWidth,
  cut: [...el.querySelectorAll('*')].filter((n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1).length,
}));

for (const [w, h, look, url] of [[390, 844, 'the depth look', '?neu=1'], [320, 640, 'the depth look', '?neu=1'], [390, 844, 'the plain look', './']]) {
  test(`${w} wide, ${look}: the question leads, a pick moves the reply, Undo brings it back`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const ask = await open(page, url);
    await expect(ask).toContainText('“Maria” is coming, with a peanut allergy.');
    await expect(ask.locator('[data-which-pick]')).toHaveCount(3);
    const m = await fit(page, ask);
    expect(m.words).toBeLessThanOrEqual(40);   // UX_12: a question screen
    expect(Math.min(...m.keys)).toBeGreaterThanOrEqual(44);
    expect(m.wide).toBeLessThanOrEqual(0);
    expect(m.cut).toBe(0);
    await expect(bottomKey(page)).toHaveCount(0);
    // It leads: above the list of names.
    const below = page.locator(url === './' ? '[data-guests] [data-groups]' : '[data-neu-g-room]');
    expect((await ask.boundingBox()).y).toBeLessThan((await below.boundingBox()).y);
    // The held reply is nobody's yet, and in no group.
    const held = (await stored(page)).find((g) => g.id === 'g-rsvp-k1');
    expect(held).toMatchObject({ group: '', maybeSameAs: ['g1', 'g2'] });

    await ask.locator('[data-which-pick="g2"]').click();
    await expect.poll(async () => (await stored(page)).length).toBe(3);
    expect((await stored(page)).find((g) => g.id === 'g2')).toMatchObject({ rsvp: 'Yes', allergens: ['Peanut'] });
    await expect(page.getByText('Maria Lopez is coming, with a peanut allergy.').first()).toBeVisible();
    await expect(ask).toHaveCount(0);
    await expect(bottomKey(page).first()).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).first().click();
    await expect(ask).toBeVisible();
    await ask.locator('[data-which-pick="else"]').click();
    await expect.poll(async () => (await stored(page)).find((g) => g.id === 'g-rsvp-k1').maybeSameAs).toBeUndefined();
    await expect(page.getByText('Maria is on your list as a new guest.').first()).toBeVisible();
    await expect(ask).toHaveCount(0);
  });
}

for (const [w, h, url, side] of [[1440, 900, '?neu=1', '[data-gp-pane="updates"]'], [820, 1180, '?neu=1', '[data-gp-pane="updates"]'], [1440, 900, './', '[data-detail]']]) {
  test(`${w} wide ${url}: the question takes the right side and the top key steps aside`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const ask = await open(page, url);
    await expect(page.locator(side).getByRole('group', { name: 'Which Maria replied?' })).toBeVisible();
    const m = await fit(page, ask);
    expect(m.wide).toBeLessThanOrEqual(0);
    expect(m.cut).toBe(0);
    await expect(page.locator('[data-gp-nudge]')).toHaveCount(0);
    await ask.locator('[data-which-pick="g1"]').click();
    await expect(ask).toHaveCount(0);
    expect((await stored(page)).find((g) => g.id === 'g1').rsvp).toBe('Yes');
  });
}
