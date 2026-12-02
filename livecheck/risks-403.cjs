// #403 Wave 2 group C2 (What could go wrong as a part page, ?parts=new) + Money part + the date premium (#423's quietDateIn).
// Signed out, made-up plans (E2E_TEST_), every non-GET aborted, share/clipboard/open stubbed, TZ America/New_York.
//  risks  : "Worth a plan · N open", the old sheet's sentence, rows = N (−1 lead card below 1024), tiers in the table,
//           folded path with one lit step, bottom button = lead's act, More → Every risk shows "N to know about" (same N);
//           from 1024 the lead docks beside alone (title = its name, 20px, no hero, no group head, not lit);
//           below 1024 a row opens the old sheet over the page at that risk, Escape returns. Flag off: old sheet.
//  cover  : I've covered this on the lead → N−1 open (local save only).
//  money  : Money with a booked vendor: 4 steps, budget $2,400, owed $600 lit, button "Review vendor payments".
//  quiet  : no budget yet, on a premium-free date (quietDateIn rule): budget ask has "Covers your plan", "Plan with $…".
//  xmas   : the same plan in Christmas week: records what the ask shows (the premium the specs now avoid).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1&elegant=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-risks403'); fs.mkdirSync(OUT, { recursive: true });
const WIDTHS = (process.env.WIDTHS || '390,1194,1440,1920').split(',').map(Number); const H = { 390: 844, 1194: 834, 1440: 900, 1920: 1080 };
const QSS = (process.env.QSS ?? '&parts=new|&shell=new&parts=new|').split('|');
const CASES = (process.env.CASES || 'risks,cover,money,quiet,xmas').split(',');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return iso(d); };
const AWAY = [[0, 1, 3], [1, 12, 16], [4, 22, 31], [5, 1, 1], [6, 1, 7], [7, 29, 31], [8, 1, 9], [10, 20, 30], [11, 1, 1], [11, 19, 31]];
const quiet = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); for (let i = 0; i < 60 && !([2, 3, 4].includes(d.getDay()) && !AWAY.some(([m, a, b]) => d.getMonth() === m && d.getDate() >= a && d.getDate() <= b)); i++) d.setDate(d.getDate() + 1); return iso(d); };
const XMAS = '2026-12-23'; // a Wednesday in Christmas week
const BASE = { createdAt: day(-12), guestCount: 14, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: day(10), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }] };
const RISK = { ...BASE, date: day(40), guestCount: 60, rsvpDeadline: day(25), vendors: [], venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  id: 'E2E_TEST_k403', name: 'E2E_TEST_ Dana’s send-off', type: 'Retirement Party' };
const PLANS = { risks: RISK, cover: RISK,
  money: { ...BASE, date: quiet(20), id: 'E2E_TEST_m403', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', totalBudget: 2400,
    vendors: [{ id: 'v1', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true, email: 'events@example.com', phone: '(555) 010-4477' }] },
  quiet: { ...BASE, date: quiet(20), id: 'E2E_TEST_q403', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', vendors: [] },
  xmas: { ...BASE, date: XMAS, id: 'E2E_TEST_x403', name: 'E2E_TEST_ Rosa’s 40th', type: 'Birthday Party', vendors: [] } };
const DOOR = { risks: 'What could go wrong', cover: 'What could go wrong', money: 'Your money', quiet: 'Your money', xmas: 'Your money' };
const PART = { risks: 'risks', cover: 'risks', money: 'money', quiet: 'money', xmas: 'money' };
const TIERS = ['Safety — plan this first', 'Worth planning now', 'Keep an eye on it', 'Minor'];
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
const txt = async (l) => ((await l.first().innerText().catch(() => '')) || '').trim();
const ensurePath = async (kit) => { if (await kit.locator('[data-path-aside]').count()) return; const f = kit.locator('[data-path-fold] button'); if (await f.count() && (await f.getAttribute('aria-expanded')) !== 'true') await f.click(); await kit.page().waitForTimeout(300); };
(async () => { const b = await chromium.launch(); const res = [];
  for (const QS of QSS) for (const W of WIDTHS) for (const k of CASES) { const flag = /parts=new/.test(QS); if (!flag && k !== 'risks') continue;
    const r = { QS: QS || 'default', W, k }; const posts = []; const ev = PLANS[k];
    const c = await b.newContext({ viewport: { width: W, height: H[W] || 900 }, hasTouch: W < 1300, isMobile: W === 390, timezoneId: 'America/New_York' });
    await c.route('**/*', (rt) => { const m = rt.request().method(); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue(); posts.push(m + ' ' + new URL(rt.request().url()).host); return rt.abort(); });
    await c.addInitScript((e) => { navigator.share = async () => {}; window.open = () => null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch (x) {}
      let ss; try { ss = sessionStorage; } catch (x) { return; } if (ss.getItem('seeded')) return; ss.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
    const p = await c.newPage(); p.setDefaultTimeout(8000); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 100)));
    const side = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    const sheet = p.locator('.sheet[role="dialog"]').last();
    try { await p.goto(B + QS, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1600);
      r.how = await open(p, DOOR[k]); await p.waitForTimeout(1300);
      const kit = p.locator(`[data-parts-kit="${PART[k]}"]`); r.kit = await kit.count() > 0;
      if (k === 'risks' && !flag) { r.title = await txt(p.locator('#sheet-title')); r.ok = !r.kit && r.title === DOOR.risks; }
      else if (k === 'risks') { const split = W >= 1024;
        r.lbl = await txt(kit.locator('[data-part-hero] .lbl')); r.fig = await txt(kit.locator('[data-part-hero] .fig')); r.n = Number((r.fig.match(/^(\d+) open$/) || [])[1]);
        r.guide = await txt(kit.locator('[data-part-guide]'));
        const rows = kit.locator('[data-part-rows="risks"] [data-row]'); r.rows = await rows.count(); r.vals = await kit.locator('[data-part-rows="risks"] .val').count();
        r.tiers = [...new Set(await rows.locator('.nm small').allInnerTexts())]; r.badTier = r.tiers.filter((t) => !TIERS.includes(t));
        r.leadCard = await kit.locator('[data-lead-risk]').count(); r.action = await txt(kit.locator('[data-part-action]'));
        await ensurePath(kit); r.lit = await kit.locator('[data-step][data-state="now"]').count(); r.steps = await kit.locator('[data-step]').count();
        r.side = await side(); await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-risks.jpg`), type: 'jpeg', quality: 55 });
        if (split) { r.docked = await sheet.isVisible().catch(() => false); r.scrim = await p.locator('.sheet-scrim').isVisible().catch(() => false);
          r.dockRows = await sheet.locator('[data-risk-row]').count(); r.dockTitle = await txt(p.locator('#sheet-title'));
          r.firstName = await rows.first().locator('.nm').evaluate((el) => el.firstChild.textContent.trim()).catch(() => null);
          r.titlePx = await p.locator('#sheet-title').evaluate((el) => getComputedStyle(el).fontSize).catch(() => null);
          r.dockHero = await sheet.getByText(/to know about$/).count(); r.groupHead = await sheet.locator('.risk-g-h').count(); r.lit2 = await sheet.locator('.rowfocus').count();
          const second = rows.nth(1); r.name2 = await second.locator('.nm').evaluate((el) => el.firstChild.textContent.trim()).catch(() => null);
          await second.click(); await p.waitForTimeout(700); r.dock2 = await txt(p.locator('#sheet-title'));
          r.dockOk = r.docked && !r.scrim && r.dockRows === 1 && r.dockTitle === r.firstName && r.titlePx === '20px' && !r.dockHero && !r.groupHead && !r.lit2 && r.dock2 === r.name2;
        } else { r.sheetBefore = await p.locator('.sheet[role="dialog"]').count();
          const row = rows.first(); const nm = await row.locator('.nm').evaluate((el) => el.firstChild.textContent.trim()); await row.click(); await p.waitForTimeout(800);
          r.overTitle = await txt(p.locator('#sheet-title')); r.under = await kit.getAttribute('data-under'); r.landed = (await txt(sheet.locator('[data-risk-row].rowfocus'))).includes(nm);
          await p.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await p.keyboard.press('Escape'); await p.waitForTimeout(700);
          r.backOk = await p.locator('.sheet[role="dialog"]').count() === 0 && await kit.isVisible();
          r.dockOk = r.sheetBefore === 0 && r.overTitle === DOOR.risks && r.under === '' && r.landed && r.backOk; }
        // the old sheet's own count
        if (split) { /* the dock is the sheet; More still reaches the whole sheet */ }
        await kit.getByRole('button', { name: 'More' }).click(); await p.waitForTimeout(400); await p.locator('[data-more] [data-row="all"]').click(); await p.waitForTimeout(800);
        r.oldTitle = await txt(p.locator('#sheet-title')); r.oldStar = await txt(sheet.getByText(/to know about$/)); r.oldN = Number((r.oldStar.match(/^(\d+)/) || [])[1]);
        r.ok = r.kit && r.lbl === 'Worth a plan' && r.n > 1 && r.guide === 'None of these are happening; they’re worth a plan. Clear any you’ve covered.'
          && r.rows === r.n - (split ? 0 : 1) && r.leadCard === (split ? 0 : 1) && !r.vals && !r.badTier.length && r.lit === 1 && /^(Plan for this|Add it to my checklist)$/.test(r.action)
          && r.dockOk && r.oldTitle === DOOR.risks && r.oldN === r.n && !r.side;
      } else if (k === 'cover') { r.n = Number(((await txt(kit.locator('[data-part-hero] .fig'))).match(/^(\d+)/) || [])[1]);
        const card = W >= 1024 ? sheet : kit.locator('[data-lead-risk]'); await card.getByRole('button', { name: 'I’ve covered this' }).first().click(); await p.waitForTimeout(900);
        r.after = await txt(kit.locator('[data-part-hero] .fig')); r.ok = r.kit && r.after === `${r.n - 1} open`;
      } else if (k === 'money') { await ensurePath(kit); r.steps = await kit.locator('[data-step]').count(); r.budget = await txt(kit.locator('[data-step="budget"] .val')); r.owed = await txt(kit.locator('[data-step="owed"] .val'));
        r.owedLit = await kit.locator('[data-step="owed"]').getAttribute('data-state'); r.action = await txt(kit.locator('[data-part-action]')); r.fig = await txt(kit.locator('[data-part-hero] .fig'));
        r.side = await side(); await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-money.jpg`), type: 'jpeg', quality: 55 });
        r.ok = r.kit && r.steps === 4 && r.budget === '$2,400' && r.owed === '$600' && r.owedLit === 'now' && r.action === 'Review vendor payments' && /^\$[\d,]+$/.test(r.fig) && !r.side;
      } else { const ask = kit.locator('[data-budget-ask]'); r.q = await kit.locator('[data-question="budget"]').isVisible().catch(() => false);
        r.ask = (await txt(ask)).replace(/\s+/g, ' ').slice(0, 260); r.covers = /Covers your plan/.test(r.ask); r.planWith = await txt(ask.getByRole('button', { name: /^Plan with \$[\d,]+$/ })); r.how2 = /How we got these/.test(r.ask);
        r.premium = /Christmas|holiday|premium|demand/i.test(r.ask); r.date = ev.date;
        r.side = await side(); await p.screenshot({ path: path.join(OUT, `${r.QS.replace(/[&=]/g, '')}-${W}-${k}.jpg`), type: 'jpeg', quality: 55 });
        r.ok = k === 'quiet' ? (r.kit && r.q && r.covers && !!r.planWith && r.how2 && !r.side) : (r.kit && r.q && !r.side); }
    } catch (e) { r.err = String(e.message).split('\n')[0].slice(0, 160); r.ok = false; }
    r.errs = errs; r.posts = posts.filter((x) => !/sentry|cloudflare/.test(x)); if (r.errs.length || r.posts.length) r.ok = false;
    res.push(r); console.log(JSON.stringify(r)); await c.close(); }
  await b.close(); const pass = res.filter((x) => x.ok).length; console.log(`PASS ${pass}/${res.length}`); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1));
})();
