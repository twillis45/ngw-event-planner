// ─── THE SELECTED-STATE CENSUS (owner 12/16/2026: "every selected control is built by one recipe") ───
// Owner ruling: selected = pressed in + a 3px bar in the one bar token; every unselected option raised; no new color.
// THE RECIPE lives in src/neu-selected.css (--neu-sel = --neu-press + a left bar of --neu-sz-railMark in --neu-c-bar).
// This reads source text only (no browser) and sorts every CSS rule that paints a SELECTED state into four groups:
//   1 recipe       reads var(--neu-sel) or the bar token (--neu-c-bar), or lives in neu-selected.css: the one look
//   2 matches      hand-rolled, but carries BOTH the pressed-in token (--neu-press / --neu-carve) and the bar
//   3 differs      hand-rolled and paints something else (a fill, a ring, a color, a press with no bar)
//   4 overridden   hand-rolled in a rule NOT scoped to [data-neu] (styles.css and friends) for a control that a [data-neu]
//                  rule also restyles: under ?neu=1 the neu rule wins on the shared properties, so it is "not applying"
// A rule listed in test/selectedExceptions.json (by "file :: selector") is excluded, each with a reason.
// test/selectedStateCensus.test.mjs pins the per-file count of groups 2-4 (test/selectedBaseline.json): it can only fall.
//   node scripts/selectedCensus.mjs            print the table
//   node scripts/selectedCensus.mjs --list     print every rule with file:line
//   node scripts/selectedCensus.mjs --write    lower the baseline (refuses to raise a count)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SRC = path.join(HERE, '..', 'src');
export const BASELINE = path.join(HERE, '..', 'test', 'selectedBaseline.json');
export const EXCEPTIONS = path.join(HERE, '..', 'test', 'selectedExceptions.json');
export const RECIPE_FILE = 'neu-selected.css';

// what makes a selector a SELECTED-state selector
const SELECTED = /\[aria-(pressed|selected|checked)=["']?true["']?\]|\[aria-current(=[^\]]*)?\]|\[data-(selected|picked|yp-sel|on|active)(=[^\]]*)?\]|\.(is-on|on|sel|selected|active|chosen|is-selected|is-active|is-sel|picked|is-picked)(?![\w-])/;
const VISUAL = /^(background|background-color|background-image|box-shadow|color|border|border-color|border-left|border-left-color|outline|outline-color|filter)$/;
const PRESSED = /--neu-press|--neu-carve|--neu-sel\b/;
const BAR = /--neu-c-bar|--neu-sel\b|--neu-sz-railMark/;

// WHAT IS NOT A SELECTED STATE (owner 12/16/2026, census false positives; each has a test in selectedStateCensus.test.mjs):
//  1 a hook inside :not(...) names the UNSELECTED state (`.srail-row:not(.on):active` is a press on a row that is not selected), so
//    the selector is tested with its :not(...) arguments removed. A hook outside the :not (`:not(.on).sel`) still counts.
//  2 a STATUS LIGHT: a rule whose paint is the status bead (--neu-dot-bead, the one recipe in neu-dot.css) lights a dot on an element
//    that merely carries `.on` / `.is-on` / a pressed sibling (`.seat.on::after`, `.neu-fl-dot.is-on`, a pill's dot before the
//    pressed pill). The dot says "done / now / needs"; it is not an option picked from a set. A control that is selected AND wears
//    the bead is still judged by the browser spec (everySelectedIsOneRecipe), which measures the pressed-in look and the bar.
const dropNot = (sel) => { let out = '', i = 0; while (i < sel.length) { if (sel.startsWith(':not(', i)) { let d = 0, j = i + 4; for (; j < sel.length; j++) { if (sel[j] === '(') d++; if (sel[j] === ')' && --d === 0) break; } i = j + 1; } else out += sel[i++]; } return out; };
export const isSelectedHook = (sel) => SELECTED.test(dropNot(sel));
export const isStatusLight = (body) => /--neu-dot-bead\b/.test(body);
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const splitTop = (s) => { const out = []; let d = 0, cur = ''; for (const c of s) { if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ',' && d === 0) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out.map((x) => x.trim()).filter(Boolean); };
const lastCompound = (sel) => sel.replace(/::?[\w-]+(\([^)]*\))?$/g, '').split(/[\s>+~]+/).filter(Boolean).pop() || '';
const classesOf = (sel) => (sel.match(/\.[\w-]+/g) || []);

export function rules() {
  const out = [];
  for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith('.css'))) out.push(...parseCss(f, fs.readFileSync(path.join(SRC, f), 'utf8')));
  return out;
}
export function parseCss(f, raw) {
  const out = [];
  {
    const t = strip(raw);
    const re = /([^{}@;]+)\{([^{}]*)\}/g; let m;
    while ((m = re.exec(t))) {
      const selText = m[1].trim(); const body = m[2];
      const line = raw.slice(0, m.index + m[0].indexOf(selText[0])).split('\n').length;
      const decls = body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; });
      const visual = decls.filter(([p]) => VISUAL.test(p));
      if (!visual.length || isStatusLight(body)) continue;
      for (const sel of splitTop(selText)) {
        if (!isSelectedHook(sel)) continue;
        // a selector whose selected hook sits on a pseudo or a child of the control (e.g. .on .optdot) paints the control's PART, still its state
        out.push({ file: f, line, sel, scoped: /\[data-neu\]|\[data-shell/.test(sel) || f.startsWith('neu-') && !/^styles/.test(f), neuScoped: /\[data-neu\]/.test(sel), decls: body, visual });
      }
    }
  }
  return out;
}

export function classify(all, exceptions = loadExceptions()) {
  // controls (last class names) that a [data-neu]-scoped selected rule touches
  const neuControls = new Set(); for (const r of all) if (r.neuScoped) for (const c of classesOf(lastCompound(r.sel))) neuControls.add(c);
  const res = [];
  for (const r of all) {
    const key = r.file + ' :: ' + r.sel.replace(/(\[data-neu\])+/g, '[data-neu]').replace(/\s+/g, ' ');
    const exc = r.file === RECIPE_FILE ? null : exceptions.find((e) => key === e.rule || (e.selector && r.sel.includes(e.selector) && (!e.file || e.file === r.file)));
    let group;
    if (r.file === RECIPE_FILE || /var\(--neu-sel\)|var\(--neu-sel-glow\)|--neu-c-bar/.test(r.decls)) group = 1;
    else if (PRESSED.test(r.decls) && BAR.test(r.decls)) group = 2;
    else if (!r.neuScoped && classesOf(lastCompound(r.sel)).some((c) => neuControls.has(c))) group = 4;
    else group = 3;
    res.push({ ...r, key, group, excepted: exc ? exc.reason : null });
  }
  return res;
}
export const loadExceptions = () => (fs.existsSync(EXCEPTIONS) ? JSON.parse(fs.readFileSync(EXCEPTIONS, 'utf8')).exceptions || [] : []);
export const counts = (cls) => { const g = { 1: 0, 2: 0, 3: 0, 4: 0, excepted: 0 }; for (const r of cls) { if (r.excepted) g.excepted++; else g[r.group]++; } return g; };
// per-file count of the hand-rolled (2,3,4) rules, exceptions out: the ratchet's unit
export const handRolled = (cls) => { const o = {}; for (const r of cls) if (!r.excepted && r.group > 1) o[r.file] = (o[r.file] || 0) + 1; return o; };

// the JSX side: every place a component says "selected" (an aria state or a selected class)
export function jsxSites() {
  const out = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (['node_modules', 'assets'].includes(e.name)) continue; walk(p); } else if (/\.jsx$/.test(e.name)) {
    fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (/aria-(pressed|selected|checked)=\{|aria-current=\{|data-(selected|picked)=\{|className=\{[^}]*(\?\s*['"`][^'"`]*\b(on|is-on|sel|selected|active|chosen)\b)/.test(l)) out.push({ file: path.relative(SRC, p), line: i + 1 }); }); } } };
  walk(SRC); return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cls = classify(rules()); const c = counts(cls);
  console.log('SELECTED-STATE CSS RULES: 1 recipe', c[1], '| 2 matches', c[2], '| 3 differs', c[3], '| 4 overridden', c[4], '| excepted', c.excepted, '| JSX sites', jsxSites().length);
  if (process.argv.includes('--list')) for (const r of cls) console.log(`G${r.group}${r.excepted ? 'x' : ' '} ${r.file}:${r.line}  ${r.sel.replace(/(\[data-neu\])+/g, '[data-neu]').slice(0, 150)}`);
  const hr = handRolled(cls);
  if (process.argv.includes('--write')) {
    const old = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
    if (old) for (const [f, n] of Object.entries(hr)) if (n > (old[f] || 0)) { console.error('refusing to raise', f, old[f] || 0, '->', n); process.exit(1); }
    fs.writeFileSync(BASELINE, JSON.stringify(hr, Object.keys(hr).sort(), 1) + '\n'); console.log('baseline written', Object.values(hr).reduce((a, b) => a + b, 0));
  }
}
