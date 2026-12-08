// #519 (venue address search keeps its rows and says when a lookup fails; v2026.12.07.5) live check, signed out, every
// non-GET aborted. The address lookup (OpenStreetMap Nominatim) is answered INSIDE THIS TEST BROWSER only, as the PR's own
// spec does: no real geocoder request is made. Made-up plan "E2E_TEST_ Game night", made-up address "8100 Example Way".
// At 390x844 and 1194x834 (dark). On the Venue sheet's address box:
//  L1 a failed lookup (429 HTML) → the calm line "We couldn’t look that up. Type the address and we’ll save it as typed." and no rows
//  L2 an honest empty list → no failure line
//  L3 three rows (a normal city, a suburb-only row, a row with no ISO state) → three suggestion rows are listed
//  L4 an older, slower answer does not replace a newer list (two requests, the first held back)
// BEFORE: .07.4 or earlier would show no line on a failure (an empty list). Not recorded (ships already); checked against the PR.
// Usage: node livecheck/b519.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b519';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const CALM = 'We couldn’t look that up. Type the address and we’ll save it as typed.';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EVENT = { id: 'e2e-test-venue-rows', name: 'E2E_TEST_ Game night', type: 'Game Night', date: dateIn(12), time: '19:00', recordKind: 'host_event', venue: 'Backyard', venueKind: 'home', venueConfirmed: true,
  venueCity: 'Greenbelt', venueState: 'MD', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', budget: [], vendors: [], guests: [] };
const row = (address, extra = {}) => ({ lat: '38.9900', lon: '-76.8800', name: '', category: 'place', type: 'house', display_name: "Example, Greenbelt, Prince George's County, Maryland, 20770, United States",
  address: { road: 'Example Way', state: 'Maryland', postcode: '20770', country: 'United States', country_code: 'us', ...address }, ...extra });
const NORMAL = row({ house_number: '8100', city: 'Greenbelt', 'ISO3166-2-lvl4': 'US-MD' });
const SUBURB = row({ house_number: '8102', suburb: 'Springhill Lake', 'ISO3166-2-lvl4': 'US-MD' });
const NO_ISO = row({ house_number: '8104', city: 'Greenbelt' });
const rows = []; let bad = 0; const allErrs = []; let sends = 0; let realLookups = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const wide = (w) => w >= 1024;

async function run(b, vp, lookup) {
  const w = vp[0]; const ctx = await b.newContext({ viewport: { width: w, height: vp[1] }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} ` + String(e.stack || e.message).slice(0, 300)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (/nominatim\.openstreetmap\.org/.test(u.host)) { if (!lookup) { realLookups++; return r.abort(); } return lookup(r); }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); } return r.continue(); });
  await p.addInitScript((e) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVENT);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2500);
  if (wide(w)) await p.locator('[data-side-section="venue"]').first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-section="venue"]').first().click({ timeout: 8000 }); }
  await p.waitForTimeout(1200);
  const kit = p.locator('[data-parts-kit="venue"]:not([data-under])');
  await kit.getByRole('button', { name: 'More', exact: true }).first().click({ timeout: 6000 }); await p.waitForTimeout(500);
  await p.getByText('Everything on one page').first().click({ timeout: 6000 }); await p.waitForTimeout(1000);
  const box = p.locator('.sheet input[data-venue-field]:visible').first(); await box.click({ timeout: 6000 }); await box.fill('');
  return { ctx, p, box };
}
const sugs = (p) => p.locator('.sheet [data-venue-suggestion]');

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w;
    { let err = null, line = null, n = null; const { ctx, p, box } = await run(b, vp, (r) => r.fulfill({ status: 429, contentType: 'text/html', body: '<html>Too many requests</html>' })).catch((e) => { err = String(e.message).split('\n')[0].slice(0, 140); return {}; });
      if (p) { try { await p.keyboard.type('8100 Example Way', { delay: 5 }); await p.waitForTimeout(1800); line = flat(await p.locator('.sheet [data-lookup-failed]').first().innerText({ timeout: 4000 }).catch(() => null)) || null; n = await sugs(p).count(); await p.screenshot({ path: `${OUT}/L1-failed-${w}.png` }); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
      rec(`L1 failed lookup says so, no rows ${at}`, !err && line === CALM && n === 0, { err, line, rows: n }); }
    { let err = null, line = null, n = null; const { ctx, p } = await run(b, vp, (r) => r.fulfill({ status: 200, json: [] })).catch((e) => { err = String(e.message).split('\n')[0].slice(0, 140); return {}; });
      if (p) { try { await p.keyboard.type('8100 Example Way', { delay: 5 }); await p.waitForTimeout(1800); n = await p.locator('.sheet [data-lookup-failed]').count(); await p.screenshot({ path: `${OUT}/L2-empty-${w}.png` }); line = n; } catch (e) { err = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
      rec(`L2 empty list shows no failure line ${at}`, !err && line === 0, { err, failureLines: line }); }
    { let err = null, n = null, texts = []; const { ctx, p } = await run(b, vp, (r) => r.fulfill({ status: 200, json: [NORMAL, SUBURB, NO_ISO] })).catch((e) => { err = String(e.message).split('\n')[0].slice(0, 140); return {}; });
      if (p) { try { await p.keyboard.type('8100 Example Way', { delay: 5 }); await sugs(p).first().waitFor({ timeout: 6000 }); n = await sugs(p).count(); texts = (await sugs(p).allInnerTexts()).map(flat).map((t) => t.slice(0, 70)); await p.screenshot({ path: `${OUT}/L3-rows-${w}.png` }); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
      rec(`L3 three rows listed ${at}`, !err && n === 3, { err, rows: n, texts }); }
    { let err = null, texts = [], k = 0, release; const gate = new Promise((r) => { release = r; }); const STALE = row({ house_number: '1', city: 'Greenbelt', 'ISO3166-2-lvl4': 'US-MD' });
      const { ctx, p } = await run(b, vp, async (r) => { const j = ++k; if (j === 1) { await gate; return r.fulfill({ status: 200, json: [STALE] }); } await r.fulfill({ status: 200, json: [NORMAL] }); release(); }).catch((e) => { err = String(e.message).split('\n')[0].slice(0, 140); return {}; });
      if (p) { try { await p.keyboard.type('8100 Example', { delay: 5 }); await p.waitForTimeout(1500); await p.keyboard.type(' Way', { delay: 5 }); await p.waitForTimeout(3000); texts = (await sugs(p).allInnerTexts()).map(flat).map((t) => t.slice(0, 70)); await p.screenshot({ path: `${OUT}/L4-order-${w}.png` }); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 140); } await ctx.close(); }
      rec(`L4 an older slower answer does not replace the newer list ${at}`, !err && texts.length > 0 && !texts.some((t) => /^1 /.test(t) || /\b1 Example Way/.test(t)), { err, requests: k, rows: texts }); }
  }
  rec('E errors, sends and real lookups', allErrs.length === 0 && sends === 0 && realLookups === 0, { errs: allErrs.slice(0, 4), sends, realLookups, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
