// A PART PAGE WITH NOTHING YET SAYS WHAT ITS SHEET SAYS (#397 live check,
// 12/1/2026): People you're hiring and Your checklist read their empty
// headline from lib/sectionHeadlines, the sheets' one source, never a copy.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = (f) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', f), 'utf8');

describe('an empty part page says what its sheet says', () => {
  it('People you’re hiring reads vendorsEmptyHeadline', () => {
    const page = src('VendorsPartPage.jsx');
    expect(page).toMatch(/vendorsEmptyHeadline\(/);
    expect(page).not.toMatch(/'No one yet'|'No one hired yet'/);
  });
  it('Your checklist reads tasksEmptyHeadline', () => {
    const page = src('ChecklistPartPage.jsx');
    expect(page).toMatch(/tasksEmptyHeadline\(/);
    expect(page).not.toMatch(/'No steps yet'|'No checklist yet'/);
  });
});
