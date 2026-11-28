// Keyboard pass on hostv2 ?guests=kit at 1440: visible focus on every Tab stop, focus moves into each sheet,
// Tab stays inside the open sheet, closing the sheet (Done, by keyboard) returns focus to its opener. Note .gk itself is role=dialog aria-modal, so 'in sheet' means inside .gk-sheet. Signed out; writes aborted.
//   node livecheck/kit-keys-0068.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = ((process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-keys'); fs.mkdirSync(OUT, { recursive: true });
const T = '2026-11-20T15:00:00.000Z'; const G = (id, name, x = {}) => ({ id, name, rsvp: 'pending', invitedAt: T, ...x });
const ev = { id: 'E2E_TEST_ky', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', guestMode: 'list', guestCount: 4, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-09', invitesSentAt: T, vendors: [], budget: [], timeline: [],
  guests: [G('g1', 'Ada Pine', { rsvp: 'Yes', email: 'ada.pine@example.com' }), G('g2', 'Bo Reed'), G('g3', 'Cy Lark'), G('g4', 'Di Moss')] };
const focusInfo = (p) => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return { tag: 'BODY' };
  const cs = getComputedStyle(e); const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
  const sheet = e.closest('.gk-sheet'); return { tag: e.tagName, name: (e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().slice(0, 30), ring: !!ring, inSheet: !!sheet }; });
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/New_York' });
  await c.route('**/*', (rt) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(rt.request().method()) ? rt.abort() : rt.continue());
  const p = await c.newPage(); p.setDefaultTimeout(7000); const R = { stops: [], sheets: [] };
  await p.goto(U); await p.evaluate((e) => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }, ev);
  await p.goto(U + '&elegant=1&guests=kit&theme=light', { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
  if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
  await p.waitForTimeout(1200);
  R.kitOpenFocus = await focusInfo(p); R.kitOpenFocusInKit = await p.evaluate(() => !!document.activeElement.closest('.gk'));
  // 1) Tab through the kit page: every stop inside .gk must show a ring
  await p.locator('.gk h1, .gk h2').first().click({ position: { x: 2, y: 2 } }).catch(() => {});
  for (let i = 0; i < 30; i++) { await p.keyboard.press('Tab'); const f = await focusInfo(p); const inKit = await p.evaluate(() => !!document.activeElement.closest('.gk')); if (inKit) R.stops.push(f); }
  // 2) Sheets: open by keyboard (focus opener + Enter), check focus moved in, Tab x12 stays in, Done returns focus
  const openers = { More: (q) => q.locator('.gk').getByRole('button', { name: 'More', exact: true }).first(), Add: (q) => q.locator('.gk').getByRole('button', { name: 'Add names', exact: true }).first(), Nudge: (q) => q.locator('.gk button').filter({ hasText: /^Nudge the \d+/ }).first() };
  for (const [k, loc] of Object.entries(openers)) { const s = { sheet: k };
    try { if (false) { const g = p.locator('.gk button[data-group]', { hasText: /No reply/ }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(400); } }
      const o = loc(p); await o.focus(); const opener = await focusInfo(p); s.opener = opener.name; await p.keyboard.press('Enter'); await p.waitForTimeout(900);
      const first = await focusInfo(p); s.focusMovedIn = first.inSheet; s.firstFocus = first.name;
      s.sheetOpen = await p.locator('.gk-sheet').count() > 0; let escaped = 0; for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); const f = await focusInfo(p); if (!f.inSheet) escaped++; if (f.inSheet && !f.ring) (s.noRing = s.noRing || []).push(f.name); }
      s.tabEscapes = escaped; const sh = p.locator('.gk-sheet').last(); s.sheetButtons = await sh.locator('button').evaluateAll((bs) => bs.map((x) => (x.getAttribute('aria-label') || x.innerText).trim().slice(0, 20)).slice(0, 8)); const done = sh.locator('button').filter({ hasText: /^(Done|Close)$/ }); await (await done.count() ? done.first() : sh.getByRole('button', { name: /Done|Close/ }).first()).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700);
      const back = await focusInfo(p); s.returnedTo = back.tag === 'BODY' ? '(page body)' : back.tag + ' ' + back.name; s.returned = back.name === opener.name;
      await p.screenshot({ path: path.join(OUT, 'after-' + k + '.jpg'), type: 'jpeg', quality: 50 });
    } catch (e) { s.error = String(e.message).split('\n')[0].slice(0, 120); }
    if (s.error) { await p.keyboard.press('Escape').catch(() => {}); await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1200); if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click(); await p.waitForTimeout(1000); }
    R.sheets.push(s); console.log(JSON.stringify(s)); }
  const noRing = R.stops.filter((f) => !f.ring); console.log('kit tab stops', R.stops.length, 'without visible focus', noRing.length, JSON.stringify(noRing.slice(0, 8).map((f) => f.name)));
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(R, null, 1)); await b.close(); })();
