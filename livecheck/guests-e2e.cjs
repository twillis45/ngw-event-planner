// Guests, end to end as a host does it (owner, 11/29: "include everything in the workflow, even the RSVPs and the sends
// and the nudges"). Walks guestPath in order on a fresh plan: questions → Names → Your invite → Replies (incl. nudge) →
// The count (after the reply-by date, via the clock) → Updates. At every hand-off records the current step, its main
// action, every step's state/value, controls and screens. Signed out: sends and nudges stop at their sign-in step (the
// signed-in real-delivery run covers the actual sends); "I already sent it another way" advances the invite step.
//   [SHELL_APP=hostv4] [BASE=...] [SIZES=390,1194] node livecheck/guests-e2e.cjs <out>      writes aborted
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-e2e'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES || '390,1194').split(',').map(Number).map((w) => ({ 390: [390, 844], 834: [834, 1194], 1194: [1194, 834], 1440: [1440, 900], 1920: [1920, 1080] }[w]));
const EV = { id: 'E2E_TEST_e2e', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', createdAt: '2026-11-20', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', vendors: [], budget: [], timeline: [], guests: [] };
const PREFER = [/list names/i, /plus-ones are welcome/i, /Kids are welcome/i, /Our sugg|December 9/i, /^Plan for/i];
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of SIZES) { const vp = w + 'x' + h; const r = { vp, shell: SHELL, stages: [], errs: [] };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700, timezoneId: 'America/New_York' });
    await c.addInitScript(() => { navigator.share = async () => {}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (e) {} window.open = () => null; });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => r.errs.push(String(e.message).slice(0, 120)));
    const nav = async () => { await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit' + (process.env.EXTRA_QS || '') : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(400); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1200); };
    const snap = async (stage, extra = {}) => { const s = await p.evaluate(() => { const vis = (e) => { const rr = e.getBoundingClientRect(); return rr.width > 0 && rr.height > 0; }; const root = document.querySelector('.gk');
        const steps = [...root.querySelectorAll('[data-step]')].filter(vis).map((e) => ({ k: e.getAttribute('data-step'), s: e.getAttribute('data-state'), v: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 50) }));
        const ctl = [...root.querySelectorAll('button,a[href],input,select,textarea')].filter(vis); const q = (root.querySelector('.gk-q') || {}).innerText || null;
        const head = (() => { const h = root.querySelector("[data-section-headline] .gk-head-fig"); const line = (root.innerText.match(/(?:^|\n)(\d+ coming[^\n]{0,60}|Planning for \d+[^\n]{0,40})/) || [null, null])[1]; return h ? h.innerText.trim() + (line ? " | " + line : "") : line; })();
        return { q, head, steps, now: (steps.find((x) => x.s === 'now') || {}).k || null, nowCount: steps.filter((x) => x.s === 'now').length, controls: ctl.length, screens: +(root.scrollHeight / innerHeight).toFixed(2) }; });
      const x = { stage, ...s, ...extra }; r.stages.push(x); console.log(vp, SHELL, stage.padEnd(14), JSON.stringify({ now: x.now, n: x.nowCount, q: x.q, head: x.head, steps: x.steps.map((t) => t.k + ':' + t.s).join(' '), ctl: x.controls, scr: x.screens, ...extra }).slice(0, 330));
      await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-' + String(r.stages.length).padStart(2, '0') + '-' + stage + '.jpg'), type: 'jpeg', quality: 45 }); return x; };
    const main = async (re) => { const bt = p.locator('.gk button:visible, .gk-sheet button:visible').filter({ hasText: re }); if (!(await bt.count())) return null; const t = (await bt.first().innerText()).trim(); await bt.first().click(); await p.waitForTimeout(1000); return t; };
    try { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
      await nav();
      // 1. Questions
      for (let i = 0; i < 8; i++) { const s = await snap('question'); if (!s.q) { r.stages.pop(); break; } let done = false; for (const re of PREFER) { if (await main(re)) { done = true; break; } } if (!done) break; }
      await snap('after-questions');
      // 2. Names
      await main(/^Add names$/); const box = p.locator('#addname'); await box.fill('Ada Pine\nBo Reed\nCy Lark'); await p.waitForTimeout(300);
      const addBtn = p.locator('.gk-sheet button:visible, .gk button:visible').filter({ hasText: /^Add (3|names|them)/ }); await addBtn.last().click().catch(() => {}); await p.waitForTimeout(900);
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(600);
      await snap('after-names');
      // 3. Invite: review, open send; signed out the send needs an account; mark "I already sent it another way".
      const inv = await main(/^Review your invite$/); const send = p.locator('[data-open-send]'); let sendText = null;
      if (await send.count()) { await send.first().click().catch(() => {}); await p.waitForTimeout(900); sendText = (await p.locator('.gk-sheet, [role=dialog]').last().innerText()).replace(/\s+/g, ' ').slice(0, 200); }
      const other = await main(/already sent it another way/i); await p.waitForTimeout(600);
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(500);
      let simulated = false;
      if (!other) { // Signed out the send sheet offers only Sign in. Simulate "sent" in this browser's copy so the rest of the path can be walked; the real send is the signed-in run's job.
        await p.evaluate((when) => { const k = 'ngw-hostv2-custom-events'; const a = JSON.parse(localStorage.getItem(k) || '[]'); for (const e of a) { e.invitesSentAt = when; for (const g of e.guests || []) { g.invitedAt = when; g.invitedVia = 'email'; } } localStorage.setItem(k, JSON.stringify(a)); }, new Date().toISOString());
        await p.evaluate(() => { const k = 'ngw-hostv2-custom-events'; const a = JSON.parse(localStorage.getItem(k)); const e = a[0]; e.guests = e.guests.map((g, i) => ({ ...g, email: g.email || ['ada.pine@example.com', 'bo.reed@example.com', 'cy.lark@example.com'][i] })); localStorage.setItem(k, JSON.stringify(a)); });
        simulated = true; await nav(); }
      else { const back = p.locator('.gk').getByRole('button', { name: /Back to Guests/ }); if (await back.count()) { await back.first().click(); await p.waitForTimeout(800); } }
      await snap('after-invite', { review: !!inv, sendSheet: sendText, markedOther: !!other, signedOutStopsAtSignIn: !other, simulatedSend: simulated });
      // 4. Replies: Ada says yes (host marks it); then the nudge for the rest.
      const grp = p.locator('.gk button[data-group]', { hasText: /No reply/ }); if (await grp.count()) { await grp.first().click(); await p.waitForTimeout(400); }
      await p.locator('[data-guest]').filter({ hasText: 'Ada Pine' }).first().click().catch(() => {}); await p.waitForTimeout(800);
      const coming = p.locator('.gk-sheet, [data-detail]').last().getByRole('button', { name: /^Coming$/ }); if (await coming.count()) { await coming.first().click(); await p.waitForTimeout(600); }
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(600);
      await snap('after-reply');
      const nudge = await main(/^Nudge the/); const nudgeSheet = nudge ? (await p.locator('.gk-sheet').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 220) : null;
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(500);
      await snap('nudge', { nudgeButton: nudge, nudgeSheet });
      // #365: after "sent another way", guests with no email/phone who haven't replied get "Add how to reach them".
      const reach = await main(/Add how to reach/i); let reachSheet = null;
      if (reach) { // It may open a sheet or leave the kit for the guest list; record where it lands, then come back.
        reachSheet = await p.evaluate(() => { const vis = (e) => e && e.getBoundingClientRect().height > 0; const sh = [...document.querySelectorAll('.gk-sheet, [role=dialog], .sheet')].filter(vis).pop();
          const h = [...document.querySelectorAll('#sheet-title, .gk h1, .gk h2, h1, h2')].filter(vis)[0]; return { inKit: !!document.querySelector('.gk'), title: h ? h.innerText.trim().slice(0, 60) : null, sheet: sh ? sh.innerText.replace(/\s+/g, ' ').slice(0, 200) : null,
            fields: [...document.querySelectorAll('input[type=email], input[type=tel], input[inputmode=email], input[inputmode=tel]')].filter(vis).length, focus: document.activeElement ? (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName) : null, openGuest: ((document.querySelector('[data-detail], .gk-sheet [data-guest-name], .ged-name, .gk-sheet h2') || {}).innerText || '').trim().slice(0, 40) }; });
        await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-reach-landed.jpg'), type: 'jpeg', quality: 55 });
        console.log(vp, SHELL, 'reach-landed  ', JSON.stringify({ reachButton: reach, ...reachSheet }));
        await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(400); if (!(await p.locator('.gk').count())) await nav();
        if (await p.locator('.gk').count()) await snap('reach', { reachButton: reach, reachLanded: reachSheet }); }
      // 5. The count: the day after the reply-by date (Dec 10), reload: current should be The count, action Lock the count.
      const saved = await p.evaluate(() => localStorage.getItem('ngw-hostv2-custom-events'));
      await p.clock.setFixedTime(new Date('2026-12-10T15:00:00-05:00')); await nav();
      await snap('after-reply-by');
      const lock = await main(/^Lock the count$/); const lockSheet = lock ? (await p.locator('.gk-sheet').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200) : null;
      if (lock) { const lk = p.locator('.gk-sheet').last().locator('button:visible').filter({ hasText: /^(Lock|Set it at)/ }); if (await lk.count()) { await lk.first().click(); await p.waitForTimeout(900); } }
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(500);
      await snap('after-lock', { lockButton: lock, lockSheet });
      // 6. Updates and questions (beside the path)
      const up = await main(/^Updates and questions/); const upText = up ? (await p.locator('.gk').innerText()).replace(/\s+/g, ' ').slice(0, 260) : null;
      r.updates = upText; console.log(vp, SHELL, 'updates       ', JSON.stringify(upText));
      r.savedPlanBytes = saved ? saved.length : 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 160); console.log(vp, SHELL, 'ERROR', r.error); await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-error.jpg'), type: 'jpeg', quality: 55 }).catch(() => {}); console.log('BUTTONS', JSON.stringify(await p.locator('button:visible').evaluateAll((bs) => bs.map((x) => x.innerText.trim().replace(/\s+/g, ' ').slice(0, 30))).catch(() => []))); }
    res.push(r); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
