// ─── THE BUILT APP RUNS UNDER ITS CONTENT SECURITY POLICY (SEC-4, 12/2/2026) ──
// The policy ships as a <meta> in the built index.html (cspPolicy.mjs). A policy
// that is missing a host the app really calls breaks that feature silently, so
// this boots the built bundle (the host board at 390 and 1194, and a guest's
// invite) and fails on the first violation the browser reports, by event and by
// console line. Red-proofed: with the API's origin left out of connect-src, it
// fails on the API calls.
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const API = 'https://e2e-mock.invalid';
const INVITE = {
  id: 'cust-csp-invite', rsvpCode: 'csp-invite-code', name: 'CSP check supper', type: 'Dinner Party',
  date: '2027-03-06', time: '19:00', venueName: 'Home', guestEstimate: 6, guestMode: 'count',
  guests: [], vendors: [], budget: [], timeline: [],
};

const watch = async (page) => {
  const seen = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) seen.push('console: ' + m.text().slice(0, 240)); });
  await page.exposeFunction('__cspViolation', (v) => seen.push(`${v.directive} blocked ${v.blocked}`));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__cspViolation({ directive: e.effectiveDirective || e.violatedDirective, blocked: e.blockedURI || '(inline)' });
    });
  });
  return seen;
};
const seed = (page, ev, last = ev.id) => page.addInitScript(([e, id]) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, [ev, last]);
const policy = async (page) => {
  const meta = page.locator('meta[http-equiv="Content-Security-Policy"]');
  await expect(meta, 'the built index.html carries the policy').toHaveCount(1, { timeout: 2000 });
  return meta.getAttribute('content');
};

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`${w}x${h}: the host board boots and works under the policy with no violation`, async ({ page }) => {
    const seen = await watch(page);
    await page.setViewportSize({ width: w, height: h });
    await page.route(API + '/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await seed(page, INVITE);
    await page.goto('?elegant=1');
    await settled(page);
    const csp = await policy(page);
    expect(csp, 'the built index.html carries the policy').toBeTruthy();
    expect(csp).toContain(`connect-src 'self' ${API}`);
    // A section too, so more of the app runs under the policy (either shell).
    await openSectionByName(page, PART_NAME.budget);
    await page.waitForTimeout(1200);
    expect(seen, 'CSP violations').toEqual([]);
  });
}

test('a guest invite renders under the policy with no violation', async ({ page }) => {
  const seen = await watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(API + '/**', (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route(`${API}/api/public/invite/${INVITE.rsvpCode}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: INVITE } }));
  await page.goto('?rsvp=' + INVITE.rsvpCode);
  await expect(page.locator('.inv2-sheet').first()).toBeVisible({ timeout: 15_000 });
  expect(await policy(page), 'the built index.html carries the policy').toBeTruthy();
  await page.waitForTimeout(1200);
  expect(seen, 'CSP violations').toEqual([]);
});

// Cloudflare may inject its Web Analytics beacon at the edge (12/2/2026). The
// owner is turning it off, and the policy deliberately does NOT allow it. This
// pins what happens meanwhile: the beacon is refused and reported as a CSP
// violation, and the app still boots with no page error. Red-proofed: with
// static.cloudflareinsights.com allowed in script-src, the beacon runs and the
// "was refused" assertion fails.
test('a Cloudflare beacon injected at the edge is refused without breaking the app', async ({ page }) => {
  const seen = await watch(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(API + '/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  // What the edge does: a deferred script before </body>.
  await page.route((url) => url.pathname.endsWith('/') || url.pathname.endsWith('/index.html'), async (r) => {
    if (r.request().resourceType() !== 'document') return r.continue();
    const res = await r.fetch();
    const body = (await res.text()).replace('</body>',
      `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"e2e"}'></script></body>`);
    return r.fulfill({ response: res, body });
  });
  // If the policy ever let it load, it would run this and mark the page.
  await page.route('https://static.cloudflareinsights.com/**', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: 'window.__beaconRan = true;' }));
  await seed(page, INVITE);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, PART_NAME.budget);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__beaconRan === true), 'the beacon ran').toBe(false);
  expect(seen.some((s) => /script-src/.test(s) && /cloudflareinsights/.test(s)), 'the beacon was refused: ' + seen.join(' | ')).toBe(true);
  expect(seen.filter((s) => !/cloudflareinsights/.test(s)), 'no other violation').toEqual([]);
  expect(errors, 'page errors').toEqual([]);
});
