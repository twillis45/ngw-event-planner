// Independent measure of the route-line row (reviewer, 12/14/2026). Runs against whichever dist is in this worktree. OUT=abs dir, TAG=before|after.
import { test } from '@playwright/test';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { boot, pasteDrafts, KEPT4, withOptions, TRIP, DESKTOP, IPAD_P, IPAD_L, PHONE, smallControls } from './flightsBuildKit.mjs';
const OUT = process.env.OUT, TAG = process.env.TAG, SHOTS = process.env.SHOTS;
const SKY = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib', '__tests__', 'fixtures', 'skyscanner-bwi-cun.txt'), 'utf8');
test.beforeEach(({}, ti) => { test.skip(ti.project.name !== 'desktop'); });
test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const SIZES = { '1440x900': [DESKTOP, false], '1180x820': [IPAD_L, true], '820x1180': [IPAD_P, true], '390x844': [PHONE, false] };
const EXPIRED = { ...KEPT4[0], expiresAt: '2020-01-01T00:00:00Z' };
const EDGE = [
  { ...KEPT4[1], airline: 'Alaska Airlines and Hawaiian Airlines Joint Service', total: 801, arriveDayOffset: 1, stops: 3, via: ['CLT', 'ATL', 'MIA'], durationMin: 1330, offerId: 'e1',
    back: { ...KEPT4[1].back, arriveDayOffset: 1, stops: 2, via: ['DFW', 'ORD'], durationMin: 1125 } },
  { ...KEPT4[0], offerId: 'e2' }, { ...KEPT4[2], offerId: 'e3' },
];
const SCREENS = {
  compare: (page, v, theme) => boot(page, { ...v, trip: withOptions(KEPT4), theme }),
  drafts: async (page, v, theme) => { const fl = await boot(page, { ...v, theme }); await pasteDrafts(page, fl); return fl; },
  skyscanner: async (page, v, theme) => { const fl = await boot(page, { ...v, theme }); await pasteDrafts(page, fl, SKY); return fl; },
  expired: (page, v, theme) => boot(page, { ...v, trip: withOptions([EXPIRED, KEPT4[1], KEPT4[2]]), theme }),
  chosen: (page, v, theme) => boot(page, { ...v, trip: withOptions(KEPT4.map((o, i) => (i === 1 ? { ...o, status: 'chosen' } : o))), theme }),
  edge: (page, v, theme) => boot(page, { ...v, trip: withOptions(EDGE), theme }),
  nohome: (page, v, theme) => boot(page, { ...v, trip: { ...withOptions(KEPT4), flights: { options: KEPT4 } }, theme }),
};
const read = (page) => page.evaluate(() => {
  const b = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, r: Math.round(r.right * 10) / 10, b: Math.round(r.bottom * 10) / 10 }; };
  const sel = '[data-fare-row], [data-paste-draft]';
  const rows = [...document.querySelectorAll(sel)].map((row) => {
    const price = row.querySelector('.neu-fl-price'); const air = row.querySelector('.neu-fl-air');
    const legs = [...row.querySelectorAll('[data-route-leg]')].map((leg) => {
      const plane = leg.querySelector('[data-route-plane]'); const cs = plane && getComputedStyle(plane);
      return { dir: leg.getAttribute('data-route-leg'), codes: [...leg.querySelectorAll('[data-route-code]')].map((c) => c.textContent.trim()), times: [...leg.querySelectorAll('[data-route-time]')].map((c) => c.textContent.trim()),
        stops: (leg.querySelector('[data-route-stops]') || {}).textContent, dur: (leg.querySelector('[data-route-duration]') || {}).textContent, via: (leg.querySelector('[data-route-via]') || {}).textContent,
        meta: (leg.querySelector('.neu-fl-meta') || {}).textContent, sr: (leg.querySelector('.neu-fl-sr') || {}).textContent, transform: cs && cs.transform, planeBox: b(plane), box: b(leg), metaBox: b(leg.querySelector('.neu-fl-meta')),
        lines: leg.querySelector('.neu-fl-meta') ? Math.round(leg.querySelector('.neu-fl-meta').getBoundingClientRect().height / 15) : 0,
        parts: [...leg.querySelectorAll('[data-route-code],[data-route-time],[data-route-stops],[data-route-duration],[data-route-via]')].map((e) => ({ t: e.textContent.trim(), sw: e.scrollWidth, cw: e.clientWidth, ell: getComputedStyle(e).textOverflow === 'ellipsis' })) };
    });
    const chip = row.querySelector('[data-chip="lowest"]');
    return { air: air && air.textContent, box: b(row), priceBox: b(price), price: price && price.textContent, airBox: b(air), legs, chip: chip && chip.textContent.trim(), chipBox: b(chip), dotBox: b(row.querySelector('[data-chip-dot]')),
      text: row.innerText.replace(/\s+/g, ' ').slice(0, 260), sw: row.scrollWidth, cw: row.clientWidth, tiles: row.querySelectorAll('.neu-fl-mark').length };
  });
  const hdr = document.querySelector('[data-neu-flights]');
  return { rows, docOverflow: document.documentElement.scrollWidth - innerWidth, vh: innerHeight, stage: hdr && hdr.getAttribute('data-flights-stage'), theme: document.documentElement.dataset.theme };
});
for (const [sz, [v, touch]] of Object.entries(SIZES)) for (const theme of ['dark', 'light']) for (const [name, open] of Object.entries(SCREENS)) {
  test.describe(`${TAG} ${sz} ${theme}`, () => { test.use({ hasTouch: touch });
    test(name, async ({ page }) => {
      const fl = await open(page, v, theme); await page.waitForTimeout(500);
      const d = await read(page); d.small = await smallControls(page, 'main.view').catch(() => ['err']);
      fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, `${TAG}__${name}__${sz}__${theme}.json`), JSON.stringify(d, null, 1));
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${TAG}-${name}-${sz}-${theme}.png`) }); }
    });
  });
}
