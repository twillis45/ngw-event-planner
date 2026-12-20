import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { changedFields } from '@app/lib/formPatch';

// ONE FIELD, ONE WRITER (#347, P0-1). The card and the form both write the
// heart fields; the form must carry only what she changed.
const KEYS = ['honoree', 'honoree_story', 'meaning_why', 'feeling_words', 'must_have_moment'];
const MOMENT = 'The midnight countdown, with a toast at the stroke of twelve';

describe('a form save writes only the fields she changed', () => {
  it('an untouched box never overwrites a stored value (card saved, then the form)', () => {
    const stored = { honoree: 'Dana', must_have_moment: MOMENT };
    expect(changedFields(stored, { feeling_words: 'Warm' }, KEYS)).toEqual({ feeling_words: 'Warm' });
  });
  it('an edit equal to what is stored writes nothing', () => {
    expect(changedFields({ must_have_moment: MOMENT }, { must_have_moment: '  ' + MOMENT + ' ' }, KEYS)).toEqual({});
  });
  it('the reverse order: the form saved first, the card answer after, the form again', () => {
    let ev = { honoree: 'Dana' };
    ev = { ...ev, ...changedFields(ev, { must_have_moment: MOMENT }, KEYS) };
    ev = { ...ev, ...changedFields(ev, { feeling_words: 'Warm' }, KEYS) };
    expect(ev).toEqual({ honoree: 'Dana', must_have_moment: MOMENT, feeling_words: 'Warm' });
  });
  it('a box she emptied on purpose clears', () => {
    expect(changedFields({ meaning_why: 'Because' }, { meaning_why: '   ' }, KEYS)).toEqual({ meaning_why: '' });
  });
  it('only the named keys are written', () => {
    expect(changedFields({}, { hashtag: 'x', honoree: 'Dana' }, KEYS)).toEqual({ honoree: 'Dana' });
  });
});

// THE JUMP-MENU DOOR (P0-1 neighbor check): the edits are derived from whether the form is open,
// in ONE place, so no door can leave a stale edit behind. A reset per door is what let the jump
// menu (and Sections) shadow a newer answer with the words she typed last time.
describe('the form edits live exactly as long as the form is open', () => {
  const src = readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
  it('one effect seeds on open and drops on close, from the sheet itself', () => {
    expect(src).toMatch(/if \(meaningFormOpen && !meaningEdits\) setMeaningEdits\(\{\}\);\s*else if \(!meaningFormOpen && meaningEdits\) setMeaningEdits\(null\);/);
  });
  it('no door resets the edits on its own', () => {
    expect(src.match(/setMeaningEdits\(null\)/g) || []).toHaveLength(1);
  });
});
