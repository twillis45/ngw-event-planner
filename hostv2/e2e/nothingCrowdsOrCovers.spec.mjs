// ─── NOTHING CROWDS A PLATE'S EDGE, NOTHING IS PRINTED OVER (12/25/2026, top/width census items 3, 5, 6, 7) ───
// Three rules, measured on every door of Your plan, The Day and After, at a phone, an upright iPad, a landscape iPad and a desktop:
//   1. INSET: no line of text stands nearer than --neu-sp-gap to the side of the raised plate it is in.
//   2. COVER: nothing the app lays over a page (the screen's name, the ⋯ menu, the progress line, the page's pill, the phone's Settings and
//      Search keys, a plate's Add a date) sits on text or on a round control (the day's dial).
//   3. WHOLE: what the calendar's marks mean is inside its plate, not cut at its foot.
//   4. ABOVE (owner 12/25/2026 option A; Messages and Calendar 12/27/2026): without the sidebar a page's name and keys stand above the plate.
//      What is drawn wholly above its plate is not inside it, but still ends within its sides; a title there starts on the plate's left edge,
//      and these two must be there.
// Its own viewports, dark (SELF-PINNED, playwright.config.mjs).
import { test, expect, settled, goToStage } from './fixtures.mjs';

const SIZES = [[390, 844], [820, 1180], [1194, 834], [1440, 900]];

const TITLES = { '[data-yp-section="messages"]': '.gk[data-guests-kit] .view h1.lt', '[data-yp-section="calendar"]': '#sheet-title' };

const measure = (page, title) => page.evaluate((title) => {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--neu-sp-gap)';
  (document.querySelector('.stagewrap') || document.body).appendChild(probe);
  const MIN = probe.getBoundingClientRect().width; probe.remove();
  const bad = [];
  const seen = (e) => { for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05 || c.clipPath.startsWith('inset(50%') || (c.overflow !== 'visible' && a.getBoundingClientRect().width <= 2)) return false; } return e.getClientRects().length > 0; };
  const inView = (b) => b.width > 1 && b.height > 1 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth;
  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement; if (!n.textContent.trim() || !e || !seen(e)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (inView(b)) texts.push({ e, b, t: n.textContent.trim().slice(0, 30) });
  }
  const onTop = (e, x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h) || h.contains(e)); };
  const raised = (e) => { const s = getComputedStyle(e).boxShadow; return s !== 'none' && s.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l)); };
  // 4. ABOVE: the title is a child of the scroller that is the plate but is drawn over it, so the plate is found by walking up from it
  if (title && !document.querySelector('.stagewrap[data-rail="1"]')) {
    const h = [...document.querySelectorAll(title)].find(seen);
    let p = h && h.parentElement; while (p && !(p.getBoundingClientRect().width >= 240 && p.getBoundingClientRect().height >= 100 && raised(p))) p = p.parentElement;
    if (!p) bad.push(`ABOVE no title or no plate (${title})`);
    else {
      const t = h.getBoundingClientRect(); const b = p.getBoundingClientRect();
      if (t.bottom > b.top + 1) bad.push(`ABOVE the title ends ${Math.round(t.bottom - b.top)}px inside its plate`);
      if (Math.abs(t.left - b.left) > 1) bad.push(`ABOVE the title starts ${Math.round(t.left - b.left)}px from its plate's left edge`);
    }
  }
  // 1. INSET
  const plates = [...document.querySelectorAll('.gk-card, body *')].filter((e) => {
    const b = e.getBoundingClientRect();
    return b.width >= 240 && b.height >= 100 && inView(b) && !e.matches('button,a,input,textarea,select,[role=button],nav,[data-shell-tabs]') && seen(e) && raised(e);
  });
  for (const x of texts) {
    let p = x.e; while (p && !plates.includes(p)) p = p.parentElement;
    if (!p) continue;
    // a text in its own scroller, key or well inside the plate is measured by the plate's edge all the same
    const b = p.getBoundingClientRect();
    // a child of the scroller that is the plate, drawn over it: not inside it, and a title there lines up with it
    if (x.b.bottom <= b.top + 1) {
      if (x.e.closest('h1, #sheet-title') && Math.abs(x.b.left - b.left) > 1) bad.push(`ABOVE "${x.t}" starts ${Math.round(x.b.left - b.left)}px from its plate's left edge`);
      const out = Math.max(b.left - x.b.left, x.b.right - b.right);
      if (out > 1 && onTop(x.e, x.b.left + x.b.width / 2, x.b.top + x.b.height / 2)) bad.push(`ABOVE "${x.t}" runs ${Math.round(out)}px past the side of its plate`);
      continue;
    }
    const d = Math.min(x.b.left - b.left, b.right - x.b.right);
    if (d < MIN - 0.5 && d > -x.b.width / 2 && onTop(x.e, x.b.left + x.b.width / 2, x.b.top + x.b.height / 2))
      bad.push(`INSET "${x.t}" is ${Math.round(d)}px from the side of its plate (${String(p.className).slice(0, 40)}), token ${MIN}px`);
  }
  // 2. COVER
  const CHROME = '.neu-screen-name, .view > .ltrow :is(.ic, button), .gk-app > .action, [data-phone-search], [data-settings-key], .neu-cal-add, .stagewrap[data-rail="1"] .neu-dt-kick';
  const round = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width >= 150 && Math.abs(b.width - b.height) < 2 && /%$|999/.test(getComputedStyle(e).borderTopLeftRadius) && seen(e); });
  // laid over the page means drawn on top (a key under a part page is not), and the phone's docked bottom key is not one: its page scrolls clear of it
  const chrome = [...document.querySelectorAll(CHROME)].filter((e) => {
    const b = e.getBoundingClientRect();
    if (!seen(e) || !inView(b) || (e.matches('.action') && b.top > innerHeight / 2)) return false;
    if (getComputedStyle(e).pointerEvents === 'none') return true;
    const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return !!h && (h === e || e.contains(h));
  });
  // a key is what is drawn of it: its raised face, or (a bare ⋯) its glyph
  const drawn = (c) => {
    const face = [c, ...c.querySelectorAll('*')].find((e) => getComputedStyle(e).boxShadow !== 'none');
    if (face) return [face.getBoundingClientRect()];
    const ink = [...c.querySelectorAll('svg')].map((g) => g.getBoundingClientRect());
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); ink.push(...r.getClientRects()); }
    return ink.length ? ink : [c.getBoundingClientRect()];
  };
  for (const c of chrome) {
    const name = c.matches('.neu-screen-name') ? 'screen name' : (c.getAttribute('aria-label') || c.textContent.trim().slice(0, 24) || c.className);
    const boxes = drawn(c);
    for (const a of boxes) {
      const hits = (b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const mid = (b) => [(Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2];
      const under = (e, b) => { const had = c.style.visibility; c.style.visibility = 'hidden'; const ok = onTop(e, ...mid(b)); c.style.visibility = had; return ok; };
      for (const x of texts) if (!c.contains(x.e) && hits(x.b) && under(x.e, x.b)) bad.push(`COVER ${name} is on "${x.t}" (${Math.round(Math.min(a.right, x.b.right) - Math.max(a.left, x.b.left))}x${Math.round(Math.min(a.bottom, x.b.bottom) - Math.max(a.top, x.b.top))}px)`);
      // the page's pill also covers no well or plate
      if (c.matches('.gk-app > .action')) for (const s of document.querySelectorAll('.view .grp, .view .row')) if (seen(s) && getComputedStyle(s).boxShadow !== 'none' && hits(s.getBoundingClientRect())) bad.push(`COVER ${name} is on a plate (${String(s.className).slice(0, 30)})`);
      for (const r of round) if (!c.contains(r) && !r.contains(c) && hits(r.getBoundingClientRect())) bad.push(`COVER ${name} is on a round control (${String(r.className).slice(0, 30)})`);
    }
  }
  // 3. WHOLE
  for (const k of document.querySelectorAll('.neu-cal-plate .neu-cal-key')) {
    if (!seen(k)) continue;
    const a = k.getBoundingClientRect(); const p = k.closest('.neu-cal-plate').getBoundingClientRect();
    if (a.bottom > Math.min(p.bottom, innerHeight) + 1) bad.push(`WHOLE the calendar's key is cut: it ends ${Math.round(a.bottom - p.bottom)}px below its plate`);
  }
  return [...new Set(bad)];
}, title);

test.describe.configure({ mode: 'parallel' });
for (const [w, h] of SIZES)
  test(`no text crowds a plate's edge and nothing is printed over — ${w}x${h}`, async ({ page }) => {
    test.setTimeout(420_000);
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      localStorage.setItem('ngw-theme', 'dark');
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.clock.setFixedTime(new Date('2026-11-24T10:00:00'));
    const boot = async () => {
      await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page);
      const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
      await page.waitForTimeout(600);
    };
    const toPlan = async () => {
      const tabs = page.locator('[data-shell-tabs]');
      // owner 12/26/2026: upright there is no dock; Your plan is chosen from the side view the menu button slides in
      const menu = page.locator('[data-shell-menu]');
      if (await menu.count()) { await menu.click(); await page.locator('[data-shell-place="plan"]').first().click(); }
      else if (await tabs.count()) await tabs.getByRole('button', { name: 'Your plan', exact: true }).click();
      else await page.locator('[data-shell-place="plan"]').first().click();
      await page.waitForTimeout(600);
    };
    const bad = [];
    const look = async (screen) => {
      await page.waitForTimeout(1200);
      if (process.env.OV_SHOTS) await page.screenshot({ path: `${process.env.OV_SHOTS}/${screen.replace(/[^a-z]+/gi, '-')}-${w}.png` });
      for (const b of await measure(page, TITLES[screen])) bad.push(`${screen}: ${b}`);
    };
    await boot(); await toPlan(); await look('Your plan');
    const doors = await page.evaluate(() => [...document.querySelectorAll('[data-yp-section], [data-yp-part]')].filter((e) => !e.closest('.srail') && e.getClientRects().length)
      .map((e) => (e.hasAttribute('data-yp-part') ? `[data-yp-part="${e.getAttribute('data-yp-part')}"]` : `[data-yp-section="${e.getAttribute('data-yp-section')}"]`)));
    expect(doors.length, 'Your plan has its doors').toBeGreaterThan(8);
    for (const door of doors) {
      await boot(); await toPlan();
      await page.locator(`${door}:not(.srail *)`).filter({ visible: true }).first().click();
      await page.waitForTimeout(700);
      const key = page.locator('[data-dp-plate]:not([inert] *) [data-dp-key]:not([inert] *)').filter({ visible: true });
      if (await key.count()) await key.first().click({ timeout: 1500 }).catch(() => {});
      await look(door);
    }
    for (const stage of ['The Day', 'After']) { await boot(); await goToStage(page, stage); await look(stage); }
    expect(bad, 'plate inset, nothing covered, the key whole').toEqual([]);
  });

