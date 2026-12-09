// ─── THE GLYPH GATE: ONE FAMILY OF MARKS, AND A RATCHET TOWARD IT ────────────
//
// Glyph audit (owner, 12/7/2026) measured what the shell's marks are made of:
// the family (16 grid, 1.5 stroke, round caps, no fills, currentColor) lives in
// glyphs.jsx, and outside it sit hand-drawn <svg> on a 24 grid with six
// different strokes, and about 200 lines that use a TEXT CHARACTER as a mark (›
// for a route, ▾ for a fold, ✓ for done). A text character takes the font's
// weight, cannot take a tone token, is read aloud by some screen readers
// ("right-pointing single angle quotation mark"), and drifts from one OS to
// the next. This reads source only; it needs no browser.
//
//   (a) a MARK CHARACTER (✓ ✕ × › ‹ ▾ ▴ ▸ ⌄ ⌃ • ○ ✎ ⋯ ★ ✦) in a string, in JSX
//       text, or in a CSS `content`, per file;
//   (b) an inline <svg> element anywhere outside glyphs.jsx, per file.
//
// Both are RATCHETS against glyphGate.baseline.json, as tokenGate.test.mjs's
// are: a file's count may not rise, a file that was not there may not appear.
// A count that falls passes and prints the line to lower. The waves that
// migrate a surface to glyphs.jsx lower the baseline in the same commit:
//   UPDATE_GLYPH_BASELINE=1 npx vitest run test/glyphGate.test.mjs
//
// Baseline history:
//   12/7/2026  first measurement (W0): 205 text marks (on 184 lines) and 21 <svg>
//              outside glyphs.jsx (22 before the rail toggle moved into it).
//   12/7/2026  W1, the calendar: CalendarSheet.jsx 11 -> 0 text marks (205 -> 194).
//              It held no <svg>, so the svg count stays 21.
//   12/8/2026  contact glyphs: HostShellV2.jsx 131 -> 130 text marks (the Help row's ›), 194 -> 193.
//              The three inline 24-grid call/text/mail paths in guest detail are gone, but their one
//              <svg> (gIcon) still draws the up and bin marks, so the svg count stays 21.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SRC, GLYPH_HOME, rawMarkSites, rawMarkSitesIn, svgSites, svgSitesIn, countBy } from './support/glyphScan.mjs';

const BASELINE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'glyphGate.baseline.json');

const raw = countBy(rawMarkSites);
const svg = countBy(svgSites, { skipHome: true });

if (process.env.UPDATE_GLYPH_BASELINE) {
  const total = (c) => Object.values(c).reduce((a, b) => a + b, 0);
  fs.writeFileSync(BASELINE, JSON.stringify({
    rawMarks: { total: total(raw.counts), files: raw.counts },
    svgs: { total: total(svg.counts), files: svg.counts },
  }, null, 2) + '\n');
}
const baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : { rawMarks: { files: {} }, svgs: { files: {} } };

// ── THE SCANNER BITES: synthetic samples, one per way it could miscount ──────
describe('the scanner counts what a file draws, and nothing else', () => {
  it('a comment is not a mark', () => {
    expect(rawMarkSitesIn('// go › next\n/* ✓ done */\nconst a = 1;\n', false)).toEqual([]);
    expect(svgSitesIn('// <svg viewBox="0 0 16 16" />\n/* <svg /> */\nconst a = 1;\n')).toEqual([]);
  });
  it('a mark is found by its value, however it is written', () => {
    expect(rawMarkSitesIn("const a = '\\u203a';\nconst b = <i>&rsaquo;</i>;\n", false).map((s) => s.line)).toEqual([1, 2]);
  });
  it('× alone is a mark; × inside a sentence or a sum is multiplication', () => {
    expect(rawMarkSitesIn('const a = <button>×</button>;', false)).toHaveLength(1);
    expect(rawMarkSitesIn("const a = 'packs × price'; const b = <i>{n}× {u}</i>; const c = ' ×' + n;", false)).toEqual([]);
  });
  it('a CSS content is read through its escapes; the rest of a rule is not', () => {
    expect(rawMarkSitesIn('.a::after{ content:"\\203A"; }\n.b{ color:red; } /* content:"✓" */', true)).toHaveLength(1);
    expect(rawMarkSitesIn('.a{ content:"" }\n.b{ margin:0 }', true)).toEqual([]);
  });
  it('a CSS comment inside a template string is not a mark', () => {
    expect(rawMarkSitesIn('const css = `\n/* the › rule */\n.a{ content:"✓" }\n`;', false).map((s) => s.line)).toEqual([3]);
  });
  it('an apostrophe in JSX text does not hide the marks after it', () => {
    expect(rawMarkSitesIn("const C = () => (<div>\n  <p>Maya's day</p>\n  <b>✓</b>\n</div>);\n", false).map((s) => s.line)).toEqual([3]);
  });
  it('only an <svg> element is an svg', () => {
    expect(svgSitesIn('const a = <svg viewBox="0 0 16 16"><path d="M0 0" /></svg>;\nconst b = <span className="svg" />;')).toHaveLength(1);
  });
});

describe('glyph gate', () => {
  it('scans the shell, the stylesheet and the glyph home (premise)', () => {
    expect(raw.counts['HostShellV2.jsx']).toBeGreaterThan(50);
    expect(raw.counts['styles.css']).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(SRC, GLYPH_HOME))).toBe(true);
    expect(svgSites(path.join(SRC, GLYPH_HOME)).length, 'every mark is drawn here, through its one <svg>').toBeGreaterThanOrEqual(1);
    expect(svg.counts[GLYPH_HOME], 'the home is exempt from its own gate').toBeUndefined();
  });

  const ratchet = (key, found, what, fix) => {
    const over = [];
    const stale = [];
    for (const f of new Set([...Object.keys(found.counts), ...Object.keys(baseline[key].files)])) {
      const now = found.counts[f] || 0;
      const was = baseline[key].files[f] || 0;
      if (now > was) over.push(`${f}: ${was} -> ${now} (lines ${found.sites[f].map((s) => s.line).join(', ')})`);
      else if (now < was) stale.push(`${f}: lower the baseline to ${now} (was ${was})`);
    }
    if (stale.length) process.stderr.write(`[glyph gate] ${key} fell — lower test/glyphGate.baseline.json:\n  ${stale.join('\n  ')}\n`);
    expect(over, `${what}: ${fix}`).toEqual([]);
  };

  it('no file draws a mark as a text character (ratchet)', () => {
    ratchet('rawMarks', raw, 'a text character was added as a mark', `use <Glyph name="…"> from glyphs.jsx (tick, chevron, caret, close, ring …); a stray × in a sentence is multiplication and is already allowed`);
  });

  it('no file draws an <svg> outside glyphs.jsx (ratchet)', () => {
    ratchet('svgs', svg, 'an <svg> was added outside the glyph home', 'add the mark to glyphs.jsx (16 grid, 1.5 stroke, round caps, no fills, currentColor) and render <Glyph name="…">');
  });

  it('every file the baseline names still exists', () => {
    const gone = [...Object.keys(baseline.rawMarks.files), ...Object.keys(baseline.svgs.files)].filter((f) => !fs.existsSync(path.join(SRC, f)));
    expect(gone, 'a deleted or renamed file: drop it from glyphGate.baseline.json').toEqual([]);
  });

  it('the baseline totals are the sum of the files', () => {
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    if (baseline.rawMarks.total !== undefined) expect(baseline.rawMarks.total).toBe(sum(baseline.rawMarks.files));
    if (baseline.svgs.total !== undefined) expect(baseline.svgs.total).toBe(sum(baseline.svgs.files));
  });
});
