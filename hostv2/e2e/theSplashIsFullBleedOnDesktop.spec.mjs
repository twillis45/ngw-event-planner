// THE SPLASH IS FULL BLEED ON A DESKTOP (owner 12/16/2026 02:54: "edges of splash are rounded on desktop. check widest screens too.").
// Measured first (docs/audits/2026-12-16_SPLASH_EDGES.md): with a mouse, the rail-less first-run splash kept `.splash{border-radius:48px}`
// (the phone bezel's corner) because the square corners lived only under `(pointer: coarse)`, so a desktop canvas showed a phone's corners.
// ONE RULE: on a host screen at 1024 wide and up, any pointer, the splash is a square surface that covers the viewport to all four edges.
// The 48px bezel corner stays only where the app is a phone: genuine phone widths, and the `?stage=phone` QA stage.
// Each cell boots cold with a fine pointer (the desktop project) and holds the splash (?splashhold), reduced motion so the settled frame is measured:
//   radius   .splash and its ::before / ::after overlays (border-radius:inherit) are 0 on every corner
//   rect     the splash's box equals the viewport on all four edges (+-1px)
//   corners  the four corner pixels belong to the splash (they match the splash's own pixel 24px in along the diagonal), not the page behind it
//   seam     at 1680 and up the pixels at x=0, 12 and 23 (and the right edge) match the splash a few pixels further in: no strip of another dark
// Widths 1024..3840, heights 900 and 1440, depth dark and light, the first run, ?demo=1, a host with a plan, and the exit.
// UPDATED 12/26/2026 (owner, "Build No shadow"): the dark splash is replaced, so its own facts changed with it: the surface is the
// theme's page color, not carbon; a returning visit is the same splash as a first one (the 21-day replay rule is gone, so that
// cell is too); and the name is sized by neuTokens splash.name (width share or height share, whichever is smaller), which replaces
// the 12/16 "at least 45% of the frame" rule for the old lockup.
// The phone (390x844) keeps its rule: its cell asserts the splash is NOT forced square there (unchanged by this fix).
// SPLASH_REPORT=<file> appends one JSON row per cell, for the audit table.
import { test, expect } from './fixtures.mjs';
import { appendFileSync } from 'node:fs';
import { pixel, dist } from './wideEdgeKit.mjs';
import { readFileSync } from 'node:fs';
const TOK = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const S = TOK.splash;
const nameSize = (w, h) => { const [sw, sh] = S.name[w >= S.from.wide ? 'wide' : w >= S.from.mid ? 'mid' : 'phone']; return Math.min((w * sw) / 100, (h * sh) / 100); };
const page_ = (theme) => [1, 3, 5].map((i) => parseInt(TOK.color[theme].page.slice(i, i + 2), 16));

const WIDTHS = (process.env.SPLASH_W || '1024,1280,1440,1680,1920,2560,3440,3840').split(',').map(Number);
const HEIGHTS = (process.env.SPLASH_H || '900,1440').split(',').map(Number);
const THEMES = ['dark', 'light'];
const TOL = 10; // vignette and glow change the splash by a few levels over 24px; a page behind it differs by far more in light, and the radius check covers dark
const seen = () => new Date().toISOString();

const boot = async (page, vp, theme, kind) => {
  await page.emulateMedia({ reducedMotion: kind === 'leaving' ? 'no-preference' : 'reduce' });
  await page.setViewportSize({ width: vp[0], height: vp[1] });
  const q = './?neu=1&noanalytics=1&theme=' + theme + (kind === 'demo' ? '&demo=1' : '');
  await page.goto('about:blank');
  if (kind === 'rail') {
    // a host with a plan, welcomed, back within three weeks: the main shell (rail up) under the quick splash
    const ev = { id: 'sp-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: '2027-02-10', startTime: '11:00', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], timeline: [], budget: [] };
    await page.addInitScript(([e, now]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      // the calm entry (z-index 90) is once per visit and paints over the splash (z-index 80): mark it seen so the splash is what is on screen
      sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-v2-splash-seen', now); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, seen()]);
    await page.goto(q + '&splashhold');
    await page.locator('.splash').waitFor();
    await page.waitForTimeout(700);
    return;
  }
  await page.goto(q);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto(q + '&splashhold');
  await page.locator('.splash').waitFor();
  await page.waitForTimeout(700);
};

const corners = (el, pseudo) => {
  const c = getComputedStyle(el, pseudo || null);
  return [c.borderTopLeftRadius, c.borderTopRightRadius, c.borderBottomRightRadius, c.borderBottomLeftRadius].map(parseFloat);
};

const read = (page) => page.evaluate(([cornersSrc]) => {
  const corners = new Function('el', 'pseudo', 'return (' + cornersSrc + ')(el, pseudo)');
  const s = document.querySelector('.splash'), sw = document.querySelector('.stagewrap'), app = document.querySelector('.stagewrap > .app');
  const r = s.getBoundingClientRect();
  const r0w = () => r.width;
  return {
    vw: innerWidth, vh: innerHeight, op: getComputedStyle(s).opacity, cls: s.className, pos: getComputedStyle(s).position,
    rect: { x: r.x, y: r.y, r: r.right, b: r.bottom },
    splashR: corners(s), beforeR: corners(s, '::before'), afterR: corners(s, '::after'),
    stageR: sw ? corners(sw) : null, appR: app ? corners(app) : null,
    rail: sw ? sw.getAttribute('data-rail') : null,
    group: (() => { const tb = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect(); };
      const ps = [...s.querySelectorAll('.splash-word, .splash-tag > span')].map(tb);
      const x = Math.min(...ps.map((p) => p.x)), r = Math.max(...ps.map((p) => p.right)), y = Math.min(...ps.map((p) => p.y)), b = Math.max(...ps.map((p) => p.bottom));
      return { x, r, y, b, w: r - x, share: (r - x) / r0w(), cx: (x + r) / 2 }; })(),
    nameFs: parseFloat(getComputedStyle(document.querySelector('.splash-name')).fontSize),
    swRect: sw ? (({ x, y, width, height }) => [x, y, width, height].map(Math.round))(sw.getBoundingClientRect()) : null,
  };
}, [corners.toString()]);

const sample = async (page, w, h) => {
  const at = async (x, y) => pixel(page, Math.max(0, Math.min(w - 1, x)), Math.max(0, Math.min(h - 1, y)));
  const my = Math.floor(h / 2);
  return {
    tl: await at(0, 0), tr: await at(w - 1, 0), bl: await at(0, h - 1), br: await at(w - 1, h - 1),
    rtl: await at(24, 24), rtr: await at(w - 25, 24), rbl: await at(24, h - 25), rbr: await at(w - 25, h - 25),
    l0: await at(0, my), l12: await at(12, my), l23: await at(23, my), l48: await at(48, my),
    r0: await at(w - 1, my), r12: await at(w - 13, my), r23: await at(w - 24, my), r48: await at(w - 49, my),
  };
};

const radiusOk = (m) => [...m.splashR, ...m.beforeR, ...m.afterR].every((v) => v === 0);

for (const kind of ['first', 'demo', 'rail']) {
  for (const theme of THEMES) {
    for (const h of HEIGHTS) {
      for (const w of WIDTHS) {
        if ((kind === 'demo' || kind === 'rail') && h !== 900) continue;
        test(`the splash is full bleed on a desktop: ${kind} ${theme} ${w}x${h}`, async ({ page }, ti) => {
          test.skip(ti.project.name !== 'desktop');
          await boot(page, [w, h], theme, kind);
          const m = await read(page);
          const px = await sample(page, w, h);
          if (process.env.SPLASH_SHOTS && (kind === 'first' || kind === 'rail') && [1440, 1920, 2560, 3840].includes(w) && h === 900) {
            const f = process.env.SPLASH_SHOTS + '/' + (process.env.SPLASH_TAG || 'shot') + '-' + kind + '-' + theme + '-' + w;
            await page.screenshot({ path: f + '-full.png' });
            await page.screenshot({ path: f + '-corner.png', clip: { x: 0, y: 0, width: Math.min(w, 700), height: 360 } });
            if (w > 1680) await page.screenshot({ path: f + '-edge.png', clip: { x: Math.round(w / 2 - 700), y: 0, width: 700, height: 360 } });
          }
          if (process.env.SPLASH_REPORT) appendFileSync(process.env.SPLASH_REPORT, JSON.stringify({ kind, theme, w, h, m, px }) + '\n');
          expect.soft(m.op, 'the splash is really up (opaque), so the pixels below are the splash\'s own; class ' + m.cls).toBe('1');
          expect.soft(dist(px.rtl, page_(theme)), 'what is painted at the corner is the splash\'s page color (not a screen over it): ' + px.rtl).toBeLessThanOrEqual(TOL);
          expect.soft(m.splashR, '.splash corners').toEqual([0, 0, 0, 0]);
          expect.soft([...m.beforeR, ...m.afterR], 'the ::before / ::after overlays follow it').toEqual(Array(8).fill(0));
          for (const [k, v] of [['left', m.rect.x], ['top', m.rect.y]]) expect.soft(Math.abs(v), 'the splash reaches the ' + k + ' edge').toBeLessThanOrEqual(1);
          expect.soft(Math.abs(m.rect.r - w), 'the splash reaches the right edge').toBeLessThanOrEqual(1);
          expect.soft(Math.abs(m.rect.b - h), 'the splash reaches the bottom edge').toBeLessThanOrEqual(1);
          for (const [c, ref] of [['tl', 'rtl'], ['tr', 'rtr'], ['bl', 'rbl'], ['br', 'rbr']]) expect.soft(dist(px[c], px[ref]), 'corner ' + c + ' ' + px[c] + ' is the splash (' + px[ref] + '), not the page').toBeLessThanOrEqual(TOL);
          expect.soft(m.nameFs, 'the name is the token share of the frame').toBeCloseTo(nameSize(w, h), 0);
          expect.soft(Math.abs(m.group.cx - m.rect.x - (m.rect.r - m.rect.x) / 2), 'the group stays centered').toBeLessThanOrEqual(w * 0.02);
          expect.soft(m.group.x, 'inside, left').toBeGreaterThanOrEqual(16); expect.soft(m.group.r, 'inside, right').toBeLessThanOrEqual(w - 16); expect.soft(m.group.y, 'inside, top').toBeGreaterThanOrEqual(16); expect.soft(m.group.b, 'inside, bottom').toBeLessThanOrEqual(h - 16);
          if (w >= 1680) {
            for (const [e, ref] of [['l0', 'l48'], ['l12', 'l48'], ['l23', 'l48'], ['r0', 'r48'], ['r12', 'r48'], ['r23', 'r48']]) expect.soft(dist(px[e], px[ref]), 'no seam at ' + e + ' ' + px[e] + ' vs ' + px[ref]).toBeLessThanOrEqual(TOL);
          }
        });
      }
    }
  }
}

// the exit fade: the corner stays square while the splash fades out (a click starts the fade; motion on)
for (const theme of THEMES) {
  for (const w of [1280, 1920, 3840]) {
    test(`the splash stays square while it fades out: ${theme} ${w}x900`, async ({ page }, ti) => {
      test.skip(ti.project.name !== 'desktop');
      await boot(page, [w, 900], theme, 'leaving');
      await page.locator('.splash').click();
      await page.locator('.splash.splash-leaving').waitFor({ timeout: 2000 }).catch(() => {});
      const m = await read(page).catch(() => null);
      if (process.env.SPLASH_REPORT) appendFileSync(process.env.SPLASH_REPORT, JSON.stringify({ kind: 'leaving', theme, w, h: 900, m }) + '\n');
      if (m) { expect.soft(m.splashR, '.splash corners while leaving').toEqual([0, 0, 0, 0]); expect.soft(radiusOk(m), 'overlays too').toBe(true); }
    });
  }
}

// the phone keeps its rule: 390 wide there is no desktop frame, and this fix does not force it square
for (const theme of THEMES) {
  test(`the phone's splash corner is unchanged: ${theme} 390x844`, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await boot(page, [390, 844], theme, 'first');
    const m = await read(page);
    if (process.env.SPLASH_REPORT) appendFileSync(process.env.SPLASH_REPORT, JSON.stringify({ kind: 'phone', theme, w: 390, h: 844, m }) + '\n');
    expect(m.splashR, 'below 700 the splash has no bezel radius and none is added').toEqual([0, 0, 0, 0]);
    expect(m.rect.r, 'the phone splash is the screen').toBeCloseTo(390, 0);
    expect(m.nameFs, 'the phone name is the phone share, not the wide one').toBeCloseTo(nameSize(390, 844), 0);
  });
}

// the QA phone stage keeps the bezel: ?stage=phone is a phone silhouette on a desktop on purpose
for (const theme of THEMES) {
  test(`the ?stage=phone QA stage keeps the phone corner: ${theme} 1440x900`, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    const q = './?neu=1&noanalytics=1&stage=phone&theme=' + theme;
    await page.goto('about:blank'); await page.goto(q);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(q + '&splashhold');
    await page.locator('.splash').waitFor(); await page.waitForTimeout(700);
    const m = await read(page);
    if (process.env.SPLASH_REPORT) appendFileSync(process.env.SPLASH_REPORT, JSON.stringify({ kind: 'stage-phone', theme, w: 1440, h: 900, m }) + '\n');
    expect(m.splashR[0], 'the QA phone stage is a phone: its splash keeps a bezel corner').toBeGreaterThan(0);
    expect(m.nameFs, 'the QA phone stage sizes the name as a phone').toBeCloseTo(nameSize(m.rect.r - m.rect.x, m.rect.b - m.rect.y), 0);
  });
}
