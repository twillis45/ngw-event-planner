// ─── EVERY SELECTED CONTROL IS BUILT BY ONE RECIPE (?neu=1; owner 12/16/2026, "dispatch all three") ────────────────────────────────
// Owner ruling 12/28/2026 (replacing 12/16's 3px bar): selected = pressed in + the blue ring; every unselected option raised; no new color.
// The spec CRAWLS the app's own screens (Next step, Your plan, every part page the plan lists, The Day, After, Search; the same walk
// as thePhoneSweep) at 1440x900 and 390x844, dark and light, and iterates the DOM for every control that says it is selected
// (aria-pressed / aria-selected / aria-checked / aria-current, or a selected class or data attribute). There is no hand list of controls.
// For each one it measures, from computed style, against its UNSELECTED SIBLING (same parent, same tag, not selected):
//   pressed in : every inset layer of the shared press token (--neu-press) or carve token (--neu-carve) is in the control's box-shadow
//   bar        : a 3px bar in the bar token (inset left shadow, pseudo-element or left border). No selected control may draw one.
//   differs    : the selected control's paint (shadow, fill, ink, border, pseudos, weight) is not its sibling's
// THE FLOOR IS DERIVED FROM THE SHARED TOKENS, NOT TYPED HERE: a probe element inside [data-neu] resolves var(--neu-press),
// var(--neu-carve), var(--neu-c-bar) and var(--neu-sz-railMark) per theme, so the floor moves when a token does (width 3px, the bar's color
// in each theme, the press token's inset layers). A control passes when it is pressed in AND wears the ring AND has no bar AND its sibling has none.
// Chosen buttons wear the ring of --neu-sel-glow-key; the rail's tiles and rows and Your plan's rows wear --neu-sel-glow on the control or its ::before.
// The glow floor is read from the token, per theme, like the rest.
// A control that legitimately differs (a tab's underline, a toggle switch) is named in test/selectedExceptions.json with a reason.
// A control with no unselected sibling ("lone") is judged on pressed-in + bar alone. A "dead" selection (selected paints the same as its
// sibling) fails first. RED-PROOF: OS_REDPROOF=1 strips the selected look from the first control found; the spec must fail naming it.
// Numbers go to review-artifacts/one-selected/measure-<w>-<theme>.json. OS_REPORT=1 surveys without failing.
import fs from 'node:fs';
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { AHEAD } from './phoneSweepKit.mjs';
import { corners } from './roundCornerKit.mjs';

const OUT = new URL('../review-artifacts/one-selected/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const EXC = JSON.parse(fs.readFileSync(new URL('../test/selectedExceptions.json', import.meta.url), 'utf8')).exceptions.filter((e) => e.selector);   // { selector, unless? }: an element is excepted when it matches selector and not unless (Money's .neu-wv tabs are tracks, owner 12/24/2026)
const REPORT = !!process.env.OS_REPORT;
const PHASE = process.env.OS_PHASE || 'after';
const PARTS = ['venue', 'guests', 'food', 'budget', 'vendors', 'space', 'seating', 'decisions', 'tasks', 'calendar', 'risks', 'messages', 'split', 'meaning', 'family', 'cohosts', 'ask', 'help', 'settings', 'pass'];
const VPS = [{ w: 1440, h: 900 }, { w: 1194, h: 834 }, { w: 390, h: 844 }];
const RADII = Object.keys(JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8')).radius).filter((k) => !k.startsWith('$'));

// ONE SOURCE: the BIG list is read from the rule in src/neu-selected.css that gives a control --neu-sel-big (a second copy here would drift).
const BIG = fs.readFileSync(new URL('../src/neu-selected.css', import.meta.url), 'utf8').match(/\[data-neu\] :is\((.*?)\)\{ --neu-sel: var\(--neu-sel-big\); \}/)[1];
const TRACK = fs.readFileSync(new URL('../src/neu-selected.css', import.meta.url), 'utf8').match(/\[data-neu\] :is\((.*?)\)\{ --neu-sel: var\(--neu-sel-track\); \}/)[1];   // BIG keys in a carved track: the ring on a flat face (no press)
const collect = ({ exc, redproof, big, track }) => {
  const SEL = '[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"]), .on, .is-on, .sel, .selected, .chosen, .is-selected, .is-active, .picked, [data-selected], [data-picked], [data-yp-sel]';
  const INTERACTIVE = 'button, a, label, summary, [role="button"], [role="radio"], [role="tab"], [role="option"], [role="switch"], [role="checkbox"], [role="menuitemradio"]';
  const root = document.querySelector('[data-neu]') || document.body;
  const probe = (css) => { const p = document.createElement('div'); p.style.cssText = 'position:absolute;left:-999px;top:0;' + css; root.appendChild(p); const cs = getComputedStyle(p); const r = { bs: cs.boxShadow, c: cs.color, bg: cs.backgroundColor, w: parseFloat(cs.width) }; p.remove(); return r; };
  const layers = (bs) => { const out = []; let d = 0, cur = ''; for (const ch of bs || '') { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out.filter((x) => x && x !== 'none'); };
  const parse = (l) => { const inset = /\binset\b/.test(l); const col = (l.match(/(rgba?\([^)]*\)|color\([^)]*\)|hsla?\([^)]*\))/) || [''])[0]; const n = (l.replace(col, '').match(/-?\d*\.?\d+px/g) || []).map(parseFloat); return { l, inset, col, x: n[0] || 0, y: n[1] || 0, blur: n[2] || 0, spread: n[3] || 0 }; };
  const insetOf = (bs) => layers(bs).map(parse).filter((s) => s.inset && s.blur > 0).map((s) => s.l);
  const press = insetOf(probe('box-shadow:var(--neu-press)').bs), carve = insetOf(probe('box-shadow:var(--neu-carve)').bs);
  // two glows (owner 12/28/2026): chosen buttons wear --neu-sel-glow-key; the rail and Your plan keep --neu-sel-glow
  const insetGlow = (v) => layers(probe('box-shadow:var(' + v + ')').bs).filter((l) => /\binset\b/.test(l));
  const placeGlow = insetGlow('--neu-sel-glow'), keyGlow = insetGlow('--neu-sel-glow-key');
  const barColor = probe('color:var(--neu-c-bar)').c; const mark = probe('width:var(--neu-sz-railMark)').w || 3;
  const sameColor = (a, b) => { const f = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map((v) => Math.round(+v)).join(','); return f(a) === f(b); };
  const pseudoBar = (el, which) => { const p = getComputedStyle(el, which); if (p.content === 'none' || p.content === 'normal') return null; const w = parseFloat(p.width) || 0, h = parseFloat(p.height) || 0; const filled = p.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(p.backgroundColor); return filled && sameColor(p.backgroundColor, barColor) && ((w >= mark && w <= mark * 2 && h > w) ) ? { w, h } : null; };
  const look = (el) => {
    const cs = getComputedStyle(el); const have = layers(cs.boxShadow);
    const ins = insetOf(cs.boxShadow);
    const pressed = (press.length && press.every((l) => ins.includes(l))) || (carve.length && carve.every((l) => ins.includes(l)));
    const shBar = layers(cs.boxShadow).map(parse).some((s) => s.inset && s.blur === 0 && Math.abs(s.x) >= mark && s.y === 0 && sameColor(s.col, barColor));
    const pb = pseudoBar(el, '::before') || pseudoBar(el, '::after');
    const bl = parseFloat(cs.borderLeftWidth) >= mark && sameColor(cs.borderLeftColor, barColor) && cs.borderLeftStyle !== 'none';
    const glow = el.matches('.srail-place, .srail-row, .yp-row') ? placeGlow : keyGlow;
    const glows = (bs) => glow.length >= 2 && glow.every((l) => layers(bs).includes(l));
    const hasGlow = glows(cs.boxShadow) || glows(getComputedStyle(el, '::before').boxShadow);
    const edge = ['Top', 'Right', 'Bottom', 'Left'].map((d) => parseFloat(cs['border' + d + 'Width']) && cs['border' + d + 'Style'] !== 'none' && !/(, 0\)$|^transparent$)/.test(cs['border' + d + 'Color']) ? cs['border' + d + 'Color'] : '').join('/');
    const bar = shBar ? 'shadow' : pb ? 'pseudo' : bl ? 'border' : null;
    const pseudo = (w) => { const p = getComputedStyle(el, w); return p.content + p.width + p.backgroundColor; };
    return { pressed, bar, edge, glow: hasGlow, sig: [cs.boxShadow, cs.backgroundColor, cs.backgroundImage, cs.color, cs.borderLeftWidth, cs.borderLeftColor, cs.fontWeight, pseudo('::before'), pseudo('::after')].join('|'), shadowLayers: have.length };
  };
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const isSel = (e) => { try { return e.matches(SEL); } catch (_) { return false; } };
  const sigOf = (e) => e.tagName.toLowerCase() + [...e.classList].filter((c) => !/^(on|is-on|sel|selected|chosen|is-selected|is-active|picked)$/.test(c)).map((c) => '.' + c).join('') + ['aria-pressed', 'aria-selected', 'aria-checked', 'aria-current', 'role'].filter((a) => e.hasAttribute(a)).map((a) => '[' + a + ']').join('');
  const seen = new Set(), out = [];
  const els = [...document.querySelectorAll(SEL)].filter((e) => vis(e) && e.matches(INTERACTIVE) && !['HTML', 'BODY'].includes(e.tagName));
  for (const el of els) {
    const sig = sigOf(el); const lab = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('data-shell-place') || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    const sibs = [...(el.parentElement ? el.parentElement.children : [])].filter((s) => s !== el && s.tagName === el.tagName && !isSel(s) && vis(s));
    const sib = sibs.find((s) => sigOf(s) === sig.replace(/\[(aria-pressed|aria-selected|aria-checked|aria-current)\]/g, (m) => m)) || sibs[0] || null;
    const excepted = exc.find((x) => { try { return el.matches(x.selector) && !(x.unless && el.matches(x.unless)); } catch (_) { return false; } }) || null;
    const k = sig + '|' + (el.closest('[data-shell-view],[role="dialog"]') ? (el.closest('[data-shell-view],[role="dialog"]').getAttribute('data-shell-view') || 'dlg') : '') + '|' + lab;
    if (seen.has(k)) continue; seen.add(k);
    if (redproof && !out.length && !excepted) { el.style.setProperty('box-shadow', 'none', 'important'); el.style.setProperty('background', 'transparent', 'important'); el.setAttribute('data-os-redproof', '1'); }
    const a = look(el), b = sib ? look(sib) : null;
    const isBig = el.matches(big), isTrack = el.matches(track);
    let verdict;
    if (excepted) verdict = 'excepted';
    else if (b && a.sig === b.sig) verdict = 'dead';
    else if (isTrack && !(a.glow && !a.pressed && !a.bar && !(b && (b.pressed || b.glow || b.bar)))) verdict = b ? 'differs' : 'lone';   // a key in a carved track: the ring on a flat face, not a well in a well
    else if (isBig && !isTrack && !(a.pressed && a.glow && !a.bar && !(b && (b.pressed || b.glow || b.bar)))) verdict = b ? 'differs' : 'lone';
    else if (isBig) verdict = 'recipe';
    else if (a.pressed && a.glow && !a.bar && !(b && (b.pressed || b.glow || b.bar))) verdict = 'recipe';
    else verdict = b ? 'differs' : 'lone';
    const r = el.getBoundingClientRect();
    out.push({ outline: !excepted && !el.matches('.neu-fl-tab') && a.edge.replace(/\//g, '') && (!b || a.edge !== b.edge) ? a.edge : null, sig, lab, bs: verdict === 'differs' || verdict === 'lone' ? getComputedStyle(el).boxShadow.slice(0, 300) : undefined, verdict, big: isBig, track: isTrack, glow: a.glow, pressed: a.pressed, bar: a.bar, sibPressed: b ? b.pressed : null, sibBar: b ? b.bar : null, hasSibling: !!b, excepted, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
  }
  return { out, floor: { press: press.length, carve: carve.length, barColor, mark } };
};

for (const vp of VPS) for (const theme of ['dark', 'light']) {
  test('every selected control is pressed in with the ring, and no bar, ' + vp.w + ' ' + theme, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    test.setTimeout(300_000);
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.addInitScript(([e, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
    }, [AHEAD(), theme]);
    await page.goto('./?elegant=1&neu=1&noanalytics=1&theme=' + theme); await settled(page); await page.waitForTimeout(500);
    // RED-PROOF of the glow (OS_REDPROOF_GLOW=1): strip the ::before glow from the rail and Your plan; the spec must fail naming the rail rows and plan rows.
    if (process.env.OS_REDPROOF_GLOW) await page.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('[data-neu] .srail-place::before, [data-neu] .srail-row::before, [data-neu] .yp-row::before{ box-shadow:none !important; }'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; });
    const all = []; let floor = null; let red = !!process.env.OS_REDPROOF;
    const square = new Map();
    const here = async (id) => {
      await page.waitForTimeout(600);
      const r = await page.evaluate(collect, { exc: EXC, redproof: red, big: BIG, track: TRACK });
      floor = r.floor; if (red && r.out.length) red = false;
      for (const o of r.out) all.push({ screen: id, ...o });
      for (const c of await page.evaluate(corners, RADII)) if (!square.has(c.sig + c.state)) square.set(c.sig + c.state, `${id}: ${c.state} ${c.sig} radius ${c.r} "${c.t}"`);
    };
    const go = async (name) => { const t = page.locator('[data-shell-tab="' + name + '"], [data-shell-place="' + name + '"]').first(); if (await t.count()) { await t.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(700); } };
    if (await page.locator('[data-neu-calm-go]').count()) { await here('calm-entry'); await page.locator('[data-neu-calm-go]').click(); await page.waitForTimeout(700); }
    await here('next-step');
    await go('plan'); await here('your-plan');
    const loose = await page.$$eval('[data-yp-part]', (els) => els.map((e) => e.getAttribute('data-yp-part')));
    for (const k of [...new Set([...loose, ...PARTS])]) {
      await go('plan');
      // PREFER THE VISIBLE MATCH: at 1440 `datetime` matches two elements (a rail row inside a collapsed .srail-g, and the visible plan tile). `.first()` took the
      // hidden one and scrollIntoViewIfNeeded (action timeout 0 = none) waited the whole 300 s test budget. Visible first, and every wait here is bounded.
      const both = page.locator('[data-yp-section="' + k + '"], [data-yp-part="' + k + '"]');
      const row = (await both.locator('visible=true').count()) ? both.locator('visible=true').first() : both.first();
      if (!(await both.count())) continue;
      await row.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); await row.click({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(900);
      await here('part-' + k);
      const back = page.locator('[data-part-back]').first();
      if (await back.count()) await back.click({ timeout: 3000 }).catch(() => {}); else await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
      if (await page.locator('[role="dialog"][aria-modal="true"]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    }
    await go('day'); await here('the-day');
    // Money's "The well / Line by line" tabs (role=tab, .neu-wv): a key in a carved track, judged like the other tracks (owner 12/24/2026, item 4). Both tabs are selected in turn.
    if (await openSectionByName(page, 'Your money', { timeout: 6000 }).then(() => true, () => false)) {
      await page.waitForTimeout(600); await here('money-well');
      // a picked row of the legend is a highlight too (owner 12/31/2026, "Rentals")
      const band = page.locator('[data-leg-band]').first();
      if (await band.count()) { await band.click(); await page.waitForTimeout(400); await here('money-picked'); await band.click(); }
      const lines = page.locator('[data-money-views] [role="tab"]').nth(1);
      if (await lines.count()) { await lines.click(); await page.waitForTimeout(600); await here('money-lines'); }
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    }
    await go('after'); await here('after');
    await go('next');
    const search = page.getByRole('button', { name: /^Search/ }).first();
    if (await search.count()) { await search.click(); await page.waitForTimeout(700); await here('search'); await page.keyboard.press('Escape'); }

    const by = (v) => all.filter((r) => r.verdict === v);
    const tag = vp.w + '-' + theme;
    fs.writeFileSync(OUT + 'measure-' + PHASE + '-' + tag + '.json', JSON.stringify({ floor, count: all.length, recipe: by('recipe').length, dead: by('dead').length, differs: by('differs').length, lone: by('lone').length, excepted: by('excepted').length, all }, null, 1));
    console.log('SELECTED ' + tag + ' ' + JSON.stringify({ n: all.length, recipe: by('recipe').length, dead: by('dead').length, differs: by('differs').length, lone: by('lone').length, excepted: by('excepted').length }));
    console.log('SQUARE ' + tag + ' ' + square.size + '\n  ' + [...square.values()].join('\n  '));
    expect([...square.values()], 'every highlight wears a corner from the shared radius tokens').toEqual([]);
    expect(all.filter((r) => r.big && r.verdict === 'recipe').length, 'the crawl finds big controls wearing the glow').toBeGreaterThan(0);
    expect(all.filter((r) => !r.big && r.verdict === 'recipe').length, 'the crawl finds small controls wearing the ring').toBeGreaterThan(0);
    expect(all.length, 'the crawl found selected controls (a crawl that finds none proves nothing)').toBeGreaterThan(15);
    if (!REPORT) {
      expect([...new Set(all.filter((r) => r.outline).map((r) => r.sig + ' "' + r.lab + '" on ' + r.screen + ' ' + r.outline))], 'selected controls that draw an outline their neighbors do not (owner 12/28/2026)').toEqual([]);
      const bad = all.filter((r) => ['dead', 'differs', 'lone'].includes(r.verdict)).map((r) => r.verdict + ' ' + r.sig + ' "' + r.lab + '" on ' + r.screen + (r.track ? (r.pressed ? ' [pressed in a track]' : '') : (r.pressed ? '' : ' [not pressed in]')) + (r.glow ? '' : ' [no ring]') + (r.bar ? ' [has the bar]' : ''));
      expect([...new Set(bad)], 'selected controls that are not the one recipe (pressed in + the ring, no bar, unlike the sibling)').toEqual([]);
    }
  });
}
