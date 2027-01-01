// ─── MORE FOR TODAY AS A SHEET (canvas TA1, behind ?neu=1) ───
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const DAY = read('DayPage.jsx');
const NEU = read('neu.css');

describe('More for today opens as a sheet on the live day', () => {
  it('the live key opens the sheet; the inline fold is reached from its last row', () => {
    expect(DAY).toContain('onClick={() => (neuMore ? setNeuMore(false) : setNeuSheet(true))}');
    // Changed 1/1/2027, approved: CHECKS-batch9.md 3.8. The sheet takes the one count (lib/partPathsDay dayMoments).
    expect(DAY).toContain('{neuSheet && neuMoreSheetEl({ minsTo, moments })}');
    expect(DAY).toContain('data-neu-more-rest onClick={() => { close(); setNeuMore(true); }}');
  });
  it('a handle, the open moments with now / behind lights from the real cues, and a close control', () => {
    expect(DAY).toContain('className="neu-more-handle"');
    expect(DAY).toContain("(isNow ? ' is-now' : behind ? ' is-late' : '')");
    expect(DAY).toContain('data-neu-more-close onClick={close}>Done</button>');
    expect(DAY).toContain('role="dialog" aria-modal="true" aria-label="More for today"');
  });
  it('styles behind the flag, tokens only, no gradients', () => {
    const sect = NEU.slice(NEU.indexOf('\n', NEU.indexOf('── MORE FOR TODAY AS A SHEET')) + 1);
    expect(sect).toContain('[data-neu] .neu-more-sheet{');
    expect(sect).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    expect(sect.split('\n').filter((l) => /^\S/.test(l) && !l.startsWith('/*') && !l.startsWith('   ')).every((l) => l.startsWith('[data-neu]'))).toBe(true);
  });
});
