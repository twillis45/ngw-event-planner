// #456 (v2026.12.03.5) live check, hostv2: a shared invite link counts as sent (R1 from the 25a93656 diff).
// Read-only, signed out, fake E2E_TEST_ data, every non-GET aborted; share/clipboard/window.open stubbed.
// Seed: link shared (invitesSentAt), no per-guest records, guests with email/phone; one Yes (and a Yes+No variant).
// Expect: invite step done (✓), Replies current, no "Open your invite" anywhere in the kit. 390 and 1194, both themes.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const U = 'https://events.noguessworksystems.com/hostv2/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'r1-456'); fs.mkdirSync(OUT, { recursive: true });
const base = { name: 'E2E_TEST_ Dinner', type: 'Dinner Party', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', guestMode: 'list', guestCount: 3, guestCountSource: 'host', plusOnePolicy: 'no', kidsPolicy: 'adults', rsvpDeadline: '2026-12-09', createdAt: '2026-11-20', vendors: [], budget: [], timeline: [] };
const G = (r) => [{ id: 'g1', name: 'Ada Pine', email: 'ada.pine@example.com', rsvp: r[0] }, { id: 'g2', name: 'Bo Reed', email: 'bo.reed@example.com', rsvp: r[1] }, { id: 'g3', name: 'Cy Lark', phone: '(202) 555-0102', rsvp: r[2] }];
const PLANS = {
  oneYes: { ...base, id: 'E2E_TEST_r1-a', invitesSentAt: '2026-11-27T15:00:00.000Z', guests: G(['Yes', 'pending', 'pending']), want: /1 of 3/ },
  yesNo: { ...base, id: 'E2E_TEST_r1-c', invitesSentAt: '2026-11-27T15:00:00.000Z', guests: G(['Yes', 'No', 'pending']), want: /2 of 3/ },
};
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h, scheme] of [[390, 844, 'dark'], [390, 844, 'light'], [1194, 834, 'dark'], [1194, 834, 'light']]) for (const [k, pl] of Object.entries(PLANS)) {
    const vp = `${w}x${h}-${scheme}`; const errs = [], blocked = []; const touch = w === 390;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: touch, timezoneId: 'America/New_York', colorScheme: scheme });
    await ctx.route('**/*', (rt) => { const m = rt.request().method(); if (!['GET', 'HEAD', 'OPTIONS'].includes(m)) { blocked.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); } return rt.continue(); });
    await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'share', { value: async () => {}, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch {} window.open = () => null; });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120))); await p.clock.setFixedTime(new Date('2026-11-28T10:00:00-05:00'));
    const { want, ...ev } = pl; const out = { vp, plan: k };
    try {
      await p.goto(U); await p.evaluate(([e, s]) => { localStorage.setItem('ngw-theme', s); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }, [ev, scheme]);
      await p.goto(U + '&elegant=1&guests=kit&theme=' + scheme, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (await p.locator('.srail-row', { hasText: /Guests/ }).count()) await p.locator('.srail-row', { hasText: /Guests/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); }
      await p.waitForTimeout(1500);
      Object.assign(out, await p.evaluate(() => { const vis = (e) => e.getBoundingClientRect().width > 0;
        const steps = [...document.querySelectorAll('.gk [data-step]')].filter(vis).map((e) => ({ k: e.getAttribute('data-step'), state: e.getAttribute('data-state'), cur: e.getAttribute('aria-current'), text: e.innerText.replace(/\s+/g, ' ').trim() }));
        const btns = [...document.querySelectorAll('.gk button, .gk a')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim());
        return { steps, theme: document.documentElement.getAttribute('data-theme'), openInvite: btns.filter((t) => /Open (your|the) invite/i.test(t)), nudge: btns.filter((t) => /^Nudge|Add how to reach/.test(t)) }; }));
      const inv = out.steps.find((s) => s.k === 'invite') || {}; const rep = out.steps.find((s) => s.k === 'replies') || {};
      out.inviteDone = inv.state === 'done' && /^✓/.test(inv.text || '') ; out.repliesNow = rep.state === 'now' && rep.cur === 'step' && want.test(rep.text || '');
      out.noOpenInvite = out.openInvite.length === 0;
    } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 160); }
    out.errs = errs; out.blocked = [...new Set(blocked)]; out.sideways = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => null);
    out.ok = !out.error && out.inviteDone && out.repliesNow && out.noOpenInvite && out.theme === scheme && !errs.length && out.sideways <= 0;
    await p.screenshot({ path: path.join(OUT, `${vp}-${k}.jpg`), type: 'jpeg', quality: 60 }); res.push(out); console.log((out.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(out).slice(0, 900)); await ctx.close(); }
  await b.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); })();
