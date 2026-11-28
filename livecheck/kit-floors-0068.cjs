// Accessibility floors across the hostv2 ?guests=kit pages and sheets (W/H env, default 390x844 touch): unnamed controls, text contrast under WCAG AA (solid backgrounds only), tap targets under 44px
// (inline links in running text excepted), text under 12px, sideways scroll. Signed out; seeded E2E_TEST_ plan; writes aborted.
//   node livecheck/kit-floors-0068.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const SHELL = process.env.SHELL_APP === 'hostv4' ? 'hostv4' : 'hostv2'; // hostv4 loads the same Guests kit
const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + SHELL + '/?noanalytics=1';
const OUT = path.resolve(process.argv[2] || 'livecheck/_run-floors'); fs.mkdirSync(OUT, { recursive: true });
const T = '2026-11-20T15:00:00.000Z'; const G = (id, name, x = {}) => ({ id, name, rsvp: 'pending', invitedAt: T, ...x });
const ev = { id: 'E2E_TEST_fl', name: 'E2E_TEST_ Dinner', type: 'Dinner Party', date: '2026-12-19', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venue: 'Our place', venueAddress: '123 Example St, Springfield, VA 22150', guestMode: 'list', guestCount: 9, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-09', invitesSentAt: T, vendors: [], budget: [], timeline: [],
  guests: [G('g1', 'Ada Pine', { group: 'Family', plusOne: 'Sam Pine', email: 'ada.pine@example.com', phone: '(202) 555-0101', rsvp: 'Yes' }), G('g2', 'Bo Reed', { group: 'Family', kids: 2, email: 'bo.reed@example.com' }), G('g3', 'Cy Lark', { group: 'Work', allergens: ['Peanut'], phone: '(202) 555-0102' }), G('g4', 'Di Moss'), G('g5', 'Eli Moss'), G('g6', 'Fay Hart'), G('g7', 'Gus Bay'), G('g8', 'Hal Fir'), G('g9', 'Ivy Oak')] };
const floors = (p) => p.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight * 3; };
  const root = [...document.querySelectorAll('.gk-sheet, [role=dialog]')].filter(vis).pop() || document.querySelector('.gk') || document.body;
  const ctrls = [...root.querySelectorAll('button, a[href], [role=button], input, select, textarea, [role=switch]')].filter(vis);
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || e.title || (e.labels && e.labels[0] && e.labels[0].innerText) || '').trim();
  const unnamed = ctrls.filter((e) => !name(e) && e.type !== 'hidden').map((e) => e.outerHTML.slice(0, 90));
  const inline = (e) => e.tagName === 'A' || e.classList.contains('link') ? ['P', 'SPAN', 'SMALL', 'LI'].includes(e.parentElement.tagName) && e.parentElement.innerText.trim().length > e.innerText.trim().length + 3 : false;
  const small = ctrls.filter((e) => !inline(e) && e.type !== 'file').filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map((e) => { const r = e.getBoundingClientRect(); return name(e).slice(0, 30) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); });
  const tiny = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.childElementCount === 0 && e.innerText && e.innerText.trim() && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.innerText.trim().slice(0, 25) + ' ' + getComputedStyle(e).fontSize);
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cx.canvas.width = cx.canvas.height = 1;
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (e) => { const layers = []; for (let n = e; n; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.backgroundImage !== 'none') return null; const c = rgb(cs.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] >= 0.99) break; } let acc = layers.length && layers[layers.length - 1][3] >= 0.99 ? layers.pop() : rgb(getComputedStyle(document.body).backgroundColor); while (layers.length) acc = over(layers.pop(), acc); return acc; };
  const lowContrast = [...root.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => { const cs = getComputedStyle(e); const fg = rgb(cs.color); const bg = bgOf(e); if (!bg || parseFloat(cs.opacity) < 1 || e.closest('[aria-hidden=true],[inert]')) return null; const f2 = fg[3] < 1 ? over(fg, bg) : fg; fg.splice(0, 4, ...f2); const L1 = lum(fg), L2 = lum(bg); const r = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700); return r < (big ? 3 : 4.5) ? e.innerText.trim().slice(0, 25) + ' ' + r.toFixed(2) : null; }).filter(Boolean);
  return { controls: ctrls.length, unnamed, small, tiny, lowContrast, sideways: document.documentElement.scrollWidth - innerWidth };
});
(async () => { const b = await chromium.launch(); const res = [];
  const steps = {
    list: async (p) => { const g = p.locator('.gk button[data-group]', { hasText: /No reply/ }); if (await g.count()) await g.first().click(); },
    guest: async (p) => { await p.locator('[data-guest="g2"]').first().click(); },
    more: async (p) => { await p.locator('.gk button').filter({ hasText: /^⋯$/ }).first().click(); },
    add: async (p) => { await p.locator('.gk button').filter({ hasText: /^＋$/ }).first().click(); },
    import: async (p) => { await p.locator('.gk button').filter({ hasText: /^⋯$/ }).first().click(); await p.waitForTimeout(400); await p.locator('button').filter({ hasText: /^Import a list$/ }).first().click(); },
    nudge: async (p) => { await p.locator('button').filter({ hasText: /^Nudge the \d+/ }).first().click(); },
    invite: async (p) => { await p.locator('.gk').getByText(/Your invite/).first().click(); },
    design: async (p) => { await p.locator('.gk').getByText(/Your invite/).first().click(); await p.waitForTimeout(800); await p.locator('.gk').getByText(/^Design this page/).first().click(); },
    updates: async (p) => { await p.locator('.gk button').filter({ hasText: /^Updates and questions/ }).first().click(); },
  };
  for (const scheme of ['dark', 'light']) for (const [k, go] of Object.entries(steps).filter(([k]) => !process.env.ONLY || process.env.ONLY.split(',').includes(k))) {
    const W = +(process.env.W || 390), H = +(process.env.H || 844); const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 700, timezoneId: 'America/New_York' }); await c.route('**/*', (rt) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(rt.request().method()) ? rt.abort() : rt.continue());
    const p = await c.newPage(); p.setDefaultTimeout(7000); const out = { scheme, page: k };
    try { await p.goto(U); await p.evaluate((e) => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', e._scheme); }, { ...ev, _scheme: scheme });
      await p.goto(U + (SHELL === 'hostv2' ? '&elegant=1&guests=kit&theme=' + scheme : ''), { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(1500);
      if (SHELL === 'hostv4') { const tab = p.getByRole('tab', { name: 'Your plan' }); if ((await tab.count()) && (await tab.first().isVisible())) await tab.first().click(); else { const show = p.getByRole('button', { name: 'Show places' }); if (await show.isVisible().catch(() => false)) { await show.click(); await p.waitForTimeout(400); } await p.locator('aside[aria-label="Places"] button', { hasText: 'Your plan' }).first().click(); } await p.waitForTimeout(300); await p.locator('[data-plan-row="guests"]').first().click(); }
      else if (await p.locator('.srail-row').count()) await p.locator('.srail-row', { hasText: /Guests & invite/ }).first().click(); else { await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(400); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); } await p.waitForTimeout(1300);
      if (k === 'guest') await steps.list(p), await p.waitForTimeout(400); await go(p); await p.waitForTimeout(1000);
      if (process.env.SEED_LOWC) await p.evaluate(() => { const r = [...document.querySelectorAll('.gk-sheet, [role=dialog]')].pop() || document.querySelector('.gk'); const q = document.createElement('p'); q.textContent = 'SEEDED low contrast'; q.style.cssText = 'color:#777;background:#888;font-size:14px'; r.prepend(q); const q2 = document.createElement('p'); q2.textContent = 'SEEDED oklch faint'; q2.style.cssText = 'color:oklch(0.5 0 0 / 0.3);font-size:14px'; r.prepend(q2); });
      Object.assign(out, await floors(p)); await p.screenshot({ path: path.join(OUT, scheme + '-' + k + '.jpg'), type: 'jpeg', quality: 55 });
    } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 120); }
    res.push(out); console.log(scheme, k.padEnd(7), out.error || `controls ${out.controls} unnamed ${out.unnamed.length} small ${out.small.length} tiny ${out.tiny.length} side ${out.sideways} lowC ${out.lowContrast.length}`, out.small && out.small.length ? JSON.stringify(out.small.slice(0, 6)) : '', out.unnamed && out.unnamed.length ? JSON.stringify(out.unnamed.slice(0, 3)) : '', out.tiny && out.tiny.length ? JSON.stringify(out.tiny.slice(0, 4)) : '', out.lowContrast && out.lowContrast.length ? JSON.stringify(out.lowContrast.slice(0, 6)) : ''); await c.close(); }
  await b.close(); fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(res, null, 1)); })();
