// A measuring tool, not a check: skips unless DM_AUDIT=1. Writes review-artifacts/day-morning/audit-<theme>-<w>.json and a shot of the morning.
import fs from 'node:fs';
import { test, expect, goToStage, settled } from './fixtures.mjs';
import { bootMorning } from './theMorningFixture.mjs';
test.skip(!process.env.DM_AUDIT, 'a measuring tool: set DM_AUDIT=1');
const OUT = new URL('../review-artifacts/day-morning/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.DM_TAG || 'before';
const VPS = [1440, 1180, 820, 390].map((w) => ({ width: w, height: w === 1440 ? 900 : w === 1180 ? 820 : w === 820 ? 1180 : 844 }));

const measure = () => {
  const main = document.querySelector('[data-neu-day-morning]');
  if (!main) return { err: 'no [data-neu-day-morning]' };
  const R = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y + scrollY), w: Math.round(b.width), h: Math.round(b.height) }; };
  const visible = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const all = [...main.querySelectorAll('*')].filter(visible);
  const classes = {}; all.forEach((e) => [...e.classList].forEach((c) => { classes[c] = (classes[c] || 0) + 1; }));
  const old = Object.keys(classes).filter((c) => !/^neu-|^wx-glyph$/.test(c));
  const rows = [...main.querySelectorAll('[data-dayof-item]')].filter(visible).map((e) => ({ key: e.dataset.dayofItem, tag: e.tagName, ...R(e), cls: e.className, text: e.innerText.replace(/\s+/g, ' ').slice(0, 90), sub: (() => { const s = e.querySelector('small'); return s ? { fs: getComputedStyle(s).fontSize, color: getComputedStyle(s).color } : null; })() }));
  const rainRe = /rain|wet|drizzle|shower/i;
  const rain = [];
  const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent.trim(); if (t && rainRe.test(t) && visible(n.parentElement)) rain.push({ text: t.slice(0, 120), in: n.parentElement.closest('[data-day-weather],[data-neu-day-list],[data-neu-up-first],.neu-day-chips,.neu-day-chip,button')?.className || n.parentElement.className }); }
  const dots = [...main.querySelectorAll('.neu-light')].filter(visible).map((e) => { const cs = getComputedStyle(e); return { cls: e.className, ...R(e), bg: cs.backgroundColor, img: cs.backgroundImage.slice(0, 40) }; });
  const type = (sel) => { const e = main.querySelector(sel) || document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return { fs: cs.fontSize, fw: cs.fontWeight, ff: cs.fontFamily.slice(0, 30), color: cs.color, text: e.innerText.slice(0, 40) }; };
  const targets = [...main.querySelectorAll('button, a, [role=button]')].filter(visible).map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40), cls: String(e.className).slice(0, 40), ...R(e) }));
  const clock = document.querySelector('[data-neu-day-morning] .clock, .clock');
  const lit = (() => { const probe = document.createElement('div'); probe.style.backgroundImage = 'var(--cta-grad)'; document.body.appendChild(probe); const l = getComputedStyle(probe).backgroundImage; probe.remove(); return [...main.querySelectorAll('button, a')].filter((e) => visible(e) && (getComputedStyle(e).backgroundImage === l || e.classList.contains('is-lit') || e.classList.contains('cta'))).map((e) => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30) + ' <' + String(e.className).slice(0, 30) + '>'); })();
  return { doc: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }, counts: [...main.querySelectorAll('.neu-day-lc, .neu-live-count')].map((e) => e.innerText), classes, old, rows, rain, dots, clock: clock && { ...R(clock), text: clock.innerText, fs: getComputedStyle(clock).fontSize }, type: { eyebrow: type('.eyebrow'), clock: type('.clock'), rowT: type('.neu-day-row-t'), rowSmall: type('.neu-day-row-d'), label: type('.neu-day-lt'), wx: type('.neu-day-wx-line'), key: type('[data-neu-up-first]') }, targets, lit, text: main.innerText.replace(/\n+/g, ' | ').slice(0, 1500) };
};

for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test(`audit ${TAG} ${theme} ${vp.width}`, async ({ page }) => {
    await bootMorning(page, vp, { theme });
    if (vp.width >= 1024) { /* wide shell: The Day is a rail entry */ }
    await goToStage(page, 'The Day'); await settled(page); await page.waitForTimeout(600);
    const m = await page.evaluate(measure);
    fs.writeFileSync(`${OUT}audit-${TAG}-${theme}-${vp.width}.json`, JSON.stringify(m, null, 1));
    await page.screenshot({ path: `${OUT}shot-${TAG}-${theme}-${vp.width}.png`, fullPage: true });
    expect(m.err, m.err).toBeUndefined();
  });
}
