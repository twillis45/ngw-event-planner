// ─── A STATUS LOOK COMES FROM A DECLARED STATE, NEVER FROM TEXT OR A HAND-PICKED COLOR: THE CENSUS (owner 12/24/2026) ───
// "Can't read green well and I thought the in progress was in amber." The reveal's chip was colored by a regex over its own
// words; the same class lives in four shapes elsewhere. This reads source text only and counts each shape per file against
// test/statusLookKnown.json (an OWNED list: shrink-only, STANDARDS rule 8). A NEW offender fails, naming the file and the home.
// Home of the look: a state key (statusLegend.js STATUS) -> a dot (neu-dot.css) and ink (--neu-c-ink2); the word is the legend's.
//   css-style-attr   a CSS selector matching inline style TEXT ([style*="--warn"])
//   jsx-text-regex   a className / data-* decided by a regex .test() of display text
//   jsx-inline-color an inline status color: var(--ok|--warn|--danger|--danger-text) set from JS
//   legacy-status    the CRA shell's own status colors (src/**: statusColor, rowStatusVisual, STATUS_COLOR); donor-only, frozen
// Premise: each offender the spec named (SPEC-invite-and-status.md B, re-verified 12/24 on 619eaf489) is still found by text.
// Red-proof: put /need|await/i.test(prov) back in the reveal's data-state, or [style*="--warn"] in any new css, or lower a count and watch it fail.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const V2 = path.join(HERE, '..', 'src');
const LEGACY = path.join(HERE, '..', '..', 'src');
const KNOWN_FILE = path.join(HERE, 'statusLookKnown.json');
const known = JSON.parse(fs.readFileSync(KNOWN_FILE, 'utf8'));

const walk = (dir, exts, skip) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = path.join(dir, d.name);
  if (d.isDirectory()) return skip.test(p) ? [] : walk(p, exts, skip);
  return exts.some((e) => d.name.endsWith(e)) && !/\.test\./.test(d.name) ? [p] : [];
});
// parity/ holds askKit.jsx (named by the spec), so it is walked; only tests and node_modules are skipped.
const SKIP = /(^|\/)(__tests__|node_modules)(\/|$)/;

const SHAPES = {
  'css-style-attr': { root: V2, exts: ['.css'], line: /\[style\*=["']?[^\]]*--(warn|ok|danger)/ },
  'jsx-text-regex': { root: V2, exts: ['.jsx', '.js'], line: /(className|data-[\w-]+)=\{.*\/[^/\s*][^/\n]*\/[a-z]*\.test\(/ },
  'jsx-inline-color': { root: V2, exts: ['.jsx', '.js'], line: /var\(--(ok|warn|danger|danger-text)\)/ },
  'legacy-status': { root: LEGACY, exts: ['.js', '.jsx'], line: /\w*status\w*color\w*|rowStatusVisual/i },
};
const rel = (f) => path.relative(path.join(HERE, '..', '..'), f).split(path.sep).join('/');
const census = (shapes = SHAPES) => Object.fromEntries(Object.entries(shapes).map(([id, { root, exts, line }]) => {
  const per = {};
  for (const f of walk(root, exts, SKIP)) {
    const n = fs.readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && line.test(l)).length;
    if (n) per[rel(f)] = n;
  }
  return [id, per];
}));
// a probe of the three shapes the census must catch, fed through the same line tests (red-proof of the scanner itself)
const hits = (id, text) => text.split('\n').filter((l) => SHAPES[id].line.test(l)).length;

const now = census();
if (process.env.STATUS_LOOK_DUMP) fs.writeFileSync(process.env.STATUS_LOOK_DUMP, JSON.stringify(now, null, 1));

describe('status looks: counts only fall', () => {
  it('(premise) the census finds the sibling offenders the spec named, by their text', () => {
    expect(known.named.length).toBeGreaterThan(20);
    for (const n of known.named) {
      const text = fs.readFileSync(path.join(HERE, '..', '..', n.file), 'utf8');
      expect(text.includes(n.has), `${n.file}: "${n.has}" (spec line ${n.line})`).toBe(true);
      expect(now[n.shape][n.file] || 0, `${n.file} is counted under ${n.shape}`).toBeGreaterThan(0);
    }
  });
  it('(premise) every owned entry has an id, a cause class, an owner and says when it expires', () => {
    for (const [shape, e] of Object.entries(known.shapes)) {
      expect(e.cause.length, shape + ' cause').toBeGreaterThan(30);
      expect(e.owner, shape + ' owner').toBeTruthy();
      expect(Object.prototype.hasOwnProperty.call(e, 'expires'), shape + ' expires (a date, or null while the owner has not set one)').toBe(true);
    }
  });
  it('the scanner still catches each shape (so a zero is a real zero)', () => {
    expect(hits('css-style-attr', '.tag[style*="--warn"]{color:red}')).toBe(1);
    expect(hits('jsx-text-regex', `<div data-state={/need|await/i.test(prov) ? 'needs' : undefined}>`)).toBe(1);
    expect(hits('jsx-text-regex', `<p className={/doesn't|total loss/.test(r) ? 'x' : undefined}>`)).toBe(1);
    expect(hits('jsx-inline-color', `<b style={{ color: ok ? 'var(--ok)' : 'var(--warn)' }}>`)).toBe(1);
    expect(hits('legacy-status', 'statusColor: P.amber,')).toBe(1);
    expect(hits('jsx-text-regex', `<div data-state={st.state}>`)).toBe(0);
  });
  for (const shape of Object.keys(SHAPES)) {
    it(`${shape}: no file has more than the owned list, and no new file starts`, () => {
      const over = Object.entries(now[shape]).filter(([f, n]) => n > (known.shapes[shape].files[f] || 0)).map(([f, n]) => `${f} ${known.shapes[shape].files[f] || 0} -> ${n}`);
      expect(over, 'home: a declared state (statusLegend STATUS) -> the dot (neu-dot.css) + ink; never hand-pick a status color').toEqual([]);
    });
    it(`${shape}: a count that fell is lowered in test/statusLookKnown.json (shrink-only)`, () => {
      const stale = Object.entries(known.shapes[shape].files).filter(([f, n]) => (now[shape][f] || 0) < n).map(([f, n]) => `${f} ${n} -> ${now[shape][f] || 0}`);
      expect(stale, 'edit statusLookKnown.json in the same commit as the fix').toEqual([]);
    });
  }
});
