// ─── EVERY BAR IS THE ACCENT (owner 12/15/2026): the progress strip's current segment paints --neu-c-bar = the accent; the rail's selected cue is the one selected ring ───
// Measured as computed colors, light and dark, at 1440x900 (rail + strip) and 390x844 (strip). The pseudo-element is read with getComputedStyle(el, '::before').
// THE RAIL HALF CHANGED PREMISE (owner 12/19/2026 "Glow B on big controls", 12/24/2026 "Go with A for the glow"; commit 0fe03fc05): the rail's tiles and rows are BIG controls and
// no longer draw a 3px bar, they draw the ring, box-shadow var(--neu-sel-glow) on the ::before (neuTokens.selGlow). So the rail is held to its own property: it wears
// that one recipe (selectedRingOf), and in dark the ring paints the bar's own color key (selGlow.color.dark = bar.color; light paints accentInk on purpose, 12/19 "more saturated for light").
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn } from './fixtures.mjs';
import { selectedRingOf } from './a11yKit.mjs';

const T = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));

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
const railRing = (page) => page.locator('.srail-place.on, .srail-g .srail-row.on').first().evaluate(selectedRingOf);
const colors = (page) => page.evaluate(() => {
  const css = (e, ps) => (e ? getComputedStyle(e, ps || null).backgroundColor : null);
  const probe = document.createElement('i'); probe.style.color = 'var(--neu-c-bar)'; document.body.appendChild(probe); const bar = getComputedStyle(probe).color; probe.remove();
  const accent = (() => { const p = document.createElement('i'); p.style.color = 'var(--neu-c-accent)'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })();
  return { bar, accent, seg: css(document.querySelector('.neu-dn-seg[data-state="now"]')) };
});
for (const theme of ['light', 'dark']) for (const [name, vp, hasRail] of [['desktop', { width: 1440, height: 900 }, true], ['phone', { width: 390, height: 844 }, false]]) {
  test(`the strip's current segment is the accent and the rail wears the one selected ring: ${theme}, ${name}`, async ({ page }) => {
    await boot(page, theme, vp);
    // this seed's plan has no part in the 'now' state (its next step is a question), so the rule is measured by putting one open segment into that state
    await page.evaluate(() => { if (!document.querySelector('.neu-dn-seg[data-state="now"]')) { const o = document.querySelector('.neu-dn-seg[data-state="open"]'); if (o) o.setAttribute('data-state', 'now'); } });
    const c = await colors(page);
    expect(c.bar, 'the bar token is the accent').toBe(c.accent);
    // the progress strip and the rail are the desktop's (NeuDeskNext.jsx, the rail shell); the phone has neither, so there the token alone is measured
    if (hasRail) { expect(c.seg, 'the strip has a current segment').toBeTruthy(); expect(c.seg).toBe(c.bar);
      const ring = await railRing(page);
      expect(ring.onPseudo, 'the rail has a selected cue and it is the one selected-ring recipe').toBe(true);
      if (theme === 'dark') expect(T.selGlow.color.dark, 'in dark the ring paints the bar color key').toBe(T.bar.color); }
  });
}
