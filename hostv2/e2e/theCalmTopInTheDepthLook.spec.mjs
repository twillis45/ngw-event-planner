// ─── THE CALM TOP OF NEXT STEP, IN THE DEPTH LOOK (?neu=1; owner 12/13/2026: "Quiet until Dec 19." still wore the old look) ───
// No canvas board draws this screen, so it is built to its neighbors' tokens (NeuWrapped, the calm entry): one loud line (the date the
// quiet ends), the status line, one carved plate for where the plan stands, ONE lit key. Copy rules kept: the honest expiry headline, no
// "All quiet" twice, statusNode the sole author of its line. Every number is the app's own. Made-up plan only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-artifacts/calm-after/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ name: '390x844', width: 390, height: 844 }, { name: '820x1180', width: 820, height: 1180 }, { name: '1440x900', width: 1440, height: 900 }];
const guest = (n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-calm-top', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(35), startTime: '14:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', totalBudget: 1200, budget: [],
  // every cookout question answered and nothing to seat, so the board has nothing due and goes calm
  dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  guests: [1, 2, 3, 4, 5, 6, 7, 8].map(guest), vendors: [], timeline: [] };

const boot = async (page, vp, neu = true) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&noanalytics=1' + (neu ? '&neu=1' : '')); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(500); }
  const tab = page.locator('[data-shell-tab="next"]');
  const side = page.getByRole('button', { name: 'Next step', exact: true });
  if (await tab.count()) await tab.first().click(); else if (await side.count()) await side.first().click();
  await page.waitForTimeout(500);
};

// the ratio of a text's ink to the first opaque background behind it
const contrast = (page, sel) => page.locator(sel).first().evaluate((el) => {
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  let bg = null; for (let n = el; n && !bg; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.95)) bg = c; }
  const fg = rgb(getComputedStyle(el).color); const a = lum(fg), b = lum(bg || [30, 32, 36]);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
});

for (const vp of VIEWPORTS) {
  test('the calm top of Next step, in the depth look, at ' + vp.name, async ({ page }) => {
    await boot(page, vp);
    const c = page.locator('[data-neu-cm]');
    await expect(c, 'the depth look draws the calm top').toBeVisible({ timeout: 15_000 });
    // copy: the honest expiry headline, the status line once, no "All quiet" twice
    await expect(c.locator('.neu-cm-head')).toHaveText(/^(Quiet until [A-Z][a-z]{2} \d{1,2}\.|Nothing more until the day\.|Nothing needs you today\.)$/);
    expect(await c.locator('.verdict').count(), 'statusNode is the sole author of the status line').toBe(1);
    expect(((await c.innerText()).match(/All quiet/g) || []).length, '"All quiet" said once at most').toBeLessThanOrEqual(1);
    await expect(c.locator('.cp-head, .cp-look, .cp-prog, .cp-parts'), 'the old classes are gone from the depth look').toHaveCount(0);
    // structure: the app's own count line, one bead per part. Where the progress already sits on top (the phone's ribbon) the count is said
    // there, once; on a laptop it is this plate's.
    const hasLine = (await c.locator('.neu-cm-line').count()) > 0;
    expect(hasLine, 'the plate carries the count where no ribbon does').toBe(vp.width >= 1024);
    if (hasLine) {
      const line = (await c.locator('.neu-cm-line').innerText()).trim();
      const m = /^(\d+) of (\d+)\b/.exec(line); expect(m, 'the count line: ' + line).not.toBeNull();
      expect(await c.locator('.neu-cm-dot').count(), 'a bead per part').toBe(Number(m[2]));
      expect(await c.locator('.neu-cm-dot.is-done').count(), 'filled beads are the handled count').toBe(Number(m[1]));
    }
    // when the count moves, in the app's own words; a tall tablet's ribbon says it in its foot, so it is not said twice there
    if (vp.width !== 820) await expect(c.locator('.neu-cm-fine')).toHaveText(/^[A-Z][a-z]{2} \d{1,2} is when .+\.$/);
    await expect(c.locator('.neu-af-cta')).toHaveCount(1);
    await expect(c.locator('.neu-af-cta')).toHaveText(/^See what’s below\s+▸$/);
    // measured tokens
    expect(await c.locator('.neu-cm-head').evaluate((el) => getComputedStyle(el).fontSize)).toBe(TOK.type.heroTitle + 'px');
    expect(await c.locator('.neu-af-cta').evaluate((el) => getComputedStyle(el).height)).toBe(TOK.size.cta + 'px');
    if (hasLine) {
      expect(await c.locator('.neu-cm-plate').evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe(TOK.radius.keyBig + 'px');
      expect(await c.locator('.neu-cm-plate').evaluate((el) => getComputedStyle(el).boxShadow), 'the plate is carved').not.toBe('none');
    }
    // one dominant element: the headline is the largest type in the block
    const sizes = await c.evaluate((root) => [...root.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim()).map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(Math.max(...sizes), 'the headline is the largest type').toBe(TOK.type.heroTitle);
    // no overflow; every control at least 44px; every text tier clears AA small text
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const small = await c.evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return { who: (el.textContent || '').trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44));
    expect(small, 'controls under 44px').toEqual([]);
    for (const sel of ['.neu-cm-head', '.verdict', '.neu-cm-line', '.neu-cm-names', '.neu-cm-fine']) {
      if (await c.locator(sel).count()) expect(await contrast(page, '[data-neu-cm] ' + sel), sel + ' contrast').toBeGreaterThanOrEqual(4.5);
    }
    expect.soft(await neuAudit(page, '[data-neu-cm]'), 'neumorphism standards on the calm top').toEqual([]);
    await page.screenshot({ path: SHOTS + 'calm-neu1-' + vp.name + '.png' });
  });
}

test('the lit key goes below the fold, to Your plan on the shell', async ({ page }) => {
  await boot(page, VIEWPORTS[0]);
  await page.locator('[data-neu-cm-look]').click();
  await page.waitForTimeout(600);
  await expect(page.locator('[data-shell-tab="plan"]'), 'Your plan is the place now').toHaveClass(/\bon\b/);
});

test('with the flag off the old calm top is unchanged', async ({ page }) => {
  await boot(page, VIEWPORTS[0], false);
  await expect(page.locator('.cp-head')).toHaveText(/^(Quiet until|Nothing more until|Nothing needs you)/);
  await expect(page.locator('.cp-look')).toHaveText(/See what’s below/);
  await expect(page.locator('[data-neu-cm]')).toHaveCount(0);
});
