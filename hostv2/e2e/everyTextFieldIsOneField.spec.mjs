// ─── EVERY TEXT FIELD IS ONE FIELD (?neu=1; owner 12/12/2026: "the $ paid box and the $ a price box have different corner rounding and a different focus halo") ─────
// Parity for text fields across the whole app. This walks the screens that have a field (the plan's parts and what they open, the shopping list's item
// sheet, After's count), reads each field's COMPUTED style resting and focused, and holds every one to the ONE spec in src/neu-fields.css:
//   radius  --neu-r-field on all four corners      resting  --neu-carve (an inset well)      height  >= --neu-sz-tap (46)
//   halo    a 2px ring, drawn in --neu-c-focus (the colour theDepthLookIsAccessible measures), >= 3:1 against what is behind the field
//   ink     typed text and placeholder >= 4.5:1 against the field's own face
// An offender is named with its screen. The allowlist below is short and every entry carries its reason; a new entry needs a board or a design-system rule.
// Heavy (it walks the app, as the phone sweep does): it pins its own viewport and runs in the desktop project only.
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { collect, boot, AHEAD, parseRgb, ratio } from './fieldKit.mjs';
import { walk, walkFood, walkAfter } from './fieldWalk.mjs';

const PARTS = ['guests', 'budget', 'split', 'meaning', 'settings', 'calendar', 'space', 'vendors', 'venue', 'ask'];

// An allowlisted exemption is { why, skip: ['radius' | 'kind'] }. Compound controls and native selects only; nothing else is exempt.
const exempt = (r) => {
  if (r.tag === 'select') return { why: 'native selects: owner 12/12 01:33 ruled one recipe for all 14 (neu-select.css, keypad radius, a lit-lip halo drawn as a shadow); colour, well, height still held', skip: ['radius', 'kind'] };
  if (r.wrapped) return { why: 'a compound control (icon or Send key plus the input) whose well is the wrapper (canvas AK1 "Ask No Guesswork", the search palette): the wrapper must still be a carved well with the focus halo, its own radius stands', skip: ['radius', 'kind'] };
  return null;
};

const problems = (r) => {
  const out = []; const ex = exempt(r); const skip = ex ? ex.skip : [];
  const rad = Object.values(r.rest.radius);
  if (!skip.includes('radius') && rad.some((v) => v !== r.fieldRadius)) out.push('radius ' + rad.join('/') + ' (want ' + r.fieldRadius + ')');
  if (r.rest.shadow !== r.carve) out.push('resting shadow ' + r.rest.shadow.slice(0, 60) + ' (want the carve)');
  if (r.rest.h < r.tapMin - 0.5) out.push('height ' + r.rest.h + ' (want >= ' + r.tapMin + ')');
  const f = r.focus;
  if (!f || !f.focused) out.push('could not be focused');
  else {
    const h = f.halo;
    if (h.kind === 'none') out.push('NO focus halo');
    else {
      if (h.color.replace(/\s/g, '') !== r.focusColor.replace(/\s/g, '')) out.push('halo colour ' + h.color + ' (want ' + r.focusColor + ')');
      if (h.width < 2) out.push('halo width ' + h.width);
      if (!skip.includes('kind') && h.kind !== 'outline') out.push('halo drawn as ' + h.kind);
      const c = ratio(parseRgb(h.color), parseRgb(r.under)); if (c < 3) out.push('halo ' + c.toFixed(2) + ':1 against what is behind (want 3:1)');
    }
  }
  const face = parseRgb(r.rest.bg); const fg = ratio(parseRgb(r.rest.color), face.length > 3 && face[3] < 0.1 ? parseRgb(r.under) : face);
  if (fg < 4.5) out.push('typed text ' + fg.toFixed(2) + ':1 (want 4.5:1)');
  if (r.hasPh) { const pc = ratio(parseRgb(r.placeholder), face.length > 3 && face[3] < 0.1 ? parseRgb(r.under) : face); if (pc < 4.5) out.push('placeholder ' + pc.toFixed(2) + ':1 (want 4.5:1)'); }
  return out;
};

for (const vp of [{ w: 390, h: 844 }, { w: 1440, h: 900 }]) for (const theme of ['dark', 'light']) {
  test('every text field is one field: radius, well, height, halo, ink, at ' + vp.w + ', ' + theme, async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'self-pinned: runs in the desktop project only');
    test.setTimeout(420_000);
    const seen = new Map(); let unreached = [];
    const at = async (screen) => { for (const r of await collect(page, screen)) { const k = [r.tag, r.cls, r.boxCls, r.name, JSON.stringify(r.rest.radius), r.rest.h, r.rest.shadow, r.focus && r.focus.halo.color].join('|'); if (!seen.has(k)) seen.set(k, r); } };
    const log = (m) => unreached.push(m);
    await boot(page, vp, theme, AHEAD());
    await walk(page, vp, (s) => at(vp.w + ' ' + theme + ' ' + s), log, { parts: PARTS, maxButtons: 10, maxInner: 4 });
    await walkFood(page, vp, theme, (s) => at(vp.w + ' ' + theme + ' ' + s), log);
    await walkAfter(page, vp, theme, (s) => at(vp.w + ' ' + theme + ' ' + s), log);
    const all = [...seen.values()];
    console.log('FIELDS ' + vp.w + ' ' + theme + ': ' + all.length + ' distinct; not reached: ' + (unreached.join(' | ') || 'none'));
    if (process.env.FIELD_REPORT) fs.writeFileSync(process.env.FIELD_REPORT + '-' + vp.w + '-' + theme + '.json', JSON.stringify(all, null, 1));
    // the walk must reach the fields that prompted this guard, so it cannot quietly shrink to nothing
    expect(all.some((r) => /What you paid for/.test(r.name)), '"$ paid" on the food item sheet was measured').toBe(true);
    expect(all.some((r) => /^\$ a price/.test(r.name)), '"$ a price" on the food item sheet was measured').toBe(true);
    expect(all.length, 'fields measured').toBeGreaterThan(vp.w > 800 ? 8 : 20);
    const bad = all.map((r) => ({ r, p: problems(r) })).filter((x) => x.p.length)
      .map((x) => x.r.screen + ' :: <' + x.r.tag + (x.r.cls ? ' .' + x.r.cls.split(' ').join('.') : '') + '> "' + x.r.name + '" :: ' + x.p.join('; '));
    expect(bad, 'text fields off the one field spec').toEqual([]);
  });
}
