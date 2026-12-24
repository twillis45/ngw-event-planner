// ─── NO CAPITALS IN THE COMPONENTS (type parity follow-up, UX_12 §4, 11/30/2026) ──
//
// #369 put the shell on one sans scale with no capitals. Its e2e walk
// (hostv2/e2e/typeParity.spec.mjs) reads every screen a host walks, and
// hostv2/test/noEyebrowsInTheStylesheet.test.mjs (#373) holds styles.css to no
// capitals, no tracking and no side stripes. Neither sees capitals that live
// in the COMPONENTS: an inline `textTransform: 'uppercase'`, or a label typed
// in capitals ("WHERE EVERYONE STAYS", "MAKE THE CALL"), which renders as
// capitals whatever the stylesheet says. This reads hostv2/src's components
// for exactly that, and nothing the stylesheet guard already checks.
//
// The guest's invite paper (InviteV2) is the host's stationery and is left out,
// as its serif is (typeParity's STATIONERY list). Abbreviations read as letters
// (RSVP, QR, PDF …) are not styling and are allowed.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '../..', 'hostv2/src');
const ABBR = new Set(['RSVP', 'RSVPS', 'QR', 'PDF', 'CSV', 'ICS', 'BYOB', 'USA', 'FAQ', 'TBD', 'DMV', 'ID', 'OK', 'AM', 'PM', 'AI', 'US', 'TX', 'VA', 'DJ', 'ASAP', 'URL', 'SMS', 'API', 'DIY', 'HOA', 'ZIP', 'EV', 'GPS', 'BLS', 'CPI', 'USDA']);

const componentCapitals = (name, src) => {
  const out = [];
  const lines = src.split('\n');
  let inBlock = false;   // inside a /* … */ that spans lines
  lines.forEach((line, i) => {
    // Comments are not on screen; STATUS_WORD is the confidence engine's input
    // vocabulary (confidenceFor), never rendered as written.
    let rest = line;
    if (inBlock) {
      const end = rest.indexOf('*/');
      if (end < 0) return;
      inBlock = false; rest = rest.slice(end + 2);
    }
    rest = rest.replace(/\{?\/\*.*?\*\/\}?/g, '');
    const open = rest.search(/\/\*/);
    if (open >= 0) { inBlock = true; rest = rest.slice(0, open); }
    const code = rest.replace(/\/\/.*$/, '');
    if (/const STATUS_WORD = /.test(code)) return;
    if (/textTransform\s*:\s*['"]uppercase|text-transform\s*:\s*uppercase/.test(code)) out.push(`${name}:${i + 1} sets uppercase`);
    // Words typed in capitals: a JSX text node (a `>` that closes a tag: not the `>=` or `=>` operator, whose
    // right side is code like `named >= FIND_FROM && <input`), or a quoted label of two or more capital words.
    const texts = [...code.matchAll(/(?<![=>])>(?!=)\s*([^<>{}]*[A-Z]{3,}[^<>{}]*)\s*</g)].map((m) => m[1])
      .concat([...code.matchAll(/'([A-Z][A-Z’'?,&·:—-]*(?: [A-Z][A-Z’'?,&·:—-]*)+)'/g)].map((m) => m[1]));
    // A label built with the "·" separator, like 'BEHIND · ' + time (The Day,
    // 12/2/2026): a capital word inside it is a label typed in capitals.
    for (const m of code.matchAll(/'([^'\n]*·[^'\n]*)'/g)) {
      const caps = (m[1].match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !ABBR.has(w));
      if (caps.length) texts.push(caps.join(' '));
    }
    // JSX text on its own line, under an opening tag: <p className="x">\n  WORDS
    const prev = (lines[i - 1] || '').trim();
    if (/>$/.test(prev) && !/^\s*\{?\/\*/.test(prev) && /^[A-Z][A-Z’'?,&·:— -]+$/.test(code.trim())) texts.push(code.trim());
    for (const t of texts) {
      if (/[a-z]/.test(t)) continue;
      const words = t.match(/[A-Z]{2,}/g) || [];
      if (words.some((w) => !ABBR.has(w))) out.push(`${name}:${i + 1} "${t.trim().slice(0, 40)}"`);
    }
  });
  return out;
};

// STEP 1 OF THE LIB COPY (owner, 12/2/2026: "Yes, two steps for capitals"):
// "COMMONLY FORGOTTEN" led 86 shopping and checklist notes across the playbooks
// and the engines, and the host reads every one (The Day's "Buy ice" card, the
// shopping list). It is banned everywhere a host's words come from; step 2 takes
// the rest of src/lib's copy behind a ratchet.
const LIB = path.resolve(__dirname, '..', 'lib');
const walkJs = (d, out = []) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) { if (f !== '__tests__') walkJs(p, out); } else if (/\.(js|jsx)$/.test(f)) out.push(p);
  }
  return out;
};

describe('the lib copy says it in sentence case', () => {
  test('no "COMMONLY FORGOTTEN" anywhere a host’s words come from', () => {
    const found = [...walkJs(LIB), ...walkJs(SRC)]
      .flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => (/COMMONLY FORGOTTEN/.test(l) ? path.relative(path.resolve(__dirname, '../..'), f) + ':' + (i + 1) : null)))
      .filter(Boolean);
    expect(found).toEqual([]);
  });
});

describe('the components set no capitals', () => {
  test('no component sets uppercase inline or types a label in capitals', () => {
    const files = fs.readdirSync(SRC).filter((f) => /\.(jsx|js)$/.test(f) && !/^InviteV2|^inv2/i.test(f));
    const found = files.flatMap((f) => componentCapitals(f, fs.readFileSync(path.join(SRC, f), 'utf8')));
    expect(found).toEqual([]);
  });

  test('the detector bites (guard against a dead gate)', () => {
    expect(componentCapitals('x', "<p className=\"a\">WHERE EVERYONE STAYS</p>")).toHaveLength(1);
    expect(componentCapitals('x', "<Panel label={'MAKE THE CALL'}>")).toHaveLength(1);
    expect(componentCapitals('x', "<b>RSVP by Friday</b><span>QR</span>")).toHaveLength(0);
    expect(componentCapitals('x', "style={{ textTransform: 'uppercase' }}")).toHaveLength(1);
    expect(componentCapitals('x', "{/* THE INVITE'S MESSAGE moved */}")).toHaveLength(0);
    expect(componentCapitals('x', '<p className="a">\n  WHERE EVERYONE STAYS\n</p>')).toHaveLength(1);
    expect(componentCapitals('x', 'a comment line:\n  WHAT CHANGED, AND WHY')).toHaveLength(0);
    expect(componentCapitals('x', "{behind ? 'BEHIND · ' + t : t}")).toHaveLength(1);
    expect(componentCapitals('x', "' · NOW · you run this'")).toHaveLength(1);
    expect(componentCapitals('x', "'Behind · ' + t")).toHaveLength(0);
    expect(componentCapitals('x', "'RSVP · by Friday'")).toHaveLength(0);
    expect(componentCapitals('x', "{named >= FIND_FROM && <input />}")).toHaveLength(0);
    expect(componentCapitals('x', "{go(() => FIND_FROM) && <b>a</b>}")).toHaveLength(0);
    expect(componentCapitals('x', "/* a note:\n  '225 DAYS · RETIREMENT'\n*/ <p>Fine</p>")).toHaveLength(0);
  });
});
