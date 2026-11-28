// #329 kit list (hostv2 ?guests=kit): kids count question on a headcount plan; turnout line + "How we got this"; untold line;
// same-person ask (answer "Different people"); seating row from 8 names; photos row on/after the event day.
//   node livecheck/list2-27e9.cjs <outdir>
// Signed out; seeded E2E_TEST_ plans in this browser only; writes aborted (local saves only). Nothing sent.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = ((process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1');
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-l2'); fs.mkdirSync(OUT, { recursive: true });
const base = { name: 'E2E_TEST_ Dinner', type: 'Dinner Party', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', plusOnePolicy: 'no_plus_ones', rsvpDeadline: '2026-11-25', vendors: [], budget: [], timeline: [] };
const HEAD = { ...base, id: 'E2E_TEST_kids', date: '2026-12-19', guestMode: 'count', guestCount: 12, guestCountSource: 'host', kidsPolicy: 'kids_welcome', guests: [] };
const T = '2026-11-20T15:00:00.000Z'; const G = (id, name, x = {}) => ({ id, name, rsvp: 'pending', ...x });
const LIST = { ...base, id: 'E2E_TEST_l2', date: '2026-11-28', guestMode: 'list', guestCount: 10, guestCountSource: 'host', kidsPolicy: 'adults_only', invitesSentAt: T,
  guests: [G('g1', 'Ada Pine', { email: 'ada.pine@example.com', invitedAt: T, rsvp: 'Yes' }), G('g2', 'Bo Reed', { email: 'bo.reed@example.com' }), G('g3', 'Cy Lark', { phone: '(202) 555-0102' }),
    G('g4', 'Dev Okafor', { email: 'dev.okafor@example.com', invitedAt: T }), G('g5', 'Dev O.', { rsvp: 'Yes', maybeSameAs: 'g4' }), G('g6', 'Fay Hart', { invitedAt: T }), G('g7', 'Gus Bay', { invitedAt: T, rsvp: 'No' }), G('g8', 'Hal Fir', { invitedAt: T }), G('g9', 'Ivy Oak', { invitedAt: T }), G('g10', 'Jo Elm', { invitedAt: T })] };
const LISTF = { ...LIST, id: 'E2E_TEST_l2f', date: '2026-12-19', rsvpDeadline: '2026-12-09', guestCount: 9, guestCountSource: 'host' };
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h, touch, scheme] of [[390, 844, true, 'dark'], [390, 844, true, 'light'], [1194, 834, true, 'dark'], [1440, 900, false, 'dark']]) {
    const vp = `${w}x${h}-${scheme}`; const errs = []; const out = { vp };
    const open = async (ev) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, timezoneId: 'America/New_York' });
      await ctx.route('**/*', (rt) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(rt.request().method()) ? rt.abort() : rt.continue());
      const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120))); await p.clock.setFixedTime(new Date('2026-11-28T15:00:00-05:00'));
      await p.goto(U); await p.evaluate((e) => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }, ev);
      await p.goto(U + '&elegant=1&guests=kit&theme=' + scheme, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (await p.locator('.srail-row', { hasText: /Guests/ }).count()) await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); else { await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = 0; }); await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1500); return { ctx, p }; };
    try {
      { const { ctx, p } = await open(HEAD);
        out.kidsQ = await p.locator('h2.gk-q').first().innerText().catch(() => null);
        for (let i = 0; i < 3; i++) await p.getByRole('button', { name: 'More kids' }).click();
        out.kidsSave = (await p.locator('[data-kids-save]').innerText()).replace(/\s+/g, ' ').trim(); await p.locator('[data-kids-save]').click(); await p.waitForTimeout(700);
        out.kidsStored = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].kidsCount);
        await p.screenshot({ path: path.join(OUT, vp + '-kids.jpg'), type: 'jpeg', quality: 60 }); await ctx.close(); }
      { const { ctx, p } = await open(LIST);
        const vis = async (s) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s+/g, ' ').trim()), s);
        out.turnout = (await vis('[data-turnout]'))[0] || null;
        const how = p.locator('[data-turnout] button').filter({ hasText: /How we got this/ }); if (await how.count()) { await how.click(); await p.waitForTimeout(300); }
        out.turnoutWhy = (await vis('[data-turnout-why]'))[0] || null; out.untold = (await vis('[data-untold]'))[0] || null; out.same = (await vis('[data-same]'))[0] || null;
        out.seating = (await vis('[data-seating]'))[0] || null; out.photos = (await vis('[data-photos]'))[0] || null;
        await p.screenshot({ path: path.join(OUT, vp + '-list.jpg'), type: 'jpeg', quality: 60, fullPage: false });
        if (out.same) { await p.locator('[data-same-no]').first().click(); await p.waitForTimeout(700); out.sameAfter = (await vis('[data-same]')).length;
          out.sameStored = await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.find((x) => x.id === 'g5'); return { maybeSameAs: g.maybeSameAs || null, keys: Object.keys(g).filter((k) => /same|differ|not/i.test(k)) }; }); }
        await ctx.close(); }
      { const { ctx, p } = await open(LISTF); // turnout needs time left to reply: same list, event Dec 19, reply-by Dec 9
        const vis = async (s) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.innerText.replace(/\s+/g, ' ').trim()), s);
        out.turnout = (await vis('[data-turnout]'))[0] || null;
        const how = p.locator('[data-turnout] button').filter({ hasText: /How we got this/ }); if (await how.count()) { await how.click(); await p.waitForTimeout(300); }
        out.turnoutWhy = (await vis('[data-turnout-why]'))[0] || null; out.photosFuture = (await vis('[data-photos]')).length;
        await p.screenshot({ path: path.join(OUT, vp + '-turnout.jpg'), type: 'jpeg', quality: 60 }); await ctx.close(); }
    } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 160); }
    out.errs = errs;
    out.checks = { kidsQ: out.kidsQ === 'How many of your 12 are kids?', kidsSaved: out.kidsStored === 3, turnout: /^Likely \d+[–-]\d+ on the day\./.test(out.turnout || ''), why: !!out.turnoutWhy, untold: /^2 you can reach haven.t had the invite yet\./.test(out.untold || ''),
      same: /Dev O\.” replied\. Is that Dev Okafor\?/.test(out.same || ''), sameAnswered: out.sameAfter === 0, seating: /Who sits where/.test(out.seating || ''), photos: /Photos from guests/.test(out.photos || ''), noPhotosBeforeDay: out.photosFuture === 0 };
    out.ok = !out.error && Object.values(out.checks).every(Boolean) && !errs.length; res.push(out); console.log(JSON.stringify(out).slice(0, 1200)); }
  await b.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); })();
