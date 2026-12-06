// Owner 12/6 "Inside section to next not working" (#502), follow-up to advance-sweep.cjs: section-specific finishes a host
// does in place. Venue: "A private home". Guests: answer its question (our pick, else first choice). Make it yours: fill each
// field + Save until done. Checklist: Draft my checklist, then "Check it off" until none left. Per section: row state,
// "✓ X is done." line, toasts, where the app lands. Same fixture and rules as advance-sweep.cjs (read-only, non-GET aborted).
// Usage: node livecheck/advance-finish.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-advance-finish';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven', dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = { id: 'e2e-test-advance', name: 'E2E_TEST_ Advance', type: 'Thanksgiving Hosting', date: d(12), startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', totalBudget: 60000, rsvpDeadline: d(0), rsvpCode: 'e2e-test-advance-code', budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(), foodChoices: ALL_SET,
  guests: Array.from({ length: 7 }, (_, i) => ({ id: 'g' + i, name: 'Guest Test ' + (i + 1), email: 'guest' + (i + 1) + '@example.com', invitedAt: '2026-11-25T12:00:00Z', ...(i < 2 ? { rsvp: 'Yes' } : i < 3 ? { rsvp: 'No' } : {}) })) };
const out = { errs: [], sends: 0, writes: {}, rows: {} };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const wide = (w) => w >= 1024;

async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => out.errs.push(`${w} pageerror: ` + String(e.stack || e.message).slice(0, 400)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; out.writes[k] = (out.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) out.sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    window.__toasts = []; const tick = () => { try { const n = document.querySelector('.toast[role="status"], [role="status"].toast, .toast'); const t = n ? n.innerText.replace(/\s+/g, ' ').trim() : ''; if (t && !window.__toasts.includes(t)) window.__toasts.push(t); } catch {} };
    setInterval(tick, 120);
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
async function sectionList(p, w) {
  if (!wide(w)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(500);
    return p.evaluate(() => [...document.querySelectorAll('[data-your-plan] [data-yp-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-yp-section'), label: e.innerText.split('\n')[0].trim(), state: (e.querySelector('[data-yp-state]') || { getAttribute: () => null }).getAttribute('data-yp-state') }))); }
  return p.evaluate(() => [...document.querySelectorAll('[data-shell-side] [data-side-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-side-section'), label: e.innerText.split('\n')[0].trim(), state: (e.querySelector('[data-yp-state]') || { getAttribute: () => null }).getAttribute('data-yp-state') })));
}
async function openSection(p, w, k) {
  if (wide(w)) await p.locator(`[data-side-section="${k}"]`).first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator(`[data-your-plan] [data-yp-section="${k}"]`).first().click({ timeout: 8000 }); }
  await p.waitForTimeout(1100);
}
const onPart = (p) => p.evaluate(() => { const k = document.querySelector('[data-parts-kit]:not([data-under])'); const dlg = [...document.querySelectorAll('[role="dialog"]')].filter((x) => x.offsetParent).pop();
  return { kit: k ? k.getAttribute('data-parts-kit') : null, dialog: dlg ? (dlg.getAttribute('aria-label') || dlg.innerText.split('\n')[0]).slice(0, 40) : null }; });
const doneLine = async (p) => flat(await p.locator('[data-parts-kit]:not([data-under]) [data-done]').first().innerText({ timeout: 500 }).catch(() => null)) || null;
// Row state without leaving the section on a wide screen; on a phone it needs Your plan, so read it last.
const rowStateWide = (p, k) => p.locator(`[data-side-section="${k}"] [data-yp-state]`).first().getAttribute('data-yp-state').catch(() => null);


let SURF = null; const surf = (p) => SURF;
const pickSurf = async (p) => { const k = p.locator("[data-parts-kit]:not([data-under])"); SURF = (await k.count()) ? k.first() : p.locator("[data-guests-kit]").first(); };
async function step(p, w, key, fn, r) { const before = await onPart(p); await p.evaluate(() => { window.__toasts = []; }); let label = null;
  try { await pickSurf(p); label = await fn(); } catch (e) { r.err = String(e.message).split("\n")[0].slice(0, 120); return { stop: true }; }
  if (label === null) return { stop: true };
  await p.waitForTimeout(1500); const after = await onPart(p); const line = await doneLine(p); const toasts = await p.evaluate(() => window.__toasts.slice());
  const st = wide(w) ? await rowStateWide(p, key) : null; r.steps.push({ label, before: before.kit || before.dialog, after: after.kit || after.dialog, rowState: st, line, toasts });
  if ((before.kit && after.kit && before.kit !== after.kit) || (line && /is done/.test(line))) { r.moved = after.kit; r.line = line; return { stop: true }; }
  return { stop: st === "done" }; }
const FIN = {
  venue: async (p) => { const b = surf(p).locator("button, [role=radio], [role=option], .optrow", { hasText: /A private home/ }).first(); if (!(await b.count())) return null; await b.click({ timeout: 5000 }); return "A private home"; },
  guests: async (p) => { const s = surf(p); const pick = s.locator("button, [role=radio], [role=option], .optrow", { hasText: /our pick/i }).first(); const any = s.locator(".optlist [role=radio], .optlist button, .optrow, [role=radio]").first();
    const b = (await pick.count()) ? pick : any; if (!(await b.count())) return null; const t = (await b.innerText()).replace(/\s+/g, " ").slice(0, 50); await b.click({ timeout: 5000 }); return t; },
  meaning: async (p) => { const s = surf(p); const f = s.locator("textarea:visible, input[type=text]:visible").first(); let t = "";
    if (await f.count()) { await f.fill("E2E test answer"); t = "fill + "; } const a = s.locator("[data-part-action]").first();
    if (!(await a.count())) { const h = s.getByRole("button", { name: /An event hashtag/ }).first(); if (!(await h.count())) return null; await h.click({ timeout: 5000 }); await p.waitForTimeout(800);
      const hf = p.locator("input[type=text]:visible, textarea:visible").first(); if (!(await hf.count())) return "opened hashtag (no field)"; await hf.fill("E2ETestTable");
      const sv = p.getByRole("button", { name: /^(Save|Done|Use it|Keep it)/ }).filter({ visible: true }).first(); if (await sv.count()) { const l = (await sv.innerText()).trim(); await sv.click({ timeout: 5000 }); return "hashtag + " + l; } return "hashtag filled (no save)"; } const l = (await a.innerText()).trim(); await a.click({ timeout: 5000 }); return t + l; },
  tasks: async (p) => { let a = surf(p).locator("[data-part-action]").first();
    // iPad: after the draft, each step opens in a side sheet with its own "Check it off" (the host ticks it there).
    if (!(await a.count()) || !(await a.isVisible().catch(() => false)) || !/check it off|draft/i.test(await a.innerText().catch(() => ""))) { const sb = p.getByRole("button", { name: /^Check it off$/ }).filter({ visible: true }).first(); if (await sb.count()) { await sb.click({ timeout: 5000 }); return "Check it off (in sheet)"; } }
    if (!(await a.count()) || !(await a.isVisible())) return null; const l = (await a.innerText()).replace(/\s+/g, " ").trim().slice(0, 50); await a.click({ timeout: 5000 }); return l; },
};
(async () => { const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[1194, 834], [390, 844]]) { const w = vp[0]; const at = "@" + w; const rows = []; out.rows[at] = rows;
    for (const key of (process.env.ONLY ? process.env.ONLY.split(",") : Object.keys(FIN))) { const { ctx, p } = await boot(b, vp); const r = { key, steps: [], err: null };
      try { await openSection(p, w, key); r.openedOn = await onPart(p); const cap = key === "tasks" ? 80 : 6;
        for (let i = 0; i < cap; i++) { const s = await step(p, w, key, () => FIN[key](p), r); if (s.stop) break; } } catch (e) { r.err = String(e.message).split("\n")[0].slice(0, 120); }
      await p.screenshot({ path: OUT + "/" + w + "-" + key + ".png" });
      if (!wide(w)) { await p.keyboard.press("Escape").catch(() => {}); const l2 = await sectionList(p, w).catch(() => []); const me = l2.find((x) => x.key === key); r.endState = me ? me.state : null; } else r.endState = await rowStateWide(p, key);
      r.flag = r.endState === "done" && !r.moved && !r.line ? "DONE-NO-MOVE" : (r.endState !== "done" ? "NOT-DONE" : null);
      const last = r.steps.slice(-3); rows.push(r);
      console.log((r.flag || "ok").padEnd(13) + at + " " + JSON.stringify({ key, end: r.endState, moved: r.moved || null, line: r.line || null, nSteps: r.steps.length, last: last.map((x) => [x.label, x.after, x.rowState, (x.toasts || []).join("|").slice(0, 80)]), err: r.err }).slice(0, 600));
      await ctx.close(); } }
  await b.close(); fs.writeFileSync(OUT + "/record.json", JSON.stringify(out, null, 1)); console.log("errs", out.errs.length, JSON.stringify(out.errs.slice(0, 3)), "sends", out.sends); })();
