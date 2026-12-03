// ─── A CONFLICT SAYS WHAT EACH CHOICE DOES (owner's iPad, 12/3/2026 2:54 AM EST;
// renders approved "Ok", about 3:20 AM EST) ─────────────────────────────────
// Signed in, You & settings → This event read "Changed somewhere else — your
// edit is on this device only" with Keep mine, Use the newer version and Retry
// now; Retry then said "Still couldn't reach your account" with the server up.
// Retry can't settle a conflict, only her choice can. Now the title says what
// happened, each choice says what it does to her plan before she taps, and
// there is no Retry while she has a choice to make. Renders v2 (owner "Ok",
// about 3:30 AM EST): a "What's different" line names the parts that differ,
// and a choice that can't be saved says why, in its own words.
// The account is mocked: the guarded write is refused and the account's copy
// differs, so the conflict is the real one. Nothing is written anywhere.
// Its own viewports, 390 and 1194, on its own 5277 bundle.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const session = () => ({ access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' } });
const EV = { id: 'conflict-plan', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'conflict-plan-code-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', vendors: [], budget: [], timeline: [{ id: 't1', task: 'Buy candles', done: false }],
  guests: [{ id: 'g1', name: 'Ryan', email: 'ryan@example.com' }], _cloudUpdatedAt: '2026-12-03T04:00:00.000000+00:00' };

const boot = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  const writes = [];
  await page.route(`${PROJECT}/**`, (route) => {
    const req = route.request();
    const url = req.url();
    if (url.includes('/rest/v1/studio_members')) return route.fulfill({ status: 200, json: [{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }] });
    // The other device moved the plan on: every guarded write is refused…
    if (url.includes('/rest/v1/events') && req.method() === 'PATCH') { writes.push('PATCH'); return route.fulfill({ status: 200, json: [] }); }
    // …and the account's copy holds a different plan.
    if (url.includes('/rest/v1/events') && req.method() === 'GET' && url.includes('id=eq.')) {
      const { _cloudUpdatedAt, ...plan } = EV;
      const row = { id: EV.id, updated_at: '2026-12-03T04:25:00.000000+00:00', data: { ...plan, date: dateIn(21), guests: [{ id: 'g1', name: 'Ryan Moore', email: 'ryan@example.com' }] } };
      return route.fulfill({ status: 200, json: /object/.test(req.headers()['accept'] || '') ? row : [row] });
    }
    if (req.method() !== 'GET') { writes.push(req.method()); return route.abort(); }
    return route.fulfill({ status: 200, json: url.includes('/auth/v1/') ? {} : [] });
  });
  await page.route(`${API}/**`, (route) => (route.request().method() === 'GET' ? route.fulfill({ status: 200, json: [] }) : route.abort()));
  await page.addInitScript(([sess, e]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    // Another plan's write waits in the queue, which used to light Retry now.
    localStorage.setItem('ngw-cache-pending', JSON.stringify([{ type: 'upsert', id: 'another-plan', event: { id: 'another-plan', name: 'x' }, base: null, ts: Date.now() }]));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [session(), EV]);
  await page.goto(BASE + '?elegant=1');
  await settled(page);
  await page.waitForTimeout(2000);
  await openSectionByName(page, 'You & settings', { settle: 700 });
  await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
  return writes;
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`a plan changed on another device: the title, what each choice does, and no Retry · ${vp[0]}`, async ({ page }) => {
    await boot(page, vp);
    const sheet = page.locator('.sheet').last();
    await expect(sheet.getByText('This plan was changed on another device', { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(sheet).not.toContainText('Changed somewhere else');
    const choice = sheet.locator('[data-conflict-choice]');
    await expect(choice).toContainText('Pick which version to keep. You can undo it right after.');
    await expect(choice).toContainText('Keep this version');
    await expect(choice).toContainText('Replaces the other device’s changes with what’s here.');
    await expect(choice).toContainText('Use the other device’s version');
    await expect(choice).toContainText('What you changed here is set aside.');
    await expect(choice.locator('[data-keep-mine]')).toHaveText('Keep this');
    await expect(choice.locator('[data-use-theirs]')).toHaveText('Use that');
    await expect(sheet.getByRole('button', { name: 'Retry now' })).toHaveCount(0);
    await expect(sheet).not.toContainText('couldn’t reach your account');
  });

  test(`what's different is named, and a choice refused again says so in its words · ${vp[0]}`, async ({ page }) => {
    const writes = await boot(page, vp);
    const sheet = page.locator('.sheet').last();
    const choice = sheet.locator('[data-conflict-choice]');
    await expect(choice.locator('[data-conflict-diff]')).toHaveText(/^What’s different: .+\.$/, { timeout: 15_000 });
    const before = writes.length;
    // The account copy keeps differing (the other device): Keep this is refused again.
    await choice.locator('[data-keep-mine]').click();
    await expect(sheet.locator('[data-conflict-err]')).toHaveText('It changed again on the other device, so nothing was replaced. Choose again.', { timeout: 15_000 });
    expect(writes.length).toBeGreaterThan(before);
    await expect(sheet).not.toContainText('Couldn’t reach your account');
  });
}

