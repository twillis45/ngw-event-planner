// ─── THE "GO LOOK" STEP OF THE LODGING COCKPIT, REDESIGNED (?neu=1; owner 12/15/2026 13:15, "needs to be redesigned") ────────────────────────────
// The screen the owner sent (1440, dark, step 2 of 5): the step label "Go look 2 of 5" wrapped over three lines in a 190px column, the five dots were
// small and flat, the real job (go find places, bring back a link or a results page) had no control above the fold, the links were bare text, a caps
// kicker said WHAT THE HOUSE NEEDS, the line said "The party", and about 60 percent of the 1440 width was empty.
// This MEASURES the fix in a real browser at 1440x900, 1180x820, 820x1180 and 390x844, dark and light, on one seeded plan (a Birthday's stay in a
// town, venue address not set, so the notice shows). Nothing here is judged by eye:
//   1  the step label is ONE line ("Step 2 of 5 · Go look"; its box is at most 1.3 line heights tall)
//   2  the primary action (the first search site) is on screen without scrolling and at least 44px; at 1000px and wider the paste field is too
//   3  every control is at least 44 by 44, and none is a bare text link (a key, or a full-width row)
//   4  no uppercase: no text-transform, no all-caps label
//   5  the five steps are the shared status dot (.neu-light), one of them "here", on touch-size keys; when the dome spec lands its structure hash is compared
//   6  the content uses at least 70 percent of the plate width (horizontal extent of the content boxes)
//   7  "N of M" on the needs list is the shared list's: N rows asked for, M asks plus the ones that can be added, and "Show all N" says N
//   8  no "the party" in the stay flow
//   9  nothing is a dead end: the venue key opens the editor, the list can be expanded, a removed place can be put back
//  10  text clears 4.5:1, in both themes
//  11  the lit status dots (done and here) clear 3:1 against their key
// Red-proof (12/15/2026): this file was run on the unchanged origin/neu-preview build first and failed (see docs/audits/2026-12-15_LODGING_FIND.md).
import { test, expect } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';
import { readDotPixels, ratio as paintedRatio, DOT_EDGE_MIN, DOT_BODY_MIN } from './dotDomeFixture.mjs';

const SIZES = [['1440x900', 1440, 900], ['1180x820', 1180, 820], ['820x1180', 820, 1180], ['390x844', 390, 844]];
const START = dateIn(120);
const BASE = {
  id: 'e2e-lf-redesign', name: 'Mom’s 80th Birthday', type: 'Birthday', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 10, guestCount: 10, guestCountSource: 'host',
  totalBudget: 4800, budget: [], guests: [], vendors: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  lodgingMustHaves: ['hottub', 'bigtable', 'laundry', 'parking', 'stepfree', 'kids'],
};
const OPTS = [
  { id: 'p1', label: 'Adobe House near the Plaza', url: 'https://www.airbnb.com/rooms/1001', sleeps: 12, beds: 8, totalPrice: 2400, status: 'option' },
  { id: 'p2', label: 'Canyon Road Casita', url: 'https://www.airbnb.com/rooms/1002', sleeps: 10, beds: 7, totalPrice: 2180, status: 'option' },
];

const boot = async (page, w, h, theme, ev = BASE) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(([e, th]) => {
    localStorage.setItem('ngw-theme', th);
    if (sessionStorage.getItem('lfseeded')) return; sessionStorage.setItem('lfseeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
  }, [ev, theme]);
  await page.goto('./?demo=lodging&neu=1&theme=' + theme);
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
  await expect(page.locator('html'), 'the theme took').toHaveAttribute('data-theme', theme);
  await page.waitForTimeout(400);
};

// In-page helpers, passed as source so every check reads the same definitions.
const HELPERS = `
  const parse = (c) => { const m = String(c).match(/[\\d.]+/g) || [0,0,0]; const n = m.map(Number); return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ground = (el) => { const chain = []; for (let n = el; n; n = n.parentElement) chain.push(parse(getComputedStyle(n).backgroundColor));
    let bg = { r: 255, g: 255, b: 255 }; for (const c of chain.reverse()) if (c.a > 0) bg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }; return bg; };
  const ratio = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const shown = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
`;
const inPage = (page, body, arg) => page.evaluate(`(() => { ${HELPERS} const arg = ${JSON.stringify(arg === undefined ? null : arg)}; ${body} })()`);

for (const theme of ['dark', 'light']) {
  for (const [size, w, h] of SIZES) {
    test.describe(`the Go look step, ${size} ${theme}`, () => {
      test('1 the step label is one line', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          const el = document.querySelector('[data-lc-step-line], .neu-lc-step-t'); if (!el) return null;
          const cs = getComputedStyle(el); const lh = cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight);
          return { text: el.innerText.trim(), h: el.getBoundingClientRect().height, lh, line: !!document.querySelector('[data-lc-step-line]') };`);
        expect(r, 'the step label exists').not.toBeNull();
        expect(r.line, 'it is the one-line label, not the old split label and count').toBe(true);
        expect(r.text).toBe('Step 2 of 5 · Go look');
        expect(r.h, `label box ${r.h}px against a ${r.lh}px line`).toBeLessThanOrEqual(r.lh * 1.3);
      });

      test('2 the primary action is above the fold, at least 44px', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          const d = document.querySelector('.lc-doors a'); if (!d) return null; const b = d.getBoundingClientRect();
          const f = document.querySelector('textarea.lc-field, .lc-field[aria-label*="Paste"]'); const fb = f ? f.getBoundingClientRect() : null;
          return { door: { top: b.top, bottom: b.bottom, h: b.height, w: b.width, text: d.innerText.trim() }, field: fb && { top: fb.top, bottom: fb.bottom }, vh: innerHeight };`);
        expect(r, 'a search-site key exists').not.toBeNull();
        expect(r.door.bottom, `the first search site ends at ${r.door.bottom}px of a ${r.vh}px screen`).toBeLessThanOrEqual(r.vh);
        expect(r.door.h).toBeGreaterThanOrEqual(44);
        expect(r.door.w).toBeGreaterThanOrEqual(44);
        if (w >= 1000) {
          expect(r.field, 'the paste field exists').not.toBeNull();
          expect(r.field.bottom, 'and sits above the fold at wide sizes').toBeLessThanOrEqual(r.vh);
        }
      });

      test('3 every control is at least 44px and none is a bare text link', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          const bad = [];
          for (const el of document.querySelectorAll('.lc-wrap button, .lc-wrap a[href], .lc-wrap summary, .lc-wrap input, .lc-wrap textarea, .lc-wrap select')) {
            if (!shown(el)) continue; if (el.closest('.lc-rail')) continue;
            const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); const name = (el.getAttribute('aria-label') || el.innerText || el.tagName).trim().slice(0, 40);
            if (r.height < 43.5 || r.width < 43.5) bad.push('small: ' + name + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
            if (el.matches('input,textarea,select')) continue;
            const bg = parse(cs.backgroundColor).a > 0 || cs.backgroundImage !== 'none' || (cs.boxShadow && cs.boxShadow !== 'none') || parseFloat(cs.borderTopWidth) > 0;
            const panel = el.closest('.lc-panel, .lc-venuegap, .lc-main') || document.body;
            const row = r.width >= panel.getBoundingClientRect().width * 0.6;
            if (!bg && !row && !el.closest('.neu-lc-dots')) bad.push('bare text control: ' + name);
          }
          return bad;`);
        expect(r, r.join('\n')).toEqual([]);
      });

      test('4 nothing is uppercase', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          const bad = [];
          for (const el of document.querySelectorAll('.lc-wrap *')) {
            if (!shown(el)) continue;
            if (getComputedStyle(el).textTransform === 'uppercase') bad.push('transform: ' + el.className);
            for (const n of el.childNodes) if (n.nodeType === 3) { const t = n.textContent.trim(); if (/^[A-Z][A-Z &'’-]{5,}$/.test(t)) bad.push('caps: ' + t); }
          }
          return bad;`);
        expect(r, r.join('\n')).toEqual([]);
      });

      test('5 the steps are the shared status dot on touch-size keys', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          return [...document.querySelectorAll('[data-lc-step-key]')].map((k) => { const d = k.querySelector('.neu-light'); const b = k.getBoundingClientRect();
            return { w: b.width, h: b.height, state: d ? [...d.classList].filter((c) => /^is-/.test(c)).join(' ') : null, here: k.getAttribute('aria-current') === 'step' }; });`);
        expect(r.length, 'five step keys').toBe(5);
        for (const k of r) { expect(k.state, 'each holds a .neu-light with a state').toMatch(/^is-(done|now|open)$/); expect(k.w).toBeGreaterThanOrEqual(44); expect(k.h).toBeGreaterThanOrEqual(44); }
        expect(r.filter((k) => k.here).length, 'exactly one is here').toBe(1);
        expect(r.find((k) => k.here).state).toBe('is-now');
        // ONE RECIPE (e2e/everyStatusMarkIsCarved.spec.mjs; owner 12/29/2026, mockup B): each dot wears exactly the face and the carve its state
        // is given by the recipe (--neu-dot-<state>-face / -shadow, src/theme.js), so no state is hand-painted on this screen.
        const off = await inPage(page, `
          return [...document.querySelectorAll('[data-lc-step-key] .neu-light')].map((d) => {
            const s = [...d.classList].find((c) => /^is-/.test(c)).slice(3), cs = getComputedStyle(d), p = document.createElement('i');
            p.style.cssText = 'background-image:var(--neu-dot-' + s + '-face);box-shadow:var(--neu-dot-' + s + '-shadow)'; d.parentElement.appendChild(p);
            const want = getComputedStyle(p), r = { s, face: cs.backgroundImage === want.backgroundImage, carve: cs.boxShadow === want.boxShadow, inset: /inset/.test(want.boxShadow) }; p.remove(); return r;
          }).filter((r) => !(r.face && r.carve && r.inset));`);
        expect(off, 'one recipe for every state: ' + JSON.stringify(off)).toEqual([]);
      });

      test('6 the content uses at least 70 percent of the plate width', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          const plate = document.querySelector('.lc-grid').getBoundingClientRect();
          let l = Infinity, rt = -Infinity;
          for (const el of document.querySelectorAll('.lc-main .lc-h1, .lc-main .lc-panel, .lc-main .lc-venuegap, .lc-main .lc-note[data-stay-party], .neu-find-back')) {
            if (!shown(el)) continue; const b = el.getBoundingClientRect(); l = Math.min(l, b.left); rt = Math.max(rt, b.right);
          }
          return { used: (rt - l) / Math.min(plate.width, innerWidth - 0), plate: plate.width, l, rt };`);
        expect(r.used, `content spans ${(r.used * 100).toFixed(0)} percent of a ${Math.round(r.plate)}px plate`).toBeGreaterThanOrEqual(0.7);
      });

      test('7 N of M is the filter list\'s', async ({ page }) => {
        await boot(page, w, h, theme);
        const t = (await page.locator('[data-find-count]').first().innerText()).replace(/\s+/g, ' ');
        const m = t.match(/(\d+) of (\d+)/); expect(m, 'the count reads "N of M": ' + t).not.toBeNull();
        const N = Number(m[1]), M = Number(m[2]);
        const more = page.locator('[data-find-more]');
        if (N > 3) {
          expect(await page.locator('[data-find-need]').count(), 'collapsed to the top three').toBe(3);
          await expect(more).toHaveText(`Show all ${N}`);
          await more.click();
        }
        expect(await page.locator('[data-find-need]').count(), 'every one asked for is a row').toBe(N);
        expect(await page.locator('[data-find-need]').count() + await page.locator('[data-find-add-one]').count(), 'the asks plus what can be added is M').toBe(M);
      });

      test('8 no party words in the stay flow', async ({ page }) => {
        // The venue line shows once a venue is set. Since 493cb0c10 a town alone is not a venue, so this
        // plan names one; the unset-venue notice is what the other tests here measure.
        await boot(page, w, h, theme, { ...BASE, venue: 'La Fonda on the Plaza', venueKind: 'venue', venueConfirmed: true });
        const text = await page.locator('.lc-wrap').innerText();
        expect(text).not.toMatch(/\bthe party\b/i);
        expect(text).toMatch(/The venue: /);
      });

      test('9 no dead end: the venue key, the list, a removed place', async ({ page }) => {
        await boot(page, w, h, theme);
        await page.getByRole('button', { name: 'Add the venue address' }).click();
        await expect(page.locator('#lc-venue[data-venue-field]')).toBeVisible();
        await page.getByRole('button', { name: 'Not now' }).click();
        const more = page.locator('[data-find-more]'); await more.click(); await expect(more).toHaveText('Show fewer'); await more.click();
        await page.locator('.neu-lc-steps').scrollIntoViewIfNeeded();
        // a plan with two places already brought back: Go look is a peek, the list shows them, remove and put back
        await page.evaluate((o) => { const K = 'ngw-hostv2-custom-events'; const e = JSON.parse(localStorage.getItem(K)); e[0].lodgingOptions = o; localStorage.setItem(K, JSON.stringify(e)); }, OPTS);
        await page.goto('./?demo=lodging&neu=1&theme=' + theme);
        await page.locator('.lc-wrap').waitFor({ state: 'visible' });
        await page.locator('[data-lc-step-key][aria-label^="Go look"]').click();
        await expect(page.locator('[data-find-row]')).toHaveCount(2);
        await page.locator('[data-find-remove]').first().click();
        await expect(page.locator('[data-find-row]')).toHaveCount(1);
        await page.getByRole('button', { name: 'Put it back' }).click();
        await expect(page.locator('[data-find-row]')).toHaveCount(2);
      });

      test('10 text clears 4.5:1', async ({ page }) => {
        await boot(page, w, h, theme);
        const r = await inPage(page, `
          const low = [];
          const sel = '.lc-h1, .lc-why, .lc-eyebrow, .lc-savestate, .lc-back, .neu-lc-step-line, .lc-venuegap-t, .lc-venuegap [data-lc-key], .lc-label, .neu-find-count, .req-label, .req-why, .lc-door, .lc-note, [data-stay-party], [data-find-more], .lc-field';
          for (const el of document.querySelectorAll('.lc-wrap')[0].querySelectorAll(sel)) {
            if (!shown(el)) continue; const k = ratio(parse(getComputedStyle(el).color), ground(el));
            if (k < 4.5) low.push((el.className || el.tagName) + ' ' + k.toFixed(2));
          }
          return { low };`);
        expect(r.low, r.low.join('\n')).toEqual([]);
      });

      test('11 the lit step dots clear 3:1 against their key', async ({ page, browser }, ti) => {
        // The dot is the shared .neu-light (the one dome recipe), so its colors are not this screen's to change. The light "here" blue was 2.16:1;
        // the plan-r2 dot fix (890511538) made it 4.97:1, so the expected-fail ratchet that said so is gone and this is a plain test.
        await boot(page, w, h, theme);
        const dots = await inPage(page, `
          return [...document.querySelectorAll('[data-lc-step-key] .neu-light')].map((d) => ({ state: d.className, k: ratio(parse(getComputedStyle(d).backgroundColor), ground(d.parentElement)) }));`);
        // In light the "here" dot is the inlaid lighter blue (owner 1/1/2027) and is read as painted, at the same 3:1 (owner 1/2/2027, "Yes" to "Keep the
        // lighter blue and have the check measure the dot as painted?"). Its flat fill is 2.16:1; the rim and the dark ring carry it. Every other lit dot keeps its flat read.
        const painted = (d) => theme === 'light' && /is-now/.test(d.state);
        for (const d of dots) if (/is-(done|now)/.test(d.state) && !painted(d)) expect(d.k, d.state).toBeGreaterThanOrEqual(3);
        if (theme !== 'light') return;
        expect(dots.filter(painted).length, 'the "here" dot is on screen').toBe(1);
        // 4x and the one pixel reader, as everyStatusDotIsSeen reads a dot; the ground is what is painted under it
        const { baseURL, isMobile, hasTouch, userAgent } = ti.project.use;
        const ctx = await browser.newContext({ baseURL, isMobile, hasTouch, userAgent, deviceScaleFactor: 4 });
        const big = await ctx.newPage();
        await boot(big, w, h, theme);
        const here = big.locator('[data-lc-step-key] .neu-light.is-now');
        const r = await here.boundingBox(), box = { x: r.x, y: r.y, w: r.width, h: r.height };
        const style = (css) => here.evaluate((e, c) => { for (const [k, v] of Object.entries(c)) e.style.setProperty(k, v, 'important'); }, css);
        const read = async () => { const px = await readDotPixels(big, box); return { rim: paintedRatio(px.edge, under), body: paintedRatio(px.mean, under) }; };
        await style({ visibility: 'hidden' });
        const under = (await readDotPixels(big, box)).mean;
        await style({ visibility: 'visible' });
        const dot = await read();
        // the control: the same blue, flat, with no rim and no ring, must not pass
        await style({ 'background-image': 'none', 'box-shadow': 'none' });
        const flat = await read();
        console.log('STEPDOT', size, JSON.stringify({ dot, flat }));
        await ctx.close();
        expect(dot.rim, 'the painted rim').toBeGreaterThanOrEqual(DOT_EDGE_MIN);
        expect(dot.body, 'the painted body').toBeGreaterThanOrEqual(DOT_BODY_MIN.other);
        expect(flat.rim, 'a flat pale dot with no rim fails the rim').toBeLessThan(DOT_EDGE_MIN);
        expect(flat.body, 'a flat pale dot fails the body').toBeLessThan(DOT_BODY_MIN.other);
      });
    });
  }
}
