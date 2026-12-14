// ─── A SIGNED-OUT HOST IS TOLD BEFORE THE TAP (audit P7, 12/14/2026) ─────────
// The pass belongs to the account, so the server can only answer a signed-out
// buy with a 401. The sheet used to show "Get the pass — $39" and teach that on
// the tap, in a toast. Now the button says "Sign in to get the pass", and the
// tap opens sign-in without calling checkout at all.
//
// On its own 5288 bundle (PW_PASSSIGNIN_PORT): an account is configured AND
// billing is live (.env.passsignin). Fake hosts; every request is intercepted.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_PASSSIGNIN_PORT || 5288));
const PROJECT = 'https://passsignin.supabase.co';
const API = 'https://passsignin-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: 'harness@example.invalid', aud: 'authenticated', role: 'authenticated' };
const TOKEN_KEY = 'sb-passsignin-auth-token';
const EVENT_ID = 'cust-signin-pass';
const LIVE = { stripe_configured: true, stripe_can_honour_purchases: true, pass_sales_paused: false };
const session = () => ({ access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER });
const theEvent = () => ({ id: EVENT_ID, name: 'Lake House Weekend', type: 'Birthday Party', date: dateIn(60),
  guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  isDestination: true, passRequired: true, passReasons: ['destination'] });

const boot = async (page, { signedIn }) => {
  const seen = { posts: [] };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(`${PROJECT}/**`, async (route) => {
    const url = route.request().url();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events')) return json(route.request().method() === 'GET' ? [{ id: EVENT_ID, data: theEvent(), updated_at: '2026-12-01T10:00:00.000Z' }] : [{ id: EVENT_ID, updated_at: '2026-12-01T11:00:00.000Z' }]);
    if (url.includes('/auth/v1/user')) return json(USER);
    if (url.includes('/auth/v1/')) return json({});
    return json([]);
  });
  await page.route(`${API}/**`, (route) => route.fulfill({ status: 200, json: {} }));
  await page.route(`${API}/api/capabilities`, (route) => route.fulfill({ status: 200, json: LIVE }));
  await page.route(`${API}/api/stripe/pass**`, (route) => route.fulfill({ status: 200, json: { event_id: EVENT_ID, held: false } }));
  await page.route(`${API}/api/stripe/create-pass-session`, (route) => {
    seen.posts.push(route.request().method());
    return route.fulfill({ status: 401, json: { detail: 'Authentication required' } });
  });
  await page.addInitScript(([sess, key, ev]) => {
    if (sessionStorage.getItem('__booted')) return;
    sessionStorage.setItem('__booted', '1');
    if (sess) localStorage.setItem(key, JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [signedIn ? session() : null, TOKEN_KEY, theEvent()]);
  await page.goto(BASE + '?elegant=1');
  await settled(page);
  await page.locator('.pass-status-needed').click();
  await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass');
  return seen;
};

test('signed out: the button says to sign in first, and no checkout request is made', async ({ page }) => {
  const seen = await boot(page, { signedIn: false });
  const signIn = page.getByRole('button', { name: 'Sign in to get the pass', exact: true });
  await expect(signIn).toBeVisible();
  await expect(page.getByRole('button', { name: /Get the pass/ })).toHaveCount(0);
  await signIn.click();
  await page.waitForTimeout(1500);
  expect(seen.posts, 'a checkout was requested while signed out').toEqual([]);
  // The tap lands somewhere that signs in.
  await expect(page.locator('#sheet-title')).not.toHaveText('The One-Event Pass');
});

test('(negative control) signed in: the same sheet offers the purchase, and the tap calls checkout', async ({ page }) => {
  const seen = await boot(page, { signedIn: true });
  const buy = page.getByRole('button', { name: 'Get the pass — $39', exact: true });
  await expect(buy).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in to get the pass' })).toHaveCount(0);
  await buy.click();
  await expect.poll(() => seen.posts.length, { timeout: 10_000 }).toBe(1);
});
