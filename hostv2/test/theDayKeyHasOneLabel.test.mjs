// The day key's label has one owner: PICK_THE_DAY (src/lib/eventDates.js). The Next-step hero of a plan with no day, the Date & time page's ask,
// and its day sheet all read it; none of them types the words. The line a plan owes when its days are not said has one owner too: DATES_OWED.
// Owner rule 12/23/2026 (one source of truth); the key itself is the owner's ruling of 12/22-23/2026 (a plan with no day lights one key, "Pick the day",
// that opens the day sheet). Every source file under hostv2/src (any depth, .js and .jsx) is read; a copy fails in any of the forms below.
import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PICK_THE_DAY, DATES_OWED } from '../../src/lib/eventDates.js';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.(jsx?|mjs)$/.test(f) ? [p] : []; });
// the shared lib reads the same constants (assembleRevealEngines.js said the owed sentence twice); its own definition file is the one place they are typed
const libRoot = fileURLToPath(new URL('../../src/lib/', import.meta.url));
const files = [...walk(root), ...walk(libRoot).filter((p) => !p.endsWith('/eventDates.js') && !p.includes('/__tests__/') && !/\.test\./.test(p))];
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A copy of the short label is it (a) in quotes, '…' "…" `…`, exactly, or (b) as JSX text between tags or after an expression, <b>{icon} Pick the day</b>, on one line or across lines, with only space around it.
// The owed-days sentence is long and distinctive: ANY occurrence of its words, with or without the closing period and in any case, is a copy.
const lineOf = (src, i) => src.slice(0, i).split('\n').length;
const copies = (src, label, loose = false) => {
  if (loose) { const re = new RegExp(esc(label.replace(/\.$/, '')), 'gi'); return [...src.matchAll(re)].map((m) => lineOf(src, m.index)); }
  const re = new RegExp('([\'"`])' + esc(label) + '\\1|[>}]\\s*' + esc(label) + '\\s*<', 'g');
  return [...src.matchAll(re)].map((m) => lineOf(src, m.index));
};
const READERS = { PICK_THE_DAY: ['HostShellV2.jsx', 'DatePartPage.jsx', 'NeuDatePage.jsx'], DATES_OWED: ['DatePartPage.jsx', 'NeuDatePage.jsx', 'HostShellV2.jsx'] };
const read = (f) => readFileSync(join(root, f), 'utf8');

describe('the day key and the owed-days line have one label each', () => {
  test('the lib exports them', () => {
    for (const t of [PICK_THE_DAY, DATES_OWED]) { expect(typeof t).toBe('string'); expect(t.trim()).toBe(t); expect(t.length).toBeGreaterThan(0); }
  });
  test('each reader reads its constant', () => {
    for (const [name, fs] of Object.entries(READERS)) for (const f of fs) expect(read(f), f + ' reads ' + name).toMatch(new RegExp('\\b' + name + '\\b'));
  });
  for (const [name, label] of [['PICK_THE_DAY', PICK_THE_DAY], ['DATES_OWED', DATES_OWED]]) {
    test('no source file under hostv2/src or src/lib types ' + name + ' itself', () => {
      for (const p of files) expect(copies(readFileSync(p, 'utf8'), label, name === 'DATES_OWED'), p + ' has ' + name + ' typed at these lines').toEqual([]);
    });
    test('the detector sees each form of a copy of ' + name + ' (red-proof)', () => {
      expect(copies(`const a = '${label}';`, label)).toEqual([1]);
      expect(copies(`const a = "${label}";`, label)).toEqual([1]);
      expect(copies('const a = `' + label + '`;', label)).toEqual([1]);
      expect(copies(`<button className="cta">${label}</button>`, label)).toEqual([1]);
      expect(copies(`<p>\n  ${label}\n</p>`, label)).toEqual([1]);
      expect(copies(`<b>{icon} ${label}</b>`, label)).toEqual([1]);
      expect(copies(`<p>${label} and more</p>`, label)).toEqual([]);
      expect(copies(`'${label}.x'`, label)).toEqual([]);
      expect(copies(`sub: 'x ${label.replace(/\.$/, '').toLowerCase()}'`, label, true)).toEqual([1]);
    });
  }
});
