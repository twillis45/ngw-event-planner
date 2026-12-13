// ─── ALLERGIES ARE THEIR OWN GROUP IN THE FOOD STEP (owner, 12/13/2026) ─────────────────────────
// "Dietary needs aren't allergies. Don't mix up. Allergies are dangerous." The food step shows allergies as
// their own group, first, with the warning treatment and the check-the-labels line, apart from meal types and
// diets, in the old look and the depth look. No copy implies an allergy is safe.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { splitDietaryOptions, allergiesFirst, ALLERGY_CHECK_LINE } from '../src/DietaryAnswer.jsx';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const shell = read('../src/HostShellV2.jsx');

describe('the split of a Dietary answer', () => {
  it('keeps meal types, other diets and allergies in three lists', () => {
    const sp = splitDietaryOptions(['Vegetarian', 'Halal', 'Dairy-free', 'Nut allergy', 'Celiac', 'Pescatarian']);
    expect(sp.meal).toEqual(['Vegetarian', 'Pescatarian']);
    expect(sp.diet).toEqual(['Halal', 'Dairy-free']);
    expect(sp.allergy).toEqual(['Nut allergy', 'Celiac']);
  });
  it('puts the allergies call immediately before the diets call', () => {
    expect(allergiesFirst([{ id: 'a' }, { id: 'dietary' }, { id: 'allergies' }, { id: 'b' }].map((x) => x)).map((x) => x.id)).toEqual(['a', 'allergies', 'dietary', 'b']);
    expect(allergiesFirst([{ id: 'allergies' }, { id: 'dietary' }]).map((x) => x.id)).toEqual(['allergies', 'dietary']);
    expect(allergiesFirst(null)).toEqual([]);
  });
});

describe('the food step source', () => {
  it('no longer lumps allergies with restrictions', () => {
    expect(shell).not.toMatch(/Allergies and restrictions/);
  });
  it('shows the Allergies group before Meal types in the diet drill-in', () => {
    expect(shell.indexOf('data-diet-group="Allergies"')).toBeGreaterThan(0);
    expect(shell.indexOf('data-diet-group="Allergies"')).toBeLessThan(shell.indexOf('data-diet-group="Meal types"'));
    expect(shell).toMatch(/data-diet-group="Diets and preferences"/);
  });
  it('wears the warning treatment in the old look and the depth look', () => {
    expect(read('../src/styles.css')).toMatch(/\.dm-allergy\{[^}]*var\(--danger\)/);
    expect(read('../src/neu-shop.css')).toMatch(/\[data-neu\] \.dm-allergy\{[^}]*--neu-c-warn/);
  });
});

describe('the check-the-labels line', () => {
  it('says to check and never says an allergy is safe or clear', () => {
    expect(ALLERGY_CHECK_LINE).toMatch(/check the label/i);
    expect(ALLERGY_CHECK_LINE.replace(/never makes one safe/i, '')).not.toMatch(/\b(safe|clear|covered|no worries|fine)\b/i);
  });
});
