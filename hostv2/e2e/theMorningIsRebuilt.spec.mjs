// ─── THE DAY'S MORNING IS THE BOARD (?neu=1; canvas TD4 "The Day · morning"; owner 12/16/2026 "go for the rebuild of the morning screen") ──────
// Measured in a real browser at 1440x900, 820x1180 and 390x844, dark and light, on a Cookout at 2:23 AM with the doors at 3 PM and a rain forecast
// (mocked at the weather endpoints). Each rule is a pure in-page check that returns its violations; the first group says the page has none, the
// second RED-PROOFS every check: the fault is put back on the page and the check must name it.
//   census     no old-page class on the morning (.clock, .eyebrow, .pills, .card, .dayof-card, .frow, .now-card, .then, .later-row, .cta, .mini)
//   rainOnce   the rain risk is stated in the weather card and nowhere else on the page
//   count      "N of M" says M = the rows drawn, N = the rows marked done: one list, one count
//   oneLit     exactly one lit key
//   doors      every row is a button or link, at least 44 x 44, with a keyboard ring that reads
//   dots       every status dot is the one recipe (fill delta 0 across states)
//   ink        body text 4.5:1, large 3:1, against the plate under it
//   fits       no horizontal overflow, and the lit key is on the first screen and not under the places bar
import { test, expect, goToStage, settled } from './fixtures.mjs';
import { ringContrast } from './a11yKit.mjs';
import { bootMorning } from './theMorningFixture.mjs';

const VPS = [{ width: 1440, height: 900 }, { width: 820, height: 1180 }, { width: 390, height: 844 }];
const OLD = ['clock', 'eyebrow', 'pills', 'pill', 'card', 'dayof-card', 'frow', 'now-card', 'then', 'later-row', 'cta', 'mini'];

const CHECKS = {
  census: (OLD) => { const m = document.querySelector('[data-neu-day-morning]'); if (!m) return ['no morning section'];
    return [...m.querySelectorAll('*')].filter((e) => e.getClientRects().length).flatMap((e) => OLD.filter((c) => e.classList.contains(c)).map((c) => '.' + c)); },
  rainOnce: () => { const m = document.querySelector('[data-neu-day-morning]'); const card = m && m.querySelector('[data-day-weather]'); if (!card) return ['no weather card'];
    const bad = []; const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent.trim(); const el = n.parentElement;
      if (t && /rain|wet|drizzle|shower|umbrella|storm/i.test(t) && el.getClientRects().length && !card.contains(el)) bad.push(t.slice(0, 60)); }
    if (!/rain/i.test(card.innerText)) bad.push('the card does not say rain'); return bad; },
  count: () => { const m = document.querySelector('[data-neu-day-morning]'); const lc = m && m.querySelector('[data-neu-day-lc]'); if (!lc) return ['no count'];
    const rows = [...m.querySelectorAll('[data-dayof-item]')].filter((e) => e.getClientRects().length); const done = rows.filter((e) => e.getAttribute('aria-pressed') === 'true').length;
    const t = lc.innerText.trim(); return t === done + ' of ' + rows.length && rows.length > 0 ? [] : ['"' + t + '" vs ' + done + ' done of ' + rows.length + ' rows']; },
  oneLit: () => { const m = document.querySelector('[data-neu-day-morning]'); const p = document.createElement('div'); p.style.backgroundImage = 'var(--cta-grad)'; document.body.appendChild(p); const g = getComputedStyle(p).backgroundImage; p.remove();
    const lit = [...m.querySelectorAll('button, a')].filter((e) => e.getClientRects().length && (e.classList.contains('is-lit') || getComputedStyle(e).backgroundImage === g)); return lit.length === 1 ? [] : ['lit keys: ' + lit.length]; },
  doors: () => { const m = document.querySelector('[data-neu-day-morning]'); const rows = [...m.querySelectorAll('[data-dayof-item]')].filter((e) => e.getClientRects().length); if (!rows.length) return ['no rows'];
    return rows.flatMap((e) => { const b = e.getBoundingClientRect(), o = []; if (!/^(BUTTON|A)$/.test(e.tagName)) o.push(e.dataset.dayofItem + ' is a ' + e.tagName); if (b.height < 43.5 || b.width < 43.5) o.push(e.dataset.dayofItem + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); return o; }); },
  // ONE RECIPE (owner 12/29/2026, mockup B): every mark wears the face and the carve its own state is given (--neu-dot-<state>-*, src/theme.js; late is carved as needs)
  dots: () => { const d = [...document.querySelectorAll('[data-neu-day-morning] .neu-light')].filter((e) => e.getClientRects().length); if (d.length < 2) return ['dots: ' + d.length];
    return d.flatMap((e) => { const s = [...e.classList].find((c) => /^is-(done|needs|late|now|open)$/.test(c)); if (!s) return ['dot with no state: ' + e.className]; const k = s.slice(3), c = getComputedStyle(e), p = document.createElement('i');
      // the LED inside a lit key is a light, not a status mark: the plain carve, no glyph (everyStatusMarkIsCarved's exception)
      if (e.closest('.neu-af-cta, .neu-key.is-lit') && e.parentElement.matches('.neu-af-cta, .neu-key.is-lit')) return c.backgroundImage === 'none' && /inset/.test(c.boxShadow) ? [] : ['lit-key LED is painted by hand'];
      p.style.cssText = 'background-image:var(--neu-dot-' + k + '-face);box-shadow:var(--neu-dot-' + (k === 'late' ? 'needs' : k) + '-shadow)'; e.parentElement.appendChild(p);
      const want = getComputedStyle(p), bad = c.backgroundImage !== want.backgroundImage || c.boxShadow !== want.boxShadow || !/inset/.test(want.boxShadow); p.remove(); return bad ? ['dot off its recipe: ' + k] : []; }); },
  ink: () => { const m = document.querySelector('[data-neu-day-morning]'); const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; const L = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const ground = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c[3] > 0.9) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
    const out = []; const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent.trim(); const e = n.parentElement; if (!t || !e.getClientRects().length) continue;
      const cs = getComputedStyle(e); const fg = rgb(cs.color); const bg = ground(e); const a = L(fg), b = L(bg); const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); if (r < (large ? 3 : 4.5)) out.push(t.slice(0, 30) + ' ' + r.toFixed(2)); } return out; },
  fits: () => { const o = []; if (document.documentElement.scrollWidth > document.documentElement.clientWidth) o.push('horizontal overflow');
    const k = document.querySelector('[data-neu-up-first]'); if (!k) return o.concat('no lit key'); const b = k.getBoundingClientRect(); if (b.bottom > innerHeight + 0.5 || b.top < 0) o.push('the lit key is off the first screen: ' + Math.round(b.top) + '-' + Math.round(b.bottom) + ' of ' + innerHeight);
    else for (const [x, y] of [[b.left + b.width / 2, b.top + b.height / 2], [b.left + 12, b.bottom - 4], [b.right - 12, b.bottom - 4]]) { const at = document.elementFromPoint(x, y); if (!at || !k.contains(at)) { o.push('the lit key is covered at ' + Math.round(y) + ' by ' + (at && (at.className || at.tagName))); break; } } return o; },
};
const run = (page, name) => page.evaluate(CHECKS[name], name === 'census' ? OLD : undefined);

const open = async (page, vp, theme) => { await bootMorning(page, vp, { theme }); await goToStage(page, 'The Day'); await settled(page); await page.waitForTimeout(500); };

for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test.describe(`the morning ${vp.width} ${theme}`, () => {
    for (const name of Object.keys(CHECKS)) {
      test(name, async ({ page }) => { await open(page, vp, theme); expect(await run(page, name), name).toEqual([]); });
    }
    test('every row has a keyboard ring that reads', async ({ page }) => {
      await open(page, vp, theme);
      const rows = page.locator('[data-neu-day-morning] [data-dayof-item]'); const n = await rows.count(); expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) { const r = await ringContrast(page, rows.nth(i), 'row ' + i); expect(r.kind, 'row ' + i).not.toBe('none'); expect(r.min, 'row ' + i).toBeGreaterThanOrEqual(3); }
    });
  });
}

// no dead rows: a row marks its check, the weather row opens the rain plan; the count follows (one list)
test('rows are doors: a tick moves the count, the weather row opens the rain plan', async ({ page }) => {
  await open(page, VPS[2], 'dark');
  const rows = page.locator('[data-neu-day-morning] [data-dayof-item]:not([data-dayof-item="weather"])');
  await rows.first().click(); await page.waitForTimeout(300);
  expect(await page.evaluate(CHECKS.count)).toEqual([]);
  expect(await page.locator('[data-neu-day-morning] [data-dayof-item][aria-pressed="true"]').count()).toBeGreaterThan(0);
  await page.locator('[data-neu-day-morning] [data-dayof-item="weather"]').click();
  await expect(page.locator('.sheet').last()).toBeVisible();
});

// RED-PROOF: each fault is put back on the page; its check must name it
const FAULTS = {
  census: () => { const d = document.querySelector('[data-neu-day-morning]'); const e = document.createElement('div'); e.className = 'clock'; e.textContent = '2:23 AM'; d.prepend(e); },
  rainOnce: () => { const r = document.querySelector('[data-neu-day-morning] [data-dayof-item]'); r.insertAdjacentHTML('beforeend', '<small>Cover and a rain fallback set</small>'); },
  count: () => { const lc = document.querySelector('[data-neu-day-morning] [data-neu-day-lc]'); lc.textContent = '0 of 99'; },
  oneLit: () => { const k = document.querySelector('[data-neu-day-morning] [data-dayof-item]'); k.classList.add('is-lit'); },
  doors: () => { const r = document.querySelector('[data-neu-day-morning] [data-dayof-item]'); r.style.height = '30px'; r.style.minHeight = '0'; },
  dots: () => { const d = document.querySelector('[data-neu-day-morning] .neu-light'); d.style.setProperty('background-image', 'none', 'important'); d.style.setProperty('box-shadow', 'none', 'important'); },
  ink: () => { document.querySelectorAll('[data-neu-day-morning] [data-dayof-item]').forEach((e) => { e.style.setProperty('color', getComputedStyle(e.parentElement).backgroundColor, 'important'); e.style.setProperty('opacity', '1'); }); const s = document.createElement('style'); s.textContent = '[data-neu-day-morning] [data-dayof-item] *{color:inherit !important}'; document.head.appendChild(s); },
  fits: () => { const d = document.createElement('div'); d.style.cssText = 'width:' + (innerWidth + 200) + 'px;height:4px'; document.body.appendChild(d); },
};
for (const name of Object.keys(FAULTS)) {
  test('red-proof: ' + name + ' names the fault', async ({ page }) => {
    await open(page, VPS[2], 'dark');
    expect(await run(page, name), 'premise: clean first').toEqual([]);
    await page.evaluate(FAULTS[name]);
    expect((await run(page, name)).length, 'the fault must be named').toBeGreaterThan(0);
  });
}
