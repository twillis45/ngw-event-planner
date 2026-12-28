// ─── FLIGHTS COMPARE + DRAFTS, MEASURED (not looked at): dead buttons, tap targets, contrast, control borders, the halo ring, overflow ───
// Written FIRST and watched fail on the cards build (12/13/2026). Every check is a computed number from a real browser at
// 1440x900, 820x1180 and 1180x820, on Compare (four kept fares) and on Drafts (ten pasted options).
// Every raised or carved control (buttons, chips, the pill, selects, checkboxes, the traveler segments) carries a 1px border at 3:1 or better in the
// existing --neu-c-edge token (coordinator 12/13/2026 overruled ruling 8, 'skip chip outlines'). Text-only Remove / Clear links have no border by design.
import { test, expect } from '@playwright/test';
import { settled, openSectionByName } from './fixtures.mjs';
import { boot, pasteDrafts, rows, saved, smallControls, lowContrast, KEPT4, withOptions, DESKTOP, IPAD_P, IPAD_L } from './flightsBuildKit.mjs';

test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const CONFIGS = [['desktop 1440x900', DESKTOP], ['iPad portrait 820x1180', IPAD_P], ['iPad landscape 1180x820', IPAD_L]];
const SCREENS = {
  compare: { scope: '[data-neu-flights]', setup: async (page, v) => boot(page, { ...v, trip: withOptions(KEPT4) }) },
  drafts: { scope: '[data-neu-flights]', setup: async (page, v) => { const fl = await boot(page, v); await pasteDrafts(page, fl); return fl; } },
};
const luminance = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

for (const [tag, v] of CONFIGS) {
  for (const [name, s] of Object.entries(SCREENS)) {
    test.describe(`${name} at ${tag}`, () => {
      test('no sideways scroll, every control 44px, every text 4.5:1', async ({ page }) => {
        await s.setup(page, v);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal overflow').toBe(true);
        expect(await page.evaluate(() => { const root = document.querySelector('[data-neu-flights]'); return [...root.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className).slice(0, 5); })).toEqual([]);
        expect(await smallControls(page, s.scope), 'controls under 44px').toEqual([]);
        expect(await lowContrast(page, s.scope), 'text under 4.5:1').toEqual([]);
      });

      test('every enabled control border reaches 3:1 against its surround (tokens only), checkboxes too', async ({ page }) => {
        await s.setup(page, v);
        const res = await page.evaluate(() => {
          const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return p; };
          const bgOf = (el) => { let base = [30, 32, 36]; const chain = []; for (let e = el.parentElement; e; e = e.parentElement) chain.push(e);
            for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); const a = c.length > 3 ? c[3] : 1; if (a > 0) base = [0, 1, 2].map((i) => c[i] * a + base[i] * (1 - a)); } return base; };
          const out = [];
          const root = document.querySelector('[data-neu-flights]');
          [...root.querySelectorAll('button:not(:disabled), select, input[type="checkbox"]:not(:disabled), .neu-fl-seg')].filter((e) => !e.matches('.neu-fl-rm, .neu-fl-link') && (!e.closest('.neu-fl-seg') || e.matches('.neu-fl-seg'))).forEach((el) => {
            if (!el.getClientRects().length) return; const cs = getComputedStyle(el, el.type === 'checkbox' ? '::before' : null);   // a checkbox's box is drawn on its ::before inside a 44px target
            // A SELECTED CONTROL DRAWS NO OUTLINE (owner 12/28/2026, "wrong blue"; neu-selected.css). One whose look is an underline names it in
            // --neu-sel-underline (the sort tab): the line that says "selected" is that underline, so it is the edge measured, and the other three must be clear.
            const underline = el.getAttribute('aria-pressed') === 'true' && cs.getPropertyValue('--neu-sel-underline').trim() !== '';
            const side = underline ? 'Bottom' : 'Top';
            const w = parseFloat(cs['border' + side + 'Width']);
            const outline = underline ? ['Top', 'Left', 'Right'].filter((s) => (parse(cs['border' + s + 'Color'])[3] ?? 1) > 0).length : 0;
            out.push({ who: el.type === 'checkbox' ? 'checkbox' : (el.getAttribute('aria-label') || el.textContent || el.className).trim().slice(0, 24), w, color: parse(cs['border' + side + 'Color']).slice(0, 3), a: parse(cs['border' + side + 'Color'])[3] ?? 1, bg: bgOf(el), outline });
          });
          return out; });
        expect(res.length).toBeGreaterThan(0);
        for (const r of res) { expect(r.w, r.who + ' has a real border').toBeGreaterThanOrEqual(1); expect(r.a, r.who + ' border is drawn').toBeGreaterThan(0.9); expect(ratio(r.color, r.bg), r.who + ' border contrast').toBeGreaterThanOrEqual(3); expect(r.outline, r.who + ' is selected: no outline').toBe(0); }
      });

      test('every focused control draws the halo ring', async ({ page }) => {
        const fl = await s.setup(page, v);
        await fl.locator('button, input, a[href]').first().evaluate((el) => el.focus());
        const seen = []; const bad = [];
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press('Tab');
          const r = await page.evaluate(() => { const a = document.activeElement; const root = document.querySelector('[data-neu-flights]'); if (!a || !root.contains(a)) return null;
            const ring = (el) => { const cs = getComputedStyle(el); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 && cs.outlineColor !== 'rgba(0, 0, 0, 0)') || /rgb[^)]*\)\s+0px 0px 0px [2-9]px|0px 0px 0px [2-9]px/.test(cs.boxShadow); };
            const lab = a.closest('label'); return { who: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 30), ring: ring(a) || (!!lab && ring(lab)) }; });
          if (!r) break; seen.push(r.who); if (!r.ring) bad.push(r.who);
        }
        expect(seen.length, 'tabbed through the controls').toBeGreaterThan(5); expect(bad, 'controls with no halo ring when focused').toEqual([]);
      });

      test('no dead enabled button: every one changes the screen or the saved plan when clicked', async ({ page: first }) => {
        test.setTimeout(420_000);
        // each control is pressed on its own fresh page, so one press never changes what the next one starts from
        const open = async () => { const pg = await first.context().newPage(); const fl = await s.setup(pg, v); return { pg, fl }; };
        let { pg, fl } = await open();
        const targets = () => fl.locator('button:visible:enabled, input[type="checkbox"]:visible:enabled');
        const n = await targets().count(); expect(n).toBeGreaterThan(4);
        await pg.close();
        // WHAT COUNTS AS AN EFFECT (and what does not). Focus moving to the pressed control is NOT an effect: a click on any button moves focus, so a dead button
        // used to look alive. An effect is one of: the stage, the page address, a dialog, an aria-pressed / aria-checked / aria-expanded / checked / disabled state,
        // any text or attribute in the cockpit (excluding focus), or the saved plan (kept fares, chosen fare, removed fare, a typed total).
        // A click on a row also FOCUSES that row (data-focused / aria-current, and the side panel or sheet that previews it). That is not the pressed control's own effect, so a
        // dead Remove on rows 2 to 4 used to look alive. The markup compared here leaves the focus marks and the preview panel out; the saved plan and row count still count.
        const effects = () => pg.evaluate(() => {
          const root = document.querySelector('[data-neu-flights]');
          const focusFree = (r) => { const c = r.cloneNode(true); c.querySelectorAll('[data-flights-panel]').forEach((e) => e.remove()); c.querySelectorAll('[data-focused],[aria-current]').forEach((e) => { e.removeAttribute('data-focused'); e.removeAttribute('aria-current'); }); return c.innerHTML; };
          const states = [...root.querySelectorAll('[aria-pressed],[aria-checked],[aria-expanded],input,button')].map((e) => [e.getAttribute('aria-pressed'), e.getAttribute('aria-checked'), e.getAttribute('aria-expanded'), e.checked === undefined ? '' : e.checked, e.disabled === undefined ? '' : e.disabled].join('/')).join('|');
          return { stage: root.getAttribute('data-flights-stage'), url: location.href, dialogs: document.querySelectorAll('[role="dialog"]').length, states, markup: focusFree(root), saved: localStorage.getItem('ngw-hostv2-custom-events') };
        });
        const changed = (x, y) => Object.keys(x).filter((k) => x[k] !== y[k]);
        // A control that is allowed to change nothing is listed here with its reason in one line. None is: the one documented no-op, a sort tab that is already on,
        // is skipped above (aria-pressed="true"), so an INERT tab that is not on still has to produce an effect.
        const ALLOWED_NO_OP = [];
        const dead = [];
        for (let i = 0; i < n; i++) {
          ({ pg, fl } = await open());
          expect(await targets().count(), 'the same controls on every fresh start').toBe(n);
          const b = targets().nth(i); const label = ((await b.getAttribute('aria-label', { timeout: 3000 })) || (await b.innerText()).trim().slice(0, 30) || (await b.getAttribute('type')) || 'control ' + i);
          if ((await b.getAttribute('aria-pressed')) !== 'true' && !(await b.getAttribute('aria-current'))) {       // the active tab: pressing it again is a no-op by design
            const before = await effects(); await b.click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(150);
            const what = changed(before, await effects());
            if (!what.length && !ALLOWED_NO_OP.some(([re]) => re.test(label))) dead.push(label);
            if (process.env.DEADLOG) console.log('DEAD-SCAN', name, i, label, what.join(',') || 'NO EFFECT');
          }
          await pg.close();
        }
        expect(dead, 'enabled controls that produced no observable effect: ' + dead.join(', ')).toEqual([]);
      });
    });
  }
}
