// ─── THE SIGN-IN WORK RUNS ONCE (live check, v2026.12.04.17, 12/5/2026) ─────
// On Your invite at 390, signed in, the co-host claim was posted 168 to 179
// times in 30 seconds, and the account pull with it. The guest-page preview is
// a frame of this same app; its account client booting announces "signed in"
// to every page of the site (Supabase's cross-tab broadcast), and the shell
// answered every such announcement with its whole sign-in run: claim, profile,
// pull. The pull re-stamped the plan, the new stamp re-keyed the frame, the
// frame booted and announced again. Now the run is once per account per page
// load: an announcement for the account already signed in here does nothing.
// The mock account re-stamps the plan on every read (a plan another device
// keeps editing), the case that turned the echo into a storm. Made-up account
// at @example.com; every request is answered here, nothing is sent anywhere.
// Its own viewports, 390 and 1194, on its own 5277 bundle.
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
const EV = () => ({
  id: 'sign-in-once', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'sign-in-once-code-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 1, guestCountSource: 'host', hostName: 'Dana Lane', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }],
});

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`Your invite, signed in: one claim and one pull, however often the preview frame boots · ${w}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    const ev = EV();
    const n = { claim: 0, pull: 0, frames: 0 };
    await page.route(`${PROJECT}/**`, async (route) => {
      const req = route.request();
      const url = req.url();
      const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
      if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
      if (url.includes('/rest/v1/events') && req.method() === 'GET') {
        n.pull++;
        // The version moves on every read, as when another device keeps saving.
        return json([{ id: ev.id, data: ev, updated_at: new Date(Date.now() - 60000).toISOString() }]);
      }
      return json(url.includes('/auth/v1/') ? {} : []);
    });
    await page.route(`${API}/**`, (route) => {
      if (new URL(route.request().url()).pathname === '/api/cohosts/claim') n.claim++;
      return route.fulfill({ status: 200, contentType: 'application/json', body: route.request().method() === 'POST' ? '{}' : '[]' });
    });
    page.on('framenavigated', (f) => { if (f !== page.mainFrame()) n.frames++; });
    await page.addInitScript(([sess, e]) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [session(), ev]);
    await page.goto(BASE + '?parts=new&open=invite');
    await settled(page);
    await expect(page.locator('[data-guests-kit="invite"]')).toBeVisible();
    await expect(page.locator('iframe[data-invite-preview]').first()).toBeAttached();
    await page.waitForTimeout(20_000);
    // The preview frame still shows the guest's page (it is not switched off).
    await expect(page.frameLocator('iframe[data-invite-preview]').first().locator('body')).toContainText('Supper at ours');
    // Once per sign-in; the claim's one follow-up pull may add a second.
    expect(n.claim, 'co-host claims posted').toBeLessThanOrEqual(2);
    // Each pull is two reads (her plans, and plans she co-hosts).
    expect(n.pull, 'account reads').toBeLessThanOrEqual(4);
    expect(n.frames, 'preview frame loads').toBeLessThanOrEqual(3);
  });
}
