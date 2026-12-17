// ─── SHOULD-CLICK SCANNER (owner 12/15/2026 19:21: "look for everything in the app that references something that should click") ─────────────
// Two parts, one vocabulary.
//   (A) STATIC  node hostv2/scripts/shouldClick.mjs [--json] [--show=N]
//       Derives the nouns from the ONE label source (src/lib/sectionDirectory.js labels + the part words), then lists every copy literal in
//       hostv2/src and src/lib that names one of them in a REFERENCE phrase ("Open vendors", "see Money", "your Guests list", "N late").
//       A static hit is a LEAD, not a finding: whether the screen draws it as a control is decided by (B).
//   (B) DYNAMIC e2e/_shouldClickScan.spec.mjs imports PROBE below and runs it on every screen in a real browser (390, 820 touch, 1440;
//       dark and light; brunch, couples trip, group trip, wedding, a seeded plan with late rows and unseated guests). For each text node that
//       matches a noun / count / phone / email / URL / date / address / dash pattern it finds the nearest interactive ancestor
//       (a, button, input, select, summary, [role=button|link|tab|menuitem], [tabindex], [data-door]); a node with none is a DEAD REFERENCE
//       candidate. Every element that looks clickable (cursor:pointer on a non-control, an underlined non-link, an <a> with no href) is a
//       FALSE AFFORDANCE candidate. A sample of both is CLICKED and the page diffed (href, dialogs, focus, text): nothing changed = confirmed.
// Classes: 1 dead reference, 2 false affordance, 3 fine (informational; the reason is recorded).
// Nothing is sent, bought or deleted: made-up plans, the mock API, and a click is never aimed at a control (only at plain text).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');

/** The nouns of the app, read from the label source (never typed here a second time) plus the entity words a host says. */
export function nouns() {
  const s = fs.readFileSync(path.join(REPO, 'src/lib/sectionDirectory.js'), 'utf8');
  const labels = [...s.matchAll(/label: '([^']+)'/g)].map((m) => m[1].replace(/’/g, "'"));
  const words = new Set();
  for (const l of labels) for (const w of l.split(/[^A-Za-z'-]+/)) if (w.length > 3 && !/^(your|that|with|what|where|they|them|this|from|every|order|steps|plan|the|and|for|who's|you're|make|could|wrong|split|costs|share|helpers|gear|going|hiring|people|getting|here|around|pays|days|calls|owed)$/i.test(w)) words.add(w.toLowerCase());
  // the entities a plan names that are not a section title
  for (const w of ['guest', 'guests', 'seat', 'seats', 'vendor', 'vendors', 'invite', 'invites', 'deposit', 'rsvp', 'receipt', 'lodging', 'flight', 'flights', 'message', 'messages', 'co-host', 'co-hosts', 'settings', 'calendar', 'money', 'budget', 'checklist', 'venue', 'booking', 'bookings', 'family', 'day-of']) words.add(w);
  return [...words].sort();
}

/** The section labels, as the host reads them (multi-word or capitalized; the single common words are covered by verbNoun). */
export function labelPhrases() {
  const s = fs.readFileSync(path.join(REPO, 'src/lib/sectionDirectory.js'), 'utf8');
  return [...new Set([...s.matchAll(/label: '([^']+)'/g)].map((m) => m[1].replace(/’/g, "'")))].filter((l) => l.length > 6 && l !== 'Messages' && l !== 'Calendar');
}

/** The reference phrases that say "go there": a verb or "your/the" before a noun, or a count before a state word. */
export function referenceRegexes(ns = nouns()) {
  const N = ns.map((w) => w.replace(/[-]/g, '[- ]')).join('|');
  return {
    verbNoun: new RegExp('\\b(open|see|view|go to|check|add|choose|pick|seat|fix|review|set|update|use|tap|visit|finish|answer)\\s+(your\\s+|the\\s+|a\\s+|an\\s+|all\\s+)?(' + N + ')\\b', 'i'),
    // a literal that says a screen's FULL label from the one label source ("Your money", "Guests & invite", "You & settings"): it names a place
    labelPhrase: new RegExp('\\b(' + labelPhrases().map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b'),
    count: /\b\d+\s+(late|unseated|overdue|left|waiting|open|to go|done|unpaid|owed|missing|unanswered|still)\b|\b\d+\s+of\s+\d+\b/i,
  };
}

const walk = (dir, exts) => {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (['node_modules', '__tests__', 'assets', 'dist', 'playbooks'].includes(e.name)) continue; out.push(...walk(p, exts)); }
    else if (exts.some((x) => e.name.endsWith(x)) && !/\.(test|spec)\./.test(e.name)) out.push(p);
  }
  return out;
};

/** (A) the static lead list: [{ file, line, kind, text, inControl }]. */
export function staticLeads() {
  const rx = referenceRegexes();
  const files = [...walk(path.join(REPO, 'hostv2/src'), ['.jsx', '.js']), ...walk(path.join(REPO, 'src/lib'), ['.js'])];
  const leads = [];
  for (const f of files) {
    const rel = path.relative(REPO, f).split(path.sep).join('/');
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((ln, i) => {
      const t = ln.trim();
      if (!t || /^(\/\/|\*|\/\*)/.test(t) || /^import /.test(t)) return;
      const lits = [...ln.matchAll(/(['"`])((?:\\.|(?!\1).){12,})\1|>([^<>{}]{12,})</g)].map((m) => m[2] || m[3]).filter(Boolean);
      for (const lit of lits) {
        if (!/\s/.test(lit)) continue;
        if (/\bclassName\b|^[.#\[]|=>|\bvar\(|[{};]\s*$|^\s*[{}()\[\]]/.test(lit)) continue;
        for (const [kind, re] of Object.entries(rx)) if (re.test(lit)) { leads.push({ file: rel, line: i + 1, kind, text: lit.slice(0, 140), inControl: /<(button|a)\b|onClick=/.test(ln) }); break; }
      }
    });
  }
  return leads;
}

// ─── (B) THE IN-PAGE PROBE ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Passed to page.evaluate(PROBE, { nounSrc }). Pure DOM reads, nothing is clicked here. Returns { refs, looks, layer }.
//   refs   text nodes that name something (noun / count / phone / email / URL / date / address / dash) and what holds them
//          (holder: 'control' = fine, 'none' = dead-reference candidate, 'mouse' = a cursor:pointer wrapper with no role: mouse-only)
//   looks  elements drawn as clickable: cursor:pointer on a non-control, underline on a non-link, an <a> without href
export const PROBE = ({ nounSrc }) => {
  const NOUN = new RegExp('\\b(' + nounSrc + ')\\b', 'i');
  const PATTERNS = [
    ['phone', /\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/], ['email', /[\w.+-]+@[\w-]+\.[\w.-]+/], ['url', /\bhttps?:\/\/\S+|\bwww\.\S+/i],
    ['address', /\b\d{1,5}\s+[A-Z][\w.]*(\s+[A-Z][\w.]*)?\s+(St|Street|Ave|Avenue|Rd|Road|Ct|Court|Dr|Drive|Ln|Lane|Blvd|Way|Pl)\b/],
    ['count', /\b\d+\s+(late|unseated|overdue|left|waiting|open|to go|done|unpaid|owed|missing|unanswered|still|vendors?|guests?|seats?|tables?|steps?|tasks?|people|messages?|bookings?|stays?)\b|\b\d+\s+of\s+\d+\b/i],
    ['date', /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/],
    ['dash', /^[—–]$/],
    ['noun', NOUN],
  ];
  const CONTROL = 'a[href], button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], [tabindex]:not([tabindex="-1"]), [data-door]';
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return el.getClientRects().length && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && r.width > 0 && r.height > 0; };
  const hiddenUp = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05 || e.hasAttribute('inert') || e.getAttribute('aria-hidden') === 'true') return true; } return false; };
  const tops = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .sheet')].filter(vis);
  const root = tops.length ? tops[tops.length - 1] : document.body;
  const path = (el) => { const p = []; for (let e = el; e && e !== document.body && p.length < 4; e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')); return p.join('>'); };
  const refs = []; const looks = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t) continue;
    const el = n.parentElement; if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'OPTION', 'TITLE'].includes(el.tagName) || !vis(el) || hiddenUp(el)) continue;
    const hit = PATTERNS.find(([, re]) => re.test(t)); if (!hit) continue;
    const ctl = el.closest(CONTROL);
    let holder = ctl ? 'control' : (el.closest('h1, h2, h3, .lt, .psh, .ltrow, #sheet-title, [role="heading"]') ? 'title' : 'none'); let mouse = null;
    if (!ctl) { for (let e = el; e && e !== root; e = e.parentElement) { if (getComputedStyle(e).cursor === 'pointer') { holder = 'mouse'; mouse = path(e); break; } } }
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
    refs.push({ kind: hit[0], text: t.slice(0, 90), holder, mouse, tag: el.tagName.toLowerCase(), path: path(el), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), editable: !!el.closest('textarea, [contenteditable="true"], input') });
  }
  for (const el of root.querySelectorAll('*')) {
    if (!vis(el) || hiddenUp(el)) continue;
    const cs = getComputedStyle(el); const tag = el.tagName.toLowerCase();
    const own = [...el.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim()).map((c) => c.textContent.trim()).join(' ');
    const isControl = el.matches(CONTROL);
    const why = [];
    const parentPointer = el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer';
    if (!isControl && cs.cursor === 'pointer' && !parentPointer && (own || el.querySelector('svg,img'))) why.push('cursor');
    if (!isControl && own && /underline/.test(cs.textDecorationLine) && tag !== 'abbr') why.push('underline');
    if (tag === 'a' && !el.getAttribute('href')) why.push('a-no-href');
    if (!why.length) continue;
    if (el.parentElement && el.parentElement.closest(CONTROL)) continue;
    const r = el.getBoundingClientRect();
    looks.push({ why: why.join('+'), tag, text: (el.getAttribute('aria-label') || own || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70), path: path(el), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), role: el.getAttribute('role'), tabindex: el.getAttribute('tabindex') });
  }
  // class 4, UNLABELED ICON CONTROL (owner 12/15 19:38, the Calendar "+"): a button or link with no visible word, only a glyph. Is it named for a reader (aria-label), and does it say anything to a sighted host (title)?
  const icons = [];
  for (const el of root.querySelectorAll('button, a[href], [role="button"]')) {
    if (!vis(el) || hiddenUp(el)) continue;
    const word = (el.innerText || '').replace(/\s+/g, ' ').trim().replace(/[\u2022\u00b7\u22ef\u2026+\u2212\u2715\u00d7\u203a\u2039\u2190\u2192\u2191\u2193-]/g, '').trim();
    if (word.length > 1 || !(el.querySelector('svg, img, i') || /^[+\u2212\u22ef\u2026\u00d7\u2715\u203a\u2039x?i]$/.test((el.innerText || '').trim()) || !word)) continue;
    const r = el.getBoundingClientRect();
    icons.push({ aria: el.getAttribute('aria-label') || '', title: el.getAttribute('title') || '', glyph: (el.innerText || '').trim().slice(0, 4), path: path(el), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) });
  }
  return { refs, looks, icons, layer: root === document.body ? 'page' : 'layer' };
};

/** The state a click must change to count as "did something". Runs in the page. */
export const SNAP = () => {
  const a = document.activeElement;
  const dlg = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .sheet')].filter((e) => e.getClientRects().length).length;
  let h = 0; const s = document.body.innerText; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const tab = document.querySelector('[data-shell-tab][aria-selected="true"], [data-shell-tab][aria-current]');
  return { href: location.href, dlg, focus: a && a !== document.body ? a.tagName + (a.id || '') + (a.getAttribute('aria-label') || '') : '', text: h, tab: tab ? tab.textContent : '' };
};
export const changed = (a, b) => ['href', 'dlg', 'focus', 'text', 'tab'].some((k) => a[k] !== b[k]);

// ─── THE REPORT: merge every cell's rows into one finding per source string ─────────────────────────────────────────────────────────────────
// node scripts/shouldClick.mjs --report <dir>   (the dir the spec wrote scan-*.json into). One finding per (class, kind, text with digits as #, last path
// segment), with the count of screens and cells it appears on and a sample screen. Severity: high = a count, phone, email, URL or address that is plain
// text, or a look-alike that does nothing; med = a name or a dash a value could fill, or a mouse-only control; low = a date or sentence copy.
export function report(dir) {
  const rows = fs.readdirSync(dir).filter((f) => /^scan-.*\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const n = (t) => String(t).replace(/\d+/g, '#').replace(/\s+/g, ' ').toLowerCase().slice(0, 60);
  const out = new Map(); let fine = 0;
  for (const r of rows) {
    if (r.type === 'unreached') continue;
    let cls = null; let sev = 'low'; let why = '';
    if (r.type === 'ref') {
      if (r.holder === 'control' || r.holder === 'title') { fine++; continue; }
      if (r.holder === 'mouse') { cls = '3 mouse-only'; sev = 'med'; why = 'a cursor:pointer wrapper with no role or tabindex: no keyboard or VoiceOver door'; }
      else if (r.click === 'changed') { cls = '3 mouse-only'; sev = 'med'; why = 'nothing marks it, but a click does something'; }
      else if (['phone', 'email', 'url', 'address'].includes(r.kind)) { cls = '1 dead reference'; sev = 'high'; why = r.kind + ' shown as plain text'; }
      else if (r.kind === 'count') { cls = '1 dead reference'; sev = r.text.length <= 45 ? 'high' : 'med'; why = r.text.length <= 45 ? 'a count with no list behind it' : 'a count inside a sentence with no list behind it'; }
      else if (r.kind === 'dash') { cls = '1 dead reference'; sev = 'med'; why = 'a dash where a value could be added'; }
      else if (r.kind === 'date') { cls = '1 dead reference'; sev = 'low'; why = 'a date that could open its day'; }
      else if (r.text.length <= 30) { cls = '1 dead reference'; sev = 'med'; why = 'a short label that names a part'; }
      else { cls = '3 fine'; why = 'sentence copy; the noun is not the point of the line'; }
    } else if (r.type === 'look') {
      if (r.click === 'covered-by-control') { fine++; continue; }
      if (r.click === 'nothing') { cls = '2 false affordance'; sev = 'high'; why = 'drawn clickable (' + r.kind + '), a click changes nothing'; }
      else if (r.click === 'changed') { cls = '3 mouse-only'; sev = (r.role || r.tabindex != null) ? 'low' : 'med'; why = 'works by mouse; ' + ((r.role || r.tabindex != null) ? 'has a role' : 'no role or tabindex, so the keyboard cannot reach it'); }
      else { cls = '2 false affordance (untested)'; sev = 'med'; why = 'drawn clickable (' + r.kind + '), not click-tested here'; }
    }
    if (!cls) continue;
    const key = [cls, r.kind, n(r.text), String(r.path).split('>').pop()].join('|');
    const f = out.get(key) || { cls, sev, kind: r.kind, text: r.text, path: r.path, why, screens: new Set(), cells: new Set(), sample: r.screen, cell: r.cell, w: r.w, h: r.h };
    f.screens.add(r.screen); f.cells.add(r.cell); out.set(key, f);
  }
  const ic = new Map();
  for (const r of rows) if (r.type === 'icon') {
    const named = !!r.aria; const key = [r.aria || r.glyph, String(r.path).split('>').pop()].join('|');
    const f = ic.get(key) || { cls: '4 unlabeled icon', sev: r.title ? 'low' : 'med', kind: 'icon', text: (r.aria || '(no aria-label) ' + r.glyph), path: r.path, why: 'a glyph with no visible word' + (named ? '; aria-label "' + r.aria + '"' : '; NO aria-label') + (r.title ? '; has a title' : '; no title'), screens: new Set(), cells: new Set(), sample: r.screen, cell: r.cell };
    if (!named) f.sev = 'high'; f.screens.add(r.screen); f.cells.add(r.cell); ic.set(key, f);
  }
  out.forEach((v, k) => v); for (const [k, v] of ic) out.set('ic|' + k, v);
  return { rows: rows.length, fine, findings: [...out.values()].sort((a, b) => ({ high: 0, med: 1, low: 2 }[a.sev] - { high: 0, med: 1, low: 2 }[b.sev]) || b.screens.size - a.screens.size) };
}

// ─── CLI: the static part ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--report')) {
  const r = report(process.argv[process.argv.indexOf('--report') + 1]);
  const by = {}; for (const f of r.findings) by[f.cls + ' / ' + f.sev] = (by[f.cls + ' / ' + f.sev] || 0) + 1;
  console.log('rows ' + r.rows + ', fine (inside a control) ' + r.fine + ', findings ' + r.findings.length); console.log(JSON.stringify(by, null, 1));
  if (process.argv.includes('--json')) console.log(JSON.stringify(r.findings.map((f) => ({ ...f, screens: [...f.screens], cells: [...f.cells] })), null, 1));
  else for (const f of r.findings) console.log([f.cls, f.sev, f.kind, JSON.stringify(f.text), f.screens.size + ' screens/' + f.cells.size + ' cells', f.sample, f.path].join(' | '));
} else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const leads = staticLeads();
  const outOf = leads.filter((l) => !l.inControl);
  if (process.argv.includes('--json')) console.log(JSON.stringify({ nouns: nouns(), leads }, null, 1));
  else {
    const byFile = {}; for (const l of outOf) byFile[l.file] = (byFile[l.file] || 0) + 1;
    const byKind = {}; for (const l of outOf) byKind[l.kind] = (byKind[l.kind] || 0) + 1;
    console.log('nouns derived from the label source: ' + nouns().length);
    console.log('static leads: ' + leads.length + ' (' + outOf.length + ' outside an obvious control)');
    console.log('by kind: ' + JSON.stringify(byKind));
    console.log('top files: ' + JSON.stringify(Object.entries(byFile).sort((a, b) => b[1] - a[1]).slice(0, 12)));
    const n = Number((process.argv.find((a) => a.startsWith('--show=')) || '--show=0').slice(7));
    for (const l of outOf.slice(0, n)) console.log(l.file + ':' + l.line + ' [' + l.kind + '] ' + l.text);
  }
}
