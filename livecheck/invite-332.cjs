// #332 Your invite in the kit: late guests named + "Invite N new guests" (not pressed), what went out (read only),
// older gift choice kept, edit the words (Save off without the reply-link marker), Copy signed out offers Sign in.
// Plus floors on the new sheets. Signed out, made-up data, all writes aborted, share/clipboard/open stubbed, nothing sent.
//   [SHELL_APP=hostv4] node livecheck/invite-332.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2';
const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-invite'); fs.mkdirSync(OUT, { recursive: true });
const SENT = '2026-11-24T15:00:00.000Z';
const EV = { id: 'E2E_TEST_inv', name: 'E2E_TEST_ Thanksgiving', type: 'Thanksgiving', createdAt: '2026-11-20', date: '2026-12-19', startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 14, guestCount: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-09',
  giftWish: { mode: 'charity', detail: 'Example Food Bank' }, invitesSentAt: SENT,
  invitesSentMessage: { subject: 'You’re invited — E2E_TEST_ Thanksgiving', body: 'Come for Thanksgiving. Reply here: https://example.com/r', voice: 'warmer', at: SENT },
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa.lane@example.com', invitedAt: SENT, invitedVia: 'email', rsvp: 'Yes' }, { id: 'g1', name: 'Marcus Bell', phone: '(202) 555-0101', invitedAt: SENT, invitedVia: 'text' },
    { id: 'g2', name: 'Priya Shah', email: 'priya.shah@example.com' }, { id: 'g3', name: 'Dev Okafor', phone: '(202) 555-0102' }] };
const SIZES = SHELL === 'hostv4' ? [[390, 844], [1440, 900]] : [[390, 844], [834, 1194], [1194, 834], [1440, 900]];
const floors = (p) => p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const root = [...document.querySelectorAll('.gk-sheet')].filter(vis).pop() || document.querySelector('.gk') || document.body;
  const c = [...root.querySelectorAll('button, a[href], input, textarea, select')].filter(vis).filter((e) => e.type !== 'file');
  const inline = (e) => e.tagName === 'A' || e.classList.contains('link') ? e.parentElement.innerText.trim().length > e.innerText.trim().length + 3 : false;
  return { small: c.filter((e) => !inline(e)).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((e) => (e.getAttribute('aria-label') || e.innerText || e.placeholder || '').trim().slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)),
    unnamed: c.filter((e) => !(e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || (e.labels && e.labels[0] && e.labels[0].innerText) || '').trim()).length, sideways: document.documentElement.scrollWidth - innerWidth }; });
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of SIZES) { const vp = w + 'x' + h; const r = { vp, shell: SHELL, checks: {}, blocked: [], errs: [] };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1300, isMobile: w < 700, timezoneId: 'America/New_York' });
    await c.addInitScript(() => { navigator.share = async () => { window.__shared = (window.__shared || 0) + 1; }; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; }, write: async () => {} }, configurable: true }); } catch (e) {} window.open = (u) => { window.__opened = String(u); return null; }; });
    await c.route('**/*', (rt) => { const q = rt.request(); if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(q.method()) || /^(sms|mailto):/.test(q.url())) { r.blocked.push(q.method() + ' ' + q.url().replace(/^https?:\/\//, '').slice(0, 60)); return rt.abort(); } return rt.continue(); });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => r.errs.push(String(e.message).slice(0, 120)));
    const ck = async (name, fn) => { try { const v = await fn(); r.checks[name] = { ok: true, ...(v && typeof v === 'object' ? v : { v }) }; } catch (e) { r.checks[name] = { ok: false, error: String(e.message).split('\n')[0].slice(0, 160) }; } console.log(vp, SHELL, r.checks[name].ok ? 'ok  ' : 'FAIL', name, r.checks[name].ok ? '' : r.checks[name].error); };
    const boot = async () => { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark'); }, EV);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit&theme=dark' : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(400); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1200); await p.locator('.gk [data-step="invite"]').first().click(); await p.waitForTimeout(900); return p.locator('[data-guests-kit="invite"], .gk[data-view="invite"], .gk [data-view="invite"]').first(); };
    const close = async () => { const d = p.locator('.gk-sheet').last(); if (await d.count()) { await d.getByRole('button', { name: /^Done$|^Close$|^Cancel$/ }).first().click().catch(() => {}); await p.waitForTimeout(500); } };
    try { const inv = await boot();
      await ck('late-guests', async () => { const t = (await p.locator('[data-late-guests]').first().innerText()).trim(); const btn = (await p.locator('[data-open-send]').first().innerText()).trim();
        if (!/Priya Shah and Dev Okafor were added after/.test(t) || btn !== 'Invite 2 new guests') throw new Error(JSON.stringify({ t, btn })); return { t, btn }; });
      await ck('what-went-out', async () => { const row = inv.locator('[data-what-went-out]'); const sum = (await row.innerText()).replace(/\s+/g, ' ').trim(); if (!/email to 1, text to 1/.test(sum)) throw new Error(sum);
        await row.click(); await p.waitForTimeout(600); const s = p.getByRole('dialog', { name: 'What went out' }); const words = (await s.locator('[data-sent-words]').innerText()).trim(); const rows = await s.locator('[data-sent-guest]').count();
        const g0 = (await s.locator('[data-sent-guest="g0"]').innerText()).replace(/\s+/g, ' '); const inputs = await s.locator('textarea, input').count(); const f = await floors(p);
        await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-went-out.jpg'), type: 'jpeg', quality: 55 }); await close();
        if (!/Come for Thanksgiving/.test(words) || rows !== 2 || !/Replied yes/.test(g0) || inputs) throw new Error(JSON.stringify({ words, rows, g0, inputs })); return { sum, rows, inputs, floors: f }; });
      await ck('gift-legacy', async () => { const g = inv.getByRole('group', { name: 'Gifts' }); const pressed = await g.getByRole('button', { name: 'A donation' }).getAttribute('aria-pressed'); const det = await inv.getByLabel('Gift note detail').inputValue();
        if (pressed !== 'true' || det !== 'Example Food Bank') throw new Error(JSON.stringify({ pressed, det })); return { pressed, det }; });
      await ck('edit-words', async () => { await inv.locator('[data-edit-words]').click(); await p.waitForTimeout(600); const s = p.getByRole('dialog', { name: 'Edit the words' }); const box = s.locator('[data-words]'); const was = await box.inputValue();
        await box.fill('Dinner at three. Bring a chair.'); await p.waitForTimeout(300); const gone = await s.locator('[data-link-gone]').isVisible(); const off = await s.locator('[data-save-words]').isDisabled();
        await box.fill('Dinner at three. Bring a chair.\n\nReply here: [your reply link goes here]'); await p.waitForTimeout(300); const on = !(await s.locator('[data-save-words]').isDisabled()); const f = await floors(p);
        await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-edit.jpg'), type: 'jpeg', quality: 55 }); await s.locator('[data-save-words]').click(); await p.waitForTimeout(600);
        const shown = (await inv.locator('[data-message]').innerText()).includes('Bring a chair'); const edited = await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]; return !!(e.inviteMessageDraft && e.inviteMessageDraft.edited); });
        if (!was.includes('[your reply link goes here]') || !gone || !off || !on || !shown || !edited) throw new Error(JSON.stringify({ hadMarker: was.includes('[your reply link goes here]'), gone, off, on, shown, edited })); return { gone, off, on, shown, edited, floors: f }; });
      await ck('copy-signed-out', async () => { await inv.locator('[data-copy-invite] .link').click(); await p.waitForTimeout(600); const s = p.getByRole('dialog', { name: 'Copy the invite' }); const signIn = (await s.getByRole('button', { name: /^Sign in/ }).count()) + (await s.getByRole('link', { name: /^Sign in/ }).count()) > 0; const copyBtn = await s.locator('[data-copy]').count();
        const txt = (await s.innerText()).replace(/\s+/g, ' ').slice(0, 160); const f = await floors(p); await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-copy.jpg'), type: 'jpeg', quality: 55 }); await close();
        const copied = await p.evaluate(() => window.__copied || null); if (!signIn || copyBtn || copied) throw new Error(JSON.stringify({ signIn, copyBtn, copied })); return { txt, floors: f }; });
      await ck('page-floors', async () => { const f = await floors(p); await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-invite.jpg'), type: 'jpeg', quality: 55, fullPage: false }); if (f.sideways > 0 || f.unnamed) throw new Error(JSON.stringify(f)); return f; });
    } catch (e) { r.fatal = String(e.message).split('\n')[0].slice(0, 160); console.log(vp, SHELL, 'FATAL', r.fatal); await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-fatal.jpg'), type: 'jpeg', quality: 55 }).catch(() => {}); }
    r.blocked = [...new Set(r.blocked)]; r.sent = await p.evaluate(() => ({ shared: window.__shared || 0, opened: window.__opened || null })).catch(() => null); res.push(r); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1));
  for (const r of res) console.log(r.vp, r.shell, 'errs', r.errs.length, 'blocked', JSON.stringify(r.blocked), 'sent', JSON.stringify(r.sent));
  await b.close(); })();
