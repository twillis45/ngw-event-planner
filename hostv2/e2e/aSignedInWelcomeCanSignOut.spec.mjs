// ─── A SIGNED-IN WELCOME CAN SIGN OUT (real-delivery run 12/1/2026, bug 4) ───
//
// A signed-in account with no plans opens on the welcome screen. The welcome
// has no appbar and no dock by design, so it had no account control at all:
// the host could not sign out, or reach her account, without first making a
// plan or opening the sample. Signed in, the welcome now says who she is and
// offers "Account settings" (the You & settings sheet, the same one the
// header's account icon opens) and "Sign out" (the settings sheet's own
// sign-out, one path). Signed out, the welcome is unchanged.
//
// On the rsvpsync bundle (5277), built with a fake Supabase project and an
// API base. Every request to either is answered below; nothing leaves the
// machine. Stored state, request URLs and toast text, plus visibility at a
// phone and a desktop width.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';

const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
const PROJECT = 'https://rsvpsync.supabase.co';
const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const EMAIL = 'welcome.host@example.com';
const USER = { id: '99999999-8888-7777-6666-555555555555', email: EMAIL, aud: 'authenticated', role: 'authenticated' };
const session = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: USER,
});
const TOKEN_KEY = 'sb-rsvpsync-auth-token';
const PLAN = { id: 'aaaaaaaa-1111-2222-3333-444444444444', name: 'My Graduation', type: 'Graduation', recordKind: 'host_event', date: '2027-05-30', venueCity: 'Annapolis', state: 'MD', guestMode: 'count', guestCount: 24, totalBudget: 1800, budget: [], vendors: [], guests: [] };

// `plans` is what the account answers with, and may be a promise: a slow account.
const install = async (page, { signedIn, plans = [] }) => {
  const calls = { logout: 0 };
  await page.route(`${PROJECT}/**`, async (route) => {
    const url = route.request().url();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events')) return json((await plans).map((p) => ({ id: p.id, studio_id: STUDIO, data: p, updated_at: '2026-12-20T00:00:00Z' })));
    if (url.includes('/auth/v1/logout')) { calls.logout += 1; return route.fulfill({ status: 204, body: '' }); }
    if (url.includes('/auth/v1/user')) return json(USER);
    if (url.includes('/auth/v1/')) return json({});
    return json([]);
  });
  await page.route(`${API}/**`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.addInitScript(([sess, key]) => {
    window.__toasts = [];
    new MutationObserver(() => {
      document.querySelectorAll('[role=status]').forEach((n) => {
        const x = (n.innerText || '').trim();
        if (x && window.__toasts[window.__toasts.length - 1] !== x) window.__toasts.push(x);
      });
    }).observe(document, { subtree: true, childList: true, characterData: true });
    if (sessionStorage.getItem('__booted')) return;
    sessionStorage.setItem('__booted', '1');
    if (sess) localStorage.setItem(key, JSON.stringify(sess));
    // No plans on this device and never welcomed: the welcome is what opens.
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
  }, [signedIn ? session() : null, TOKEN_KEY]);
  return calls;
};

const boot = async (page) => {
  await page.goto(BASE + '?elegant=1');
  await page.waitForFunction(() => {
    const s = document.querySelector('.splash');
    if (s && parseFloat(getComputedStyle(s).opacity) > 0.01) return false;
    return !!document.querySelector('.content.welcome h1');
  }, null, { timeout: 20000 });
  // The welcome's lines settle in; let them land before reading visibility.
  await page.waitForTimeout(900);
};

const welcomeAccount = (page) => page.locator('.content.welcome [data-welcome-account]');

for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test.describe(`at ${vp.width}`, () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize(vp); });

    test('signed in with no plans, the welcome says who she is and offers sign out and settings', async ({ page }) => {
      await install(page, { signedIn: true });
      await boot(page);
      const row = welcomeAccount(page);
      await expect(row).toBeVisible();
      await expect(row).toContainText(EMAIL);
      await expect(row.getByRole('button', { name: 'Sign out' })).toBeVisible();
      await expect(row.getByRole('button', { name: 'Account settings' })).toBeVisible();
      // Nothing tappable is clipped on a phone, and each is a real target.
      for (const name of ['Sign out', 'Account settings']) {
        const box = await row.getByRole('button', { name }).boundingBox();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    });

    test('"Sign out" on the welcome signs her out through the one sign-out', async ({ page }) => {
      const calls = await install(page, { signedIn: true });
      await boot(page);
      await welcomeAccount(page).getByRole('button', { name: 'Sign out' }).click();
      await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), TOKEN_KEY)).toBeNull();
      // The settings sheet's own sign-out: the same words after it.
      await expect.poll(() => page.evaluate(() => window.__toasts.join('\n')))
        .toContain('Signed out. Changes you make here are kept and saved to your account when you sign in.');
      expect(calls.logout).toBeGreaterThanOrEqual(1);
      // Signed out, the welcome is the plain welcome again.
      await expect(page.locator('.content.welcome h1')).toBeVisible();
      await expect(welcomeAccount(page)).toHaveCount(0);
    });

    test('"Account settings" opens You & settings at her account, and closing it returns to the welcome', async ({ page }) => {
      await install(page, { signedIn: true });
      await boot(page);
      await welcomeAccount(page).getByRole('button', { name: 'Account settings' }).click();
      await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
      const acct = page.locator('#your-account');
      await expect(acct).toBeInViewport({ timeout: 4000 });
      await expect(page.getByText(`Signed in as ${EMAIL}`, { exact: false })).toBeVisible();
      await expect(page.locator('.sheet').getByRole('button', { name: 'Sign out' })).toBeVisible();
      // Closing it puts her back where she was, not inside a sample event.
      await page.keyboard.press('Escape');
      await expect(page.locator('.content.welcome h1')).toBeVisible({ timeout: 8000 });
      await expect(welcomeAccount(page)).toBeVisible();
    });

    test('her plans arriving late leave Account settings open, and closing it lands on her plan', async ({ page }) => {
      let answer;
      await install(page, { signedIn: true, plans: new Promise((r) => { answer = r; }) });
      await boot(page);
      await welcomeAccount(page).getByRole('button', { name: 'Account settings' }).click();
      await expect(page.locator('#sheet-title')).toHaveText('You & settings', { timeout: 8000 });
      answer([PLAN]);
      // The shell has landed on her plan underneath the sheet.
      await expect(page.getByText(PLAN.name).first()).toBeAttached();
      await expect(page.locator('#sheet-title')).toHaveText('You & settings');
      await page.keyboard.press('Escape');
      await expect(page.locator('#sheet-title')).toHaveCount(0);
      await expect(page.locator('.content.welcome')).toHaveCount(0);
      await expect(page.getByText(PLAN.name).first()).toBeVisible();
    });
  });
}

test('signed out, the welcome has no account row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await install(page, { signedIn: false });
  await boot(page);
  await expect(page.getByRole('button', { name: 'Start my event' })).toBeVisible();
  await expect(welcomeAccount(page)).toHaveCount(0);
});
