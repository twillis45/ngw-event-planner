// ─── DEAD-ENDS: TARGETED PROBES (independent audit 12/14/2026; read-only on product code) ───
// Each probe confirms or refutes one named candidate by driving the built app. Output: data/probe-*.json plus screenshots.
import { test } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { VP, SKIP, newCtx, seed, snap, keyOf, controls, inject, press } from './zzDeadEndsKit.mjs';
test.describe.configure({ mode: 'parallel' });

const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const DATA = ROOT + 'data/';
const base = 'http://127.0.0.1:5233/ngw-event-planner/hostv2/';
mkdirSync(ROOT + 'shots/probes/', { recursive: true });
const ev = (k) => JSON.parse(readFileSync(DATA + 'event-' + k + '.json', 'utf8'));
const RETREAT = { id: 'zz-retreat', name: 'Team Retreat', type: 'Team Retreat', date: '2027-06-03', endDate: '2027-06-05', venueCity: 'Asheville, NC', guestMode: 'count', guestEstimate: 20, guestCount: 20, totalBudget: 12000, budget: [], vendors: [], guests: [], timeline: [] };
const write = (n, o) => writeFileSync(DATA + 'probe-' + n + '.json', JSON.stringify(o, null, 1));
const openSection = async (page, label) => {
  const rail = page.getByRole('button', { name: new RegExp('^' + label) }).first();
  if (await rail.count() && await rail.isVisible().catch(() => false)) { await rail.click({ timeout: 4000 }); await page.waitForTimeout(1200); return true; }
  return false;
};
const boot = async (browser, vp, event, { look = 'default', calm = false } = {}) => {
  const c = await newCtx(browser, vp, { base });
  await seed(c.page, event, { calm });
  await c.page.goto('./?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=dark'); await c.page.waitForTimeout(1500); await inject(c.page);
  return c;
};

// P1. Does typing the team-retreat sentence hang the creation screen? (the create run timed out on it)
for (const text of ['Team retreat for 20 people in Asheville, June 3-5', 'Team retreat for 20 in Asheville', 'Company offsite in Asheville for 20 people']) {
  test('retreat sentence: ' + text, async ({ browser }) => {
    test.setTimeout(100_000);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
    await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
    await page.goto('./?elegant=1&neu=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click({ timeout: 8000 });
    await page.getByPlaceholder(/crab feast/i).first().fill(text, { timeout: 8000 });
    const slug0 = text.replace(/[^a-z0-9]+/gi, '-').slice(0, 30);
    await page.waitForTimeout(1500);
    const put = page.getByRole('button', { name: /^Put my plan together$/ });
    if (!(await put.count())) {
      const btns = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=button]')].filter((e) => e.offsetParent !== null).map((e) => ({ t: (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60), dis: e.disabled || e.getAttribute('aria-disabled') === 'true' })));
      await page.screenshot({ path: ROOT + `shots/probes/retreat-nobutton-${slug0}.png` });
      write('retreat-nobutton-' + slug0, { text, buttons: btns, body: await page.evaluate(() => document.body.innerText.slice(0, 700)) });
      await ctx.close(); return;
    }
    await put.click({ timeout: 8000 });
    const t0 = Date.now(); let opened = false; let responsive = true;
    while (Date.now() - t0 < 30_000 && !opened) {
      opened = await page.getByRole('button', { name: /^Open your plan$/ }).isVisible({ timeout: 1500 }).catch(() => false);
      if (!opened) { const ok = await Promise.race([page.evaluate(() => 1).then(() => true), new Promise((r) => setTimeout(() => r(false), 4000))]); if (!ok) { responsive = false; break; } }
    }
    const slug = text.replace(/[^a-z0-9]+/gi, '-').slice(0, 30);
    await page.screenshot({ path: ROOT + `shots/probes/retreat-${slug}.png`, timeout: 8000 }).catch(() => {});
    const body = responsive ? await page.evaluate(() => document.body.innerText.slice(0, 500)).catch(() => '') : '(page unresponsive)';
    const evs = responsive ? await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1)).catch(() => null) : null;
    write('retreat-' + slug, { text, opened, responsive, ms: Date.now() - t0, errs, type: evs && evs.type, steps: evs && (evs.timeline || []).length, body });
    if (evs && /retreat/i.test(evs.type || '')) writeFileSync(DATA + 'event-retreat.json', JSON.stringify(evs, null, 1));
    await ctx.close();
  });
}

// P2. "Open the airports" steps: elopement t_travel, group trip t_send_travel, team retreat t_transport all declare target 'airports' (focusField 'air').
const AIRPORT = { elopement: /Book flights\/drive plan/i, group: /Send everyone the dates and the town/i, retreat: /Book flights\/shuttles/i, couples: /flight/i };
for (const plan of ['elopement', 'group', 'retreat', 'couples']) for (const vpk of ['d1440', 'p390']) {
  test(`airports step ${plan} ${vpk}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const event = plan === 'retreat' ? (() => { try { return ev('retreat'); } catch { return RETREAT; } })() : ev(plan);
    const { ctx, page } = await boot(browser, VP[vpk], event);
    const out = { plan, vp: VP[vpk].name, type: event.type, steps: [] };
    if (vpk === 'p390') { await page.locator('[data-shell-tab="plan"]').first().click().catch(() => {}); await page.waitForTimeout(800); }
    let opened = await openSection(page, 'Your checklist');
    if (!opened) { const b = page.getByRole('button', { name: /Your checklist/ }).first(); if (await b.count()) { await b.click().catch(() => {}); await page.waitForTimeout(1200); opened = true; } }
    out.checklistOpened = opened;
    const draft = page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first();
    if (await draft.count()) { await draft.click().catch(() => {}); await page.waitForTimeout(1800); out.drafted = true; }
    const sheet = page.locator('.sheet, [data-parts-kit]').last();
    const dc = sheet.locator('[data-done-all] .done-show'); if (await dc.count()) await dc.first().click().catch(() => {});
    const closed = sheet.locator('[data-phase][data-open="false"] [data-phase-toggle]');
    for (let n = await closed.count(); n > 0; n -= 1) await closed.first().click().catch(() => {});
    const rows = sheet.locator('[data-step-row]'); out.rowCount = await rows.count();
    const row = rows.filter({ hasText: AIRPORT[plan] }).first();
    out.found = await row.count() > 0;
    if (out.found) {
      const body = row.locator('[data-step-body]'); if ((await body.count()) && (await body.getAttribute('aria-expanded')) !== 'true') await body.click().catch(() => {});
      await page.waitForTimeout(500);
      const acts = row.locator('[data-row-action]'); out.actions = [];
      for (let i = 0; i < await acts.count(); i++) out.actions.push((await acts.nth(i).innerText()).trim());
      out.rowButtons = await row.locator('button').allInnerTexts();
      if (await acts.count()) {
        const before = await snap(page);
        await acts.first().click({ timeout: 4000 }).catch((e) => { out.clickError = String(e.message).slice(0, 200); });
        await page.waitForTimeout(1600); const after = await snap(page);
        out.before = keyOf(before); out.after = keyOf(after); out.afterTitle = after.title || after.h1; out.afterHeads = after.allHeads; out.focus = after.focus; out.layers = after.layers;
        out.landing = await page.evaluate(() => { const a = document.activeElement; const r = a && a !== document.body ? a.getBoundingClientRect() : null; return { active: a && a.tagName + '|' + (a.getAttribute('aria-label') || a.id || ''), rect: r && [r.x, r.y, r.width, r.height].map(Math.round), air: !!document.querySelector('[data-air], [data-focus-field="air"], input[aria-label*="irport" i], [data-flight-link]'), text: document.body.innerText.toLowerCase().includes('airport') }; });
      } else out.noAction = true;
      await page.screenshot({ path: ROOT + `shots/probes/airports-${plan}-${vpk}.png` });
    } else { await page.screenshot({ path: ROOT + `shots/probes/airports-${plan}-${vpk}-nostep.png` }); out.sample = (await rows.allInnerTexts()).slice(0, 5).map((t) => t.slice(0, 60)); }
    write(`airports-${plan}-${vpk}`, out);
    await ctx.close();
  });
}

// P3. Share with family: what controls exist besides Done?
for (const look of ['default', 'neu']) for (const vpk of ['d1440', 't1180', 'p390']) {
  test(`share with family ${look} ${vpk}`, async ({ browser }) => {
    test.setTimeout(100_000);
    const { ctx, page } = await boot(browser, VP[vpk], ev('couples'), { look });
    if (vpk === 'p390') { await page.locator('[data-shell-tab="plan"]').first().click().catch(() => {}); await page.waitForTimeout(800); }
    const ok = await openSection(page, 'Share with family');
    const cs = ok ? await controls(page) : [];
    write(`family-${look}-${vpk}`, { ok, vp: VP[vpk].name, look, controls: cs.map((c) => ({ name: c.name, tag: c.tag, disabled: c.disabled, w: c.w, h: c.h })), text: ok ? await page.evaluate(() => { const t = window.__zz.topLayer(); return (t || document.body).innerText.slice(0, 600); }) : '' });
    if (ok) await page.screenshot({ path: ROOT + `shots/probes/family-${look}-${vpk}.png` });
    await ctx.close();
  });
}

// P4. The calm entry (neu): "See what's below" and "Open the plan" and "Skip intro".
for (const vpk of ['d1440', 'p390', 't820']) {
  test(`calm entry ${vpk}`, async ({ browser }) => {
    test.setTimeout(100_000);
    const { ctx, page } = await boot(browser, VP[vpk], ev('couples'), { look: 'neu', calm: true });
    const out = { vp: VP[vpk].name, steps: [] };
    out.start = await snap(page); await page.screenshot({ path: ROOT + `shots/probes/calm-${vpk}-0.png` });
    for (const nm of [/See what.s below/, /Open the plan/, /Skip intro/, /Set your budget/]) {
      await page.goto('./?elegant=1&neu=1&theme=dark'); await page.evaluate(() => { sessionStorage.removeItem('ngw-neu-calm-seen'); }); await page.reload(); await page.waitForTimeout(1500); await inject(page);
      const b = page.getByRole('button', { name: nm }).first(); const n = await b.count();
      const step = { name: String(nm), found: n > 0 };
      if (n) { const before = await snap(page); await (VP[vpk].touch ? b.tap({ timeout: 3000 }) : b.click({ timeout: 3000 })).catch((e) => { step.err = String(e.message).slice(0, 160); }); await page.waitForTimeout(1500); const after = await snap(page); step.before = keyOf(before); step.after = keyOf(after); step.changed = before.url !== after.url || keyOf(before) !== keyOf(after) || before.text !== after.text; step.afterHeads = after.allHeads.slice(0, 3); await page.screenshot({ path: ROOT + `shots/probes/calm-${vpk}-${String(nm).replace(/[^a-z]+/gi, '').slice(0, 14)}.png` }); }
      out.steps.push(step);
    }
    write('calm-' + vpk, out);
    await ctx.close();
  });
}

// P5. Checklist rows: how many rows have a destination (a [data-row-action]) when opened, per plan type; the bare ones are named.
for (const plan of ['couples', 'wedding', 'birthday', 'elopement', 'group', 'retreat']) {
  test(`checklist rows ${plan}`, async ({ browser }) => {
    test.setTimeout(240_000);
    const event = plan === 'retreat' ? (() => { try { return ev('retreat'); } catch { return RETREAT; } })() : ev(plan);
    const { ctx, page } = await boot(browser, VP.d1440, { ...event, timeline: (event.timeline || []).map((t) => ({ ...t, done: false })) });
    await openSection(page, 'Your checklist');
    const draft = page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first();
    if (await draft.count()) { await draft.click().catch(() => {}); await page.waitForTimeout(1800); }
    const sheet = page.locator('.sheet, [data-parts-kit]').last();
    const closed = sheet.locator('[data-phase][data-open="false"] [data-phase-toggle]');
    for (let n = await closed.count(); n > 0; n -= 1) await closed.first().click().catch(() => {});
    const rows = sheet.locator('[data-step-row]'); const n = await rows.count();
    const out = { plan, type: event.type, rows: n, withAction: 0, bare: [], actionNames: {} };
    for (let i = 0; i < n; i++) {
      const r = rows.nth(i); const label = ((await r.locator('[data-step-body]').first().innerText().catch(() => '')) || (await r.innerText())).trim().replace(/\s+/g, ' ').slice(0, 90);
      const body = r.locator('[data-step-body]').first(); if ((await body.count()) && (await body.getAttribute('aria-expanded')) !== 'true') await body.click({ timeout: 2000 }).catch(() => {});
      const acts = r.locator('[data-row-action]'); const k = await acts.count();
      if (k) { out.withAction++; const nm = ((await acts.first().innerText().catch(() => '')) || '').trim().slice(0, 40); out.actionNames[nm] = (out.actionNames[nm] || 0) + 1; } else out.bare.push(label);
    }
    await page.screenshot({ path: ROOT + `shots/probes/checklist-${plan}.png` });
    write('checklist-' + plan, out);
    await ctx.close();
  });
}

// P6. The allergy and diet chips on a couples trip's Who's going: does each one change anything when pressed?
test('chips on Who’s going (couples, default look, 1440)', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, VP.d1440, ev('couples'));
  await openSection(page, 'Who’s going');
  const names = ['Nut allergy', 'Shellfish', 'Egg allergy', 'Milk allergy', 'Soy allergy', 'Fish allergy', 'Sesame allergy', 'Celiac', 'Vegetarian', 'Vegan', 'Pescatarian', 'Gluten-free', 'Dairy-free', 'Halal', 'Kosher', 'Alcohol-free'];
  const rows = [];
  for (const n of names) {
    const b = page.getByRole('button', { name: n, exact: true }).first();
    if (!(await b.count())) { rows.push({ n, found: false }); continue; }
    const read = () => b.evaluate((e) => ({ pressed: e.getAttribute('aria-pressed'), checked: e.getAttribute('aria-checked'), cls: String(e.className), bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color }));
    const before = await read(); await b.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500); const after = await read();
    rows.push({ n, found: true, before, after, changed: JSON.stringify(before) !== JSON.stringify(after) });
  }
  await page.screenshot({ path: ROOT + 'shots/probes/chips-whos-going.png' });
  write('chips-whos-going', rows);
  await ctx.close();
});

// P7. The search palette: can its rows be clicked? (the crawl saw the scrim intercept every pointer event on them)
for (const wait of [300, 1200]) for (const vpk of ['d1440', 'p390']) {
  test(`palette rows clickable wait=${wait} ${vpk}`, async ({ browser }) => {
    test.setTimeout(100_000);
    const { ctx, page } = await boot(browser, VP[vpk], ev('couples'));
    if (vpk === 'p390') { await page.locator('[data-shell-tab="plan"]').first().click().catch(() => {}); await page.waitForTimeout(600); }
    const s = page.locator('[data-shell-search]').first(); const sb = (await s.count() && await s.isVisible().catch(() => false)) ? s : page.getByRole('button', { name: /^Search/ }).first();
    await (VP[vpk].touch ? sb.tap() : sb.click()); await page.waitForTimeout(wait);
    const out = { wait, vp: VP[vpk].name };
    const row = page.locator('.palette button, .palette [role="option"], .palette a').nth(1); out.rowName = await row.innerText().catch(() => '');
    out.stack = await row.evaluate((e) => { const r = e.getBoundingClientRect(); return { rect: [r.x, r.y, r.width, r.height].map(Math.round), stack: document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2).slice(0, 4).map((x) => x.tagName.toLowerCase() + '.' + String(x.className).split(/\s+/)[0]) }; }).catch(() => null);
    const before = await snap(page);
    try { await (VP[vpk].touch ? row.tap({ timeout: 4000 }) : row.click({ timeout: 4000 })); out.click = 'ok'; } catch (e) { out.click = String(e.message).replace(/\x1b\[\d+m/g, '').split('\n').slice(0, 2).join(' ').slice(0, 200); }
    await page.waitForTimeout(900); const after = await snap(page);
    out.moved = keyOf(before) !== keyOf(after); out.after = keyOf(after);
    write(`palette-${wait}-${vpk}`, out);
    await ctx.close();
  });
}


// P8. Every step row in the checklist, per plan: click it, and record whether the step it opens carries a destination button.
// The airports target (elopement, group trip, team retreat) is read from the same pass: a step whose action says "airports".
for (const plan of ['couples', 'wedding', 'birthday', 'elopement', 'group', 'retreat']) for (const vpk of ['d1440']) {
  test(`step rows ${plan} ${vpk}`, async ({ browser }) => {
    test.setTimeout(540_000);
    const event = plan === 'retreat' ? (() => { try { return ev('retreat'); } catch { return RETREAT; } })() : ev(plan);
    const { ctx, page } = await boot(browser, VP[vpk], { ...event, timeline: (event.timeline || []).map((t) => ({ ...t, done: false })) }, { look: 'neu', calm: false });
    await openSection(page, 'Your checklist');
    const draft = page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first();
    if (await draft.count()) { await draft.click().catch(() => {}); await page.waitForTimeout(1800); }
    const out = { plan, type: event.type, vp: VP[vpk].name, phases: 0, rows: [], seen: 0 };
    const phases = page.locator('[data-neu-ck-phase]'); out.phases = await phases.count();
    const ids = new Set();
    const per = [];
    for (let pi = 0; pi < out.phases; pi++) {
      const ph = page.locator('[data-neu-ck-phase]').nth(pi);
      if ((await ph.getAttribute('aria-expanded')) !== 'true') await ph.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(300);
      const idsHere = await page.locator('[data-neu-ck-steps] [data-step-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-row')));
      for (const id of idsHere) if (!ids.has(id)) { ids.add(id); per.push({ id, pi }); }
    }
    out.seen = per.length;
    for (const { id, pi } of per) {
      const ph = page.locator('[data-neu-ck-phase]').nth(pi);
      if ((await ph.getAttribute('aria-expanded')) !== 'true') await ph.click({ timeout: 3000 }).catch(() => {});
      const row = page.locator(`[data-neu-ck-steps] [data-step-row="${id}"]`).first();
      const label = ((await row.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 90);
      const before = await snap(page);
      await row.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500);
      const after = await snap(page);
      const acts = await page.locator('[data-row-action], [data-up-next-go]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50)));
      const btns = await page.evaluate(() => [...document.querySelectorAll('.sheet button, [data-parts-kit] button, main button')].filter((e) => e.offsetParent !== null).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean).slice(0, 40));
      out.rows.push({ id, label, opened: keyOf(before) !== keyOf(after), acts, btns: btns.filter((b) => !/^(Done|Check it off|Open the step)$/.test(b)).slice(-6) });
      await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(250);
    }
    out.withAction = out.rows.filter((r) => r.acts.length).length; out.noAction = out.rows.filter((r) => !r.acts.length).length; out.noOpen = out.rows.filter((r) => !r.opened).length;
    out.airportRows = out.rows.filter((r) => r.acts.some((a) => /airport/i.test(a)) || /flight|airport|shuttle|transport|travel/i.test(r.label));
    await page.screenshot({ path: ROOT + `shots/probes/steprows-${plan}.png` });
    write('steprows-' + plan, out);
    await ctx.close();
  });
}

// P9. What does the checklist page look like in the DOM, per look (so the step-row census can name its rows).
for (const look of ['default', 'neu']) {
  test(`checklist dom ${look}`, async ({ browser }) => {
    test.setTimeout(100_000);
    const { ctx, page } = await boot(browser, VP.d1440, ev('couples'), { look });
    await openSection(page, 'Your checklist');
    const dump = async () => page.evaluate(() => [...document.querySelectorAll('main button, .sheet button, [data-parts-kit] button')].filter((e) => e.offsetParent !== null).slice(0, 60).map((e) => ({ t: (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50), cls: String(e.className).slice(0, 40), attrs: [...e.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',') })));
    const before = await dump();
    const phase = page.locator('[data-neu-ck-phase], .ck-phase-fold, [data-phase-toggle]').first();
    let click = 'none'; if (await phase.count()) { await phase.click().catch(() => {}); click = 'phase'; await page.waitForTimeout(500); }
    const after = await dump();
    write('checklistdom-' + look, { look, click, before, after, hasStepRow: await page.locator('[data-step-row]').count() });
    await page.screenshot({ path: ROOT + `shots/probes/checklistdom-${look}.png` });
    await ctx.close();
  });
}

// P10. Where does focus go when a part opens from the Your plan page? (the crawl saw focus left on the tile under an aria-modal dialog)
const PARTS = ['Date & time', 'Where you’re going', 'Who’s going', 'Meals & groceries', 'Your money', 'Bookings', 'Your days', 'Your checklist', 'Calendar', 'Calls to make', 'What could go wrong', 'Messages', 'Getting here', 'Share with family', 'Make it yours'];
for (const vpk of ['d1440', 'p390']) {
  test(`focus after opening a part ${vpk}`, async ({ browser }) => {
    test.setTimeout(300_000);
    const { ctx, page } = await boot(browser, VP[vpk], ev('couples'));
    const out = { vp: VP[vpk].name, parts: [] };
    for (const label of PARTS) {
      await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click().catch(() => {}); await page.waitForTimeout(500);
      const row = page.getByRole('button', { name: new RegExp('^' + label.replace(/[’']/g, '.')) }).first();
      if (!(await row.count()) || !(await row.isVisible().catch(() => false))) { out.parts.push({ label, found: false }); continue; }
      await (VP[vpk].touch ? row.tap({ timeout: 3000 }) : row.click({ timeout: 3000 })).catch(() => {}); await page.waitForTimeout(900);
      const f = await page.evaluate(() => { const a = document.activeElement; const dlg = document.querySelector('[role=dialog][aria-modal=true], [data-guests-kit], .sheet, [data-parts-kit]'); const d = (e) => e ? (e.tagName.toLowerCase() + '.' + String(e.className).split(/\s+/)[0] + '[' + (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30) + ']') : null; return { active: d(a), inDialog: !!(dlg && a && dlg.contains(a)), hasDialog: !!dlg, modal: !!document.querySelector('[aria-modal=true]') }; });
      out.parts.push({ label, found: true, ...f });
      await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(300);
    }
    write('focusparts-' + vpk, out);
    await ctx.close();
  });
}

// P11. The Day: the rows that look tappable (Before guests arrive / The event / 8 to go / the circle): press each, with pointer and keyboard.
test('the day rows', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, VP.d1440, ev('couples'));
  await page.locator('[data-shell-place="day"]').first().click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(1200);
  const rows = [];
  for (const nm of [/^The event/, /^8 to go/, /^Before guests arrive/]) {
    const el = page.getByText(nm).first(); const n = await el.count();
    if (!n) { rows.push({ nm: String(nm), found: false }); continue; }
    const meta = await el.evaluate((e) => { const r = e.getBoundingClientRect(); const c = e.closest('button, a, [role=button], [tabindex]'); return { tag: e.tagName, cur: getComputedStyle(e).cursor, btn: !!c, btnTag: c && c.tagName, w: Math.round(r.width), h: Math.round(r.height) }; });
    const before = await snap(page); await el.click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(900); const afterClick = await snap(page);
    await el.focus().catch(() => {}); await page.keyboard.press('Enter').catch(() => {}); await page.waitForTimeout(700); const afterEnter = await snap(page);
    rows.push({ nm: String(nm), found: true, meta, clickMoved: keyOf(before) !== keyOf(afterClick), enterMoved: keyOf(afterClick) !== keyOf(afterEnter), before: keyOf(before), afterClick: keyOf(afterClick) });
    await page.screenshot({ path: ROOT + 'shots/probes/day-' + String(nm).replace(/[^a-z]/gi, '') + '.png' });
    await page.keyboard.press('Escape').catch(() => {});
  }
  write('theday-rows', rows);
  await ctx.close();
});

// P12. The vendor card (neu look, wedding): add a vendor with Hire, then press Done, the status chip and the section headings. The crawl called them dead.
for (const look of ['neu', 'default']) {
  test(`vendor card ${look}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, VP.d1440, ev('wedding'), { look });
    await openSection(page, 'People you.re hiring') || await openSection(page, 'Hiring') || await openSection(page, 'Bookings');
    await page.waitForTimeout(800);
    const out = { look, steps: [] };
    const step = async (name, fn) => { const before = await snap(page); const hashBefore = await page.evaluate(() => (document.body.innerText || '').length); let err = ''; try { await fn(); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); } await page.waitForTimeout(900); const after = await snap(page); const hashAfter = await page.evaluate(() => (document.body.innerText || '').length); out.steps.push({ name, err, keyBefore: keyOf(before), keyAfter: keyOf(after), moved: keyOf(before) !== keyOf(after), textDelta: hashAfter - hashBefore, focus: after.focus }); };
    await page.screenshot({ path: ROOT + `shots/probes/vendor-${look}-0.png` });
    const hire = page.getByRole('button', { name: /^Hire$/ }).first();
    await step('Hire (first row)', () => hire.click({ timeout: 3000 }));
    await page.screenshot({ path: ROOT + `shots/probes/vendor-${look}-1.png` });
    const done = page.getByRole('button', { name: /^Done$/ }).last();
    out.doneCount = await page.getByRole('button', { name: /^Done$/ }).count();
    await step('Done', () => done.click({ timeout: 3000 }));
    await page.screenshot({ path: ROOT + `shots/probes/vendor-${look}-2.png` });
    out.doneStill = await page.getByRole('button', { name: /^Done$/ }).count();
    out.detailStill = await page.getByText('Where it stands').count();
    const st = page.getByRole('button', { name: /Booking status/ }).first(); out.statusCount = await st.count();
    if (out.statusCount) { out.statusTag = await st.evaluate((e) => e.tagName + ':' + (e.querySelector('select') ? 'select' : '') ); await step('Booking status', () => st.click({ timeout: 3000 })); }
    write('vendor-' + look, out);
    await ctx.close();
  });
}

// P13. The lodging finder ("Go find some places.", reached from the Travel & where you are staying row): where do its three way-out buttons land?
for (const label of ['The rest of the plan', 'Change it', 'Add the venue address']) for (const vpk of ['d1440', 'p390']) {
  test(`lodging finder exit "${label}" ${vpk}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, VP[vpk], ev('couples'));
    await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click().catch(() => {}); await page.waitForTimeout(700);
    const row = page.getByRole('button', { name: /^Travel & where you/ }).first();
    const out = { label, vp: VP[vpk].name, rowFound: (await row.count()) > 0 };
    if (out.rowFound) {
      await (VP[vpk].touch ? row.tap() : row.click()); await page.waitForTimeout(1500);
      out.urlAtFinder = page.url(); out.titleAtFinder = await page.evaluate(() => (document.querySelector('h1, h2') || {}).innerText || '');
      await page.screenshot({ path: ROOT + `shots/probes/lodging-${vpk}-0.png` });
      const b = page.getByRole('button', { name: new RegExp('^' + label) }).first(); out.btnFound = (await b.count()) > 0;
      if (out.btnFound) {
        const reqs = []; page.on('framenavigated', (f) => { if (f === page.mainFrame()) reqs.push(f.url().replace(/^.*hostv2/, '')); });
        const t0 = Date.now(); await (VP[vpk].touch ? b.tap() : b.click()).catch((e) => { out.err = String(e.message).split('\n')[0]; });
        for (const ms of [300, 1500, 4500]) { await page.waitForTimeout(ms === 300 ? 300 : ms - (ms === 1500 ? 300 : 1500)); out['at' + ms] = { url: page.url().replace(/^.*hostv2/, ''), splash: await page.getByText('the details are ours').count(), heads: await page.evaluate(() => [...document.querySelectorAll('h1,h2')].map((h) => h.innerText.trim().replace(/\s+/g, ' ').slice(0, 50)).slice(0, 4)), layer: (await snap(page)).layerKind }; }
        out.navs = reqs; out.ms = Date.now() - t0;
        await page.screenshot({ path: ROOT + `shots/probes/lodging-${vpk}-${label.replace(/[^a-z]/gi, '').slice(0, 14)}.png` });
      }
    }
    write(`lodging-${label.replace(/[^a-z]/gi, '').slice(0, 14)}-${vpk}`, out);
    await ctx.close();
  });
}


// P14. Every step's own button, per plan (neu look, 1440): list them all, then press ONE step per distinct button label and record where it lands.
// Steps whose only button is "Check it off" have no destination (counted, not pressed).
for (const plan of ['couples', 'wedding', 'birthday', 'elopement', 'group', 'retreat']) {
  test(`step buttons ${plan}`, async ({ browser }) => {
    test.setTimeout(540_000);
    const event = plan === 'retreat' ? (() => { try { return ev('retreat'); } catch { return RETREAT; } })() : ev(plan);
    const { ctx, page } = await boot(browser, VP.d1440, { ...event, timeline: (event.timeline || []).map((t) => ({ ...t, done: false })) }, { look: 'neu', calm: false });
    await openSection(page, 'Your checklist');
    const draft = page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first();
    if (await draft.count()) { await draft.click().catch(() => {}); await page.waitForTimeout(1800); }
    const per = []; const seenIds = new Set();
    for (let pi = 0, n = await page.locator('[data-neu-ck-phase]').count(); pi < n; pi++) {
      const ph = page.locator('[data-neu-ck-phase]').nth(pi);
      if ((await ph.getAttribute('aria-expanded')) !== 'true') await ph.click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(200);
      for (const id of await page.locator('[data-neu-ck-steps] [data-step-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-row')))) if (!seenIds.has(id)) { seenIds.add(id); per.push({ id, pi }); }
    }
    const out = { plan, type: event.type, steps: per.length, rows: [], pressed: [] };
    const openStep = async ({ id, pi }) => {
      const ph = page.locator('[data-neu-ck-phase]').nth(pi);
      if ((await ph.count()) && (await ph.getAttribute('aria-expanded')) !== 'true') await ph.click({ timeout: 2000 }).catch(() => {});
      const row = page.locator(`[data-neu-ck-steps] [data-step-row="${id}"]`).first();
      await row.click({ timeout: 2500 }).catch(() => {}); await page.waitForTimeout(350);
      const names = await page.locator('[data-row-action], [data-up-next-go]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50)));
      return names[names.length - 1] || '';
    };
    for (const st of per) {
      const act = await openStep(st);
      const label = ((await page.locator(`[data-step-row="${st.id}"] .neu-ck-t`).first().innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      out.rows.push({ id: st.id, label, act });
      await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(120);
      write('stepbtn-' + plan, out);
    }
    const byAct = new Map(); for (const r of out.rows) if (r.act && !/^Check it off/i.test(r.act) && !byAct.has(r.act)) byAct.set(r.act, r);
    for (const [actName, r] of byAct) {
      const rec = { act: actName, step: r.label };
      if (SKIP.test(actName)) { rec.result = 'not exercised'; out.pressed.push(rec); continue; }
      const st = per.find((x) => x.id === r.id); await openStep(st);
      const act = page.locator('[data-row-action]:visible, [data-up-next-go]:visible').last();
      const before = await snap(page);
      await act.click({ timeout: 2500 }).catch((e) => { rec.err = String(e.message).split('\n')[0].slice(0, 100); });
      await page.waitForTimeout(900);
      const after = await snap(page);
      const where = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(); const top = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)); return { tag: a.tagName.toLowerCase(), name: (a.getAttribute('aria-label') || a.getAttribute('placeholder') || a.id || (a.innerText || '').trim().slice(0, 40)), inView: r.top >= 0 && r.bottom <= innerHeight && r.width > 0, covered: !!top && top !== a && !a.contains(top) && !top.contains(a), isInput: /input|textarea|select/i.test(a.tagName) }; });
      rec.result = keyOf(before) === keyOf(after) && !where ? 'no change' : 'landed'; rec.at = keyOf(after).slice(0, 80); rec.heads = after.heads.slice(0, 3); rec.where = where;
      await page.screenshot({ path: ROOT + `shots/probes/stepbtn-${plan}-${actName.replace(/[^a-z]/gi, '').slice(0, 20)}.png` }).catch(() => {});
      out.pressed.push(rec);
      await page.goto('./?elegant=1&neu=1&theme=dark'); await page.waitForTimeout(1500); await inject(page);
      await openSection(page, 'Your checklist'); await page.waitForTimeout(500);
      const draft2 = page.getByRole('button', { name: /Draft my checklist from the playbook/i }).first();
      if (await draft2.count()) { await draft2.click().catch(() => {}); await page.waitForTimeout(1500); }
      write('stepbtn-' + plan, out);
    }
    out.checkOffOnly = out.rows.filter((r) => /^Check it off/i.test(r.act)).length; out.noButton = out.rows.filter((r) => !r.act).length;
    write('stepbtn-' + plan, out);
    await ctx.close();
  });
}

// P15. The vendor card's "More" menu (neu look, birthday): the crawl found no exit. Try Escape, the close button, the scrim, and the tap outside, one at a time.
test('vendor more menu exits', async ({ browser }) => {
  test.setTimeout(150_000);
  const { ctx, page } = await boot(browser, VP.d1440, ev('birthday'), { look: 'neu' });
  await openSection(page, 'People you.re hiring') || await openSection(page, 'Hiring');
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /^Hire$/ }).first().click({ timeout: 3000 });
  await page.waitForTimeout(700);
  const out = { exits: [] };
  const more = page.getByRole('button', { name: /^More for /i }).first();
  out.moreCount = await more.count();
  const open = async () => { await page.getByRole('button', { name: /^More for /i }).first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500); };
  const gone = async () => (await page.getByText(/Hold to remove/).count()) === 0;
  const tries = [
    ['Escape', async () => { await page.keyboard.press('Escape'); }],
    ['close button', async () => { await page.getByRole('button', { name: /^(close|dismiss|✕|×)/i }).last().click({ timeout: 2000 }); }],
    ['tap outside (4,4)', async () => { await page.mouse.click(4, 4); }],
    ['tap scrim (700,200)', async () => { await page.mouse.click(700, 200); }],
  ];
  for (const [name, fn] of tries) {
    await open(); const opened = !(await gone());
    let err = ''; try { await fn(); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 100); }
    await page.waitForTimeout(600);
    out.exits.push({ name, opened, closed: await gone(), err });
    await page.screenshot({ path: ROOT + `shots/probes/vendormore-${name.replace(/[^a-z]/gi, '')}.png` });
    if (!(await gone())) { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(300); }
  }
  write('vendormore', out);
  await ctx.close();
});
