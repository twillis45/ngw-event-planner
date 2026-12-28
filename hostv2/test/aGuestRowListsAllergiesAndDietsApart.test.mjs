// ─── A GUEST HOLDS SEVERAL ALLERGIES AND SEVERAL DIETS, AS TWO LISTS (owner, 12/13/2026) ─────────
// One meal type (the single chip), every allergy, every diet. The row names every allergy and never folds
// one into "+N more"; the quick-add has an Allergies entry and a Diets entry, each taking several.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement as h } from 'react';
import { guestNeedsLine, GuestNeedLists } from '../src/DietaryAnswer.jsx';

const shell = readFileSync(fileURLToPath(new URL('../src/HostShellV2.jsx', import.meta.url)), 'utf8');
const robin = { id: 'g1', name: 'Robin Ellis', rsvp: 'Yes', meal: 'Vegetarian', allergens: ['Peanut', 'Shellfish', 'Egg'], diets: ['Kosher', 'Alcohol-free'], needs: '' };

describe('the compact guest row line', () => {
  it('names every allergy, first, and folds only the rest', () => {
    const l = guestNeedsLine(robin, {});
    expect(l.allergy).toBe('Allergies: Peanut, Shellfish, Egg');
    expect(l.shown).toEqual(['Vegetarian']);
    expect(l.more).toBe(1);
  });
  it('a guest with no allergy shows meal and diets, two before folding', () => {
    const l = guestNeedsLine({ ...robin, allergens: [] }, {});
    expect(l.allergy).toBeNull();
    expect(l.shown).toEqual(['Vegetarian', 'Diets: Kosher, Alcohol-free']);
    expect(l.more).toBe(0);
  });
});

describe('the opened guest row', () => {
  it('shows two labeled lists, allergies first', () => {
    const html = renderToStaticMarkup(h(GuestNeedLists, { g: robin }));
    expect(html.indexOf('data-guest-allergies')).toBeGreaterThanOrEqual(0);
    expect(html.indexOf('data-guest-allergies')).toBeLessThan(html.indexOf('data-guest-diets'));
    expect(html).toMatch(/Allergies<\/b>.*Peanut.*Shellfish.*Egg/);
    expect(html).toMatch(/Diets<\/b>.*Kosher.*Alcohol-free/);
    // a diet never sits in the allergy list
    const allergyBlock = html.slice(html.indexOf('data-guest-allergies'), html.indexOf('data-guest-diets'));
    expect(allergyBlock).not.toMatch(/Kosher|Alcohol-free/);
  });
  it('renders nothing for a guest with no need', () => {
    expect(renderToStaticMarkup(h(GuestNeedLists, { g: { id: 'x', name: 'Sam' } }))).toBe('');
  });
});

describe('the quick-add', () => {
  it('has an Allergies entry and a Diets entry, not one mixed box', () => {
    expect(shell).toMatch(/placeholder="Allergies, if any/);
    expect(shell).toMatch(/placeholder="Diets, if any/);
    expect(shell).not.toMatch(/placeholder="Dietary needs, if any" aria-label="Dietary needs"/);
    expect(shell).toMatch(/writeGuest\(i, \{ allergens: next \}/);
    expect(shell).toMatch(/writeGuest\(i, \{ diets: next \}/);
  });
  // A free-text note is not a diet: it has its own label (review of e61c9aecc; owner kept the label 12/26/2026).
  it('a note sits under "In their words", not under Diets', () => {
    const html = renderToStaticMarkup(h(GuestNeedLists, { g: { id: 'n', name: 'Sam', allergens: ['Peanut'], needs: 'Peanut, kiwi allergy' } }));
    expect(html).toContain('data-guest-words');
    expect(html).toContain('In their words');
    expect(html).not.toContain('data-guest-diets');
  });
});
