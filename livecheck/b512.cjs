// #512 (a guest's late allergy reopens Food; v2026.12.06.9) live check, read-only on hostv2, signed out (every non-GET
// aborted; Sentry / Turnstile listed, not counted). Made-up local plan "E2E_TEST_ Supper" (Dinner Party, list mode):
// dietary needs already noted (dietaryNoted: true), the host's own tally Shellfish 0, and two guest replies after it,
// one with allergens ["Shellfish"], one with needs "Celiac". At 390 and 1194 (dark):
//  D1 the Food page's dietary step is open again and names the reply: "New from a reply: shellfish" (and gluten-free)
//  D2 "That’s everyone — noted" is offered to note it again
//  D3 the food section row is not Done
//  E  0 page errors, 0 app sends
// Screenshots of the reopened step (food-*.png, path-*.png). Usage: node livecheck/b512.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b512';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = { id: 'e2e-test-late-allergy', name: 'E2E_TEST_ Supper', type: 'Thanksgiving Hosting', createdAt: new Date().toISOString(), date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX', guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', totalBudget: 60000,
  budget: [], vendors: [], timeline: [], foodChoices: ALL_SET, dietaryNoted: true, dietCounts: { Shellfish: 0 },
  guests: [
    { id: 'g1', name: 'Casey Example', email: 'casey@example.com', rsvp: 'Yes' },
    { id: 'g2', name: 'Robin Example', email: 'robin@example.com', rsvp: 'Yes', allergens: ['Shellfish'] },
    { id: 'g3', name: 'Jamie Example', email: 'jamie@example.com', rsvp: 'Yes', needs: 'Celiac' },
    { id: 'g4', name: 'Drew Example', email: 'drew@example.com', rsvp: 'Yes' },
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
async function foodRowState(p, w) {
  if (wide(w)) return p.locator('[data-side-section="food"] [data-yp-state]').first().getAttribute('data-yp-state').catch(() => null);
  await p.keyboard.press('Escape').catch(() => {}); await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click().catch(() => {}); await p.waitForTimeout(400);
  return p.locator('[data-your-plan] [data-yp-section="food"] [data-yp-state]').first().getAttribute('data-yp-state').catch(() => null);
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w; const { ctx, p } = await boot(b, vp); let err = null, page = '', path = '', noted = 0, state = null;
    try { await openFood(p, w);
      page = flat(await p.locator('[data-parts-kit="food"]:not([data-under])').innerText({ timeout: 8000 }));
      await p.screenshot({ path: `${OUT}/food-${w}.png` });
      noted = await p.getByRole('button', { name: /That.s everyone — noted/ }).count();
      const stf = p.locator('[data-parts-kit="food"]:not([data-under])').getByRole('button', { name: /start to finish/i }).first();
      if (await stf.count()) { await stf.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
        path = flat(await p.locator('[data-parts-kit="food"]:not([data-under])').innerText().catch(() => ''));
        const dr = p.locator('[data-parts-kit="food"]:not([data-under])').getByText(/Dietary/i).first(); if (await dr.count()) { await dr.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(400); }
        await p.screenshot({ path: `${OUT}/path-${w}.png` }); noted += await p.getByRole('button', { name: /That.s everyone — noted/ }).count();
        const dn = p.locator('[data-parts-kit="food"]:not([data-under])').getByRole('button', { name: /Dietary needs/i }).first(); if (await dn.count()) { await dn.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/dietary-${w}.png` });
          const t = flat(await p.evaluate(() => document.body.innerText)); noted += /That.s everyone — noted/.test(t) ? 1 : 0; if (!path.includes('New from a reply')) path += ' || ' + (t.match(/.{0,80}New from a reply.{0,80}/) || [''])[0]; } }
      state = await foodRowState(p, w);
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); await p.screenshot({ path: `${OUT}/ERR-${w}.png` }).catch(() => {}); }
    const all = page + ' ' + path; const nfr = (all.match(/New from a reply[^.·|]{0,60}/i) || [null])[0];
    rec(`D1 dietary step reopens, names shellfish ${at}`, !err && /New from a reply/i.test(all) && /shellfish/i.test(nfr || ''), { err, newFromReply: nfr, glutenNamed: /gluten/i.test(nfr || '') || /gluten-free/i.test(all) });
    rec(`D2 "That’s everyone — noted" offered ${at}`, !err && noted > 0, { noted });
    rec(`D3 Food row not Done ${at}`, !err && state && state !== 'done', { foodRow: state });
    fs.writeFileSync(`${OUT}/text-${w}.txt`, page + '\n\n' + path);
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 6), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
