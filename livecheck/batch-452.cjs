// #452 (v2026.12.03.1) live checks. Signed out, made-up E2E_TEST_ plans, non-GET aborted, share/clipboard/open stubbed.
//  diet  : Cookout with replies pescatarian (meal), gluten-free (needs), peanut (allergen) → the meatless main row and a gluten-free
//          stand-in row appear; opened, each shows [data-diet-note] saying who it is for. 390 and 1194.
//  voice : Ice opened on ?parts=new&shell=new → header "1½ lb a guest · N guests", [data-host-say] line count, fold closed. 390 and 1194.
//  foot  : guest invite (?rsvp=) policy links include Security; footer rect and padding on a sideways phone (844×390) and the
//          --safe-r rule (Chromium cannot draw a notch, so the inset itself is read from CSS).
//   [CASES=diet,voice,foot] node livecheck/batch-452.cjs <out>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const HV2 = (process.env.BASE || 'https://events.noguessworksystems.com/') + 'hostv2/'; const ROOT = HV2 + '?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'b452'); fs.mkdirSync(OUT, { recursive: true });
const CASES = (process.env.CASES || 'diet,voice,foot').split(',');
const day = (n) => { const d = new Date(Date.now() - 5 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const COOK = { id: 'E2E_TEST_diet452', name: 'E2E_TEST_ Block cookout', type: 'Cookout', createdAt: day(-5), date: day(30), startTime: '14:00', startTimeSource: 'host',
  venue: 'Elm Court Park', venueCity: 'Springfield, VA', guestMode: 'list', passRequired: false, passReasons: [], budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Avery Lane', rsvp: 'Yes', meal: 'Pescatarian', email: 'avery@example.com' }, { id: 'g2', name: 'Riley Stone', rsvp: 'Yes', meal: 'Standard', needs: 'Gluten-free', email: 'riley@example.com' },
    { id: 'g3', name: 'Morgan Vale', rsvp: 'Yes', meal: 'Standard', allergens: ['Peanut'], email: 'morgan@example.com' }, { id: 'g4', name: 'Kai Moreno', rsvp: 'Yes', meal: 'Standard', email: 'kai@example.com' }] };
const SPEAK = { id: 'E2E_TEST_speak452', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', createdAt: day(-12), date: day(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host',
  guests: [], budget: [], timeline: [], vendors: [], totalBudget: 600, foodChoices: { food_style: 'Cook/grill yourself' } };
const INV = { id: 'E2E_TEST_foot452', rsvpCode: 'e2etestfoot452code', name: 'E2E_TEST_ Football Watch Party', type: 'Watch Party', date: day(46), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Example Ln', venueCity: 'Springfield, VA', hostName: 'Sam', guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [] };
const rows = []; const log = (r) => { rows.push(r); console.log((r.ok ? 'ok ' : 'BAD') + ' ' + r.case + ' ' + JSON.stringify(r).slice(0, 700)); };
(async () => { const b = await chromium.launch();
  const page = async (W, H, ev, url, mobile) => { const c = await b.newContext({ viewport: { width: W, height: H }, isMobile: !!mobile, hasTouch: !!mobile, reducedMotion: 'reduce', timezoneId: 'America/New_York' }); const posts = [];
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'light'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(9000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 120)));
    await p.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(1800); return { c, p, errs, posts }; };
  const openFood = async (p) => { // the same doors as w7-axe openPart, for the food section
    const re = /Food, drinks & supplies|Food & drinks|The spread/i;
    const tries = [async () => { const r = p.locator('[data-plan-row]:visible, [data-shell-row]:visible, .srail-row:visible').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'row'; } },
      async () => { const a = p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }); if (await a.count()) { await a.first().click(); await p.waitForTimeout(500); const d = p.locator('.sheet').last().locator('[data-door]').filter({ hasText: re }); if (await d.count()) { await d.first().click(); return 'doors'; } } },
      async () => { const t = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }); if (await t.count()) { await t.first().click(); await p.waitForTimeout(500); const r = p.locator('[data-yp-section]').filter({ hasText: re }); if (await r.count()) { await r.first().click(); return 'tab'; } } }];
    for (const t of tries) { const h = await t().catch(() => null); if (h) { await p.waitForTimeout(1200); return h; } } return null; };
  if (CASES.includes('diet')) for (const [W, H, m] of [[390, 844, 1], [1194, 834, 0]]) { const r = { case: 'diet', W };
    const { c, p, errs, posts } = await page(W, H, COOK, ROOT + '&guests=old', m);
    try { r.how = await openFood(p); const sheet = p.locator('.sheet').last();
      const g = sheet.getByRole('button', { name: /^Food.*of \d+ bought/ }).first(); if (await g.count() && !(await sheet.getByRole('button', { name: /^Open Ribs|^Open Burgers|^Open Hot dogs/ }).first().isVisible().catch(() => false))) await g.click().catch(() => {}); await p.waitForTimeout(600);
      const labels = await sheet.locator('button[aria-label^="Open "]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
      r.items = labels.length; r.meatless = labels.filter((l) => /portobello|meatless|veggie|bean burger|black bean/i.test(l)); r.gf = labels.filter((l) => /Gluten-free|Corn tortillas/i.test(l)); r.nutItems = labels.filter((l) => /nut|peanut|almond|pecan/i.test(l));
      const readNote = async (label) => { const btn = sheet.getByRole('button', { name: label, exact: true }).first(); await btn.scrollIntoViewIfNeeded(); await btn.click(); await p.waitForTimeout(700);
        const n = sheet.locator('[data-food-open] [data-diet-note]'); const t = (await n.count()) ? (await n.first().innerText()).trim() : null; if (t) { await n.first().scrollIntoViewIfNeeded(); } const inView = t ? await n.first().evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }) : null;
        await p.screenshot({ path: path.join(OUT, `diet-${W}-${label.replace(/\W+/g, '_').slice(0, 30)}.jpg`), type: 'jpeg', quality: 55 }); await btn.click().catch(() => {}); await p.waitForTimeout(400); return { t, inView }; };
      if (r.meatless[0]) r.meatlessNote = await readNote(r.meatless[0]); if (r.gf[0]) r.gfNote = await readNote(r.gf[0]);
      r.nutNotes = await sheet.locator('[data-diet-note]').evaluateAll((els) => els.map((e) => e.innerText.trim()).filter((t) => /nut/i.test(t)));
      r.side = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      r.ok = r.meatless.length > 0 && r.gf.length > 0 && !!(r.meatlessNote && r.meatlessNote.t) && !!(r.gfNote && r.gfNote.t) && !r.side && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    r.errs = errs; r.posts = posts.filter((x) => !/cloudflareinsights/.test(x)); log(r); await c.close(); }
  if (CASES.includes('voice')) for (const [W, H, m] of [[390, 844, 1], [1194, 834, 0]]) { const r = { case: 'voice', W };
    const { c, p, errs, posts } = await page(W, H, SPEAK, ROOT + '&parts=new&shell=new', m);
    try { r.how = await openFood(p); await p.waitForTimeout(500);
      const row = p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]'); if (await row.count()) { await row.first().click(); await p.waitForTimeout(900); }
      const sheet = p.locator('.sheet[role="dialog"]').last(); const gb = sheet.getByRole('button', { name: /^Drinks \d+ of \d+ bought/ });
      if (await gb.count() && !(await gb.first().evaluate((e) => e.closest('.fgroup') && e.closest('.fgroup').classList.contains('open')))) await gb.first().click();
      await sheet.getByRole('button', { name: 'Open Ice', exact: true }).click(); const item = sheet.locator('[data-food-open]'); await item.waitFor();
      const a = item.locator('[data-fo-sec="amount"]'); r.head = (await a.locator('h3 .of').innerText()).trim(); const say = a.locator('[data-host-say]');
      r.say = (await say.count()) ? (await say.innerText()).trim() : null; r.sayLines = (await say.count()) ? await say.evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))) : 0;
      r.sayCount = await a.locator('[data-host-say]').count(); r.foldClosed = !(await a.locator('details[data-where-from]').getAttribute('open').catch(() => null));
      await p.screenshot({ path: path.join(OUT, `voice-${W}-ice.jpg`), type: 'jpeg', quality: 55 });
      r.ok = /^1½ lb a guest · \d+ guests$/.test(r.head) && r.sayCount <= 1 && r.sayLines <= 1 && r.foldClosed && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    r.errs = errs; r.posts = posts.filter((x) => !/cloudflareinsights/.test(x)); log(r); await c.close(); }
  if (CASES.includes('foot')) for (const [W, H, m] of [[390, 844, 1], [844, 390, 1], [1440, 900, 0]]) { const r = { case: 'foot', W, H };
    const { c, p, errs } = await page(W, H, INV, HV2 + '?noanalytics=1&rsvp=' + INV.rsvpCode, m);
    try { await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(600);
      Object.assign(r, await p.evaluate(() => { const f = [...document.querySelectorAll('.inv2-foot')].find((e) => e.getBoundingClientRect().width > 0); if (!f) return { foot: null };
        const b = f.getBoundingClientRect(); const s = getComputedStyle(f); const links = [...f.querySelectorAll('a')].map((a) => a.innerText.trim() + '→' + (a.getAttribute('href') || ''));
        const rules = []; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (x) { continue; } const walk = (list) => { for (const ru of list) { if (ru.cssRules) walk(ru.cssRules); if (ru.selectorText && /inv2-foot/.test(ru.selectorText) && /safe/.test(ru.cssText)) rules.push(ru.cssText.slice(0, 200)); } }; walk(rs); }
        const root = getComputedStyle(document.documentElement).getPropertyValue('--safe-r');
        return { foot: { left: Math.round(b.left), right: Math.round(b.right), padR: s.paddingRight, padL: s.paddingLeft }, links, safeRules: rules.length, safeRule: rules[0], safeR: root.trim(), side: document.documentElement.scrollWidth > innerWidth + 1 }; }));
      r.security = (r.links || []).some((l) => /^Security→/.test(l));
      await p.screenshot({ path: path.join(OUT, `foot-${W}x${H}.jpg`), type: 'jpeg', quality: 55 });
      r.ok = !!r.foot && r.security && !r.side && r.foot.right <= W && errs.length === 0;
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); r.ok = false; }
    r.errs = errs; log(r); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); await b.close();
  console.log(`${rows.filter((r) => r.ok).length}/${rows.length} ok`); })();
