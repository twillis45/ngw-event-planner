// ─── EVERY BAR IS THE ACCENT (owner 12/15/2026): the rail's selected bar and the progress strip's current segment paint one color, --neu-c-bar = the accent ───
// Measured as computed colors, light and dark, at 1440x900 (rail + strip) and 390x844 (strip). The pseudo-element bar is read with getComputedStyle(el, '::before').
import { test, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-ll', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45), createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
  venueCity: 'Cancún', venueCountry: 'MX', isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }], timeline: [] };
const boot = async (page, theme, vp) => {
  await page.setViewportSize(vp);
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
  await page.goto('./?elegant=1&neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
};
const colors = (page) => page.evaluate(() => {
  const css = (e, ps) => (e ? getComputedStyle(e, ps || null).backgroundColor : null);
  const probe = document.createElement('i'); probe.style.color = 'var(--neu-c-bar)'; document.body.appendChild(probe); const bar = getComputedStyle(probe).color; probe.remove();
  const accent = (() => { const p = document.createElement('i'); p.style.color = 'var(--neu-c-accent)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })();
  const rail = document.querySelector('.srail-place.on, .srail-g .srail-row.on');
  return { bar, accent, rail: rail ? css(rail, '::before') : null, seg: css(document.querySelector('.neu-dn-seg[data-state="now"]')) };
});
for (const theme of ['light', 'dark']) for (const [name, vp, hasRail] of [['desktop', { width: 1440, height: 900 }, true], ['phone', { width: 390, height: 844 }, false]]) {
  test(`the rail bar and the strip's current segment are the accent: ${theme}, ${name}`, async ({ page }) => {
    await boot(page, theme, vp);
    // this seed's plan has no part in the 'now' state (its next step is a question), so the rule is measured by putting one open segment into that state
    await page.evaluate(() => { if (!document.querySelector('.neu-dn-seg[data-state="now"]')) { const o = document.querySelector('.neu-dn-seg[data-state="open"]'); if (o) o.setAttribute('data-state', 'now'); } });
    const c = await colors(page);
    expect(c.bar, 'the bar token is the accent').toBe(c.accent);
    // the progress strip and the rail are the desktop's (NeuDeskNext.jsx, the rail shell); the phone has neither, so there the token alone is measured
    if (hasRail) { expect(c.seg, 'the strip has a current segment').toBeTruthy(); expect(c.seg).toBe(c.bar); expect(c.rail, 'the rail has a selected bar').toBeTruthy(); expect(c.rail).toBe(c.bar); }
  });
}
