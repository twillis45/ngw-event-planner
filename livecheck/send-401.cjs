// #401 Wave 2 group D (Sending), behind ?parts=new. Signed out, made-up plans, every non-GET aborted,
// share/clipboard/open stubbed. The reply-link check (a GET) is answered locally so the QR can draw.
//  design : Make it yours → "Invite page message" opens the kit's Design this page with the signed note,
//           the photo row (no "current app"), Replies by (a date after the party is refused, nothing saved),
//           and Back returns to Make it yours. Flag off: the old Invite page sheet.
//  qr     : Guests → More → Show QR code opens the kit's Scan to RSVP sheet over Guests (image, hashtag,
//           Save image download name, Share the link instead); Done returns to Guests. Flag off: old sheet.
//  remind : The Day → Reminders shows "From your plan: … 1 booked vendor’s arrival …" (3 vendors: "3 booked
//           vendors’ arrivals"). Flag off: no source line.
//  msgs   : Messages, signed out: never "Nothing yet" (both flags), and nothing says 0.
//   [WIDTHS=390,1194,1440,1920] [QSS='&parts=new|&shell=new&parts=new|'] [CASES=design,qr,remind,remind3,msgs] node livecheck/send-401.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://events.noguessworksystems.com/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-send401'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const QSS = (process.env.QSS ?? '&parts=new|&shell=new&parts=new|').split('|');
const CASES = (process.env.CASES || 'design,qr,remind,remind3,msgs').split(',');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const base = { type: 'Thanksgiving', createdAt: day(-12), startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Example St', venueCity: 'Springfield, VA',
  guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', vendors: [], budget: [], timeline: [], guests: [] };
const vendor = (id, name, at) => ({ id, name, category: 'Catering', status: 'Booked', bookingStatus: 'Booked', arrivalTime: at });
const PLANS = {
  design: { ...base, id: 'E2E_TEST_d401', name: 'E2E_TEST_ Thanksgiving at ours', date: day(20), hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy' },
  qr: { ...base, id: 'E2E_TEST_q401', name: 'E2E_TEST_ Thanksgiving at ours', date: day(20), rsvpCode: 'e2etestq401code01', hashtag: '#LaneThanksgiving', guestMode: 'list', rsvpDeadline: day(10),
    plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }, { id: 'g1', name: 'Marcus Bell', email: 'marcus@example.com' }] },
  remind: { ...base, id: 'E2E_TEST_r401', name: 'E2E_TEST_ Thanksgiving at ours', date: day(10), vendors: [vendor('v1', 'Example Catering', '09:30')] },
  remind3: { ...base, id: 'E2E_TEST_r401b', name: 'E2E_TEST_ Thanksgiving at ours', date: day(10), vendors: [vendor('v1', 'Example Catering', '09:30'), vendor('v2', 'Example Rentals', '10:00'), vendor('v3', 'Example Florals', '11:00')] },
  msgs: { ...base, id: 'E2E_TEST_m401', name: 'E2E_TEST_ Thanksgiving at ours', date: day(20) },
};
async function open(p, name) {
  const re = new RegExp('^\\s*' + name.replace(/[?]/g, '\\?'), 'i'); const t = 6000;
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: t }); return sel; } }
  const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
  if (await tab.count()) { await tab.first().click({ timeout: t }); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click({ timeout: t }); return 'shell-tab'; } }
  const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
  if (await all.count()) { await all.first().click({ timeout: t }); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click({ timeout: t }); return 'all-sections'; } }
  const eb = p.locator('.ev-eyebrow'); if (await eb.count()) { await eb.first().click({ timeout: t }); await p.locator('.sheet').last().getByText('Jump to a section', { exact: false }).first().click({ timeout: t }); await p.waitForTimeout(400);
    await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); return 'eyebrow'; }
  return null;
}
async function stage(p, label) { const t = 6000;
  const bar = p.locator('[data-tt-bar]'); if (await bar.count()) { const b = bar.getByRole('button', { name: label, exact: true }).filter({ visible: true }); if (await b.count()) { await b.first().click({ timeout: t }); return 'bar'; } }
  const rs = p.locator('.srail [data-rail-stage]').filter({ hasText: label, visible: true }); if (await rs.count()) { await rs.first().click({ timeout: t }); return 'rail'; }
  // ?shell=new: its own "The Day" button (the home's stage door), seen 12/1 on 22248e49 at 390 and 1194.
  const own = p.getByRole('button', { name: label, exact: true }).filter({ visible: true }); if (await own.count()) { await own.first().click({ timeout: t }); return 'shell-button'; }
  const eb = p.locator('.ev-eyebrow'); if (await eb.count()) { await eb.first().click({ timeout: t }); await p.locator('.navseg-b').filter({ hasText: label }).first().click({ timeout: t }); return 'eyebrow'; }
  return null; }
const stored = (p, id) => p.evaluate((i) => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').find((e) => e.id === i) || {}), id);
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) for (const k of CASES) { const flag = /parts=new/.test(QS); const r = { QS: QS || 'default', W, k }; const posts = []; const ev = PLANS[k];
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const rq = rt.request(); const m = rq.method(); const u = rq.url();
      if (m === 'GET' && /\/api\/public\/invite\/e2etestq401code01/.test(u)) return rt.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, rsvpCode: 'e2etestq401code01', name: ev.name } } });
      if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(u).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    const side = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      if (k === 'design') { r.how = await open(p, 'Make it yours'); await p.waitForTimeout(900);
        // #429 (.7): with ?parts=new Make it yours is a part page; the old sheet (and its Invite page message row) is More → All five.
        const mk = p.locator('[data-parts-kit="meaning"]'); if (await mk.count()) { await mk.getByRole('button', { name: 'More' }).first().click(); await p.waitForTimeout(400); await p.locator('[data-more] [data-row="all"]').first().click(); await p.waitForTimeout(800); r.via = 'meaning-more-all'; }
        await p.getByRole('button', { name: /Invite page message/ }).first().click(); await p.waitForTimeout(1200);
        const kit = p.locator('[data-guests-kit="invite-design"]'); r.kit = await kit.count() > 0; r.oldPanel = await p.locator('[data-invite-panel]:visible').count() > 0;
        r.sheetTitle = ((await p.locator('#sheet-title').first().innerText().catch(() => '')) || '').trim() || null;
        if (r.kit) { r.h1 = (await kit.locator('h1').first().innerText()).trim(); r.signed = (await kit.locator('[data-signed-note]').innerText().catch(() => null));
          r.photoRow = await kit.locator('[data-photo-row]').isVisible().catch(() => false); r.currentApp = /current app/i.test(await kit.innerText());
          r.artwork = await kit.locator('[data-artwork]').count();
          await kit.locator('[data-reply-by] input[type="date"]').fill(day(25)); await p.waitForTimeout(400);
          r.lateProblem = await kit.locator('[data-reply-by-problem]').innerText().catch(() => null); r.lateSaved = (await stored(p, ev.id)).rsvpDeadline || null;
          await kit.locator('[data-reply-by] input[type="date"]').fill(day(9)); await p.waitForTimeout(400); r.goodSaved = (await stored(p, ev.id)).rsvpDeadline === day(9);
          r.side = await side(); await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-design.jpg`), type: 'jpeg', quality: 55 });
          await kit.getByRole('button', { name: /^Back to/ }).first().click(); await p.waitForTimeout(800);
          r.backTo = ((await p.locator('#sheet-title').first().innerText().catch(() => '')) || '').trim() || ((await p.locator('.lt:visible').first().innerText().catch(() => '')) || '').trim(); }
        r.ok = flag ? (r.kit && !r.oldPanel && r.h1 === 'Design this page' && r.signed === 'Signed “— Dana.” These are your words.' && r.photoRow && !r.currentApp
              && /before the party/.test(r.lateProblem || '') && !r.lateSaved && r.goodSaved && /Make it yours/.test(r.backTo || '') && !r.side)
          : (!r.kit && r.oldPanel && r.sheetTitle === 'Invite page');
      } else if (k === 'qr') { r.how = await open(p, 'Guests'); await p.waitForTimeout(1200);
        const g = p.locator('[data-guests-kit="guests"]'); r.kitGuests = await g.count() > 0;
        if (r.kitGuests) { await g.getByRole('button', { name: 'More' }).first().click(); await p.waitForTimeout(500); await g.locator('[data-show-qr]').first().click(); await p.waitForTimeout(1800); }
        const q = p.locator('[data-guests-kit] [data-qr-sheet]'); r.kitQr = await q.count() > 0; r.sheetTitle = ((await p.locator('.sheet #sheet-title').first().innerText().catch(() => '')) || '').trim() || null;
        if (r.kitQr) { r.h2 = (await q.locator('h2').innerText()).trim(); r.img = /^data:image\/png;base64,/.test(await q.locator('[data-qr-card] img').getAttribute('src') || '');
          r.tag = await q.locator('[data-qr-hashtag]').innerText().catch(() => null); r.dl = await q.locator('[data-qr-save]').getAttribute('download').catch(() => null);
          r.share = await q.locator('[data-qr-share]').innerText().catch(() => null); r.side = await side();
          await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-qr.jpg`), type: 'jpeg', quality: 55 });
          await q.getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(600); r.afterDone = { qr: await q.count(), guests: await g.isVisible().catch(() => false) }; }
        r.ok = flag ? (r.kitQr && !r.sheetTitle && r.h2 === 'Scan to RSVP' && r.img && r.tag === '#LaneThanksgiving' && /rsvp-qr\.png$/.test(r.dl || '') && r.share === 'Share the link instead'
              && r.afterDone.qr === 0 && r.afterDone.guests && !r.side) : (!r.kitQr && r.sheetTitle === 'Scan to RSVP');
      } else if (k === 'remind' || k === 'remind3') { r.how = await stage(p, 'The Day'); await p.waitForTimeout(900);
        const o = p.locator('[data-open-remind]'); if (!(await o.count())) { for (let i = 0; i < 4 && !(await o.count()); i++) { await p.mouse.wheel(0, 700); await p.waitForTimeout(300); } }
        r.door = await o.count() > 0; if (r.door) { await o.first().scrollIntoViewIfNeeded(); await o.first().click(); await p.waitForTimeout(1000); }
        r.sheet = await p.locator('[data-reminders]').isVisible().catch(() => false); r.src = await p.locator('[data-remind-source]').innerText().catch(() => null);
        r.add = await p.locator('[data-remind-add]').innerText().catch(() => null); r.side = await side();
        await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-${k}.jpg`), type: 'jpeg', quality: 55 });
        const want = k === 'remind' ? / 1 booked vendor’s arrival/ : / 3 booked vendors’ arrivals/;
        r.ok = r.sheet && !r.side && (flag ? (/^From your plan: /.test(r.src || '') && want.test(r.src) && /\.$/.test(r.src)) : r.src === null);
      } else if (k === 'msgs') { r.how = await open(p, 'Messages'); await p.waitForTimeout(1500);
        const m = p.locator('[data-messages]'); r.sheet = await m.count() > 0; const txt = r.sheet ? await m.innerText() : '';
        r.nothingYet = /Nothing yet/.test(txt); r.zero = /\b0 (emails?|messages?|sent)\b/i.test(txt); r.note = (await m.locator('[data-messages-note]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 140) || null;
        r.side = await side(); await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-msgs.jpg`), type: 'jpeg', quality: 55 });
        // #454 (90fa1936): under ?parts=new Messages opens Updates and questions with Everyone on, not the sheet.
        if (!r.sheet && flag) { const w = p.locator('[data-went-out]'); r.kitWentOut = await w.count() > 0;
          if (r.kitWentOut) { const t = await w.first().innerText(); r.everyoneOn = await w.first().locator('button[aria-pressed="true"]').innerText().catch(() => null);
            r.nothingYet = /Nothing (yet|has gone)/.test(t); r.zero = /\b0 (emails?|messages?|sent)\b/i.test(t); r.note = (await w.first().locator('[data-went-note]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 140) || null; } }
        r.ok = (r.sheet || (flag && r.kitWentOut && r.everyoneOn === 'Everyone' && !!r.note)) && !r.nothingYet && !r.zero && !r.side; }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 160); r.ok = false; }
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare|challenges/i.test(x)); if (errs.length) r.ok = false;
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r).slice(0, 700)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log(`DONE ${res.filter((x) => x.ok).length}/${res.length} ok`); await b.close(); })();
