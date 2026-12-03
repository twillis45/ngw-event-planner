// ─── A REFUSED WRITE IS NEVER A STORM (production, 12/3/2026) ───────────────
// Supabase logged 3,475 row-level-security refusals on events (42501) in a
// burst of about 7 a second. A plan whose id is another account's, with no
// account on record on this device, was upserted at sign-in and from the
// queue, refused, queued again under the account signed in now, and retried.
// Now one refusal and it is held: never sent to this account again.
// Made-up accounts; every write is answered by the mock, nothing is sent.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
const BASE = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
const PROJECT = 'https://synctest.supabase.co';
const MAIN = { id: '99999999-8888-7777-6666-555555555555', email: 'main@example.invalid', studio: '11111111-2222-3333-4444-555555555555' };
const OTHER = '22222222-3333-4444-5555-666666666666';
const FOREIGN = 'cust-demo-santafe';
const T1 = '2026-12-03T10:00:00.000Z';
const sess = { access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: MAIN.id, email: MAIN.email, aud: 'authenticated', role: 'authenticated' } };
const plan = (extra = {}) => ({ id: FOREIGN, name: 'Mom’s 80th Birthday', type: 'Birthday', date: '2027-03-06', createdAt: '2026-11-07T10:00:00.000Z',
  guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', startTime: '15:00', startTimeSource: 'host', budget: [], vendors: [], guests: [], ...extra });

const SCEN = {
  'uploaded at sign-in': { custom: plan() },
  'queued by an older version': { custom: plan(), queue: [{ type: 'upsert', id: FOREIGN, data: plan(), base: null, ts: 1 }] },
  'queued by an older version, tagged to this account': { custom: plan(), queue: [{ type: 'upsert', id: FOREIGN, data: plan(), base: null, account: MAIN.studio, ts: 1 }] },
};
for (const [name, s] of Object.entries(SCEN)) {
  test(`another account's plan is refused once, then held · ${name}`, async ({ page }) => {
    const writes = [];
    await page.route(`${PROJECT}/**`, async (route) => {
      const req = route.request(); const url = req.url();
      const json = (b, st = 200) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
      if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: MAIN.studio, role: 'owner' }]);
      if (url.includes('/auth/v1/')) return json({});
      if (url.includes('/rest/v1/events')) {
        if (req.method() === 'GET') { if (/select=updated_at/.test(url)) return json(null); return json([]); }
        writes.push({ t: Date.now(), m: req.method(), url: url.slice(0, 160) });
        if (req.method() === 'PATCH') return json([]);
        return json({ code: '42501', message: 'new row violates row-level security policy (USING expression) for table "events"' }, 403);
      }
      return json([]);
    });
    await page.addInitScript(([sess, s, id, t1]) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      localStorage.setItem('sb-synctest-auth-token', JSON.stringify(sess));
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([s.custom]));
      if (s.stamps) { localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: t1 })); localStorage.setItem('ngw-cache-stamps', JSON.stringify({ [id]: t1 })); }
      if (s.queue) localStorage.setItem('ngw-cache-pending', JSON.stringify(s.queue));
      localStorage.setItem('ngw-hostv2-last-event', id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, [sess, s, FOREIGN, T1]);
    await page.goto(BASE + '?elegant=1');
    await page.waitForTimeout(12000);
    // A reload is a new session: still nothing more is sent for it here.
    await page.reload();
    await page.waitForTimeout(6000);
    expect(writes.length, 'requests for the refused plan').toBeLessThanOrEqual(1);
    const q = await page.evaluate((id) => (JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]') || []).filter((o) => o && o.id === id), FOREIGN);
    expect(q.length, 'the edit is kept, waiting').toBeGreaterThan(0);
    expect(q.every((o) => o.account !== MAIN.studio), 'never tagged to the account that refused it').toBe(true);
  });
}
