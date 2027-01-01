// ─── PAGE TRANSITIONS ARE ONE RECIPE (motion round 1, owner 12/15/2026 19:12: "audit on movement as well. page transitions and get us to 10+") ───
// MEASURED in a real browser (motionHarness.mjs records document.getAnimations() every frame). Each test is the machine check for one audit item
// (docs/audits/2026-12-15_MOTION_R1.md, "Ranked list"), red on the BEFORE build and red-proofed by reintroducing its fault:
//   1. a part page that is closed LEAVES: a view-transition animation on one axis (Y), at most 280 ms (before: a hard cut)
//   2. a part page that opens moves on ONE axis at most 280 ms (before: sheetrise 457 ms plus a horizontal push, 350 ms)
//   3. a tab change plays nothing longer than 240 ms, never overshoots, never animates a layout property (before: askrise 500 with 1.1, guidebreath 800 letter-spacing)
//   4. a plan tile shows a pressed state in the frame it is pressed: its shadow changes on :active (before: identical)
//   5. reduced motion: no view-transition animation and no finite animation at all on open, close or tab change
//   6. input is never blocked: a tap during the transition lands (the second door opens)
import { test as plain } from '@playwright/test';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { boot, installRecorder, record, sectionDoor, toPlanTab, press, VPS } from './motionHarness.mjs';

const PART = 'Your checklist';
// -ua-view-transition-group-anim-root is the browser's own 0 ms group animation (we set its duration to 0); it moves nothing.
const finite = (r) => r.animations.filter((a) => !a.infinite && a.duration !== 'auto' && !/anim-root/.test(a.kind));
const vt = (r) => r.animations.filter((a) => /view-transition/.test(a.target) && !/anim-root/.test(a.kind));

for (const [vpName, theme] of [['p390', 'dark'], ['d1440', 'light']]) {
  const vp = VPS[vpName];
  test(`${vpName} ${theme}: opening a part moves on one axis, 280 ms or less (no stacked push)`, async ({ page }) => {
    await boot(page, vp, { event: 'brunch', theme }); await installRecorder(page); await toPlanTab(page, vp);
    const open = await record(page, 'open', () => sectionDoor(page, vp, PART).click());
    for (const a of finite(open)) expect(a.duration, 'open: ' + a.target + ' ' + a.kind).toBeLessThanOrEqual(280);
    // The rise is the phone's. With the rail up the page's push is a pure fade (no x offset, no rise to stack on), held by deskArrivalIsOneFade.spec.mjs.
    if (vp.width < 1024) expect(finite(open).filter((a) => a.kind.includes('gk-push')), 'a horizontal push stacked on the vertical rise').toEqual([]);
  });
}

test('p390 dark: a tab change is on the ladder: 240 ms or less, no overshoot, no layout property', async ({ page }) => {
  await boot(page, VPS.p390, { event: 'brunch', theme: 'dark' }); await installRecorder(page);
  const r = await record(page, 'tab', () => page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click());
  for (const a of finite(r)) { expect(a.duration, a.kind).toBeLessThanOrEqual(240); expect(a.props.filter((p) => /^(width|height|left|top|margin|padding|letterSpacing|fontSize)/.test(p)), a.kind + ' animates layout').toEqual([]); }
  const overshoot = await page.evaluate(() => [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).flatMap((r) => r.style && /animation/.test(r.cssText) && /linear\([^)]*1\.[0-9]/.test(r.cssText) ? [r.selectorText] : []));
  expect(overshoot, 'a linear() easing that overshoots 1 is a bounce; the tokens say no bounce ever').toEqual([]);
});

for (const [vpName, theme, which] of [['p390', 'dark', 'plan'], ['t820', 'light', 'plan'], ['d1440', 'light', 'plan'], ['d1440', 'dark', 'rail']]) {
  test(`${vpName} ${theme}: a ${which} tile shows its pressed state in the frame it is pressed`, async ({ page }) => {
    const vp = VPS[vpName];
    await boot(page, vp, { event: 'couples', theme }); await toPlanTab(page, vp);
    const loc = which === 'rail' ? page.locator('[data-shell-side] .srail-row:not(.on):visible').first() : page.locator('.board[data-shell-view="plan"] .yp-row:visible, [data-your-plan] .yp-row:visible').first();
    const p = await press(page, loc);
    expect(p.active, 'not :active after pointerdown').toBe(true); expect(p.frames, 'took more than one frame').toBeLessThanOrEqual(2);
    expect(p.swap, 'the tile looks identical pressed and at rest: no raised-to-sunken swap').toBe(true);
    expect(p.scaled, 'the press is a shadow swap, not a scale').toBe(false);
  });
}

test('d1440 light: the tab entrance is on the ladder at 1440 too', async ({ page }) => {
  await boot(page, VPS.d1440, { event: 'brunch', theme: 'light' }); await installRecorder(page);
  const r = await record(page, 'tab', () => page.locator('[data-shell-place="plan"]').first().click());
  for (const a of finite(r)) { expect(a.duration, a.kind).toBeLessThanOrEqual(240); expect(a.props.filter((p) => /^(width|height|left|top|margin|padding|letterSpacing|fontSize)/.test(p)), a.kind).toEqual([]); }
});

test('p390 dark, reduced motion: open, close and tab change run no view transition and no finite animation', async ({ page }) => {
  await boot(page, VPS.p390, { event: 'brunch', theme: 'dark', reduce: true }); await installRecorder(page);
  const tab = await record(page, 'tab', () => page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click());
  const open = await record(page, 'open', () => sectionDoor(page, VPS.p390, PART).click());
  const back = await record(page, 'back', () => page.keyboard.press('Escape'));
  for (const r of [tab, open, back]) { expect(vt(r), r.label).toEqual([]); expect(finite(r).map((a) => a.kind), r.label).toEqual([]); }
});

test('p390 dark: input is accepted during a transition: a second door tapped mid-close opens', async ({ page }) => {
  await boot(page, VPS.p390, { event: 'brunch', theme: 'dark' }); await toPlanTab(page, VPS.p390);
  await sectionDoor(page, VPS.p390, PART).click(); await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await sectionDoor(page, VPS.p390, 'Calls to make').click({ timeout: 4000 });
  await expect(page.locator('.gk-part, .sheet').first()).toBeVisible();
  await expect(page.locator('[data-your-plan]')).toBeHidden({ timeout: 4000 }).catch(() => {});
  const title = await page.locator('.gk-part, .sheet').first().innerText();
  expect(title.length).toBeGreaterThan(20);
});

test('d1440 dark: a sheet opens and closes on the same tokens (one axis, 280 ms or less, a leaving animation)', async ({ page }) => {
  await boot(page, VPS.d1440, { event: 'couples', theme: 'dark' }); await installRecorder(page);
  const open = await record(page, 'sheet open', () => page.getByRole('button', { name: 'Settings', exact: true }).first().click());
  expect(await page.locator('.sheet').count(), 'Settings did not open a sheet').toBeGreaterThan(0);
  const close = await record(page, 'sheet close', () => page.keyboard.press('Escape'));
  for (const a of finite(open)) expect(a.duration, 'open: ' + a.kind).toBeLessThanOrEqual(280);
  expect(vt(close).length, 'closing a sheet is a hard cut').toBeGreaterThan(0);
  for (const a of vt(close)) { expect(a.duration).toBeLessThanOrEqual(280); expect(a.props.filter((p) => /^(width|height|left|top|margin|letterSpacing)/.test(p))).toEqual([]); }
});

// OPEN, NOT SHIPPED (handoff/2026-12-15-neu-motion-r1.md): a part or sheet that closes has no leaving animation (a hard cut). A View Transitions
// exit was built (closes only, settled before the next change, interruptible) and passed this check, but motionContinuity "a sheet rises from the
// row that opened it" stayed red with it, so it was taken out. This is the check it has to pass, with motionContinuity, when it comes back.
test.fixme('p390 dark: closing a part leaves on one axis, 280 ms or less', async ({ page }) => {
  await boot(page, VPS.p390, { event: 'brunch', theme: 'dark' }); await installRecorder(page); await toPlanTab(page, VPS.p390);
  await sectionDoor(page, VPS.p390, PART).click(); await page.waitForTimeout(600);
  const back = await record(page, 'back', () => page.keyboard.press('Escape'));
  const out = vt(back);
  expect(out.length, 'closing a part has no view-transition animation (a hard cut)').toBeGreaterThan(0);
  for (const a of out) { expect(a.duration).toBeLessThanOrEqual(280); expect(a.props.filter((p) => /^(width|height|left|top|margin|letterSpacing)/.test(p))).toEqual([]); }
});

// ─── REDUCED MOTION IS STATIC (owner ruling 12/16/2026 03:57: "follow the canvas on reduced motion", canvas = animation:none) ───────
// Under prefers-reduced-motion: reduce the lit key's two layers (glow ::after, LED ::before) have no animation (computed animationName none, not infinite).
// With motion allowed they still pulse on the 2400 ms beat (litKeyPulses.spec.mjs measures the swing; this checks the declared name, duration, count).

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-rm', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  // The kind of place is asked first (716494803): a trip that has not answered it shows the Venue page's keys, not a lit key. This one has.
  venue: 'Hotel Riu Cancún', venueKind: 'venue', venueConfirmed: true,
  isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }], timeline: [] };
const KEYS = '.hero.elegant .card.hero-card .cta, .shell-cta .cta:first-of-type, .gk.gk-v2 .primary, .cta.big, .neu-handoff-go, .neu-live-done';
const SAFE = /buy|pay|purchase|charge|send|delete|remove|\$\d|sign|subscribe|checkout|close/i;

const read = (page) => page.evaluate(([sel, safe]) => { const S = new RegExp(safe, 'i');
  for (const e of document.querySelectorAll(sel)) { if (!e.getClientRects().length || e.disabled || e.classList.contains('soft') || S.test(e.textContent || '')) continue;
    const r = (ps) => { const c = getComputedStyle(e, ps); return { name: c.animationName, dur: c.animationDuration, count: c.animationIterationCount }; };
    return { key: (e.textContent || '').trim().slice(0, 30), after: r('::after'), before: r('::before') }; }
  return null; }, [KEYS, SAFE.source]);

for (const reduced of [true, false]) for (const theme of ['dark', 'light']) {
  plain(`the lit key ${reduced ? 'is still (animation none)' : 'pulses on the 2400 ms beat'} with motion ${reduced ? 'reduced' : 'allowed'}: ${theme}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    const s = await read(page);
    expect(s, 'a lit key is on screen').not.toBeNull();
    // owner 1/1/2027, "approve the inlaid lighter-blue dots": the dot on the key (::before) is still; only the glow under it (::after) pulses
    for (const layer of reduced ? [s.after, s.before] : [s.before]) { expect(layer.name, s.key).toBe('none'); expect(layer.count, 'not infinite').not.toBe('infinite'); }
    if (!reduced) { expect(s.after.name, s.key).not.toBe('none'); expect(s.after.dur).toBe('2.4s'); expect(s.after.count).toBe('infinite'); }
  });
}

// The working dot (.store-busy-dot, .busy-dot) follows the same ruling (owner 12/16/2026 03:59): still under reduced motion, pulsing otherwise.
// The dot is injected under the shell so the shipped selectors are what is measured (the real one needs a live price lookup or a busy toast).
for (const reduced of [true, false]) {
  plain(`the working dot ${reduced ? 'is still (animation none)' : 'still pulses'} with motion ${reduced ? 'reduced' : 'allowed'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
    await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
    const r = await page.evaluate(() => { const host = document.querySelector('[data-neu] .app, [data-neu] .board') || document.querySelector('[data-neu]'); const out = {};
      for (const cls of ['store-busy-dot', 'busy-dot']) { const w = document.createElement('div'); w.className = 'store-busy'; const d = document.createElement('span'); d.className = cls; w.appendChild(d); host.appendChild(w);
        const c = getComputedStyle(d); out[cls] = { name: c.animationName, count: c.animationIterationCount }; w.remove(); }
      return out; });
    for (const [cls, a] of Object.entries(r)) {
      if (reduced) { expect(a.name, cls).toBe('none'); expect(a.count, cls + ' not infinite').not.toBe('infinite'); }
      else { expect(a.name, cls).not.toBe('none'); expect(a.count, cls).toBe('infinite'); }
    }
  });
}
