// Part page (?shell=new&parts=new) → People you're hiring → tap a vendor row: the sheet opens with that card open.
// Known defect on 95c7da3a (parent, 12/1): the card opens scrolled mid-card at 390, name far above the view.
// Records where the vendor's name sits; ok when it is in the viewport. Made-up plan, writes aborted.
//   [WIDTHS=390,1194] node livecheck/partcard-409.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1&shell=new&parts=new';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-partcard'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const EV = { id: 'E2E_TEST_pc409', name: 'E2E_TEST_ Retirement dinner', type: 'Retirement Party', date: d(40), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', guestCount: 60, guestMode: 'count', guestCountSource: 'host', budget: [], guests: [], timeline: [],
  vendors: [{ id: 'v-a', name: 'Alder Rentals', category: 'Rentals', status: 'Quoted' }, { id: 'v-b', name: 'Birch Sound', category: 'DJ', status: 'Quoted' }, { id: 'v-cat', name: 'Example Rotisserie', contactName: 'Pat Example', category: 'Catering', status: 'Contracted', coiStatus: 'required' }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const W of WIDTHS) for (const who of ['Example Rotisserie', 'Alder Rentals']) { const r = { W, who }; const posts = [];
    const c = await b.newContext({ viewport: { width: W, height: H[W] }, hasTouch: W < 1300, isMobile: W < 700, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m); return rt.abort(); });
    await c.addInitScript((e) => { if (localStorage.getItem('ngw-hostv2-custom-events')) return; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      let opened = false; const sr = p.locator('[data-shell-row]:visible, .srail-row:visible').filter({ hasText: /People you’re hiring/ }); if (await sr.count()) { await sr.first().click(); opened = true; }
      if (!opened) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }); await t.first().click(); await p.waitForTimeout(500); await p.locator('[data-yp-section]:visible').filter({ hasText: /People you’re hiring/ }).first().click(); }
      await p.waitForTimeout(1500); r.part = await p.evaluate(() => (document.querySelector('[data-part]') || {}).getAttribute ? document.querySelector('[data-part]').getAttribute('data-part') : null);
      const rows = p.locator('[data-part] button:visible, [data-part] [role=button]:visible').filter({ hasText: who }); r.rows = await rows.count();
      if (r.rows) { await rows.first().scrollIntoViewIfNeeded(); await rows.first().click();
        await p.locator('.sheet[role="dialog"] .vcard.open').filter({ hasText: who }).first().waitFor({ timeout: 8000 }); await p.waitForTimeout(1200);
        Object.assign(r, await p.evaluate((w) => { const card = document.querySelector('.sheet[role="dialog"] .vcard.open'); const nm = [...card.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim() === w) || card;
          const bb = nm.getBoundingClientRect(), cb = card.getBoundingClientRect(); return { nameTop: Math.round(bb.top), cardTop: Math.round(cb.top), cardH: Math.round(cb.height), vh: innerHeight, inView: bb.top >= 0 && bb.bottom <= innerHeight }; }, who)); }
      await p.screenshot({ path: path.join(OUT, `${W}-${who.split(' ')[0]}.jpg`), type: 'jpeg', quality: 50 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
    r.errs = errs; r.posts = posts.length; r.ok = !!r.inView && !errs.length && !r.error; res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log(`DONE ${res.filter((x) => x.ok).length}/${res.length} ok`); await b.close(); })();
