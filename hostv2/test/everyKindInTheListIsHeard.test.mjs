// "Something else" shows every kind in HOST_TYPES. A pick composes its lowercase name into the parser's own sentence path (CreatePage
// build()), so each one must read back as itself. A kind the parser hears as something else would be a button that lies (UX_07): keep it
// out of the list instead. The six chips' own words are held to the same line (Cookout resolves to its catalog name, The Cookout).
import { describe, it, expect } from 'vitest';
import { HOST_TYPES, parseSmartEventText } from '@app/lib/smartParseEvent';

describe('every kind that Something else lists is heard as itself', () => {
  it('the catalog is more than the six chips', () => { expect(HOST_TYPES.length).toBeGreaterThan(6); });
  it.each(HOST_TYPES)('%s', (t) => { expect(parseSmartEventText(t.toLowerCase()).type).toBe(t); });
  it.each(['Birthday', 'Retirement', 'Graduation', 'Reunion'])('the chip %s', (w) => {
    expect(HOST_TYPES).toContain(parseSmartEventText(w.toLowerCase()).type);
  });
  it('Cookout', () => { expect(parseSmartEventText('cookout').type).toBe('The Cookout'); });
});
