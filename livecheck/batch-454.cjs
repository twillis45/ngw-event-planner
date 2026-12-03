// #454 (v2026.12.03.3) live checks, hostv2. Signed out, fake data (E2E_TEST_ plans, @example.com, 555 phones),
// every non-GET aborted, share/clipboard/window.open stubbed. Never presses a send, never ticks a box on the sign-in form.
//  1 onepath   ?parts=new: the late step's "Open the invite" -> Your invite (kit) -> Send opens "Send the invite" -> one guest at a time; no old sheet
//  2 late      the hero leads "Send the invite." with "N days late"; none of the old words
//  3 counts    board (Who's confirmed + band), kit headline, nudge button agree with the hand count
//  4 rsvp      footer contrast (worst 4x4 cell) light/dark 390/1440; no meal chip pressed after "Yes"; settings offers opt-in row >= 44px
//  5 preview   the host's own invite: "3 have said yes", no first names, no .gav faces; kit preview iframe likewise
//  6 food      1366x1024: the Food door lands with Your choices in view (a menu question open)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'b454'); fs.mkdirSync(OUT, { recursive: true });
const HV2 = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const SIZES = [[390, 844], [1194, 834]];
const door = async (p, re) => { for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return sel; } }
    const menu = p.locator('[data-shell-menu]'); if (await menu.count() && await menu.first().isVisible()) { await menu.first().click(); await p.waitForTimeout(500); const l = p.locator('[data-shell-row]:visible').filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: 6000 }); return 'menu'; } }
    const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
    if (await tab.count()) { await tab.first().click(); await p.waitForTimeout(500); const s = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await s.count()) { await s.first().click(); return 'tab'; } }
    const all = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' });
    if (await all.count()) { await all.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'all'; } }
    const any = p.getByRole('button', { name: re }).filter({ visible: true }); if (await any.count()) { await any.first().click(); return 'button'; }
    return null; };
async function ctx(b, W, H, rec, ev, extra = {}) {
  const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: W === 390, hasTouch: W <= 1194, timezoneId: 'America/New_York', ...extra });
  await c.route('**/*', (rt) => { const q = rt.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return rt.continue(); rec.posts.push(q.method() + ' ' + new URL(q.url()).host + new URL(q.url()).pathname.slice(0, 30)); return rt.abort(); });
  await c.addInitScript(([e, theme]) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
    if (theme) localStorage.setItem('ngw-theme', theme);
    if (!e || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev || null, extra.__theme || null]);
  return c; }
const watch = (p, rec) => { p.on('pageerror', (e) => rec.errs.push(String(e.message).slice(0, 140))); };
const go = async (p, q) => { const r = await p.goto(HV2 + q, { waitUntil: 'networkidle', timeout: 45000 }); await p.waitForTimeout(2500); return r && r.status(); };
const build = (p) => p.evaluate(() => ((document.querySelector('meta[name="ngw-build"]') || {}).content || '').slice(0, 8));
const txt = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 50 });
const nofit = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);

// Seeds (all made up)
const GUESTS3 = [{ id: 'g1', name: 'Avery Stone', email: 'avery@example.com' }, { id: 'g2', name: 'Blake Rivers', email: 'blake@example.com' }, { id: 'g3', name: 'Casey Moore', phone: '(555) 010-3333' }];
const LATE = (id) => ({ id, name: 'E2E_TEST_ Finals watch', type: 'Watch Party', createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), date: dateIn(4), startTime: '18:00', startTimeSource: 'host',
  venue: 'Our place', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', venueKind: 'home', venueConfirmed: true, guestMode: 'list', guestEstimate: 3, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(2), hostName: 'Dana Lane', hostContact: '(555) 010-2299', rsvpCode: id.toLowerCase().replace(/_/g, '-') + '-code',
  dietaryNoted: true, totalBudget: 600, passRequired: false, passReasons: [], budget: [], vendors: [], guests: GUESTS3,
  foodChoices: { major_event: 'Super Bowl', tourney_span: 'Just this game/match', reg_sport: 'Football (NFL)', menu: 'Wings + chips/dip', ppv_cost: 'Host covers it', potluck: 'Host feeds, guests bring drinks', alcohol: 'Beer + soda + water', screen: 'Living-room TV', sourcing: 'We’ll cook it', cook_method: 'Oven or stovetop indoors' },
  timeline: [{ id: `pbt-${id}-t_invite`, task: 'Group text invite; assign snacks/drinks if potluck', week: '1 Week Out', leadDays: -7, done: false, owner: '', category: 'planning', phase: 'guest', provenance: { source: 'Watch Party playbook', taskId: 't_invite' } }] });
const SEED = JSON.parse(require('child_process').execSync('git show origin/main:src/lib/__tests__/fixtures/guestsAuditSeed.json').toString());
const AUDIT = (k) => ({ ...SEED[k], id: 'E2E_TEST_audit454' + (k === 'allInvited' ? 'b' : 'a'), name: 'E2E_TEST_ Supper at ours', rsvpCode: 'e2e-test-audit454-' + k.toLowerCase(), date: dateIn(17), rsvpDeadline: dateIn(9) });
const RSVPEV = { id: 'E2E_TEST_rs454', rsvpCode: 'e2e-test-rs454-code', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: dateIn(-15), date: dateIn(40), startTime: '19:00', startTimeSource: 'host', venue: 'The Willow Room', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestEstimate: 10, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(20), hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy',
  guests: [{ id: 'g1', name: 'Jordan Lee', rsvp: 'Yes', email: 'jordan@example.com' }, { id: 'g2', name: 'Casey Morgan', rsvp: 'Yes', email: 'casey@example.com' }, { id: 'g3', name: 'Avery Chen', rsvp: 'Yes', phone: '555-0142' }, { id: 'g4', name: 'Sam Ortiz', email: 'sam@example.com' }],
  vendors: [], budget: [], timeline: [] };
const TG_OPEN = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', dietary_table: 'Nobody — the traditional menu works for everyone', drinks: 'Wine with dinner, sparkling cider for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const FOOD = { id: 'E2E_TEST_food454', name: 'E2E_TEST_ Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(10), startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000, guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes' })), budget: [], vendors: [], timeline: [],
  createdAt: new Date().toISOString(), snoozed: { 'decision:dietary': dateIn(4) }, foodChoices: TG_OPEN };

// Pixel contrast: hide the text, screenshot its box, worst 4x4 cell vs the text colour (as smallTextReadsAndSmallTargetsTap does)
const contrastOf = async (p, loc) => {
  await loc.scrollIntoViewIfNeeded(); await p.mouse.move(1, 1).catch(() => {}); await p.waitForTimeout(150);
  const fg = await loc.evaluate((e) => getComputedStyle(e).color); const box = await loc.boundingBox();
  await loc.evaluate((e) => { [e, ...e.querySelectorAll('*')].forEach((c) => { c.dataset.w7c = c.style.getPropertyValue('color') + '|' + c.style.getPropertyPriority('color'); c.style.setProperty('color', 'transparent', 'important'); c.style.setProperty('text-decoration-color', 'transparent', 'important'); }); });
  await p.waitForTimeout(100);
  const b64 = (await p.screenshot({ clip: { x: box.x, y: box.y, width: Math.max(2, box.width), height: Math.max(2, box.height) }, type: 'png' })).toString('base64');
  await loc.evaluate((e) => { [e, ...e.querySelectorAll('*')].forEach((c) => { const [v, pr] = (c.dataset.w7c || '|').split('|'); if (v) c.style.setProperty('color', v, pr); else c.style.removeProperty('color'); c.style.removeProperty('text-decoration-color'); delete c.dataset.w7c; }); });
  return p.evaluate(async ([b64, fg]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, img.width, img.height).data; const m = fg.match(/[\d.]+/g).map(Number); const a = m.length > 3 ? m[3] : 1;
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (x, y) => { const [h, l] = [lum(x), lum(y)].sort((q, w) => w - q); return (h + 0.05) / (l + 0.05); };
    let worst = null;
    for (let y0 = 0; y0 < img.height; y0 += 4) for (let x0 = 0; x0 < img.width; x0 += 4) { const s = [0, 0, 0]; let n = 0;
      for (let y = y0; y < Math.min(img.height, y0 + 4); y++) for (let x = x0; x < Math.min(img.width, x0 + 4); x++) { const i = (y * img.width + x) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; }
      const bg = s.map((v) => Math.round(v / n)); const t = [0, 1, 2].map((k) => Math.round(m[k] * a + bg[k] * (1 - a))); const r = ratio(t, bg); if (!worst || r < worst.r) worst = { r: +r.toFixed(2), bg }; }
    return { fg, worst: worst.r, bg: worst.bg };
  }, [b64, fg]);
};

const log = (rec, bad) => console.log((bad ? 'BAD ' : 'ok  ') + JSON.stringify(rec));
(async () => { const b = await chromium.launch(); const which = (process.env.CASES || 'onepath,late,counts,rsvp,preview,food').split(',');

  if (which.includes('onepath')) for (const [W, H] of SIZES) {
    const id = 'E2E_TEST_op454'; const rec = { case: 'onepath', W, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, LATE(id)); const p = await c.newPage(); watch(p, rec); p.setDefaultTimeout(10000);
    try { rec.status = await go(p, '?noanalytics=1&elegant=1&parts=new'); rec.build = await build(p);
      rec.heroAsk = await txt(p, '.hero h2.ask');
      const card = p.locator(`[id="card-decision:pbt-${id}-t_invite"]`); rec.card = await card.count();
      const cta = rec.card ? card.getByRole('button', { name: 'Open the invite' }) : p.locator('.hero').first().getByRole('button', { name: 'Open the invite' });
      rec.ctaFrom = rec.card ? 'card' : 'hero'; await cta.first().click(); await p.waitForTimeout(1200);
      const inv = p.locator('[data-guests-kit="invite"]'); rec.kitInvite = await inv.count() && await inv.first().isVisible();
      rec.oldInviteBtn = await p.getByRole('button', { name: /^Invite your guest list/ }).count();
      await shot(p, `onepath-invite-${W}`);
      await inv.locator('[data-open-send]').first().click(); await p.waitForTimeout(900);
      const send = p.getByRole('dialog', { name: 'Send the invite' }); rec.sendSheet = await send.count() && await send.first().isVisible();
      rec.sendText = (await send.first().innerText()).replace(/\s+/g, ' ').slice(0, 220);
      const one = send.getByRole('button', { name: /^Send to one guest/ }); rec.oneBtn = await one.count() ? (await one.first().innerText()).trim() : null;
      if (rec.oneBtn) { await one.first().click(); await p.waitForTimeout(600); rec.one = await send.locator('[data-one]').count() ? (await send.locator('[data-one]').first().innerText()).replace(/\s+/g, ' ').slice(0, 200) : null; }
      rec.oldSheet = await p.locator('[data-invite-list]').count(); rec.oldNudge = await p.locator('[data-nudge-list]').count(); rec.overflow = await nofit(p);
      await shot(p, `onepath-send-${W}`);
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); await shot(p, `onepath-err-${W}`).catch(() => {}); }
    log(rec, rec.err || !rec.kitInvite || !rec.sendSheet || !rec.one || !/Avery Stone/.test(rec.one || '') || rec.oldSheet || rec.oldInviteBtn || rec.errs.length); await c.close(); }

  if (which.includes('late')) for (const [W, H] of SIZES) {
    const id = 'E2E_TEST_late454'; const rec = { case: 'late', W, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, LATE(id)); const p = await c.newPage(); watch(p, rec);
    try { rec.status = await go(p, '?noanalytics=1&elegant=1'); rec.build = await build(p);
      const hero = (await txt(p, '.hero')) || ''; rec.hero = hero.slice(0, 260); rec.lead = hero.includes('Send the invite.'); rec.late = (hero.match(/\b\d+ days? late\b/) || [null])[0];
      rec.gone = ['Catch up on this step', 'Overdue by', 'past its window', 'Mostly on course', 'Worth a look today', 'if potluck', 'Group text invite'].filter((w) => hero.includes(w));
      rec.openBtn = await p.locator('.hero').first().getByRole('button', { name: 'Open the invite' }).count(); rec.heroStatus = await p.locator('[data-hero-status]').count();
      rec.stored = await p.evaluate((i) => { const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]; const t = (ev.timeline || []).map((r) => r.task); return { invite: (ev.timeline || []).find((r) => r.id === `pbt-${i}-t_invite`)?.task, drinks: t.includes('Ask who’s bringing the drinks'), joined: t.some((x) => /if potluck/.test(x)) }; }, id);
      rec.overflow = await nofit(p); await shot(p, `late-${W}`);
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
    log(rec, rec.err || !rec.lead || !rec.late || rec.gone.length || !rec.openBtn || rec.overflow || rec.errs.length); await c.close(); }

  if (which.includes('counts')) for (const [W, H] of SIZES) for (const k of ['plan', 'allInvited']) {
    const rec = { case: 'counts', W, seed: k, truth: SEED.truth, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, AUDIT(k)); const p = await c.newPage(); watch(p, rec);
    try { rec.status = await go(p, '?noanalytics=1&elegant=1&parts=new'); rec.build = await build(p);
      rec.whoConfirmed = (await txt(p, '[data-who-confirmed]') || '').slice(0, 220);
      rec.boardBand = await p.evaluate(() => { const m = document.body.innerText.match(/\d+ coming[^\n]{0,80}/); return m ? m[0] : null; });
      await shot(p, `counts-board-${k}-${W}`);
      rec.door = await door(p, /^\s*Guests/i); await p.waitForTimeout(1500);
      rec.kitHead = (await txt(p, '[data-guests-kit] .hd, [data-guests-kit] header, [data-guests-kit] h1, [data-guests-kit] h2') || '').slice(0, 160);
      rec.kitTop = (await txt(p, '[data-guests-kit]') || '').slice(0, 300);
      rec.comingVal = await txt(p, '[data-guests-kit] [data-group="yes"] .val');
      rec.action = await txt(p, '[data-guests-kit] .action .primary');
      await shot(p, `counts-kit-${k}-${W}`);
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
    const T = SEED.truth; const n = (s, re) => { const m = String(s || '').match(re); return m ? Number(m[1]) : null; };
    rec.read = { board: { coming: n(rec.boardBand, /(\d+) coming/), maybe: n(rec.boardBand, /(\d+) maybe/), notReplied: n(rec.boardBand, /(\d+) haven’t replied/) },
      who: { coming: n(rec.whoConfirmed, /(\d+) (?:coming|yes)/), notReplied: n(rec.whoConfirmed, /(\d+) haven’t replied/) },
      kit: { coming: n(rec.kitTop, /(\d+) of \d+ coming/), planned: n(rec.kitTop, /\d+ of (\d+) coming/), maybe: n(rec.kitTop, /(\d+) maybe/), notReplied: n(rec.kitTop, /(\d+) haven’t replied/), group: Number(rec.comingVal) || null },
      nudge: n(rec.action, /Nudge the (\d+)/) };
    const r = rec.read; const mism = [];
    for (const [w, v] of [['board.coming', r.board.coming], ['who.coming', r.who.coming], ['kit.coming', r.kit.coming], ['kit.group', r.kit.group]]) if (v !== null && v !== T.comingPeople) mism.push(w + '=' + v);
    for (const [w, v] of [['board.notReplied', r.board.notReplied], ['who.notReplied', r.who.notReplied], ['kit.notReplied', r.kit.notReplied]]) if (v !== null && v !== T.notReplied) mism.push(w + '=' + v);
    if (r.nudge !== null && r.nudge !== T.reachableNotReplied) mism.push('nudge=' + r.nudge);
    rec.mismatch = mism; log(rec, rec.err || mism.length || rec.errs.length); await c.close(); }

  if (which.includes('rsvp')) {
    for (const theme of ['light', 'dark']) for (const [W, H] of [[390, 844], [1440, 900]]) {
      const rec = { case: 'rsvp-footer', theme, W, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, RSVPEV, { colorScheme: theme, reducedMotion: 'reduce', __theme: theme }); const p = await c.newPage(); watch(p, rec);
      try { rec.status = await go(p, '?noanalytics=1&rsvp=' + RSVPEV.rsvpCode); rec.build = await build(p); await p.locator('.inv2-foot').first().waitFor({ state: 'attached', timeout: 15000 }); await p.waitForTimeout(1500);
        const items = [['plan-yours', p.locator('.inv2-foot .grounding > a[data-plan-yours]').first()], ['policy line', p.locator('.inv2-foot > p.grounding.policy-links').first()]];
        for (const l of await p.locator('.inv2-foot > p.grounding.policy-links a').all()) items.push([(await l.innerText()).trim(), l]);
        rec.items = []; for (const [nm, loc] of items) { if (!(await loc.count())) { rec.items.push({ nm, missing: true }); continue; } const r = await contrastOf(p, loc); rec.items.push({ nm, ...r }); }
        rec.low = rec.items.filter((x) => x.worst < 4.5).map((x) => x.nm + ' ' + x.worst);
        await shot(p, `rsvp-foot-${theme}-${W}`);
      } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
      log(rec, rec.err || (rec.low || []).length || (rec.items || []).some((x) => x.missing && x.nm !== 'plan-yours') || rec.errs.length); await c.close(); }
    for (const [W, H] of SIZES) {
      const rec = { case: 'rsvp-meal', W, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, RSVPEV); const p = await c.newPage(); watch(p, rec);
      try { rec.status = await go(p, '?noanalytics=1&rsvp=' + RSVPEV.rsvpCode); const yes = p.getByRole('radio', { name: /Yes, I.m in/i }).first(); await yes.waitFor({ timeout: 15000 }); await yes.click(); await p.waitForTimeout(800);
        rec.meal = await p.evaluate(() => { const lab = [...document.querySelectorAll('.shelf-label')].find((e) => e.textContent.trim() === 'Meal'); if (!lab) return null; const chips = lab.nextElementSibling; return [...chips.querySelectorAll('button')].map((x) => x.textContent.trim() + ':' + (x.getAttribute('aria-pressed') || x.getAttribute('aria-checked'))); });
        rec.pressed = (rec.meal || []).filter((x) => /:true$/.test(x)); await shot(p, `rsvp-meal-${W}`);
      } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
      log(rec, rec.err || !rec.meal || rec.pressed.length || rec.errs.length); await c.close(); }
    { const rec = { case: 'optin-row', W: 390, posts: [], errs: [] }; const c = await ctx(b, 390, 844, rec, RSVPEV); const p = await c.newPage(); watch(p, rec);
      try { rec.status = await go(p, '?noanalytics=1&elegant=1&open=settings'); rec.sheet = await txt(p, '#sheet-title');
        const row = p.locator('label[data-offers-opt-in], [data-offers-opt-in] label').first(); rec.found = await row.count();
        if (rec.found) { await row.scrollIntoViewIfNeeded(); rec.row = await row.evaluate((e) => { const r = e.getBoundingClientRect(); const i = e.querySelector('input'); const q = i && i.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), box: q ? [Math.round(q.width), Math.round(q.height)] : null }; }); }
        await shot(p, 'optin-390');
      } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
      log(rec, rec.err || !rec.found || rec.row.h < 44 || rec.row.w < 44 || rec.errs.length); await c.close(); }
  }

  if (which.includes('preview')) for (const [W, H] of SIZES) {
    const rec = { case: 'preview', W, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, RSVPEV); const p = await c.newPage(); watch(p, rec);
    try { rec.status = await go(p, '?noanalytics=1&rsvp=' + RSVPEV.rsvpCode); await p.getByRole('radio', { name: /Yes, I.m in/i }).first().waitFor({ timeout: 15000 }); await p.waitForTimeout(2600);
      const t = await txt(p, '.inv2') || ''; rec.social = await txt(p, '.inv2 [data-social]'); rec.says3 = t.includes('3 have said yes'); rec.names = ['Jordan', 'Casey', 'Avery'].filter((n) => t.includes(n));
      rec.oldWords = (t.match(/more said yes|\bis in\b|\bare in\b/) || [null])[0]; rec.faces = await p.locator('.inv2 .gav').count(); await shot(p, `preview-rsvp-${W}`);
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
    // kit preview frame (same plan, Guests -> Your invite)
    try { await go(p, '?noanalytics=1&elegant=1&parts=new'); rec.door = await door(p, /^\s*Guests/i); await p.waitForTimeout(1200);
      await p.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click({ timeout: 8000 }); await p.waitForTimeout(800);
      const fr = p.locator('iframe[data-invite-preview]').filter({ visible: true }).first(); await fr.scrollIntoViewIfNeeded({ timeout: 10000 }); await p.waitForTimeout(4000);
      const f = await (await fr.elementHandle()).contentFrame(); const ft = f ? await f.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ')).catch(() => '') : '';
      rec.frame = { len: ft.length, social: f ? await f.evaluate(() => { const e = document.querySelector('[data-social]'); return e ? e.innerText.trim() : null; }).catch(() => null) : null, names: ['Jordan', 'Casey', 'Avery'].filter((n) => ft.includes(n)), faces: f ? await f.evaluate(() => document.querySelectorAll('.gav').length).catch(() => -1) : -1 };
      await shot(p, `preview-kit-${W}`);
    } catch (e) { rec.kitErr = String(e.message).split('\n')[0].slice(0, 180); }
    log(rec, rec.err || !rec.says3 || rec.names.length || rec.faces || rec.oldWords || (rec.frame && (rec.frame.names.length || rec.frame.faces > 0)) || rec.errs.length); await c.close(); }

  if (which.includes('food')) for (const [W, H] of [[1366, 1024]]) {
    const rec = { case: 'food', W, H, posts: [], errs: [] }; const c = await ctx(b, W, H, rec, FOOD); const p = await c.newPage(); watch(p, rec);
    try { rec.status = await go(p, '?noanalytics=1&elegant=1'); rec.build = await build(p); rec.door = await door(p, /Food, drinks/); await p.waitForTimeout(2000);
      rec.view = await p.evaluate(() => { const sh = [...document.querySelectorAll('.sheet')].pop(); if (!sh) return null; const body = sh.querySelector('.sheet-body'); const el = sh.querySelector('[data-food-section="choices"]'); if (!el || !body) return { el: !!el, body: !!body };
        const b = body.getBoundingClientRect(); const r = el.getBoundingClientRect(); return { inView: r.top >= b.top - 2 && r.top < b.bottom - 60, top: Math.round(r.top), bodyTop: Math.round(b.top), bodyBottom: Math.round(b.bottom), scrollTop: Math.round(body.scrollTop), head: el.innerText.trim().split('\n')[0] }; });
      await shot(p, `food-${W}x${H}`);
    } catch (e) { rec.err = String(e.message).split('\n')[0].slice(0, 180); }
    log(rec, rec.err || !rec.view || !rec.view.inView || rec.errs.length); await c.close(); }

  await b.close(); })();
