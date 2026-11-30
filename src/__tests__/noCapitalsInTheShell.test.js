// ─── NO CAPITALS IN THE SHELL (type parity follow-up, UX_12 §4, 11/30/2026) ──
//
// #369 put the shell on one sans scale with no capitals, and its e2e walk
// (hostv2/e2e/typeParity.spec.mjs) reads every screen a host walks. 32
// `text-transform:uppercase` rules were left behind on surfaces that walk does
// not reach: the reveal, the print sheet, the sweep card, the people roster,
// the lodging fields and more. An e2e walk cannot visit every one of them, so
// this reads the stylesheet itself: a rule that sets capitals fails here
// wherever it renders.
//
// THE ONE EXCEPTION is the guest's invite paper. It is the host's stationery,
// shown as the guest sees it; its masthead, labels and wordmark are the
// invitation's own design, as its serif is (typeParity's STATIONERY list).
const fs = require('fs');
const path = require('path');

const CSS = path.resolve(__dirname, '../..', 'hostv2/src/styles.css');
const STATIONERY = /^\.inv2[-\s.]/;

// Every rule whose declarations set capitals or small capitals.
const capitalRules = (css) => {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(src))) {
    if (!/text-transform\s*:\s*uppercase|font-variant(-caps)?\s*:\s*[^;]*(small-caps|all-small-caps|petite-caps|unicase|titling-caps)/.test(m[2])) continue;
    out.push(m[1].trim().replace(/\s+/g, ' '));
  }
  return out;
};

// The same rule in the components: an inline `textTransform: 'uppercase'`, a
// CSS string inside a component, or a label typed in capitals. Abbreviations
// read as letters (RSVP, QR, PDF …) are not styling and are allowed.
const SRC = path.resolve(__dirname, '../..', 'hostv2/src');
const ABBR = new Set(['RSVP', 'RSVPS', 'QR', 'PDF', 'CSV', 'ICS', 'BYOB', 'USA', 'FAQ', 'TBD', 'DMV', 'ID', 'OK', 'AM', 'PM', 'AI', 'US', 'TX', 'VA', 'DJ', 'ASAP', 'URL', 'SMS', 'API', 'DIY', 'HOA', 'ZIP', 'EV', 'GPS']);
const componentCapitals = (name, src) => {
  const out = [];
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    // Comments are not on screen; STATUS_WORD is the confidence engine's input
    // vocabulary (confidenceFor), never rendered as written.
    const code = line.replace(/\{?\/\*.*?\*\/\}?/g, '').replace(/\{?\/\*.*$/, '').replace(/\/\/.*$/, '');
    if (/const STATUS_WORD = /.test(code)) return;
    if (/textTransform\s*:\s*['"]uppercase|text-transform\s*:\s*uppercase/.test(code)) out.push(`${name}:${i + 1} sets uppercase`);
    // Words typed in capitals: a JSX text node, or a quoted label of two or more capital words.
    const texts = [...code.matchAll(/>\s*([^<>{}]*[A-Z]{3,}[^<>{}]*)\s*</g)].map((m) => m[1])
      .concat([...code.matchAll(/'([A-Z][A-Z’'?,&·:—-]*(?: [A-Z][A-Z’'?,&·:—-]*)+)'/g)].map((m) => m[1]));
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

describe('the shell sets no capitals', () => {
  test('no component sets uppercase inline or types a label in capitals', () => {
    const files = fs.readdirSync(SRC).filter((f) => /\.(jsx|js)$/.test(f) && !/^InviteV2|^inv2/i.test(f));
    const found = files.flatMap((f) => componentCapitals(f, fs.readFileSync(path.join(SRC, f), 'utf8')));
    expect(found).toEqual([]);
  });

  test('no rule outside the guest invite paper sets uppercase or small caps', () => {
    const found = capitalRules(fs.readFileSync(CSS, 'utf8'))
      .flatMap((sel) => sel.split(',').map((s) => s.trim()))
      .filter((s) => !STATIONERY.test(s));
    expect(found).toEqual([]);
  });

  test('the detector bites (guard against a dead gate)', () => {
    expect(capitalRules('.a{ text-transform:uppercase }')).toEqual(['.a']);
    expect(capitalRules('.b{ font-variant-caps:all-small-caps }')).toEqual(['.b']);
    expect(capitalRules('/* .c{ text-transform:uppercase } */ .d{ text-transform:none }')).toEqual([]);
    expect(STATIONERY.test('.inv2-eyebrow')).toBe(true);
    expect(STATIONERY.test('.inv2 .inv2-sheet .x')).toBe(true);
    expect(STATIONERY.test('.ivd-cap')).toBe(false);
    expect(componentCapitals('x', "<p className=\"a\">WHERE EVERYONE STAYS</p>")).toHaveLength(1);
    expect(componentCapitals('x', "<Panel label={'MAKE THE CALL'}>")).toHaveLength(1);
    expect(componentCapitals('x', "<b>RSVP by Friday</b><span>QR</span>")).toHaveLength(0);
    expect(componentCapitals('x', "style={{ textTransform: 'uppercase' }}")).toHaveLength(1);
    expect(componentCapitals('x', "{/* THE INVITE'S MESSAGE moved */}")).toHaveLength(0);
    expect(componentCapitals('x', '<p className="a">\n  WHERE EVERYONE STAYS\n</p>')).toHaveLength(1);
    expect(componentCapitals('x', 'a comment line:\n  WHAT CHANGED, AND WHY')).toHaveLength(0);
  });
});
