// Shared helpers for the canvas-to-preview board specs (?neu=1): boot a made-up plan, open a section, and MEASURE
// (controls 44px, no sideways scroll, text 4.5:1 / one lit key / nothing covered from neuAudit R5-R7). Not a spec.
import { expect, settled, openSectionByName } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import { readFileSync } from 'node:fs';

export const bootNeu = async (page, plan, { section = null, query = '&neu=1' } = {}) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new' + query); await settled(page);
  if (section) { await openSectionByName(page, section); await page.waitForTimeout(800); }
};
const { phoneMax } = JSON.parse(readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).breakpoint;
export const phone = (page) => page.viewportSize().width <= phoneMax;
// every visible control inside `scope` is at least 44px each way
export const tapTargets = async (page, scope, skip = null) => {
  const small = await page.locator(scope).first().evaluate((root, skipSel) => [...root.querySelectorAll('button, a[href], input, select, textarea, [role="tab"]')]
    .filter((el) => !(skipSel && el.matches(skipSel)))
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]'))
    .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44 || x.w < 44), skip);
  expect(small, 'controls under 44px in ' + scope).toEqual([]);
};
export const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
// text contrast, one lit key, nothing covered on the scope (neuAudit's R5, R6, R7)
export const inkAndLight = async (page, scope, rules = /^R[567]\b/) => {
  await page.locator(scope).first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const out = (await neuAudit(page, scope)).filter((l) => rules.test(l));
  expect(out, 'contrast / lit key / covered on ' + scope).toEqual([]);
};
