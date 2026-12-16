// ─── THE INVITE AUDIT DRIVE (owner request 12/15/2026, branch neu-invite-r1) ──────────────────────────────
// Skipped unless INVITE_AUDIT=1. It DRIVES the invite flow in a real browser and WRITES what it saw to
// review-artifacts/invite-r1/audit-<name>.json (plus a few shots), so the audit doc cites evidence, not memory.
// Host side: the Your invite page and its send sheet, per plan kind and screen size, dark and light: is the guest list in view,
// is there a way to add or fix a guest without leaving, how many taps. Guest side: the invite a guest opens from a code.
// Made-up people (@example.com). Every request to the API host is answered here; nothing is sent.
import fs from 'node:fs';
import { test } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const OUT = new URL('../review-artifacts/invite-r1/', import.meta.url).pathname;
const API = 'https://e2e-mock.invalid';
const TODAY = '2026-12-15';
const iso = (n) => { const d = new Date(TODAY + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const VPS = {
  '1440': { w: 1440, h: 900, touch: false }, '1180x820': { w: 1180, h: 820, touch: true },
  '820x1180': { w: 820, h: 1180, touch: true }, '390': { w: 390, h: 844, touch: true, mobile: true },
};
const FIRST = ['Rosa', 'Marcus', 'Priya', 'Dev', 'Amara', 'Luis', 'Hana', 'Theo', 'Noor', 'Cal', 'Ines', 'Omar'];
const LAST = ['Lane', 'Bell', 'Shah', 'Okafor', 'Reyes', 'Park', 'Mori', 'Hale', 'Cruz', 'Diaz'];
const mkGuests = (n, { contact = 0.8, sent = false } = {}) => Array.from({ length: n }, (_, i) => {
  const name = FIRST[i % FIRST.length] + ' ' + LAST[Math.floor(i / FIRST.length) % LAST.length] + (i >= 120 ? ' ' + i : '');
  const g = { id: 'g' + i, name };
  if (i % 10 < contact * 10) g.email = name.split(' ')[0].toLowerCase() + i + '@example.com';
  else if (i % 10 === 9) g.phone = '(703) 555-01' + String(i % 100).padStart(2, '0');
  if (sent && i < n - 3) { g.invitedAt = '2026-12-10T12:00:00Z'; g.invitedVia = 'email'; }
  if (sent && i % 4 === 0) g.rsvp = 'Yes'; else if (sent && i % 7 === 0) g.rsvp = 'No';
  return g;
});
const KINDS = {
  wedding: { id: 'ia-wed', name: 'Rosa and Dev’s Wedding', type: 'Wedding', date: iso(60), startTime: '16:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestEstimate: 84, guests: mkGuests(84) },
  brunch: { id: 'ia-brunch', name: 'Sunday Brunch', type: 'Brunch', date: iso(20), startTime: '11:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestEstimate: 12, guests: mkGuests(12) },
  couples: { id: 'ia-couples', name: 'Anniversary in Lisbon', type: 'Couples Trip', date: iso(90), endDate: iso(95), guestMode: 'list', guestEstimate: 2, venue: 'Lisbon', guests: mkGuests(2) },
  group: { id: 'ia-group', name: 'Lake House Weekend', type: 'Group Trip', date: iso(45), endDate: iso(47), guestMode: 'list', guestEstimate: 8, venue: 'Lake house', venueAddress: '9 Shore Rd', venueCity: 'Deep Creek', venueState: 'MD', guests: mkGuests(8) },
};
const base = (e) => ({ createdAt: '2026-11-20', rsvpCode: 'audit-code-' + e.id + '-0001', hostName: 'Dana Reyes', hostContact: '(703) 555-0142', rsvpDeadline: iso(10), plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', vendors: [], budget: [], timeline: [], ...e });

const probe = (page) => page.evaluate(() => {
  const layer = [...document.querySelectorAll('[data-guests-kit], .sheet, [role="dialog"]')].pop() || document.body;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[inert]'); };
  const lab = (e) => (e.getAttribute('aria-label') || e.innerText || e.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const controls = [...layer.querySelectorAll('button, a[href], input, select, textarea, [role="button"], [role="radio"]')].filter(vis)
    .map((e) => { const r = e.getBoundingClientRect(); return { l: lab(e), t: e.tagName.toLowerCase(), h: Math.round(r.height), w: Math.round(r.width), y: Math.round(r.top) }; });
  const text = (layer.innerText || '').replace(/\s+/g, ' ').trim();
  return { layer: (layer.getAttribute('data-guests-kit') || layer.className || '').toString().slice(0, 40), text: text.slice(0, 900), len: text.length, controls,
    small: controls.filter((c) => c.h < 44 && c.t !== 'a').map((c) => c.l + ' ' + c.h), unnamed: controls.filter((c) => !c.l).length,
    scrollH: document.documentElement.scrollHeight, vh: innerHeight };
});
const namesIn = (text, guests) => guests.filter((g) => text.includes(g.name)).length;
const save = (name, obj) => { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + 'audit-' + name + '.json', JSON.stringify(obj, null, 1)); };

test.describe('invite audit drive', () => {
  test.skip(!process.env.INVITE_AUDIT, 'audit only: INVITE_AUDIT=1');
  test.setTimeout(240_000);

  // HOST: the Your invite page, then its Send sheet, for each plan kind, size and theme.
  for (const [kind, ev0] of Object.entries(KINDS)) {
    for (const [vpn, theme] of kind === 'wedding' ? [['1440', 'dark'], ['390', 'dark'], ['390', 'light'], ['820x1180', 'dark'], ['1180x820', 'light']] : [['390', 'dark'], ['1440', 'light']]) {
      test(`host ${kind} ${vpn} ${theme}`, async ({ browser }) => {
        const vp = VPS[vpn]; const ev = base(ev0); const out = { kind, vpn, theme, guests: ev.guests.length };
        const { ctx, page } = await newPage(browser, vp);
        await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
        await page.addInitScript(([e, th]) => {
          if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
          localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
          localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
        }, [ev, theme]);
        await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1&open=invite');
        await page.waitForTimeout(2500);
        const p1 = await probe(page);
        out.invitePage = { layer: p1.layer, namesInView: namesIn(p1.text, ev.guests), small: p1.small, unnamed: p1.unnamed, text: p1.text.slice(0, 500), controls: p1.controls.map((c) => c.l + '|' + c.h).slice(0, 30), addGuest: p1.controls.filter((c) => /add (a )?(guest|person|someone)|new guest/i.test(c.l)).length, guestsLink: p1.controls.filter((c) => /guest/i.test(c.l)).map((c) => c.l) };
        if (vpn === '390' || vpn === '1440') await page.screenshot({ path: OUT + `shot-host-${kind}-${vpn}-${theme}-invite.png` });
        const send = page.locator('[data-open-send]').first();
        if (await send.count() && await send.isEnabled().catch(() => false)) {
          await send.click(); await page.waitForTimeout(1200);
          const p2 = await probe(page);
          out.sendSheet = { namesInView: namesIn(p2.text, ev.guests), text: p2.text.slice(0, 700), small: p2.small, controls: p2.controls.map((c) => c.l + '|' + c.h).slice(0, 30), addGuest: p2.controls.filter((c) => /add (a )?(guest|person|someone)|new guest/i.test(c.l)).length, reachFields: p2.controls.filter((c) => /Email or phone for/i.test(c.l)).length };
          if (vpn === '390' || vpn === '1440') await page.screenshot({ path: OUT + `shot-host-${kind}-${vpn}-${theme}-send.png` });
        } else out.sendSheet = { disabled: true, reason: (p1.text.match(/before it can go out[^.]*\./i) || [''])[0] };
        save(`host-${kind}-${vpn}-${theme}`, out);
        await ctx.close();
      });
    }
  }

  // HOST, after send: a plan whose invites went out, three added after, the date then moved.
  test('host after send', async ({ browser }) => {
    const vp = VPS['390']; const g = mkGuests(30, { sent: true });
    const ev = base({ ...KINDS.wedding, id: 'ia-after', guests: g, invitesSentAt: '2026-12-10T12:00:00Z', invitesSentMessage: { subject: 'You’re invited', body: 'Hi', at: '2026-12-10T12:00:00Z' }, sentDate: iso(60) });
    ev.date = iso(74); // moved two weeks after the invites went out
    const out = {};
    const { ctx, page } = await newPage(browser, vp);
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript(([e]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev]);
    await page.goto('?elegant=1&neu=1&noanalytics=1&open=invite'); await page.waitForTimeout(2500);
    const p = await probe(page);
    out.invitePage = { text: p.text.slice(0, 800), controls: p.controls.map((c) => c.l + '|' + c.h).slice(0, 30), mentionsDateChange: /date|moved|changed|update(d)? (your )?guests|tell/i.test(p.text) };
    await page.screenshot({ path: OUT + 'shot-host-after-send-390.png' });
    await page.locator('[data-open-send]').first().click().catch(() => {}); await page.waitForTimeout(1200);
    const s = await probe(page); out.sendSheet = { text: s.text.slice(0, 700), controls: s.controls.map((c) => c.l + '|' + c.h).slice(0, 20) };
    save('host-after-send', out); await ctx.close();
  });

  // GUEST: the invite a guest opens from a code, in her own browser (nobody signed in), API answered here.
  const publicEvent = (over = {}) => { const e = base({ ...KINDS.brunch, id: 'ia-guest', ...over }); delete e.guests; return { ok: true, event: { ...e, goingCount: 5 } }; };
  const guest = async (browser, vpn, handler, theme = 'dark', code = 'audit-code-ia-guest-0001') => {
    const { ctx, page } = await newPage(browser, VPS[vpn]);
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    const posts = [];
    await page.route(API + '/**', (route) => {
      const req = route.request(); const u = new URL(req.url());
      if (req.method() === 'POST' && /\/api\/public\/rsvp\//.test(u.pathname) && !/\/mine|\/withdraw/.test(u.pathname)) { posts.push(req.postDataJSON()); return route.fulfill({ status: 200, json: { ok: true, submitted_at: '2026-12-15T10:00:00Z' } }); }
      if (/\/mine$/.test(u.pathname)) return route.fulfill({ status: 404, json: {} });
      return handler(route, u);
    });
    await page.addInitScript((th) => { localStorage.setItem('ngw-theme', th); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); }, theme);
    await page.goto('?rsvp=' + code + '&theme=' + theme + '&noanalytics=1'); await page.waitForTimeout(3500);
    return { ctx, page, posts };
  };
  const ok = (body) => (route, u) => (/\/api\/public\/invite\//.test(u.pathname) ? route.fulfill({ status: 200, json: body }) : route.fulfill({ status: 200, json: {} }));
  const formProbe = (page) => page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]'); };
    const lab = (e) => (e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].innerText) || e.innerText || e.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim().slice(0, 50);
    const cs = [...document.querySelectorAll('button, input, select, textarea, [role="radio"], [role="checkbox"], a[href]')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { l: lab(e), t: e.tagName.toLowerCase(), role: e.getAttribute('role') || '', h: Math.round(r.height), w: Math.round(r.width), checked: e.getAttribute('aria-checked') || (e.checked ? 'true' : ''), pressed: e.getAttribute('aria-pressed') || '' }; });
    return { text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1500), controls: cs, small: cs.filter((c) => c.h < 44 && c.t !== 'a').map((c) => c.l + ' ' + c.h), unnamed: cs.filter((c) => !c.l).length, hOverflow: document.documentElement.scrollWidth > innerWidth + 1 };
  });

  for (const vpn of ['390', '820x1180', '1440']) {
    test(`guest answers ${vpn}`, async ({ browser }) => {
      const { ctx, page, posts } = await guest(browser, vpn, ok(publicEvent()));
      const out = { vpn }; out.open = await formProbe(page);
      await page.screenshot({ path: OUT + `shot-guest-${vpn}-open.png` });
      await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click().catch(() => {}); await page.waitForTimeout(900);
      out.afterYes = await formProbe(page);
      await page.screenshot({ path: OUT + `shot-guest-${vpn}-yes.png`, fullPage: vpn === '390' });
      await ctx.close(); save('guest-answers-' + vpn, { ...out, posts });
    });
  }
  test('guest states: wrong code, server down, deadline passed, event past', async ({ browser }) => {
    const out = {};
    let c = await guest(browser, '390', (route, u) => route.fulfill({ status: 404, json: { detail: 'nope' } }), 'dark', 'wrong-code-000000000001');
    out.wrongCode = (await formProbe(c.page)).text.slice(0, 300); await c.page.screenshot({ path: OUT + 'shot-guest-wrong-code.png' }); await c.ctx.close();
    c = await guest(browser, '390', (route) => route.fulfill({ status: 503, json: {} }));
    out.serverDown = (await formProbe(c.page)).text.slice(0, 300); await c.ctx.close();
    c = await guest(browser, '390', ok(publicEvent({ rsvpDeadline: iso(-3) })));
    const d = await formProbe(c.page); out.deadlinePassed = { text: d.text.slice(0, 700), yesStillOffered: d.controls.some((x) => /Yes, I.m in/i.test(x.l)), saysClosed: /closed|no longer|deadline has passed|past the reply/i.test(d.text) }; await c.page.screenshot({ path: OUT + 'shot-guest-deadline-passed.png' }); await c.ctx.close();
    c = await guest(browser, '390', ok(publicEvent({ date: iso(-5) })));
    out.pastEvent = (await formProbe(c.page)).text.slice(0, 400); await c.ctx.close();
    c = await guest(browser, '390', ok(publicEvent({ rsvpDeadline: undefined })));
    out.serverShowsReplyBy = /reply by/i.test((await formProbe(c.page)).text); await c.ctx.close();
    save('guest-states', out);
  });
  // GUEST: what she is told when the server REFUSES her reply (422 a rule, 404 the event is gone, 429 too many) vs when the line is down (network).
  for (const [label, status] of [['refused-422', 422], ['gone-404', 404], ['busy-429', 429], ['server-503', 503]]) {
    test('guest reply ' + label, async ({ browser }) => {
      const { ctx, page } = await newPage(browser, VPS['390']);
      await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
      await page.route(API + '/**', (route) => {
        const u = new URL(route.request().url());
        if (route.request().method() === 'POST' && /\/api\/public\/rsvp\//.test(u.pathname) && !/\/mine|\/withdraw/.test(u.pathname)) return route.fulfill({ status, json: { detail: 'refused: ' + label } });
        if (/\/mine$/.test(u.pathname)) return route.fulfill({ status: 404, json: {} });
        return /\/api\/public\/invite\//.test(u.pathname) ? route.fulfill({ status: 200, json: publicEvent() }) : route.fulfill({ status: 200, json: {} });
      });
      await page.goto('?rsvp=audit-code-ia-guest-0001&noanalytics=1'); await page.waitForTimeout(3000);
      await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click(); await page.waitForTimeout(700);
      await page.getByPlaceholder(/Your name/i).fill('Rosa Lane');
      await page.getByRole('button', { name: /send|reply|confirm|i.m in|submit/i }).last().click().catch(() => {});
      await page.waitForTimeout(1800);
      const t = await formProbe(page);
      save('guest-reply-' + label, { status, text: t.text.slice(0, 1200), queuedLeft: await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ngw-rsvp-queue-')).map((k) => k + ':' + localStorage.getItem(k).length)) });
      await page.screenshot({ path: OUT + 'shot-guest-reply-' + label + '.png' });
      await ctx.close();
    });
  }
  test('guest a11y and reduced motion', async ({ browser }) => {
    const { ctx, page } = await guest(browser, '390', ok(publicEvent()));
    const out = await page.evaluate(() => {
      const tab = []; const seq = [];
      return { lang: document.documentElement.lang, h1: document.querySelectorAll('h1').length, imgNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length, landmarks: [...document.querySelectorAll('main,[role=main],form')].length, radiogroups: [...document.querySelectorAll('[role=radiogroup]')].map((r) => r.getAttribute('aria-label') || r.getAttribute('aria-labelledby')) };
    });
    const order = [];
    for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const a = document.activeElement; return a ? ((a.getAttribute('aria-label') || a.innerText || a.tagName) + '').replace(/\s+/g, ' ').slice(0, 40) : ''; })); }
    out.tabOrder = order;
    await ctx.close(); save('guest-a11y', out);
  });
});
