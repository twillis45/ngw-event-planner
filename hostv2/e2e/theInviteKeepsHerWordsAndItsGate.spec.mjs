// ─── YOUR INVITE KEEPS HER WORDS, AND COPY WAITS LIKE SEND (invite audit, bugs
// 1 and 2; owner-approved design 12/4/2026) ──────────────────────────────────
// (1) After "Save these words", tapping another voice silently dropped her edit
//     (InvitePage showed the saved draft only when saved.voice === voice), and
//     the send used the voice shown: the text message lacked her edit. Now, once
//     she has edited, the message reads as "Your own words", no voice is lit, and
//     a voice asks "Replace your edits?" — "Keep my words" (lit, the default) or
//     "Replace". The send always uses what she sees.
// (2) "Copy the invite" skipped the readiness check: with no place, a time not
//     confirmed and a placeholder name, Copy still handed over a pasteable invite
//     with a live reply link. Copy and "Edit the words" now wait on the same gaps
//     list as Send: their sheets show "Before it can go out" instead.
// Signed in through the rsvpsync harness (a fake session; every request is
// answered here). The message POST is aborted: nothing can go out. Made-up
// names, @example.com addresses and 555-01XX numbers.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' },
});
const READY = {
  id: 'own-words', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'own-words-code-00001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Lane', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Casey Moore', phone: '(555) 010-0133' }],
};
// No place, an app-proposed (unconfirmed, 'derived') time, and the type's own name.
const GAPPY = { ...READY, id: 'gappy', name: 'Dinner Party', rsvpCode: 'gappy-code-000000001', startTimeSource: 'derived', venueKind: '', venueAddress: '', venueCity: '' };

const MINE = 'Supper at six. Bring a chair if you have one.';

const boot = async (page, [w, h], ev) => {
  await page.setViewportSize({ width: w, height: h });
  const posts = [];
  await page.route(`${PROJECT}/**`, (route) => {
    const url = route.request().url();
    const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/public/invite/')) {
      return route.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: ev.rsvpCode, goingCount: 0 } } });
    }
    // Never send: any message POST is recorded and aborted.
    if (req.method() === 'POST' && /\/messages$/.test(url.pathname)) { posts.push(url.pathname); return route.abort(); }
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  });
  await page.addInitScript(([sess, e]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), ev]);
  await page.goto(BASE + '?parts=new&open=invite');
  await settled(page);
  const inv = page.locator('[data-guests-kit="invite"]');
  await expect(inv).toBeVisible();
  return { inv, posts };
};
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
// MIGRATED (renders frame r2-5, 12/4/2026): the five voice buttons became a
// swipe card whose tap path is "Style: As written ⌄"; a pick here goes through
// that menu, and the lit voice is the card's lit dot. The swipe itself is
// theMessageStylesAreACard's. The rules under test are unchanged.
const pickStyle = async (page, msg, style) => {
  await msg.locator('[data-style-menu]').click();
  await page.getByRole('menu', { name: 'Style' }).getByRole('menuitemradio', { name: style }).click();
};

// MOVED (owner-approved invite renders, frame 4a, 12/4/2026): the words, their
// voices and "Edit the words" live on Message, pushed from Your invite's Message
// row; the send stays on Your invite. The rules under test are unchanged.
const toMessage = async (page, inv) => {
  await inv.locator('[data-invite-row="message"]').click();
  const msg = page.locator('[data-guests-kit="invite-message"]');
  await expect(msg).toBeVisible();
  return msg;
};
const backToInvite = async (page) => {
  await page.locator('[data-guests-kit="invite-message"] .backbtn').click();
  await expect(page.locator('[data-guests-kit="invite"]')).toBeVisible();
};
const editWords = async (page, inv) => {
  await inv.locator('[data-edit-words]').click();
  const sheet = page.getByRole('dialog', { name: 'Edit the words' });
  await sheet.locator('[data-words]').fill(MINE + '\n\nReply here: [your reply link goes here]');
  await sheet.locator('[data-save-words]').click();
  await expect(sheet).toHaveCount(0);
  await expect(inv.locator('[data-message]')).toContainText(MINE);
};

for (const vp of [[390, 844], [1194, 834]]) {
  const at = vp.join('x');

  test(`her saved words survive a voice tap: "Keep my words" keeps them, and the text sends them · ${at}`, async ({ page }) => {
    const { inv, posts } = await boot(page, vp, READY);
    const msg = await toMessage(page, inv);
    await editWords(page, msg);
    // Her words read as her own: no voice is lit.
    await expect(msg.locator('[data-own-words]')).toHaveText('Your own words');
    await expect(msg.locator('[data-style-dots] .lk-dot.on')).toHaveCount(0);

    await pickStyle(page, msg, 'Tighter');
    const ask = page.getByRole('dialog', { name: 'Replace your edits?' });
    await expect(ask).toBeVisible();
    // One lit action, and it is the safe one.
    await expect(ask.locator('.primary')).toHaveCount(1);
    await expect(ask.locator('.primary')).toHaveText('Keep my words');
    await expect(ask.getByRole('button', { name: 'Replace' })).toBeVisible();
    await ask.getByRole('button', { name: 'Keep my words' }).click();
    await expect(ask).toHaveCount(0);
    await expect(msg.locator('[data-message]')).toContainText(MINE);
    await expect(msg.locator('[data-own-words]')).toHaveText('Your own words');
    expect((await saved(page)).inviteMessageDraft.edited).toBe(true);
    await backToInvite(page);

    // The send uses what she sees: the text message carries her edit.
    await inv.locator('[data-open-send]').click();
    const send = page.getByRole('dialog', { name: 'Send the invite' });
    await send.locator('[data-send-texts]').click();
    const href = await send.locator('[data-text-one]').getAttribute('href');
    expect(decodeURIComponent(href)).toContain(MINE);
    expect(posts).toEqual([]);
  });

  test(`"Replace" trades her words for the voice, and the send follows · ${at}`, async ({ page }) => {
    const { inv } = await boot(page, vp, READY);
    const msg = await toMessage(page, inv);
    await editWords(page, msg);
    await pickStyle(page, msg, 'Tighter');
    const ask = page.getByRole('dialog', { name: 'Replace your edits?' });
    await ask.getByRole('button', { name: 'Replace' }).click();
    await expect(ask).toHaveCount(0);
    await expect(msg.locator('[data-message]')).not.toContainText(MINE);
    await expect(msg.locator('[data-style-name]')).toHaveText('Tighter · 2 of 5');
    await expect(msg.locator('[data-own-words]')).toHaveCount(0);
    await expect.poll(async () => !!((await saved(page)).inviteMessageDraft && (await saved(page)).inviteMessageDraft.edited)).toBe(false);
    const shown = await msg.locator('[data-message]').innerText();
    await backToInvite(page);
    await inv.locator('[data-open-send]').click();
    const send = page.getByRole('dialog', { name: 'Send the invite' });
    await send.locator('[data-send-texts]').click();
    const href = decodeURIComponent(await send.locator('[data-text-one]').getAttribute('href'));
    // A text carries the words plain ("·" reads "-"; lib/inviteMessageDraft textMessageBody).
    expect(href).toContain(shown.split('\n')[0].trim().replace(/ · /g, ' - '));
    expect(href).not.toContain(MINE);
  });

  test(`with the place missing, the time unconfirmed and a placeholder name, Copy shows what's missing, not the invite · ${at}`, async ({ page }) => {
    const { inv } = await boot(page, vp, GAPPY);
    await expect(inv.locator('[data-invite-check]')).toBeVisible();
    await inv.locator('[data-copy-invite] .link').click();
    const sheet = page.getByRole('dialog', { name: 'Copy the invite' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('heading', { name: 'Before it can go out' })).toBeVisible();
    await expect(sheet.locator('[data-gap="place"]')).toContainText('Missing');
    await expect(sheet.locator('[data-gap="time"]')).toContainText('Not confirmed');
    await expect(sheet.locator('[data-gap="name"]')).toContainText('Missing');
    await expect(sheet.locator('[data-copy-text]')).toHaveCount(0);
    await expect(sheet.locator('[data-copy]')).toHaveCount(0);
    await expect(sheet).not.toContainText('own-words-code');
    await expect(sheet).not.toContainText('gappy-code');
  });

  test(`with gaps, "Edit the words" shows what's missing too · ${at}`, async ({ page }) => {
    const { inv } = await boot(page, vp, GAPPY);
    const msg = await toMessage(page, inv);
    await msg.locator('[data-edit-words]').click();
    const sheet = page.getByRole('dialog', { name: 'Edit the words' });
    await expect(sheet.getByRole('heading', { name: 'Before it can go out' })).toBeVisible();
    await expect(sheet.locator('[data-words]')).toHaveCount(0);
    await expect(sheet.locator('[data-save-words]')).toHaveCount(0);
  });
}
