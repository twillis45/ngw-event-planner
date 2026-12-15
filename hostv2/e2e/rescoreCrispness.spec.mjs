// RESCORE-MISC crispness numbers (independent scorer, 12/15/2026). Not a product spec: it MEASURES the edge of the Money plate
// and the Flights plate from screenshot pixels, dark vs light, DPR 1 and 2 (CR_DPR), and SAVES crops + crispness.json.
// Owner 12/15 15:26: "dark-theme panel edges look softer than light, esp. the lit top-right edge".
//   CR_DPR=2 CR_OUT=<abs dir> ./scripts/pwslot.sh npx playwright test e2e/rescoreCrispness.spec.mjs --project=desktop --retries=0
// Method (per edge: top, right, top-right corner): sample the pixel profile along the edge NORMAL from 12 css px outside to 12 css px
// inside, averaged over 40 device px along the edge (the corner: the 45-degree ray out of the corner arc's centre, averaged over +/-4 deg).
//   level_out = mean of the profile 3..5 css px outside the edge;  level_in = mean 6..10 css px inside (the plate face);
//   hairline peak = the sample within +/-3 css px of the edge that deviates most from level_in (relative luminance Y, linear).
//   rise 10-90 (device px) = distance between the 10% and 90% points of the climb from level_out to the hairline peak;
//   peak contrast = WCAG ratio (Ymax+.05)/(Ymin+.05) of the peak against the face, and against the outside.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { test } from './fixtures.mjs';
import { settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import { boot as flBoot, KEPT4, withOptions } from './flightsBuildKit.mjs';

const DPR = +(process.env.CR_DPR || 1);
const OUT = process.env.CR_OUT || '/tmp/rescore-crisp';
fs.mkdirSync(OUT, { recursive: true });
test.use({ deviceScaleFactor: DPR });

const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const MONEYPLAN = { id: 'e2e-sm', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' }, totalBudget: 2000, vendors: V };

const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const Y = (p, i) => 0.2126 * lin(p.data[i]) + 0.7152 * lin(p.data[i + 1]) + 0.0722 * lin(p.data[i + 2]);
const at = (p, x, y) => { x = Math.max(0, Math.min(p.width - 1, Math.round(x))); y = Math.max(0, Math.min(p.height - 1, Math.round(y))); return Y(p, (y * p.width + x) * 4); };
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// profile: f(t) gives Y at t device px along the normal (t<0 outside, t>0 inside); returns metrics
function metrics(f) {
  const D = DPR, lo = Math.round(-12 * D), hi = Math.round(12 * D); const prof = []; for (let t = lo; t <= hi; t++) prof.push([t, f(t)]);
  const win = (a, b) => prof.filter(([t]) => t >= a * D && t <= b * D).map(([, v]) => v);
  const out = mean(win(-5, -3)), inn = mean(win(6, 10));
  const near = prof.filter(([t]) => Math.abs(t) <= 3 * D);
  let peak = near[0]; for (const q of near) if (Math.abs(q[1] - inn) > Math.abs(peak[1] - inn)) peak = q;
  // 10-90 rise of the climb from level_out to the peak, walking from the outside toward the peak
  const from = out, to = peak[1], span = to - from; let t10 = null, t90 = null;
  if (Math.abs(span) > 1e-4) for (const [t, v] of prof) { if (t > peak[0]) break; const fr = (v - from) / span; if (t10 === null && fr >= 0.1) t10 = t; if (t90 === null && fr >= 0.9) t90 = t; }
  return { levelOut: +out.toFixed(4), levelIn: +inn.toFixed(4), peakY: +peak[1].toFixed(4), peakAtDevPx: peak[0], rise10_90DevPx: t10 !== null && t90 !== null ? Math.max(0, t90 - t10) : null,
    peakVsFace: +ratio(peak[1], inn).toFixed(3), peakVsOutside: +ratio(peak[1], out).toFixed(3), faceVsOutside: +ratio(inn, out).toFixed(3) };
}
function measure(png, box, radius) {
  const D = DPR, L = box.x * D, T = box.y * D, R = (box.x + box.width) * D, B = (box.y + box.height) * D, rad = radius * D;
  const avg = (fn) => (t) => mean(Array.from({ length: 40 }, (_, k) => fn(t, k - 20)));
  const topX = (L + R) / 2, rightY = (T + B) / 2;
  const top = metrics(avg((t, k) => at(png, topX + k, T + t)));
  const right = metrics(avg((t, k) => at(png, R - t, rightY + k)));
  // top-right corner: ray from the arc centre (R-rad, T+rad) toward up-right; t=0 is the arc, t>0 inside (toward the centre)
  const cx = R - rad, cy = T + rad;
  const corner = metrics((t) => mean([-4, -2, 0, 2, 4].map((deg) => { const a = (-45 + deg) * Math.PI / 180; const d = rad - t; return at(png, cx + d * Math.cos(a), cy + d * Math.sin(a)); })));
  return { top, right, corner };
}
// the plate = the largest raised element (first shadow layer is an outer one, radius >= 8, width >= 240) among the root and its descendants
async function plate(page, sel) {
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200);
  const info = await page.locator(sel).first().evaluate((root) => {
    let best = null;
    for (const el of [root, ...root.querySelectorAll('*')]) {
      const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      if (cs.boxShadow === 'none' || r.width < 240 || r.height < 60 || parseFloat(cs.borderTopRightRadius) < 8) continue;
      const first = cs.boxShadow.slice(0, cs.boxShadow.indexOf(',', cs.boxShadow.indexOf(')'))); if (/inset/.test(first)) continue; // a RAISED plate: first layer is an outer shadow
      if (r.top < 0 || r.right > innerWidth) continue;
      if (!best || r.width * r.height > best.area) best = { area: r.width * r.height, x: r.x, y: r.y, width: r.width, height: r.height, radius: parseFloat(cs.borderTopRightRadius) || 0, shadow: cs.boxShadow.slice(0, 700), bg: cs.backgroundColor, cls: el.className.toString().slice(0, 80) };
    }
    return best;
  });
  return info;
}
async function grab(page, info, name) {
  const buf = await page.screenshot({ type: 'png' }); fs.writeFileSync(`${OUT}/${name}-full.png`, buf);
  const png = PNG.sync.read(buf); const m = measure(png, info, info.radius);
  // 48x48 css px crop of the top-right corner for a 4x look
  const cx = Math.max(0, info.x + info.width - 36), cy = Math.max(0, info.y - 12);
  await page.screenshot({ path: `${OUT}/${name}-corner.png`, clip: { x: cx, y: cy, width: 48, height: 48 } });
  return m;
}
const results = [];
const run = (kind, th, boot, sel) => test(`crisp ${kind} ${th} dpr${DPR}`, async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await boot(page, th); await page.waitForTimeout(900);
  const info = await plate(page, sel); const name = `${kind}-${th}-dpr${DPR}`; const m = await grab(page, info, name);
  fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ kind, theme: th, dpr: DPR, plate: info, ...m }, null, 1));
});
const bootMoney = async (page, th) => {
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', t);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [MONEYPLAN, th]);
  await page.goto(`?elegant=1&parts=new&shell=new&neu=1&theme=${th}&noanalytics=1`); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400); await openSectionByName(page, 'Your money');
};
const bootFlights = async (page, th) => { await flBoot(page, { w: 1440, h: 900, trip: withOptions(KEPT4), theme: th }); };
for (const th of ['dark', 'light']) { run('money', th, bootMoney, 'section[data-part]'); run('flights', th, bootFlights, '[data-neu-flights]'); }
