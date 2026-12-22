// ─── THE SINGLE-SOURCE CENSUS (owner 12/15/2026: "remember single sources. we shouldn't be pulling the same answers from different places.") ───
// A RATCHET, not a rule of nature. Each fact below has ONE home (named in HOMES). This script counts the places that
// restate the fact instead of reading it, per file, and test/singleSourceRatchets.test.mjs fails when a count goes UP
// or a new file starts restating one. The baseline (test/singleSourceBaseline.json) is the grandfather list: the
// copies that exist today. It only ever shrinks: `node scripts/singleSourceCensus.mjs --write` refuses to raise a count.
// Nothing here reads a screen; it reads source text, so it proves where a fact is derived, not what it shows
// (e2e/oneValueEverySurface.spec.mjs does the second half).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATUS_FACTS, writeScanSources } from '../../src/lib/statusBasis.js';
import { sectionLabels } from './sectionLabels.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
export const BASELINE = path.join(HERE, '..', 'test', 'singleSourceBaseline.json');

export const HOMES = {
  sectionLabelLiterals: 'src/lib/sectionDirectory.js (sectionGroups) names every plan door; read label, never retype it',
  localMoneyHelpers: 'src/lib/currency.js (formatCurrency / formatMoney)',
  utcToday: 'src/lib/dates.js (localISO / getToday): toISOString() is UTC, a different "today" after about 7 PM in US time zones',
  rawCustomEventsKey: 'src/lib/customEventStore.js (LS_CUSTOMS)',
  labelMapsInHostv2: 'one map per concept; KEY_WORDS and PART_TITLE name plan parts today besides the one home, hostv2/src/partTitle.js (AREA_LABELS, read through partTitle(event, key); moved there 12/17/2026, P2-3, so it is not counted as a copy)',
  hexInCss: 'hostv2/src/neuTokens.json via theme.js (var(--neu-*))',
  hexInJs: 'hostv2/src/theme.js and neuTokens.json',
  pxFontSizeCss: 'the --t-* type tokens',
  motionLiterals: 'the --ms-* duration and --ease-* easing tokens (src/design/tokens.js via theme.js; neuTokens.json motion): a literal 220ms or cubic-bezier( in a transition or animation is a second answer to "how long"',
  dotColorDeclarations: 'hostv2/src/neu-dot.css: --neu-dot-<state> / --neu-dot-bead / --neu-dot-<state>-shadow (neuTokens.dot via theme.js). CENSUS SCOPE EXTENDED 12/15/2026 19:37 (owner: "some amber dots don\'t match across app"): a status dot is painted there and nowhere else',
  claimBasisProof: 'src/lib/statusBasis.js (settleClaim): a status value is written WITH its basis (act | evidence | host_claim | inferred) in the same patch. Counts direct writes to the registered status fields (STATUS_FACTS) anywhere else, per "family @ file"; today\'s writers are the grandfather list P0-2 S1-S9 retire. Never --force this one',
  retailerSearchUrls: 'src/lib/retailers.js (RETAILERS, KIND_DEFAULTS, retailLinks): a retailer\'s search-URL template, and which retailers serve which kind of item, are written there and nowhere else (P4-1, 12/17/2026, findings #312-#314). Counts a template for a known retailer outside it; frozen src/App.js is the grandfather list. Cited product pages in src/lib/knowledge are sources, not link builders, and are not counted',
  importantInCss: 'the cascade: one rule per look, ordered by specificity and @layer, never by !important. Counts `!important` in hostv2/src/*.css per file; a fix that wins by !important is a second answer to "which rule paints this". Today\'s count is the grandfather list: it only falls (12/22/2026)',
  e2eNotedFlagLiterals: 'src/lib/dietRows.js (NOTED_BOTH / NOTED_NONE / NOTED_ALLERGIES, reached through e2e/rootLibKit.mjs): a spec seeds the noted flags by importing them, not by typing `dietaryNoted: true, allergiesNoted: true` again. Counts the typed `allergiesNoted:` in hostv2/e2e per file; today\'s files are the grandfather list (12/22/2026)',
  handBuiltAnswerRows: 'the shared answer renderers (HostShellV2.jsx decision options, parity/askKit.jsx): an answer row is a .decopt / .confrow / .optrow drawn there once. Counts className="...decopt|confrow|optrow" elements per file; the hand-built ones (the COI, conflict and caterer-mismatch rows, TripFlights) are the grandfather list. A new one fails (12/22/2026)',
  venueKindKeys: 'HostShellV2.jsx renderVenueKindMinis: the venue-kind mini keys (private home / venue / ...) are drawn by that one function; the two sites that drew them by hand (the hero\'s editor, the Venue sheet) call it (12/22/2026). Counts className="kind-keys" per file',
  placeholderWords: 'src/lib/partPath.js (emptyLine): an unanswered row says its own question (step.ask) or nothing; no page writes "Not yet" / "Not set" itself. State words live in statusLegend',
};
// The words an unanswered row used to say in place of a question (owner, 12/16/2026). Whole string literals only: '—' (a numeric
// tile's dash, the meal sentinel) and 'Pending' (the RSVP value) are data, not copy, and are left out on purpose.
// A search-URL TEMPLATE for a retailer (not a cited product page): host + a search path.
export const RETAILER_SEARCH_RE = /(?:amazon|walmart|target|instacart|totalwine|costco|harristeeter|kroger|kingsoopers)\.com\/(?:search\?|s\?|s\/|q\/|CatalogSearch|store\/s\?|alm\/storefront)/g;
export const PLACEHOLDER_WORDS = ['Not yet', 'Not set yet', 'Not set', 'None yet', 'Nothing yet', 'Not noted yet', 'Not booked yet', 'Nothing booked yet', 'Nothing to buy yet', 'No one yet', 'Not decided', 'TBD'];

const walk = (dir, exts, skip = []) => {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (['node_modules', '__tests__', 'playbooks', 'assets', 'dist', 'build'].includes(e.name)) continue; out.push(...walk(p, exts, skip)); }
    else if (exts.some((x) => e.name.endsWith(x)) && !/\.test\./.test(e.name) && !skip.includes(e.name)) out.push(p);
  }
  return out;
};
const rel = (p) => path.relative(REPO, p).split(path.sep).join('/');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const tally = (files, fn, { comments = true } = {}) => {
  const out = {};
  for (const f of files) {
    let s = fs.readFileSync(f, 'utf8');
    if (comments) s = stripComments(s);
    const n = fn(s, f);
    if (n > 0) out[rel(f)] = n;
  }
  return out;
};
// MOTION LITERALS (owner 12/15/2026, motion round 1): every duration (.2s, 140ms) and easing (cubic-bezier(, ease-out, linear, steps() written inside a
// transition or animation declaration instead of read from var(--ms-*) / var(--ease-*). var(...) is blanked first so a token with a fallback is not a literal.
export const motionLiteralsIn = (s) => {
  let n = 0;
  for (const m of s.matchAll(/(?<![\w-])(?:transition|animation)(?:-duration|-timing-function)?\s*:\s*([^;{}]*)/g)) {
    const d = m[1].replace(/var\((?:[^()]|\([^()]*\))*\)/g, ' ');
    n += (d.match(/(?<![\w.-])(?:\d*\.\d+|[1-9]\d*)m?s(?![\w-])/g) || []).length;
    n += (d.match(/cubic-bezier\(|steps\(|(?<![\w-])(?:ease-in-out|ease-in|ease-out|ease|linear)(?![\w-])/g) || []).length;
  }
  return n;
};
// A status dot painted outside the recipe: a rule that fills a round or glowing thing with a status color token (needs/done/now, or the older ok/warn/accent aliases).
const DOT_COLOR = /var\(--(neu-status-(needs|done|now)|neu-done|neu-c-led-(warn|ok)|neu-c-warn-light|neu-c-ok|warn|ok)\b/;
const normSel = (x) => x.replace(/\s+/g, ' ').trim().replace(/^(\[data-neu\])+\s*/, '');
const RECIPE = fs.readFileSync(path.join(HERE, '..', 'src', 'neu-dot.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
const RECIPE_SELS = new Set([...RECIPE.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/).map(normSel)));
const dotDecls = (s) => {
  let n = 0;
  for (const m of s.replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const body = m[2]; const bg = body.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/);
    if (!bg || !DOT_COLOR.test(bg[1]) || /gradient|url\(/.test(bg[1]) || /pulse-line|conflictbar|\bbar\b|meter/.test(m[1])) continue;
    if (m[1].split(/,(?![^(]*\))/).every((x) => RECIPE_SELS.has(normSel(x)))) continue;   // the recipe repaints it (neu-dot.css, !important): the old declaration is a dead fallback, not a second source
    if (/border-radius\s*:\s*(50%|var\(--neu-r-pill)/.test(body) || /box-shadow\s*:[^;]*0 0 \d/.test(body)) n++;
  }
  return n;
};
// CLAIM BASIS PROOF (plan P0-2, S0, 12/16/2026): per "family @ file", how many places write a registered status field directly
// instead of through settleClaim. The patterns live in the registry (writeScanSources) so a family added there is scanned here. It
// counts source text, so it is a ratchet and not a proof of runtime behavior: it can over-count a destructured read (`{ foodGot: got }`),
// which only means a baseline entry is a little high, never that a write slips by.
const CLAIM_SCAN = Object.keys(STATUS_FACTS).map((fam) => ({ fam, res: writeScanSources(fam).map((src) => new RegExp(src, 'g')) }));
export const claimWritesIn = (s) => {
  const out = {};
  for (const { fam, res } of CLAIM_SCAN) { const n = res.reduce((a, re) => a + (s.match(re) || []).length, 0); if (n > 0) out[fam] = n; }
  return out;
};
export const claimBasisProofIn = (files) => {
  const out = {};
  for (const f of files) {
    if (rel(f) === 'src/lib/statusBasis.js') continue;   // the builder and its registry are the one sanctioned home
    for (const [fam, n] of Object.entries(claimWritesIn(stripComments(fs.readFileSync(f, 'utf8'))))) out[fam + ' @ ' + rel(f)] = n;
  }
  return out;
};
const count = (s, re) => (s.match(re) || []).length;
// An answer row typed by hand: a className naming .decopt / .confrow / .optrow (not .decopt-main and the like), once per element.
export const ANSWER_ROW_RE = /className=(?:"[^"]*|\{'[^']*|\{"[^"]*)(?<![\w-])(?:decopt|confrow|optrow)(?![\w-])/g;
export const NOTED_FLAG_RE = /\ballergiesNoted\s*:/g;

export { sectionLabels };

export function census() {
  const JS = [...walk(path.join(REPO, 'hostv2/src'), ['.js', '.jsx']), ...walk(path.join(REPO, 'src/lib'), ['.js', '.mjs', '.jsx'])];
  const HOSTV2_JS = JS.filter((f) => rel(f).startsWith('hostv2/src/'));
  const CSS = walk(path.join(REPO, 'hostv2/src'), ['.css']);
  const labels = sectionLabels().filter((l) => / /.test(l)).map((l) => l.replace(/’/g, "'"));
  const esc = (l) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]");
  const labelRe = labels.map((l) => new RegExp('([\'"`>])' + esc(l) + '([\'"`<])', 'g'));
  return {
    _labels: labels,
    sectionLabelLiterals: tally(JS.filter((f) => rel(f) !== 'src/lib/sectionDirectory.js'), (s) => labelRe.reduce((n, re) => n + count(s, re), 0)),
    localMoneyHelpers: tally(JS.filter((f) => rel(f) !== 'src/lib/currency.js'), (s) => count(s, /(?:const|function)\s+(?:money|usd|fmtMoney|fmtUsd|dollars|fmtDollars|money0|formatMoney)\b/g)),
    utcToday: tally(JS, (s) => count(s, /toISOString\(\)\s*\.(?:slice|substring)\(\s*0\s*,\s*10\s*\)/g)),
    rawCustomEventsKey: tally(JS.filter((f) => rel(f) !== 'src/lib/customEventStore.js'), (s) => count(s, /['"`]ngw-hostv2-custom-events['"`]/g)),
    labelMapsInHostv2: tally(HOSTV2_JS.filter((f) => rel(f) !== 'hostv2/src/partTitle.js'), (s) => count(s, /^\s*(?:export\s+)?const\s+[A-Z][A-Z_]*(?:LABELS?|TITLES?|WORDS)\s*=\s*\{/gm)),
    hexInCss: tally(CSS, (s) => count(s, /#[0-9a-fA-F]{3,8}\b/g), { comments: false }),
    hexInJs: tally(HOSTV2_JS.filter((f) => rel(f) !== 'hostv2/src/theme.js'), (s) => count(s, /['"`]#[0-9a-fA-F]{3,8}['"`]/g)),
    motionLiterals: tally([...CSS, ...HOSTV2_JS.filter((f) => f.endsWith('.jsx'))], (s) => motionLiteralsIn(s), { comments: true }),
    // Walks past 'playbooks' (data), so the playbooks engine file and frozen App.js are added by name.
    retailerSearchUrls: tally([...JS.filter((f) => rel(f) !== 'src/lib/retailers.js' && !rel(f).startsWith('src/lib/knowledge/')), path.join(REPO, 'src/lib/playbooks/index.js'), path.join(REPO, 'src/App.js')], (s) => count(s, RETAILER_SEARCH_RE)),
    placeholderWords: tally(JS, (s) => count(s, new RegExp('[\'"`](?:' + PLACEHOLDER_WORDS.join('|') + ')[\'"`]', 'g'))),
    venueKindKeys: tally(HOSTV2_JS.filter((f) => f.endsWith('.jsx')), (s) => count(s, /className="kind-keys"/g)),
    importantInCss: tally(CSS, (s) => count(s, /!important/g)),
    e2eNotedFlagLiterals: tally(walk(path.join(REPO, 'hostv2/e2e'), ['.mjs']), (s) => count(s, NOTED_FLAG_RE), { comments: true }),
    handBuiltAnswerRows: tally(HOSTV2_JS.filter((f) => f.endsWith('.jsx')), (s) => count(s, ANSWER_ROW_RE)),
    claimBasisProof: claimBasisProofIn(JS),
    pxFontSizeCss: tally(CSS, (s) => count(s, /font-size:\s*[0-9.]+px/g), { comments: false }),
    dotColorDeclarations: tally(CSS.filter((f) => !/neu-dot\.css$/.test(f)), dotDecls, { comments: false }),
  };
}
export { dotDecls };
export const total = (m) => Object.values(m || {}).reduce((a, b) => a + b, 0);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const now = census();
  const { _labels, ...facts } = now;
  if (process.argv.includes('--write')) {
    const old = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
    // claimBasisProof is never forced: a raised count is a status write that skips settleClaim, not a reviewed exception.
    if (old && old.claimBasisProof) for (const [f, n] of Object.entries(facts.claimBasisProof || {})) if (n > (old.claimBasisProof[f] || 0)) { console.error(`refusing to raise claimBasisProof ${f}: ${old.claimBasisProof[f] || 0} -> ${n} (not forceable)`); process.exit(1); }
    if (old && !process.argv.includes('--force')) {
      for (const k of Object.keys(facts)) if (old[k]) for (const [f, n] of Object.entries(facts[k])) if (n > ((old[k] || {})[f] || 0)) { console.error(`refusing to raise ${k} ${f}: ${(old[k] || {})[f] || 0} -> ${n}`); process.exit(1); }
    }
    fs.writeFileSync(BASELINE, JSON.stringify(facts, null, 1) + '\n');
    console.log('baseline written');
  }
  for (const k of Object.keys(facts)) console.log(k.padEnd(24), String(total(facts[k])).padStart(5), 'in', String(Object.keys(facts[k]).length).padStart(3), 'files  home:', HOMES[k]);
  console.log('section labels read from sectionDirectory:', _labels.length);
}
