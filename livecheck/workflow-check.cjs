// Workflow check (owner, 11/29: "do what we did with the guest section workflow, moving from one question to the next
// and minimizing view"). Reference = the Guests kit: on a fresh plan it asks one question at a time (4–5 controls, ≤1
// field, one screen, Undo), then shows a start-to-finish path ([data-step][data-state]) with exactly one current step,
// finished steps collapsed to one line, and one main action — all on one screen.
//   SECTION=<regex> [SHELL_APP=hostv4] [EXTRA_QS=...] [SIZES=390,1194] [BASE=...] [EVENT_JSON=file] node livecheck/workflow-check.cjs <out>
// Signed out, made-up fresh E2E_TEST_ plan (only date/type/name set), every write aborted.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const SECTION = new RegExp(process.env.SECTION || 'Guests', 'i'); const OUT = path.resolve(process.argv[2] || 'livecheck/_run-workflow'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.env.SIZES || '390,1194').split(',').map(Number).map((w) => ({ 390: [390, 844], 834: [834, 1194], 1194: [1194, 834], 1440: [1440, 900], 1920: [1920, 1080] }[w]));
const EV = process.env.EVENT_JSON ? JSON.parse(fs.readFileSync(process.env.EVENT_JSON, 'utf8')) : { id: 'E2E_TEST_wf', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', createdAt: '2026-11-20', date: '2026-12-19', vendors: [], budget: [], timeline: [], guests: [] };
// Bars taken from the Guests kit reference (2732b601): per question ≤6 controls, ≤1 field, ≤1.1 screens; path with exactly one current step.
const BAR = { qControls: 6, qFields: 1, qScreens: 1.1, pathScreens: 1.5 };
const META = /Your plan|^Back|^Skip|^‹|^Undo|^Why|^More$|^Close$|^Done$|Fewer|More guests|^Sections|^Next step$|^The Day$|^Show places/i;
(async () => { const b = await chromium.launch(); const res = [];
  for (const [w, h] of SIZES) { const vp = w + 'x' + h; const r = { vp, shell: SHELL, section: String(SECTION), questions: [], path: null };
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700, timezoneId: 'America/New_York' }); await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000);
    try { await p.goto(U); await p.evaluate((e) => { localStorage.clear(); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1' + (process.env.EXTRA_QS || '') : (process.env.EXTRA_QS || '')), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1800);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); }
        await p.waitForTimeout(500); const rows = p.locator('[data-plan-row]'); let hit = null; for (let i = 0; i < await rows.count(); i++) { const k = await rows.nth(i).getAttribute('data-plan-row'); const t = await rows.nth(i).innerText(); if (SECTION.test(k) || SECTION.test(t)) { hit = rows.nth(i); break; } } if (!hit) throw new Error('no plan row matches'); await hit.click(); }
      else { const rail = p.locator('.srail-row').filter({ hasText: SECTION }); if (await rail.count()) await rail.first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]').filter({ hasText: SECTION }).first().click(); } }
      await p.waitForTimeout(1300);
      const snap = () => p.evaluate(() => { const vis = (e) => { const rr = e.getBoundingClientRect(); const cs = getComputedStyle(e); return rr.width > 0 && rr.height > 0 && cs.visibility !== 'hidden'; };
        const gk = document.querySelector('.gk'); const dl = [...document.querySelectorAll('[role=dialog]')].filter(vis).pop(); const root = (gk && vis(gk)) ? gk : dl || document.querySelector('main') || document.body;
        const ctl = [...root.querySelectorAll('button,a[href],input,select,textarea,[role=button]')].filter(vis).filter((e) => !e.closest('nav,[role=tablist],[role=navigation]')); const heads = [...root.querySelectorAll('h1,h2,h3,legend,label,.gk-q')].filter(vis).map((e) => e.innerText.trim().replace(/\s+/g, ' ')).filter((t) => /\?$/.test(t));
        const steps = [...root.querySelectorAll('[data-step]')].filter(vis).map((e) => ({ k: e.getAttribute('data-step'), s: e.getAttribute('data-state') }));
        // Content height: the tallest scroll container inside the section (old sheets scroll inside themselves), or the root.
        const scrollers = [root, ...root.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 4; });
        const sh = Math.max(root === document.body ? document.documentElement.scrollHeight : root.getBoundingClientRect().height, ...scrollers.map((e) => e.scrollHeight));
        return { questionsShown: heads, q: heads.length === 1 ? heads[0] : null, controls: ctl.length, fields: ctl.filter((e) => /INPUT|SELECT|TEXTAREA/.test(e.tagName)).length, screens: +(sh / innerHeight).toFixed(2), steps,
          buttons: ctl.filter((e) => e.tagName === 'BUTTON').map((e) => (e.getAttribute('aria-label') || e.innerText).trim().replace(/\s+/g, ' ').slice(0, 30)) }; });
      r.first = await snap(); await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-first.jpg'), type: 'jpeg', quality: 50 });
      // Walk the questions: answer each with its main (last non-meta) button, or a sensible value for a lone field.
      for (let i = 0; i < 12; i++) { const s = await snap(); if (!s.q) break; r.questions.push({ q: s.q, controls: s.controls, fields: s.fields, screens: s.screens, undo: s.buttons.some((x) => /^Undo/.test(x)) });
        const opt = p.locator('button:visible').filter({ hasNotText: META }); const n = await opt.count(); const before = s.q;
        if (n) await opt.nth(n - 1).click().catch(() => {}); else { const inp = p.locator('input:visible').first(); const t = await inp.getAttribute('type').catch(() => 'text'); await inp.fill(t === 'date' ? '2026-12-09' : t === 'number' ? '12' : 'E2E test').catch(() => {}); await inp.press('Enter').catch(() => {}); }
        await p.waitForTimeout(900); const after = await snap(); if (after.q === before && i > 0 && r.questions[i - 1] && r.questions[i - 1].q === before) break; }
      r.path = await snap(); await p.screenshot({ path: path.join(OUT, vp + '-' + SHELL + '-path.jpg'), type: 'jpeg', quality: 50 });
      const cur = r.path.steps.filter((s) => /^(now|next|current)$/.test(s.s || '')).length;
      r.verdict = { oneQuestionAtATime: r.questions.length > 0 && r.questions.every((q) => q.controls <= BAR.qControls && q.fields <= BAR.qFields && q.screens <= BAR.qScreens),
        movesToNext: r.questions.length > 1 && new Set(r.questions.map((q) => q.q)).size === r.questions.length, hasPath: r.path.steps.length >= 2, oneCurrentStep: cur === 1,
        condensed: r.path.screens <= BAR.pathScreens, firstScreenControls: r.first.controls, firstScreenFields: r.first.fields, firstScreenScreens: r.first.screens };
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 140); }
    res.push(r); const v = r.verdict || {}; console.log(vp, SHELL, String(SECTION).padEnd(16), r.error ? 'ERROR ' + r.error : JSON.stringify({ questions: r.questions.length, oneAtATime: v.oneQuestionAtATime, movesToNext: v.movesToNext, path: r.path.steps.length, oneCurrent: v.oneCurrentStep, condensed: v.condensed, first: { controls: v.firstScreenControls, fields: v.firstScreenFields, screens: v.firstScreenScreens } })); await c.close(); }
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); await b.close(); })();
