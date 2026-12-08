// ─── CONTACT COMES WITH THE NAME (owner, 12/5/2026: "For guest workflow
// inputting contact info should come with or around inputting the names";
// renders approved, items 1–4) ───────────────────────────────────────────────
// Measured on main before this change: the add box had no contact field; an
// email or phone typed with a name was saved INTO the name; a pasted couple
// with a phone stayed one guest; the guest's Phone field sat 562px under its
// Name at 390; and the send sheet's "Can't reach yet" guests could only be
// fixed by leaving it. Now:
//   1. the add box has "Email or phone (optional)" under the name, and the
//      bottom button says who it adds;
//   2. a name alone still adds;
//   3. contact that doesn't look right is kept as typed, with a plain line;
//   4. a pasted list shows what will be added before anything saves;
//   5. a row with no way to reach the guest says "Add email or phone", and the
//      guest opens with the cursor in Phone, right under the name;
//   6. the send sheet takes an email or phone for a guest it can't reach;
//   7. the frozen ?guests=old sheet reads the same lines (lib/guestEdits).
// Every request that is not a GET is aborted: nothing is saved to a server and
// nothing is sent. Made-up people: @example.com and 555-01XX.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'contact-with-name', name: 'Supper at ours', type: 'Dinner Party', date: '2099-12-31', startTime: '19:00',
  venue: 'The Willow Room', guestEstimate: 12, guestCountSource: 'host', guestMode: 'list', guestModeSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20', vendors: [], budget: [], timeline: [], guests: [],
};
const PASTE = ['Sam Ortiz, (240) 555-0142', 'Pat Kim\tpat.kim@example.com', 'Riley and Jo Park, 240-555-0177', 'Alex Moss, 240-555-01'];
const PASTE_SPACE = ['Ana Diaz ana@example.com', 'Ben Lee 555-0142'];

const boot = async (page, [w, h], ev = EV, { theme = 'dark', query = '' } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1' + (theme === 'light' ? '&theme=light' : '') + query);
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests || []);
const kitOf = (page) => page.locator('[data-guests-kit="guests"]');
const addButton = (kit) => kit.locator('button.primary').filter({ hasText: /^Add / }).first();

for (const vp of [[390, 844], [1194, 834]]) {
  const at = vp[0];

  for (const theme of ['dark', 'light']) {
    test(`1. the add box takes an email or phone with the name · ${at} ${theme}`, async ({ page }) => {
      await boot(page, vp, EV, { theme });
      const kit = kitOf(page);
      const name = kit.locator('#addname');
      const contact = kit.locator('#addcontact');
      await expect(contact).toBeVisible();
      await expect(contact).toHaveAttribute('aria-label', 'Email or phone (optional)');
      // Around the name: directly under it, in the same box.
      const a = await name.boundingBox(); const b = await contact.boundingBox();
      expect(b.y - (a.y + a.height)).toBeGreaterThanOrEqual(0);
      expect(b.y - (a.y + a.height)).toBeLessThanOrEqual(24);
      await name.fill('Jamie Lee');
      await contact.fill('jamie.lee@example.com');
      await expect(addButton(kit)).toHaveText('Add Jamie Lee');
      await addButton(kit).click();
      await expect.poll(() => saved(page)).toEqual([expect.objectContaining({ name: 'Jamie Lee', email: 'jamie.lee@example.com' })]);
    });
  }

  test(`2. a name alone still adds · ${at}`, async ({ page }) => {
    await boot(page, vp);
    const kit = kitOf(page);
    await kit.locator('#addname').fill('Jamie Lee');
    await expect(kit.locator('#addcontact')).toBeVisible();
    await addButton(kit).click();
    await expect.poll(async () => (await saved(page)).map((g) => [g.name, g.email || '', g.phone || ''])).toEqual([['Jamie Lee', '', '']]);
    await expect(page.locator('[data-contact-problem]')).toHaveCount(0);
  });

  test(`3. contact that doesn't look right is kept, with a plain line · ${at}`, async ({ page }) => {
    await boot(page, vp);
    const kit = kitOf(page);
    await kit.locator('#addname').fill('Jamie Lee');
    await kit.locator('#addcontact').fill('jamie.lee@example');
    await kit.locator('#addcontact').blur();
    await expect(kit.locator('[data-contact-problem]')).toHaveText('That email needs an ending, like .com.');
    await addButton(kit).click();
    await expect.poll(() => saved(page)).toEqual([expect.objectContaining({ name: 'Jamie Lee', email: 'jamie.lee@example' })]);
  });

  test(`4. a pasted list shows what will be added, then adds clean names · ${at}`, async ({ page }) => {
    await boot(page, vp, { ...EV, guests: [{ id: 'g0', name: 'Dana Wu', rsvp: '', email: 'dana.wu@example.com' }] });
    const kit = kitOf(page);
    await kit.getByRole('button', { name: 'Add names' }).first().click();
    const sheet = page.locator('.gk-sheet').last();
    await sheet.locator('#addname').fill(PASTE.join('\n'));
    const preview = sheet.locator('[data-paste-preview] .row');
    await expect(preview).toHaveCount(5);
    await expect(preview.nth(0)).toContainText('Sam Ortiz');
    await expect(preview.nth(0)).toContainText('(240) 555-0142');
    await expect(preview.nth(3)).toContainText('Jo Park');
    await expect(preview.nth(3)).toContainText('no email or phone yet');
    await expect(preview.nth(4)).toContainText('that number looks short');
    // A list hides the one-guest contact field: the lines carry it.
    await expect(sheet.locator('#addcontact')).toHaveCount(0);
    expect((await saved(page)).length).toBe(1); // nothing saved yet
    await sheet.getByRole('button', { name: 'Add 5 guests' }).click();
    await expect.poll(async () => (await saved(page)).length).toBe(6);
    const gs = await saved(page);
    expect(gs.slice(1).map((g) => [g.name, g.email || '', g.phone || ''])).toEqual([
      ['Sam Ortiz', '', '(240) 555-0142'],
      ['Pat Kim', 'pat.kim@example.com', ''],
      ['Riley Park', '', '(240) 555-0177'],
      ['Jo Park', '', ''],
      ['Alex Moss', '', '240-555-01'],
    ]);
  });

  // Live check of v2026.12.05.15 (4 of 4): with a space and no comma, the
  // contact was saved inside the name. The owner's exact lines.
  test(`4b. a name with its email or phone after a space, no comma · ${at}`, async ({ page }) => {
    await boot(page, vp, { ...EV, guests: [{ id: 'g0', name: 'Dana Wu', rsvp: '', email: 'dana.wu@example.com' }] });
    const kit = kitOf(page);
    await kit.getByRole('button', { name: 'Add names' }).first().click();
    const sheet = page.locator('.gk-sheet').last();
    await sheet.locator('#addname').fill(PASTE_SPACE.join('\n'));
    const preview = sheet.locator('[data-paste-preview] .row');
    await expect(preview).toHaveCount(2);
    await expect(preview.nth(0).locator('.nm')).toHaveText(/^Ana Diaz\s*ana@example\.com$/);
    await expect(preview.nth(1)).toContainText('555-0142: that number looks short');
    await expect(sheet.locator('[data-paste-preview]')).not.toContainText('no email or phone yet');
    await sheet.getByRole('button', { name: 'Add 2 guests' }).click();
    await expect.poll(async () => (await saved(page)).slice(1).map((g) => [g.name, g.email || '', g.phone || ''])).toEqual([
      ['Ana Diaz', 'ana@example.com', ''],
      ['Ben Lee', '', '555-0142'],
    ]);
  });

  test(`5. a row with no way to reach them says so, and opens on Phone under the name · ${at}`, async ({ page }) => {
    await boot(page, vp, { ...EV, guests: [{ id: 'g1', name: 'Jo Park', rsvp: '' }, { id: 'g2', name: 'Pat Kim', rsvp: '', email: 'pat.kim@example.com' }] });
    const kit = kitOf(page);
    const group = kit.locator('[data-group="pending"]');
    if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
    const jo = kit.locator('[data-guest="g1"]');
    await expect(jo.locator('[data-reach]')).toHaveText('Add email or phone');
    await expect(kit.locator('[data-guest="g2"] [data-reach]')).toHaveCount(0);
    await jo.click();
    const phone = page.locator('input[aria-label="Phone"]:visible');
    await expect(phone).toBeFocused();
    const n = await page.locator('input[aria-label="Name"]:visible').boundingBox();
    const p = await phone.boundingBox();
    expect(p.y - n.y).toBeLessThanOrEqual(120);
  });

  test(`7. the old Guests sheet reads the same lines · ${at}`, async ({ page }) => {
    test.skip(at < 1000, 'the old sheet is driven where Guests is one click (aNameAddedTwiceIsNamed)');
    await boot(page, vp, { ...EV, guests: [{ id: 'g0', name: 'Dana Wu', rsvp: '' }] }, { query: '&guests=old' });
    await page.getByLabel(/Add guest names/i).fill('Sam Ortiz, (240) 555-0142');
    await page.getByRole('button', { name: 'Add them' }).click();
    await expect.poll(async () => (await saved(page)).slice(1).map((g) => [g.name, g.phone || ''])).toEqual([['Sam Ortiz', '(240) 555-0142']]);
  });
}

// ─── 6. THE SEND SHEET, signed in through the rsvpsync harness ──────────────
const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const dayIn = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const PLAN = {
  id: 'contact-send', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'contact-send-code-0001',
  date: dayIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dayIn(10),
  hostName: 'Dana Lane', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Jamie Lee' }, { id: 'g2', name: 'Sam Ortiz' }, { id: 'g3', name: 'Pat Kim', email: 'pat.kim@example.com' }],
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`6. the send sheet takes an email or phone for a guest it can't reach · ${vp[0]}`, async ({ page }) => {
    await page.setViewportSize({ width: vp[0], height: vp[1] });
    const posts = [];
    await page.route('**/*', (route) => {
      const req = route.request(); const url = req.url();
      if (req.method() !== 'GET') { posts.push(req.method() + ' ' + url); return route.abort(); }
      if (url.startsWith(PROJECT)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(url.includes('/rest/v1/studio_members') ? [{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }] : url.includes('/auth/v1/') ? {} : []) });
      if (url.startsWith(API)) {
        if (new URL(url).pathname.startsWith('/api/public/invite/')) return route.fulfill({ status: 200, json: { ok: true, event: { id: PLAN.id, name: PLAN.name, type: PLAN.type, date: PLAN.date, rsvpCode: PLAN.rsvpCode, goingCount: 0 } } });
        return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
      }
      return route.fallback();
    });
    await page.addInitScript(([s, e]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(s)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      localStorage.setItem('ngw-analytics-notice-seen', '1');
    }, [session(), PLAN]);
    await page.goto(BASE + '?parts=new&open=invite');
    await settled(page);
    const inv = page.locator('[data-guests-kit="invite"]');
    await inv.locator('[data-open-send]').click();
    const send = page.getByRole('dialog', { name: 'Send the invite' });
    await expect(send.locator('[data-who="none"]')).toContainText('Jamie Lee');
    const field = send.getByLabel('Email or phone for Jamie Lee');
    await expect(field).toBeVisible();
    await field.fill('jamie.lee@example.com');
    await field.press('Enter');
    await expect(send.locator('[data-who="email"]')).toContainText('Jamie Lee');
    await expect(send.locator('[data-who="none"]')).not.toContainText('Jamie Lee');
    await expect(send.locator('[data-who="none"]')).toContainText('Sam Ortiz');
    await expect.poll(async () => (await saved(page)).find((g) => g.id === 'g1').email).toBe('jamie.lee@example.com');
    // Nothing was sent: no message request even reached the network.
    expect(posts.filter((p) => /\/messages/.test(p))).toEqual([]);
  });
}
