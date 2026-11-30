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
  });
});
