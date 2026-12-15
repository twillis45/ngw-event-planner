// ─── DEAD-ENDS CRAWLER (independent audit 12/14/2026; read-only on product code) ───
// A breadth-first crawl of the BUILT app. From the plan's first screen it activates every visible control, follows each one that opens a new
// screen (to DE_DEPTH), and records before/after for every activation. Config comes from env so one spec file serves every batch:
//   DE_CFGS  comma list of  plan:state:vp:look:theme   e.g. couples:mid:d1440:default:dark
//   DE_DEPTH max depth (root = 0)   DE_MINUTES wall-clock budget per config   DE_SKIP_COVERED=1 click only controls no earlier run clicked
//   DE_BASE  5233 (plain) | 5277 (signed-in mock when DE_AUTH=in, signed-out when DE_AUTH=out)
import { test } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { VP, SKIP, EXTERNAL, newCtx, seed, snap, keyOf, diff, controls, press, wrongLanding, closeLayers, explained, mark, since, inject, sha } from './zzR4CrawlKit.mjs';
test.describe.configure({ mode: 'parallel' });

// Round 4: data lives in the repo (review-artifacts/dead-ends-audit-r4/data); the spec runs from e2e/ as a copy, so the path is absolute from the worktree.
const ROOT = (process.env.DE_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/deadends-r4/hostv2/review-artifacts/dead-ends-audit-r4/') ;
const DATA = ROOT + 'data/';
const EVENTS = ROOT + 'data/events/';
const DEPTH = Number(process.env.DE_DEPTH || 2);
const MINUTES = Number(process.env.DE_MINUTES || 14);
const PORT = Number(process.env.PW_BASE_PORT || 5233);
const baseFor = (auth) => `http://127.0.0.1:${auth ? 5277 : PORT}/ngw-event-planner/hostv2/`;
const CFGS = (process.env.DE_CFGS || 'couples:mid:d1440:default:dark').split(',').filter(Boolean).map((s) => { const [plan, state, vp, look, theme, auth, calm] = s.split(':'); return { plan, state, vp: VP[vp], vpk: vp, look: look || 'default', theme: theme || 'dark', auth: auth && auth !== 'x' ? auth : '', calm: calm === 'calm' }; });

const eventFor = (plan, state) => {
  const f = EVENTS + 'event-' + plan + '.json';
  if (!existsSync(f)) return null;
  const ev = JSON.parse(readFileSync(f, 'utf8')); const tl = ev.timeline || []; const n = tl.length;
  const k = { new: 0, mid: Math.floor(n / 2), nearly: Math.max(0, n - 2), done: n }[state] ?? 0;
  return { ...ev, timeline: tl.map((t, i) => ({ ...t, done: i < k })) };
};
const SIGNED = { id: '99999999-8888-7777-6666-555555555555', email: 'dana.lane@example.com', aud: 'authenticated', role: 'authenticated' };
const covered = () => { const s = new Set(); if (process.env.DE_SKIP_COVERED !== '1') return s; for (const f of readdirSync(DATA).filter((x) => /^crawl-.*\.json$/.test(x))) { try { for (const o of JSON.parse(readFileSync(DATA + f, 'utf8')).obs) s.add(o.screen + '::' + o.name); } catch {} } return s; };

for (const cfg of CFGS) {
  const AUTH = cfg.auth; const base = baseFor(AUTH);
  const id = [cfg.plan, cfg.state, cfg.vpk, cfg.look, cfg.theme, AUTH || 'x', cfg.calm ? 'calm' : ''].filter((x) => x !== '').join('-');
  test('crawl ' + id, async ({ browser }) => {
    test.setTimeout((MINUTES + 6) * 60_000);
    const t0 = Date.now(); const over = () => Date.now() - t0 > MINUTES * 60_000;
    const shots = ROOT + 'shots/crawl-' + id + '/'; mkdirSync(shots, { recursive: true });
    const ev = cfg.plan === 'bare' ? null : eventFor(cfg.plan, cfg.state);
    const { ctx, page, rec } = await newCtx(browser, cfg.vp, { base });
    if (AUTH) {
      const P = 'https://rsvpsync.supabase.co'; const now = new Date().toISOString();
      await ctx.route(P + '/**', (route) => { const u = route.request().url(); const json = (b) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
        if (AUTH === 'in') {
          if (u.includes('/auth/v1/token')) return json({ access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: SIGNED });
          if (u.includes('/auth/v1/user')) return json(SIGNED);
          if (u.includes('/rest/v1/studio_members')) return json([{ studio_id: '11111111-2222-3333-4444-555555555555', role: 'owner' }]);
        }
        return json(u.includes('/auth/v1/') ? {} : []); });
      await ctx.route('https://rsvpsync-mock.invalid/**', (route) => { const u = new URL(route.request().url()); const json = (b, status = 200) => route.fulfill({ status, json: b });
        if (u.pathname.startsWith('/api/public/')) return json({ ok: true });
        if (AUTH === 'out') return json({ detail: 'Planner authentication required' }, 401);
        if (u.pathname.endsWith('/announcements')) return json({ ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } });
        if (u.pathname.endsWith('/invite-opens')) return json({ guests: [], days: [] });
        if (u.pathname.endsWith('/communication/sent')) return json({ emails: [] });
        return json([]); });
      if (AUTH === 'in') await page.addInitScript(([s]) => { try { localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Lane' })); localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify({ access_token: 'tok', refresh_token: 'r', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999, user: s })); } catch {} }, [SIGNED]);
    }
    await seed(page, ev, { theme: cfg.theme, calm: cfg.calm, clock: (ev && ev.__clock) || undefined });
    const url = './?elegant=1' + (cfg.look === 'neu' ? '&neu=1' : '') + '&theme=' + cfg.theme;
    const boot = async () => { await page.evaluate(() => { try { sessionStorage.removeItem('zz-seeded'); } catch {} }).catch(() => {}); await page.goto(url); await page.waitForTimeout(1300); await inject(page); };
    const out = { id, cfg: { ...cfg, vp: cfg.vp.name, auth: AUTH }, planType: ev && ev.type, timeline: ev && (ev.timeline || []).length, screens: {}, obs: [], disabled: [], traps: [], empties: [], rows: [], notClicked: [], bootErrors: [] };
    const seenCover = covered(); const SAMPLE = /Sample|Margaret Adeyemi|Wanda.s 50th|Priya.s 40th|Maya Restrepo|Marcus & Adaeze|Willie Hayes|My Crab Feast/; const sampleDone = new Set();

    const finder = async (desc) => { const cs = await controls(page, { pointer: desc.why === 'pointer' }); const m = cs.filter((c) => c.name === desc.name); return m[desc.occ] || null; };
    const reach = async (path) => {
      await boot();
      for (const step of path) {
        const c = await finder(step); if (!c) return false;
        const r = await press(page, c, cfg.vp); if (!r.ok) return false;
        await page.waitForTimeout(700);
      }
      return true;
    };

    const queue = [{ path: [], depth: 0 }]; const visited = new Set(); let clicks = 0; let shot = 0;
    while (queue.length && !over()) {
      const item = queue.shift();
      if (!(await reach(item.path))) { out.notClicked.push({ path: item.path.map((p) => p.name), why: 'path could not be replayed' }); continue; }
      const b0 = await snap(page); const key = keyOf(b0);
      if (visited.has(key)) continue; visited.add(key);
      const list = await controls(page);
      const scr = out.screens[key] = { depth: item.depth, path: item.path.map((p) => p.name), n: list.length, title: b0.title, heads: b0.heads, allHeads: b0.allHeads, pane: b0.pane, text: b0.text, layerKind: b0.layerKind, url: b0.url };
      // EMPTY END (4): a screen with almost no words and no action.
      const actionable = list.filter((c) => !c.disabled && c.name !== '(unnamed)').length;
      if (item.depth > 0 && (b0.text < 40 || actionable === 0)) { out.empties.push({ screen: key, text: b0.text, actionable, path: scr.path }); await page.screenshot({ path: shots + `empty-${++shot}.png` }).catch(() => {}); }
      // Checklist rows with no destination (6): .frow rows holding no button, link, input or select.
      const rows = await page.evaluate(() => { const z = window.__zz; const all = [...document.querySelectorAll('.frow')].filter(z.seen); const bare = all.filter((r) => !r.querySelector('button, a[href], input, select, [role="button"]')); return { total: all.length, bare: bare.length, samples: bare.slice(0, 6).map((r) => z.txt(r).slice(0, 80)) }; });
      if (rows.total) out.rows.push({ screen: key, ...rows });
      // UNEXPLAINED DISABLED (5)
      for (const c of list.filter((x) => x.disabled)) out.disabled.push({ screen: key, name: c.name, near: c.near, title: c.title, explained: !!explained(c) });
      // An exit exists? (3) Escape, then a Back/Done/Close control, then the scrim.
      if (item.depth > 0 && b0.layers > 0) {
        await page.keyboard.press('Escape'); await page.waitForTimeout(450);
        const e1 = await snap(page); let how = (e1.layers < b0.layers || keyOf(e1) !== key) ? 'escape' : '';
        if (!how) { const btn = page.getByRole('button', { name: /^(‹ )?(back|done|close|‹ sections|‹ your plan|cancel|not now|dismiss|got it|✕|×|x)$/i }).last(); if (await btn.count()) { await btn.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(450); const e2 = await snap(page); if (e2.layers < b0.layers || keyOf(e2) !== key) how = 'button'; } }
        if (!how) { await page.mouse.click(4, 4).catch(() => {}); await page.waitForTimeout(450); const e3 = await snap(page); if (e3.layers < b0.layers || keyOf(e3) !== key) how = 'outside-tap'; }
        scr.exit = how || 'NONE';
        if (!how) { await page.screenshot({ path: shots + `trap-${++shot}.png` }).catch(() => {}); out.traps.push({ screen: key, path: scr.path }); }
        if (!(await reach(item.path))) continue;
      }
      if (cfg.vpk === 'd1440' && cfg.look === 'default' && cfg.theme === 'dark' && item.depth <= 2) await page.screenshot({ path: shots + `screen-${String(Object.keys(out.screens).length).padStart(2, '0')}.png` }).catch(() => {});

      const occ = {}; const descs = list.map((c) => { occ[c.name] = (occ[c.name] ?? -1) + 1; return { ...c, occ: occ[c.name] }; });
      for (const d of descs) {
        if (over()) { out.notClicked.push({ screen: key, name: d.name, why: 'time budget' }); continue; }
        const ck = key + '::' + d.name;
        if (d.disabled) continue;
        if (SKIP.test(d.name + ' ' + d.href)) { out.notClicked.push({ screen: key, name: d.name, why: 'REFUSED (purchase/send/delete/sign-out class)' }); continue; }
        if (d.href && EXTERNAL.test(d.href)) { out.notClicked.push({ screen: key, name: d.name, href: d.href.slice(0, 80), why: 'external link, not followed' }); continue; }
        if (SAMPLE.test(d.name)) { if (sampleDone.has(key)) { out.notClicked.push({ screen: key, name: d.name, why: 'another built-in sample plan (switches plan); one per screen is clicked' }); continue; } sampleDone.add(key); }
        if (seenCover.has(ck)) { out.notClicked.push({ screen: key, name: d.name, why: 'covered by an earlier run' }); continue; }
        const cur = await finder(d); if (!cur) { out.notClicked.push({ screen: key, name: d.name, why: 'gone after earlier click' }); continue; }
        const m = mark(rec); const before = await snap(page);
        // KIT FIX (round 2): the control's OWN state counts as a change (a chip that flips aria-pressed is not dead), and a text field is a field, not a button.
        const ownOf = () => page.evaluate((i) => { const e = document.querySelector(`[data-zz="${i}"]`); return e ? [...e.attributes].filter((a) => a.name !== 'data-zz').map((a) => a.name + '=' + a.value).join(';') + '|' + (e.value ?? '') + '|' + (document.activeElement === e) : 'gone'; }, d.i).catch(() => 'gone');
        const own0 = await ownOf();
        const isField = d.tag === 'textarea' || d.tag === 'select' || (d.tag === 'input' && !/^(button|submit|checkbox|radio|reset|image|file|color|range)$/.test(d.type || 'text'));
        const res = await press(page, cur, cfg.vp); clicks++;
        await page.waitForTimeout(350);
        let after = await snap(page); let net = since(rec, m); let changed = diff(before, after);
        { const own1 = await ownOf(); if (own1 !== own0 && own1 !== 'gone') changed = [...changed, 'own']; if (isField && (await page.evaluate((i) => document.activeElement === document.querySelector(`[data-zz="${i}"]`), d.i).catch(() => false))) changed = [...changed, 'field-focus']; }
        let dead = res.ok && !changed.length && !net.reqs.length && !net.popups.length && !net.downloads.length && !net.dialogs.length;
        let kb = null;
        if (dead) { // one more second, then the keyboard, before calling it dead
          await page.waitForTimeout(900); after = await snap(page); net = since(rec, m); changed = diff(before, after);
          { const own1 = await ownOf(); if (own1 !== own0 && own1 !== 'gone') changed = [...changed, 'own']; }
          dead = !changed.length && !net.reqs.length && !net.popups.length && !net.downloads.length && !net.dialogs.length;
          if (dead) { const loc = page.locator(`[data-zz="${d.i}"]`).first(); const m2 = mark(rec); await loc.focus({ timeout: 1500 }).catch(() => {}); await page.keyboard.press('Enter').catch(() => {}); await page.waitForTimeout(600); const a2 = await snap(page); const n2 = since(rec, m2); kb = diff(before, a2).filter((x) => x !== 'focus').length > 0 || n2.reqs.length > 0; if (kb) { dead = false; changed = diff(before, a2); } }
        }
        const opened = res.ok && (after.layers > before.layers || keyOf(after) !== keyOf(before) || after.url !== before.url);
        const o = { screen: key, name: d.name, tag: d.tag, role: d.role, why: d.why, w: d.w, h: d.h, res: res.ok ? 'ok' : res.why, msg: res.msg, who: res.who, changed, current: d.current, dead: res.ok && dead && !d.current, kbOnly: kb === true, errors: net.errors, reqs: net.reqs.slice(0, 3), popups: net.popups, opened, to: opened ? keyOf(after) : '', toTitle: opened ? (after.title || after.heads[0] || after.pane) : '', sw: after.sw > after.vw + 1 };
        if (opened && wrongLanding(d.name, after)) o.wrong = true;
        if (res.ok && (changed.includes('focus') || changed.includes('scroll'))) o.land = await page.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const r = a.getBoundingClientRect(); const t = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)); return { inView: r.top >= 0 && r.bottom <= innerHeight, covered: !!t && t !== a && !a.contains(t) && !t.contains(a), top: Math.round(r.top) }; }).catch(() => null);
        out.obs.push(o);
        if (o.dead || o.errors.length || !res.ok && res.why === 'obscured' || o.wrong || o.land && (o.land.covered || !o.land.inView) || o.sw) { await page.screenshot({ path: shots + `f${String(out.obs.length).padStart(3, '0')}-${(d.name || 'x').replace(/[^a-z0-9]+/gi, '-').slice(0, 30)}.png` }).catch(() => {}); o.shot = `shots/${id}/f${String(out.obs.length).padStart(3, '0')}-${(d.name || 'x').replace(/[^a-z0-9]+/gi, '-').slice(0, 30)}.png`; }
        if (opened && item.depth < DEPTH && !visited.has(keyOf(after)) && !queue.some((q) => q.key === keyOf(after))) queue.push({ path: [...item.path, { name: d.name, occ: d.occ, why: d.why }], depth: item.depth + 1, key: keyOf(after) });
        // back to this screen
        const now = dead ? after : await snap(page);
        if (keyOf(now) !== key || now.layers !== b0.layers || now.url !== b0.url) { const ok = await closeLayers(page, b0); if (!ok && !(await reach(item.path))) { out.notClicked.push({ screen: key, name: '(rest of screen)', why: 'could not return after ' + d.name }); break; } }
      }
      writeFileSync(DATA + 'crawl-' + id + '.json', JSON.stringify({ ...out, clicks, minutes: +((Date.now() - t0) / 60000).toFixed(1), queueLeft: queue.length }, null, 1));
    }
    out.bootErrors = rec.errors.slice(0, 20);
    writeFileSync(DATA + 'crawl-' + id + '.json', JSON.stringify({ ...out, clicks, minutes: +((Date.now() - t0) / 60000).toFixed(1), queueLeft: queue.length, overBudget: over() }, null, 1));
    console.log('CRAWL', id, 'screens', Object.keys(out.screens).length, 'clicks', clicks, 'dead', out.obs.filter((o) => o.dead).length, 'errors', out.obs.filter((o) => o.errors.length).length, 'queueLeft', queue.length);
    await ctx.close();
  });
}
