// #330 the kit's Import a list (hostv2 ?guests=kit): pick a CSV of made-up example.com guests, read the preview,
// Bring them in, check the list, Undo last import, check the list again. Escape/Back closing the whole kit is in 006820cb/notes.md.
//   node livecheck/import-flow-0068.cjs <outdir>
// Signed out; seeded E2E_TEST_ plan in this browser only; writes aborted (local saves only). Nothing sent.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = ((process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-imp2'); fs.mkdirSync(OUT, { recursive: true });
const CSV = path.resolve(__dirname, 'fixtures/import-4rows.csv');
const ev = { id: 'E2E_TEST_impf', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', guestMode: 'list', guestCount: 2, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-09', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com', rsvp: 'pending' }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h, touch, scheme, variant] of [[390, 844, true, 'dark', 'adaNoEmail'], [390, 844, true, 'dark', 'adaSameEmail'], [1194, 834, true, 'dark', 'adaNoEmail'], [1440, 900, false, 'dark', 'adaNoEmail']]) {
    const vp = `${w}x${h}-${scheme}-${variant}`; const errs = [], blocked = []; const out = { vp };
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, timezoneId: 'America/New_York' });
    await ctx.route('**/*', (rt) => { const m = rt.request().method(); if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(m)) { blocked.push(m + ' ' + new URL(rt.request().url()).pathname); return rt.abort(); } return rt.continue(); });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    const stored = () => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((g) => g.name + (g.email ? ' <' + g.email + '>' : '') + (g.phone ? ' ☎' : '')));
    try {
      const seed = variant === 'adaSameEmail' ? { ...ev, guests: [{ ...ev.guests[0], email: 'ada.pine@example.com' }, ev.guests[1]] } : ev;
      await p.goto(U); await p.evaluate((e) => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }, seed);
      await p.goto(U + '&elegant=1&guests=kit&theme=' + scheme, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      if (await p.locator('.srail-row', { hasText: /Guests/ }).count()) await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1300); await p.locator('.gk button').filter({ hasText: /^⋯$/ }).first().click(); await p.waitForTimeout(500); await p.locator('button').filter({ hasText: /^Import a list$/ }).first().click(); await p.waitForTimeout(900);
      out.before = await stored();
      await p.locator('[data-import-sheet] input[type=file]').setInputFiles(CSV); await p.waitForTimeout(1200);
      out.preview = (await p.locator('[data-import-preview]').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      await p.screenshot({ path: path.join(OUT, vp + '-preview.jpg'), type: 'jpeg', quality: 60 });
      await p.locator('[data-import-sheet] button').filter({ hasText: /^Bring them in$/ }).click(); await p.waitForTimeout(1200);
      out.afterBring = await stored(); out.past = await p.locator('[data-past-import]').allInnerTexts().then((a) => a.map((x) => x.replace(/\s+/g, ' ').trim()));
      await p.screenshot({ path: path.join(OUT, vp + '-brought.jpg'), type: 'jpeg', quality: 60 });
      out.line = (await p.locator('.gk').getByText(/added|updated/).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      const u1 = p.locator('.gk button').filter({ hasText: /^Undo$/ }); const u2 = p.locator('[data-import-sheet] button').filter({ hasText: /^Undo last import$/ });
      if (await u1.count()) await u1.first().click(); else await u2.first().click(); await p.waitForTimeout(1200);
      out.afterUndo = await stored();
    } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 160); }
    out.errs = errs; out.blocked = [...new Set(blocked)]; out.sideways = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => null);
    const added = (out.afterBring || []).length - (out.before || []).length;
    out.checks = { preview: /3 of 4 rows read cleanly/.test(out.preview || ''), added2: added === 2 && (out.afterBring || []).some((x) => /^Kim Lee/.test(x)) && (out.afterBring || []).some((x) => /^Lou Ray/.test(x)),
      adaOnce: (out.afterBring || []).filter((x) => /^Ada Pine/.test(x)).length === 1, undoRestores: JSON.stringify(out.afterUndo) === JSON.stringify(out.before) };
    out.ok = !out.error && Object.values(out.checks).every(Boolean) && !errs.length && out.sideways <= 0;
    res.push(out); console.log(JSON.stringify(out).slice(0, 1100)); await ctx.close(); }
  await b.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); })();
