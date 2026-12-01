// #402 The RSVP nudge reads like a note from the host: subject "Can you make it to …?" (not "Quick RSVP nudge — …"), and
// the link line "You can reply here:" (not "Tap here to let us know:"). Opens Guests on a made-up plan with invited,
// unanswered guests, presses the nudge, reads the draft. Nothing is sent: writes aborted, share/clipboard/open stubbed.
//   [WIDTHS=390,1194,1440,1920] [QSS='|&shell=new&parts=new'] node livecheck/nudge-402.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-nudge402'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const QSS = (process.env.QSS || '|&shell=new&parts=new').split('|');
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const T = new Date(Date.now() - 6 * 864e5).toISOString();
const PLAN = { id: 'E2E_TEST_n402', name: 'E2E_TEST_ Nudge dinner', type: 'Dinner Party', createdAt: day(-20), date: day(12), startTime: '18:00', guestMode: 'list', guestEstimate: 4, guestCountSource: 'host',
  invitesSentAt: T, rsvpDeadline: day(5), plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', venueKind: 'home', venueConfirmed: true, venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ada Pine', email: 'ada.pine@example.com', rsvp: 'Yes', invitedAt: T }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com', rsvp: 'pending', invitedAt: T },
    { id: 'g3', name: 'Cy Lark', email: 'cy.lark@example.com', rsvp: 'pending', invitedAt: T }] };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) { const r = { QS, W }; const posts = [];
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, PLAN);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      const nudge = () => p.locator('button:visible, a:visible').filter({ hasText: /^(Nudge the \d+ who|Write a nudge)/ });
      if (!(await nudge().count())) { // open Guests by the same doors the other probes use
        const re = /Guests/; let done = false;
        for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (!done && await l.count()) { await l.first().click(); done = true; } }
        if (!done) { const t = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); done = true; } } }
        if (!done) { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); await p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }).first().click(); done = true; } }
        r.opened = done; await p.waitForTimeout(1200);
        for (let i = 0; i < 4 && !(await nudge().count()); i++) { await p.mouse.wheel(0, 700); await p.waitForTimeout(300); }
      }
      r.button = (await nudge().count()) ? (await nudge().first().innerText()).trim() : null;
      if (r.button) { await nudge().first().scrollIntoViewIfNeeded(); await nudge().first().click(); await p.waitForTimeout(1200);
        Object.assign(r, await p.evaluate(() => { const sh = [...document.querySelectorAll('.sheet, [role=dialog]')].pop() || document.body; const ta = [...sh.querySelectorAll('textarea')].map((t) => t.value).join('\n---\n');
          const txt = (ta || '') + '\n' + sh.innerText; return { title: ((document.querySelector('#sheet-title') || {}).innerText || '').trim(), sub: (txt.match(/Can you make it to [^\n?]*\?|Quick RSVP nudge[^\n]*|A note about [^\n]*/) || [null])[0],
            replyLine: /You can reply here:/.test(txt), oldLine: /Tap here to let us know/.test(txt), oldSub: /Quick RSVP nudge/.test(txt), body: (ta || sh.innerText).replace(/\s+/g, ' ').slice(0, 260), side: document.documentElement.scrollWidth > innerWidth + 1 }; })); }
      await p.screenshot({ path: path.join(OUT, `${QS ? 'flags' : 'default'}-${W}.jpg`), type: 'jpeg', quality: 55 });
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare|challenges/i.test(x));
    r.ok = !!r.button && !!r.sub && /^Can you make it to/.test(r.sub) && !r.oldSub && !r.oldLine && !r.side && errs.length === 0;
    res.push(r); console.log(r.ok ? 'ok  ' : 'BAD ', JSON.stringify(r).slice(0, 640)); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); console.log(`DONE ${res.filter((x) => x.ok).length}/${res.length} ok`); await b.close(); })();
