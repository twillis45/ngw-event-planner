const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b518';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = { id: 'e2e-test-one-reader', name: 'E2E_TEST_ Supper', type: 'Thanksgiving Hosting', createdAt: new Date().toISOString(), date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', totalBudget: 60000,
  budget: [], vendors: [], timeline: [], foodChoices: ALL_SET,
  guests: [
    { id: 'g1', name: 'Ana Example', email: 'ana@example.com', rsvp: 'Yes', allergens: ['Peanut'], plusOneNeeds: 'shellfish allergy' },
    { id: 'g2', name: 'Ben Example', email: 'ben@example.com', rsvp: 'Yes', needs: 'severe nut allergy' },
    { id: 'g3', name: 'Cy Example', email: 'cy@example.com', rsvp: 'No', needs: 'severe nut allergy' },
    { id: 'g4', name: 'Dee Example', email: 'dee@example.com', rsvp: 'Yes', needs: 'nutmeg in the pie' },
    { id: 'g5', name: 'Eli Example', email: 'eli@example.com', rsvp: 'Yes', needs: 'celiac' },
  ] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.stack || e.message).slice(0, 300)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await p.goto(BASE + '?noanalytics=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
const wide = (w) => w >= 1024;
async function openFood(p, w) {
  if (wide(w)) await p.locator('[data-side-section="food"]').first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-section="food"]').first().click({ timeout: 8000 }); }
  await p.waitForTimeout(1200);
}

// #518 (one reader of a guest's allergies) live check, read-only, signed out. Fixture, all @example.com:
//  Ana (yes): allergen Peanut + a plus-one with "shellfish allergy"; Ben (yes): "severe nut allergy"; Cy (NO): "severe nut allergy";
//  Dee (yes): "nutmeg in the pie" (names no allergen); Eli (yes): "celiac".
// Expected after #518 in Food's Dietary needs sheet ("Active"): Nut allergy 2 (Ana + Ben; Cy said no; nutmeg is not a nut),
// Shellfish 1 (Ana's plus-one), Gluten-free 1 (Eli). No BEFORE exists (this ships already); values are checked against the PR's rules.
// Usage: node livecheck/b518.cjs <outdir>
(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w; const { ctx, p } = await boot(b, vp); let err = null, counts = {}, text = '';
    try { await openFood(p, w);
      const kit = p.locator('[data-parts-kit="food"]:not([data-under])');
      await kit.getByRole('button', { name: /start to finish/i }).first().click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(800);
      await kit.getByRole('button', { name: /Dietary needs/i }).first().click({ timeout: 6000 }); await p.waitForTimeout(1200);
      text = flat(await p.evaluate(() => document.body.innerText));
      const act = (text.match(/Active — \d+ guests?(.{0,200})/) || [])[0] || '';
      for (const k of ['Nut allergy', 'Shellfish', 'Gluten-free', 'Vegan', 'Vegetarian']) { const m = new RegExp(k + '\\s+(?:[−-]\\s*)?(\\d+)').exec(act); if (m) counts[k] = Number(m[1]); }
      counts._active = act.slice(0, 120);
      await p.screenshot({ path: `${OUT}/dietary-${w}.png` });
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); await p.screenshot({ path: `${OUT}/ERR-${w}.png` }).catch(() => {}); }
    rec(`R1 Nut allergy counts Ana + Ben only (Cy said no; nutmeg is not a nut) ${at}`, !err && counts['Nut allergy'] === 2, { err, counts });
    rec(`R2 plus-one's shellfish counted as a head ${at}`, !err && counts['Shellfish'] === 1, { shellfish: counts['Shellfish'] });
    rec(`R3 celiac counts as gluten-free ${at}`, !err && counts['Gluten-free'] === 1, { glutenFree: counts['Gluten-free'] });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 4), sends });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
