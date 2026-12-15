// ─── SCORE-MISC CAPTURE (independent scorer, 12/15/2026). Not a product spec: it SAVES screenshots and measurements. ──────
// Run against a built dist (npm run e2e:build) of the commit being scored:
//   SM_TAG=after SM_OUT=<abs dir> ./scripts/pwslot.sh npx playwright test e2e/scoreMiscShots.spec.mjs --project=desktop --retries=0
// Writes <SM_OUT>/<tag>-<cell>.png and <SM_OUT>/<tag>-<cell>.json. A cell that cannot be reached on an older build writes an
// .err file instead of failing, so the same script runs on the BEFORE and the AFTER build. Made-up plans only; nothing is sent.
import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { settled, openSectionByName, quietDateIn, goToStage } from './fixtures.mjs';
import { boot as flBoot, KEPT4, TRIP, withOptions, pasteDrafts, REAL } from './flightsBuildKit.mjs';
import { groupBooked, coupleBooked, bootCockpit } from './lodgingFixesSeed.mjs';
import { harvest, sameEverywhere } from './oneValueKit.mjs';

const TAG = process.env.SM_TAG || 'after';
const OUT = process.env.SM_OUT || '/tmp/score-misc';
fs.mkdirSync(OUT, { recursive: true });
const THEMES = ['dark', 'light'];
const VPS = { d1440: [1440, 900], l1180: [1180, 820], p820: [820, 1180], ph390: [390, 844] };
const save = (cell, json) => fs.writeFileSync(`${OUT}/${TAG}-${cell}.json`, JSON.stringify(json, null, 1));
const shot = (page, cell) => page.screenshot({ path: `${OUT}/${TAG}-${cell}.png` });
const guard = (cell, fn) => async ({ page }) => { try { await fn({ page }); } catch (e) { fs.writeFileSync(`${OUT}/${TAG}-${cell}.err`, String(e.message || e).slice(0, 600)); } };

// ── 1. THE SPLASH ──────────────────────────────────────────────────────────────────────────────────────────────
const SPLASH_SIZES = [[390, 844], [820, 1180], [1180, 820], [1440, 900], [1920, 1080], [2560, 1440]];
for (const th of THEMES) for (const [w, h] of SPLASH_SIZES) for (const rm of ['reduce', 'no-preference']) {
  const cell = `splash-${w}x${h}-${th}-${rm === 'reduce' ? 'rm' : 'motion'}`;
  test(cell, guard(cell, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: rm });
    await page.setViewportSize({ width: w, height: h });
    const q = `?neu=1&theme=${th}`;
    await page.goto('about:blank'); await page.goto(q);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(q + '&splashhold&splashfull');
    await page.locator('.splash').waitFor();
    await page.waitForTimeout(rm === 'reduce' ? 700 : 4600);
    const m = await page.evaluate(() => {
      const $ = (s) => document.querySelector(s); const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
      const sp = $('.splash'); const F = box(sp);
      const els = ['.sp-l1', '.sp-l2row', '.sp-caps', '.sp-line-1', '.sp-line-2'].map((s) => $(s)).filter(Boolean);
      const rects = els.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return box({ getBoundingClientRect: () => r.getBoundingClientRect() }); });
      const u = { x: Math.min(...rects.map((r) => r.x)), r: Math.max(...rects.map((r) => r.r)), y: Math.min(...rects.map((r) => r.y)), b: Math.max(...rects.map((r) => r.b)) };
      const cs = (s, p) => getComputedStyle($(s))[p];
      const anim = [...sp.querySelectorAll('*')].map((e) => getComputedStyle(e).animationName).filter((n) => n && n !== 'none');
      const bg = getComputedStyle(sp).backgroundColor; const ink = getComputedStyle($('.sp-l1')).color; const capsInk = getComputedStyle($('.sp-caps')).color; const tagInk = getComputedStyle($('.sp-line-1')).color;
      return { frame: F, union: u, dx: (u.x + u.r) / 2 - (F.x + F.w / 2), dy: (u.y + u.b) / 2 - (F.y + F.h / 2), markPx: parseFloat(cs('.sp-l1', 'fontSize')), mark2Px: parseFloat(cs('.sp-l2', 'fontSize')), capsPx: parseFloat(cs('.sp-caps', 'fontSize')), tagPx: parseFloat(cs('.sp-line', 'fontSize')),
        wordmarkLeftGap: rects[0].x - F.x, unionWidthPct: Math.round(((u.r - u.x) / F.w) * 100), inside: u.x >= F.x && u.r <= F.r && u.y >= F.y && u.b <= F.b, runningAnimations: anim.length, anim: [...new Set(anim)].slice(0, 6), bg, ink, capsInk, tagInk,
        scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight, innerWidth, innerHeight], text: sp.innerText.replace(/\s+/g, ' ') };
    });
    save(cell, m); await shot(page, cell);
    if (rm === 'reduce') { // the welcome that follows
      await page.keyboard.press('Enter'); await page.waitForTimeout(900); await shot(page, `welcome-${w}x${h}-${th}`);
    }
  }));
}

// ── 2. LODGING ─────────────────────────────────────────────────────────────────────────────────────────────────
const SANTA_FE = { id: 'e2e-lodge', name: 'Santa Fe 80th', type: 'Birthday', date: '2027-06-17', endDate: '2027-06-20', isDestination: true, venueCity: 'Santa Fe', state: 'NM', guestMode: 'count', guestCount: 10, totalBudget: 6000, budget: [], vendors: [], guests: [] };
const LODGE = { looking: () => SANTA_FE, group: () => groupBooked(), couple: () => coupleBooked() };
for (const [kind, mk] of Object.entries(LODGE)) for (const th of THEMES) for (const [vk, [w, h]] of Object.entries(VPS)) {
  const cell = `lodging-${kind}-${vk}-${th}`;
  test(cell, guard(cell, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    const ev = mk();
    await page.addInitScript(([e, t]) => {
      if (sessionStorage.getItem('lfseeded')) return; sessionStorage.setItem('lfseeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', t);
      localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
    }, [ev, th]);
    await page.goto('./?demo=lodging&theme=' + th);
    await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 }); await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const tgt = [...document.querySelectorAll('button, a[href], input, select, textarea')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; });
      const h1 = document.querySelector('.lc-h1'); const cs = h1 && getComputedStyle(h1);
      const wrap = document.querySelector('.lc-wrap').getBoundingClientRect();
      return { small: tgt.filter((x) => x.h < 44 || x.w < 44), controls: tgt.length, h1: h1 && { text: h1.textContent, px: parseFloat(cs.fontSize), w: Math.round(h1.getBoundingClientRect().width) }, wrapW: Math.round(wrap.width), vw: innerWidth, sideScroll: document.documentElement.scrollWidth - innerWidth,
        stepLabels: [...document.querySelectorAll('.lc-step, [class*=step]')].filter(vis).slice(0, 12).map((e) => ({ c: e.className.toString().slice(0, 30), t: e.textContent.trim().slice(0, 40), h: Math.round(e.getBoundingClientRect().height) })),
        text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1800) };
    });
    save(cell, m); await shot(page, cell);
  }));
}

// ── 3. FLIGHTS ─────────────────────────────────────────────────────────────────────────────────────────────────
const FL = { first: () => TRIP, compare: () => withOptions(KEPT4), drafts: () => TRIP };
for (const [kind, mk] of Object.entries(FL)) for (const th of THEMES) for (const [vk, [w, h]] of Object.entries(VPS)) {
  const cell = `flights-${kind}-${vk}-${th}`;
  test(cell, guard(cell, async ({ page }) => {
    test.setTimeout(90000);
    const fl = await flBoot(page, { w, h, trip: mk(), theme: th });
    if (kind === 'drafts') await pasteDrafts(page, fl, REAL);
    await page.waitForTimeout(500);
    const m = await page.evaluate(() => {
      const root = document.querySelector('[data-neu-flights]') || document.body;
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const tgt = [...root.querySelectorAll('button, a[href], input, select, textarea, [role=tab]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; });
      const rows = [...root.querySelectorAll('[data-fare-row], [data-paste-draft]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(r.y), h: Math.round(r.height), w: Math.round(r.width) }; });
      const price = [...root.querySelectorAll('[data-fare-row], [data-paste-draft]')].filter(vis).slice(0, 1).map((r) => [...r.querySelectorAll('*')].filter((e) => /^\$[\d,]+$/.test(e.textContent.trim()) && !e.children.length).map((e) => parseFloat(getComputedStyle(e).fontSize)))[0];
      return { stage: root.getAttribute && root.getAttribute('data-flights-stage'), small: tgt.filter((x) => x.h < 44 || x.w < 44), controls: tgt.length, rows, firstRowPricePx: price, sideScroll: document.documentElement.scrollWidth - innerWidth, firstFold: { h: innerHeight, firstRowY: rows[0] && rows[0].y }, text: root.innerText.replace(/\s+/g, ' ').slice(0, 1500) };
    });
    save(cell, m); await shot(page, cell);
  }));
}

// ── 4. MONEY ───────────────────────────────────────────────────────────────────────────────────────────────────
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const MONEYPLAN = { id: 'e2e-sm', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' }, totalBudget: 2000, vendors: V };
const bootMoney = async (page, w, h, th, plan = MONEYPLAN) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', t);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [plan, th]);
  await page.goto(`?elegant=1&parts=new&shell=new&neu=1&theme=${th}&noanalytics=1`); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
for (const th of THEMES) for (const [vk, [w, h]] of Object.entries(VPS)) {
  const cell = `money-${vk}-${th}`;
  test(cell, guard(cell, async ({ page }) => {
    test.setTimeout(90000);
    await bootMoney(page, w, h, th);
    const views = {};
    // the same figure on every surface: the Your money page first (as the money specs open it), then the hero (Next step) and Your plan
    await openSectionByName(page, 'Your money'); await page.waitForTimeout(900);
    views['Your money'] = await harvest(page); await shot(page, `money-page-${vk}-${th}`);
    const mm = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const tgt = [...document.querySelectorAll('[data-money-card] button, [data-money-card] a[href], [data-vp="money"] button, [data-vp="money"] a[href]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; });
      const wq = document.querySelector('.neu-wq'); const r = wq && wq.getBoundingClientRect();
      return { small: tgt.filter((x) => x.h < 44 || x.w < 44), well: r && { w: Math.round(r.width), h: Math.round(r.height) }, sideScroll: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1600) };
    });
    for (const v of ['Next step', 'Your plan']) { try { await goToStage(page, v, { timeout: 6000 }); await page.waitForTimeout(600); views[v] = await harvest(page); if (v === 'Your plan') await shot(page, `yourplan-${vk}-${th}`); if (v === 'Next step') await shot(page, `nextstep-${vk}-${th}`); } catch (e) { views[v] = { error: String(e.message).split('\n')[0] }; } }
    const m = mm;
    const agree = {}; for (const [k, v] of Object.entries(views)) if (v.hits) agree[k] = sameEverywhere(v.hits, 'money');
    const moneyHits = Object.fromEntries(Object.entries(views).map(([k, v]) => [k, (v.hits || []).filter((x) => x.fact === 'money').map((x) => `${x.value} @ ${x.surface} :: ${x.text}`)]));
    save(cell, { ...m, agree, moneyHits }); await shot(page, cell);
  }));
}
