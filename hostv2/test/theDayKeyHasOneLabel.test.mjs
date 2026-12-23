// The day key's label has one owner: PICK_THE_DAY (src/lib/eventDates.js). The Next-step hero of a plan with no day, the Date & time page's ask,
// and its day sheet all read it; none of them types the words. Owner rule 12/23/2026 (one source of truth); the key itself is the owner's
// ruling of 12/22-23/2026 (a plan with no day lights one key, "Pick the day", that opens the day sheet).
import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { PICK_THE_DAY } from '../../src/lib/eventDates.js';

const dir = new URL('../src/', import.meta.url);
const read = (f) => readFileSync(new URL(f, dir), 'utf8');
const jsx = readdirSync(dir).filter((f) => /\.jsx$/.test(f));
// a quoted copy of the label, '…' or "…" or `…`, exactly (a longer sentence that merely contains the words is not a copy)
const copies = (src) => src.split('\n').flatMap((l, i) => [...l.matchAll(new RegExp('([\'"`])' + PICK_THE_DAY + '\\1', 'g'))].map(() => i + 1));
const READERS = ['HostShellV2.jsx', 'DatePartPage.jsx', 'NeuDatePage.jsx'];

describe('the day key has one label', () => {
  test('the lib exports it', () => { expect(typeof PICK_THE_DAY).toBe('string'); expect(PICK_THE_DAY.trim()).toBe(PICK_THE_DAY); expect(PICK_THE_DAY.length).toBeGreaterThan(0); });
  test('the hero, the Date page and the day sheet each read the constant', () => { for (const f of READERS) expect(read(f), f + ' reads PICK_THE_DAY').toMatch(/\bPICK_THE_DAY\b/); });
  test('no .jsx types the label itself', () => { for (const f of jsx) expect(copies(read(f)), f + ' has the label typed at these lines').toEqual([]); });
  test('the detector sees a copy (red-proof)', () => { expect(copies(`const a = '${PICK_THE_DAY}';\nconst b = "${PICK_THE_DAY}";`)).toEqual([1, 2]); expect(copies(`'${PICK_THE_DAY}.'`)).toEqual([]); });
});
