// ─── SMALL TEXT CLEARS 4.5:1 (?neu=1; reviewer 12/12/2026, fix 2, defect 5) ───────────────────────────────────────────────────────────
// Measured the way the reviewer did: every text element's own ink against the pixels under its box, with the text hidden, the 5th
// percentile of the ratios (so a gradient or a glow under one corner counts). Dark and light. The named elements must clear 4.5:1;
// anything else under 4.5 on the same screens is printed (it is not asserted here: other branches own those screens).
// Named: After's "12 planned · 12 said yes" and "Your record, not a bank"; the desktop Next step's "does it" and "later" hints; The Day's
// "Knock them out or let them go", "steps past their window" and "marks it done" (phone and desktop) and its desktop rows in light.
import { test, expect, settled, dateIn, goToStage } from './fixtures.mjs';
import { bootDay, LIVE } from './theDayParityFixture.mjs';
import { boot, PNG, ratio, SHOTS2 } from './a11yKit.mjs';

const scan = async (page) => {
  const els = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const r = el.getBoundingClientRect(); if (r.width < 3 || r.height < 3 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      // not under a glass dock, a toast or another layer: the element itself (or something inside it) is what is hit at its centre
      const hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
      if (!hit || !(hit === el || el.contains(hit))) continue;
      let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
      const m = (cs.color.match(/[\d.]+/g) || []).map(Number);
      const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent.trim()).join(' ').slice(0, 48);
      out.push({ i: out.length, text: own, tag: el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0], rgb: m.slice(0, 3), a: (m[3] == null ? 1 : m[3]) * op, fs: parseFloat(cs.fontSize), fw: parseInt(cs.fontWeight, 10),
        l: Math.max(0, r.left), t: Math.max(0, r.top), w: Math.min(r.width, innerWidth - Math.max(0, r.left)), h: Math.min(r.height, innerHeight - Math.max(0, r.top)) });
    }
    return out;
  });
  // a constructed stylesheet (the page's CSP refuses an inline <style>)
  await page.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('*, *::before, *::after{ color:transparent !important; -webkit-text-fill-color:transparent !important; text-shadow:none !important; caret-color:transparent !important; } .toast, .shell-line{ visibility:hidden !important; }'); window.__inkSheet = sh; document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; });
  await page.waitForTimeout(150);
  const png = PNG.sync.read(await page.screenshot());
  await page.evaluate(() => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter((x) => x !== window.__inkSheet); });
  const dpr = png.width / (await page.evaluate(() => innerWidth));
  const res = [];
  for (const e of els) {
    const ratios = [];
    const x0 = Math.floor(e.l * dpr), x1 = Math.min(png.width, Math.ceil((e.l + e.w) * dpr)), y0 = Math.floor(e.t * dpr), y1 = Math.min(png.height, Math.ceil((e.t + e.h) * dpr));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = (y * png.width + x) * 4, bg = [png.data[k], png.data[k + 1], png.data[k + 2]];
      ratios.push(ratio(e.rgb.map((c, j) => c * e.a + bg[j] * (1 - e.a)), bg));
    }
    if (!ratios.length) continue;
    ratios.sort((p, q) => p - q);
    res.push({ ...e, p5: ratios[Math.floor(ratios.length * 0.05)] });
  }
  return res;
};
const NEED = (e) => (e.fs >= 24 || (e.fs >= 18.66 && e.fw >= 700) ? 3 : 4.5);
const report = (name, res, named) => {
  const low = res.filter((e) => e.p5 < NEED(e) && e.text);
  console.log('INK ' + name + ': ' + res.length + ' text boxes; under 4.5: ' + (low.map((e) => '"' + e.text + '" ' + e.p5.toFixed(2) + ' ' + e.fs + 'px ' + e.tag).join(' | ') || 'none'));
  const hits = named.map((re) => res.filter((e) => re.test(e.text)));
  console.log('INK named ' + name + ': ' + hits.flat().map((e) => '"' + e.text.slice(0, 24) + '" ' + e.p5.toFixed(2) + ' rgb(' + e.rgb.join(',') + ')a' + e.a.toFixed(2) + ' ' + e.fs + 'px').join(' | '));
  return { low, hits };
};
const need = (name, named, got) => {
  named.forEach((re, k) => {
    expect(got.hits[k].length, name + ': "' + re + '" is on the screen to measure').toBeGreaterThan(0);
    for (const e of got.hits[k]) expect(e.p5, name + ': "' + e.text + '" (' + e.tag + ', ' + e.fs + 'px) at 5th percentile').toBeGreaterThanOrEqual(NEED(e));
  });
};

// the live Day with eleven steps past their window: the day's own alert says "11 steps past their window" and "Knock them out or let them go"
const BEHIND = { ...LIVE, timeline: Array.from({ length: 11 }, (_, i) => ({ id: 't' + i, week: 'Week of Dec 1', task: 'Step ' + i, done: false, due: '2026-12-0' + (1 + (i % 9)) })) };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const ASK = { id: 'e2e-a11y2-ink', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };

for (const theme of ['dark', 'light']) {
  test('After: the count step’s and the thanks step’s fine print clear 4.5:1 at the phone, ' + theme, async ({ page }) => {
    await boot(page, { theme });
    await expect(page.locator('.neu-af-count')).toBeVisible();
    await page.waitForTimeout(800);
    const named1 = [/planned · \d+ said yes/];
    const a = report('after count ' + theme, await scan(page), named1);
    need('after count ' + theme, named1, a);
  });
  test('After: the thanks step’s "Your record, not a bank" clears 4.5:1 at the phone, ' + theme, async ({ page }) => {
    await boot(page, { theme });
    await page.getByLabel('Number who came').fill('12');
    await page.locator('[data-turnout-record]').click();
    await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.shell-line')).toBeHidden({ timeout: 12_000 });
    await page.waitForTimeout(1200);
    const named = [/Your record, not a bank/];
    // Each guest now says their state under their name (batch 2, 12/29/2026), so on a phone the line is a scroll below the first screen.
    await page.getByText(named[0]).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(300);
    need('after thanks ' + theme, named, report('after thanks ' + theme, await scan(page), named));
  });

  test('the desktop Next step’s "does it" and "later" hints clear 4.5:1, ' + theme, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(([e, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      localStorage.setItem('ngw-theme', th);
    }, [ASK, theme]);
    await page.goto('?elegant=1&neu=1&theme=' + theme); await settled(page);
    await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
    await page.waitForTimeout(1000);
    await expect(page.locator('[data-dn-hint="enter"]')).toBeVisible({ timeout: 15_000 });
    const named = [/^does it$/, /^later$/];
    need('desktop next ' + theme, named, report('desktop next ' + theme, await scan(page), named));
  });

  for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    test('The Day: its small text clears 4.5:1 at ' + vp.width + ', ' + theme, async ({ page }) => {
      await bootDay(page, vp, { theme, event: BEHIND });
      const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
      await goToStage(page, 'The Day');
      await expect(page.locator('[data-neu-dial], .neu-vd, [data-day-neu]').first()).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(1200);
      const named = [/Knock them out or let them go/, /steps? past their window/, /marks it done/];
      // the alert and the Return-key hint sit below the first screen: bring each into view, scan, and keep what it shows
      const res = [];
      for (const sel of ['[data-neu-dial]', '[data-day-alert]', '[data-neu-vp-enter]']) {
        const el = page.locator(sel).first();
        if (!(await el.count()) || !(await el.isVisible())) continue;
        await el.evaluate((n) => n.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
        res.push(...(await scan(page)));
      }
      const got = report('day ' + vp.width + ' ' + theme, res, named);
      await page.screenshot({ path: SHOTS2 + 'ink-day-' + vp.width + '-' + theme + '.png' });
      const present = named.filter((re, k) => got.hits[k].length);
      for (const re of present) for (const e of got.hits[named.indexOf(re)]) expect(e.p5, '"' + e.text + '" (' + e.tag + ', ' + e.fs + 'px)').toBeGreaterThanOrEqual(NEED(e));
      expect(present.length, 'the named Day texts are on screen: ' + present.map(String)).toBe(vp.width === 1440 ? 3 : 2);
      // the desktop rows in light are 13px text on a plate: nothing the Day draws may sit under 4.5
      if (vp.width === 1440) expect(got.low.filter((e) => !/neu-dial/.test(e.tag)).map((e) => '"' + e.text + '" ' + e.p5.toFixed(2) + ' ' + e.fs + 'px ' + e.tag), 'Day text under its floor').toEqual([]);
    });
  }
}
