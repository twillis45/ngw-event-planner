// ─── THE PHONE'S TAB BAR: THE SELECTED TAB IS ONE PRESSED PILL (owner 12/24/2026) ───────────────────────────────────────────
// "do the fixes and have opus and fable look at the nav bar for mobile": both reviews (lanes/NAVBAR-opus.md, NAVBAR-fable.md) found the
// selected tab drawn three ways at once (a full-height square slot, a blue left bar, a second well round the icon). The rules, each
// MEASURED here (390x844 and 320x640, dark and light), none "looked fine":
//   N1 the selected tab is ONE pressed pill on its ::before (the 56px tap target stays), dockPillInset inside the tray, inward shadow only
//      (--neu-sel-big = the glow + the press), holding icon and label; the tab itself paints no shadow (no slot, no bar), the glyph no well.
//   N2 the selected glyph reads >= 3:1 against the pill (it was 1.8:1 in light); labels are the note type (12px) and four fit, no ellipsis.
//   N3 a page-colour fade (data-shell-fade) ends at the tray's top edge and is one gap tall; the last row of a scrolled board stops above it.
//   N4 the idle glyph and label are at least as readable as the floor, in dark and light.
// Capture: set NAV_OUT=<dir> and the spec also saves full-screen and bar-crop PNGs, and NB lines carry the numbers (before/after tables).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const OUT = process.env.NAV_OUT ? process.env.NAV_OUT + '/' : '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['Jordan Hale', 'Dana Ortiz', 'Priya Nair', 'Ana Ruiz', 'Marcus Bell', 'Noah Lund', 'Zoe Tan', 'Leo Cruz', 'Mia Fox', 'Eli Park', 'Ivy Reed', 'Omar Haddad'];
const RS = ['Yes', 'Yes', 'Yes', 'Maybe', 'Maybe', 'Pending', 'Pending', 'No', 'Pending', 'Pending', 'Yes', 'Pending'];
const EV = { id: 'e2e-navbar', name: 'Winter cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(14), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  vendors: [], totalBudget: 600, budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }], foodChoices: {},
  timeline: [{ id: 't-tables', task: 'Set up the tables', owner: 'Dana Ortiz' }, { id: 't-ice', task: 'Drinks and ice', owner: 'Marcus Bell' }],
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: RS[i], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') })) };

const boot = async (page, w, h, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await page.goto('?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const goTab = async (page, name) => { await page.locator('[data-shell-tabs]').getByRole('button', { name, exact: true }).click(); await page.waitForTimeout(500); };

// sRGB -> WCAG contrast
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
// the page's pixel at a point, read from a screenshot (PNG decode in the page: a canvas over the data URL)
const pixelAt = async (page, buf, x, y, dpr) => page.evaluate(async ([b64, px, py]) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(Math.round(px), Math.round(py), 1, 1).data; return [d[0], d[1], d[2]];
}, [buf.toString('base64'), x * dpr, y * dpr]);

// the spread of the tray's FACE (glyphs and words hidden, the pill and the rounded ends left out): the darkest and lightest pixel, as a WCAG ratio.
// Whatever shows through the glass is the only thing that can make it more than 1:1, so this is the contrast of the text under the bar against the bar.
const faceSpread = async (page, buf, box, dpr) => page.evaluate(async ([b64, x0, y0, x1, y1, ex0, ex1, d]) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const L = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  let lo = 9, hi = -1;
  for (let y = Math.round(y0 * d); y < y1 * d; y += 2) for (let x = Math.round(x0 * d); x < x1 * d; x += 2) {
    if (x >= ex0 * d && x <= ex1 * d) continue; const p = g.getImageData(x, y, 1, 1).data; const l = 0.2126 * L(p[0]) + 0.7152 * L(p[1]) + 0.0722 * L(p[2]); lo = Math.min(lo, l); hi = Math.max(hi, l);
  }
  return (hi + 0.05) / (lo + 0.05);
}, [buf.toString('base64'), box.x0, box.y0, box.x1, box.y1, box.ex0, box.ex1, dpr]);
const SCREENS = [['plan', 'Your plan'], ['day', 'The Day']];
for (const w of [390, 320]) for (const theme of ['dark', 'light']) for (const [sid, tabName] of SCREENS) {
  test(`the selected tab is one pressed pill: ${sid} ${w} ${theme}`, async ({ page }) => {
    test.setTimeout(90_000);
    await boot(page, w, w === 390 ? 844 : 640, theme); await goTab(page, tabName);
    await page.mouse.move(0, 0); await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const root = document.querySelector('[data-neu]');
      const tok = (n) => getComputedStyle(root).getPropertyValue(n).trim();
      const px = (n) => parseFloat(tok(n));
      const bar = document.querySelector('[data-shell-tabs]'); const br = bar.getBoundingClientRect();
      const probe = (v) => { const p = document.createElement('i'); p.style.boxShadow = v; root.appendChild(p); const s = getComputedStyle(p).boxShadow; p.remove(); return s; };
      const tabs = [...bar.querySelectorAll('.shell-tab')].map((t) => {
        const r = t.getBoundingClientRect(), sp = t.querySelector('span'), sv = t.querySelector('svg');
        const b = getComputedStyle(t, '::before'), cs = getComputedStyle(t), vs = getComputedStyle(sv), ss = getComputedStyle(sp);
        const lr = document.createRange(); lr.selectNodeContents(sp);
        return { on: t.classList.contains('on'), own: t.hasAttribute('data-sel-own'), text: sp.textContent.trim(), rect: { l: r.left, t: r.top, w: r.width, h: r.height },
          tabShadow: cs.boxShadow, svgShadow: vs.boxShadow, svgW: sv.getBoundingClientRect().width, svgAttrW: +sv.getAttribute('width'), svgColor: vs.color, svgOpacity: +vs.opacity,
          labelColor: ss.color, labelPx: parseFloat(ss.fontSize), labelWeight: ss.fontWeight, clipped: sp.scrollWidth > sp.clientWidth + 1 || t.scrollWidth > t.clientWidth + 1, ellipsis: ss.textOverflow === 'ellipsis',
          labelBox: (({ left, right }) => ({ l: left, r: right }))(lr.getBoundingClientRect()),
          pill: { content: b.content, pos: b.position, top: parseFloat(b.top), bottom: parseFloat(b.bottom), left: parseFloat(b.left), right: parseFloat(b.right), h: parseFloat(b.height), w: parseFloat(b.width), shadow: b.boxShadow, radius: b.borderTopLeftRadius, z: b.zIndex } };
      });
      const fade = document.querySelector('[data-shell-fade]'); const fr = fade && fade.getBoundingClientRect(), fs = fade && getComputedStyle(fade);
      // the scroller's deepest painted descendant at the end of its scroll
      return { tray: { l: br.left, t: br.top, w: br.width, h: br.height }, tabs, sel: probe('var(--neu-sel-big)'), glow: probe('var(--neu-sel-glow)'), press: probe('var(--neu-press)'),
        dockH: px('--neu-sz-dockH'), inset: px('--neu-sz-dockPillInset'), gap: px('--neu-sp-gap'), note: px('--neu-ty-note'), accentInk: tok('--neu-c-accent-ink'), page: tok('--neu-c-page'), ink: tok('--neu-c-ink'), ink2: tok('--neu-c-ink2'),
        fade: fade ? { t: fr.top, b: fr.bottom, h: fr.height, l: fr.left, r: fr.right, bg: fs.backgroundImage, pe: fs.pointerEvents, hidden: fade.getAttribute('aria-hidden') } : null };
    });
    const dpr = await page.evaluate(() => devicePixelRatio);
    const on = m.tabs.find((t) => t.on); const idle = m.tabs.find((t) => !t.on);
    // pixels: the pill face with glyph and label hidden, the tray face for the idle glyph, in the same theme
    const hide = async (v) => page.evaluate((vis) => document.querySelectorAll('[data-shell-tabs] .shell-tab svg, [data-shell-tabs] .shell-tab span').forEach((e) => { e.style.setProperty('visibility', vis, 'important'); }), v);
    const sx = on.rect.l + on.rect.w / 2, sy = m.tray.t + m.dockH * 0.2;       // the pill's top band, clear of glyph and label
    const idleX = idle.rect.l + idle.rect.w / 2;
    await hide('hidden'); const bare = await page.screenshot({ type: 'png' });
    const pillFace = await pixelAt(page, bare, sx, sy, dpr), trayFace = await pixelAt(page, bare, idleX, sy, dpr);
    const spread = await faceSpread(page, bare, { x0: m.tray.l + 18, x1: m.tray.l + m.tray.w - 18, y0: m.tray.t + 5, y1: m.tray.t + m.tray.h - 5, ex0: on.rect.l - 2, ex1: on.rect.l + on.rect.w + 2 }, dpr);
    const bdf = await page.evaluate(() => getComputedStyle(document.querySelector('[data-shell-tabs]')).backdropFilter);
    await hide('visible');
    // what the glyph really paints is its colour at its opacity over the face
    const mix = (fg, o, bg) => fg.map((c, i) => c * o + bg[i] * (1 - o));
    const selIcon = mix(rgb(on.svgColor), on.svgOpacity, pillFace), idleIcon = mix(rgb(idle.svgColor), idle.svgOpacity, trayFace);
    const num = { glassSpread: spread, selIconOnPill: ratio(selIcon, pillFace), idleIconOnTray: ratio(idleIcon, trayFace), idleLabelOnTray: ratio(rgb(idle.labelColor), trayFace), selLabelOnPill: ratio(rgb(on.labelColor), pillFace) };
    console.log('NB ' + JSON.stringify({ sid, w, theme, dpr, num, labelPx: on.labelPx, pill: on.pill, tab: on.rect, tabShadow: on.tabShadow, svgShadow: on.svgShadow, svgW: on.svgW, own: on.own, fade: m.fade, tray: m.tray, labels: m.tabs.map((t) => [t.text, t.clipped, t.ellipsis, Math.round(t.labelBox.l), Math.round(t.labelBox.r)]) }));
    if (OUT) {
      await page.screenshot({ path: `${OUT}${sid}-${w}-${theme}.png` });
      await page.screenshot({ path: `${OUT}bar-${sid}-${w}-${theme}.png`, clip: { x: 0, y: Math.max(0, m.tray.t - 56), width: w, height: Math.min(page.viewportSize().height - Math.max(0, m.tray.t - 56), m.tray.h + 56 + 40) } });
    }

    // N1: one pill on ::before, the target stays, inward only, no slot, no bar, no glyph well
    expect(on.own, 'the tab marks itself data-sel-own: the generic recipe (slot + bar) skips it').toBe(true);
    expect(on.tab ?? on.rect.h, 'the tap target keeps the bar height').toBeGreaterThanOrEqual(m.dockH);
    expect(on.tabShadow, 'the tab paints no slot or bar of its own').toBe('none');
    expect(on.svgShadow, 'the glyph has no well of its own').toBe('none');
    expect(on.pill.content, 'the pill is drawn on ::before').not.toBe('none');
    expect(on.pill.pos).toBe('absolute');
    expect(on.pill.shadow, 'the pill wears the big-control recipe (glow + press), the same token').toBe(m.sel);
    expect(m.sel.includes('inset'), 'inward only').toBe(true);
    for (const part of m.sel.split(/,(?![^(]*\))/)) expect(part.includes('inset'), `inward only: ${part}`).toBe(true);
    expect(on.pill.top, 'the pill sits one inset inside the tray (top)').toBeCloseTo(m.inset, 0);
    expect(on.pill.w, 'the pill spans the tab').toBeCloseTo(on.rect.w, 0);
    expect(on.pill.bottom).toBeCloseTo(on.rect.h - (m.dockH - 2 * m.inset) - m.inset, 0);
    expect(on.pill.h, 'the pill is the bar height less two insets').toBeCloseTo(m.dockH - 2 * m.inset, 0);
    expect(on.svgW, 'the glyph box is its own 24px, not a 34px well').toBeCloseTo(on.svgAttrW, 0);
    // the word inside the pill keeps clear of the pill's side edges by at least one inset (measured at 320, where the bold word nearly touched the edge)
    expect(on.labelBox.l - on.rect.l, 'the selected word clears the pill, left').toBeGreaterThanOrEqual(m.inset);
    expect(on.rect.l + on.rect.w - on.labelBox.r, 'the selected word clears the pill, right').toBeGreaterThanOrEqual(m.inset);
    // N2
    expect(num.selIconOnPill, `the selected glyph on the pill >= 3:1 (${num.selIconOnPill.toFixed(2)})`).toBeGreaterThanOrEqual(3);
    for (const t of m.tabs) { expect(t.labelPx, `"${t.text}" is the note type`).toBe(m.note); expect(t.clipped, `"${t.text}" whole`).toBe(false); expect(t.ellipsis, `"${t.text}" no ellipsis`).toBe(false); }
    // N3
    expect(m.fade, 'a page-colour fade sits above the tray').not.toBeNull();
    expect(m.fade.h, 'the fade is one gap tall (the dock reserve ends in the same gap)').toBeCloseTo(m.gap, 0);
    expect(m.fade.b, 'the fade ends at the tray top').toBeCloseTo(m.tray.t, 0);
    expect(m.fade.bg, 'the fade runs to the page colour').toContain('linear-gradient');
    expect(m.fade.pe).toBe('none');
    // N5: the glass is frosted: a blur is applied and what shows through it is under 1.1:1 against the tray (the text beneath cannot be read; the owner's ceiling was 1.3, the old 88% alpha already measured up to 1.13, so the guard sits tighter)
    expect(bdf, 'the glass blurs what is beneath it').toContain('blur');
    expect(num.glassSpread, `the board under the glass is below 1.1:1 against it (${num.glassSpread.toFixed(2)})`).toBeLessThan(1.1);
    // N4
    expect(num.idleIconOnTray, 'idle glyph >= 4.5:1').toBeGreaterThanOrEqual(4.5);
    expect(num.idleLabelOnTray, 'idle label >= 4.5:1').toBeGreaterThanOrEqual(4.5);
    if (theme === 'dark') expect(num.idleIconOnTray, 'in dark the idle glyph reads the idle label step (one reader), not ink at 62%').toBeGreaterThanOrEqual(num.idleLabelOnTray - 0.25);
  });
}

// N3: the last row of a scrolled board stops above the fade, at the end of its scroll (plan, day; 390)
for (const theme of ['dark', 'light']) for (const [sid, tabName] of SCREENS) {
  test(`the last row clears the fade at the end of the scroll: ${sid} 390 ${theme}`, async ({ page }) => {
    test.setTimeout(90_000);
    await boot(page, 390, 844, theme); await goTab(page, tabName);
    const m = await page.evaluate(async () => {
      const sc = document.querySelector('[data-neu][data-shell="new"] > .app'); sc.scrollTop = sc.scrollHeight; await new Promise((r) => setTimeout(r, 600));
      const tray = document.querySelector('[data-shell-tabs]').getBoundingClientRect(); const fade = document.querySelector('[data-shell-fade]');
      const fr = fade && fade.getBoundingClientRect();
      const sb = sc.getBoundingClientRect().bottom;
      // the lowest PAINTED leaf in the scroller: its box clipped by every ancestor that clips (a collapsed drawer paints nothing), then inside the scroller's own box
      const clipped = (e) => { let r = e.getBoundingClientRect(); let top = r.top, bottom = r.bottom;
        for (let n = e.parentElement; n && n !== sc; n = n.parentElement) { const c = getComputedStyle(n); if (c.overflowY !== 'visible' || c.overflow !== 'visible') { const q = n.getBoundingClientRect(); top = Math.max(top, q.top); bottom = Math.min(bottom, q.bottom); } }
        return bottom - top > 0 ? bottom : 0; };
      let low = 0, who = '';
      for (const e of sc.querySelectorAll('*')) { if (e.children.length || !e.getBoundingClientRect().height || getComputedStyle(e).visibility === 'hidden' || e.closest('[aria-hidden="true"]')) continue; const b = clipped(e); if (b > low && b <= sb + 0.5) { low = b; who = (e.className && e.className.toString().slice(0, 40)) || e.tagName; } }
      return { scrolled: sc.scrollTop, max: sc.scrollHeight - sc.clientHeight, low, who, sb, trayTop: tray.top, fadeTop: fr ? fr.top : null };
    });
    if (OUT) await page.screenshot({ path: `${OUT}end-${sid}-390-${theme}.png` });
    console.log('NB-END ' + JSON.stringify({ sid, theme, ...m }));
    expect(m.scrolled, 'the board scrolled to its end').toBeGreaterThan(0);
    expect(m.fadeTop, 'there is a fade').not.toBeNull();
    expect(m.low, `the last painted row (${m.who}) ends above the fade`).toBeLessThanOrEqual(m.fadeTop + 0.5);
  });
}
