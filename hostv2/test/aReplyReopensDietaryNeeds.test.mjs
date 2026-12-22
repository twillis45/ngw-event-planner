// ─── C24 · A NEW ALLERGY REOPENS IT (canvas C24, ?neu=1) ─────────────────────────────────────────
// Dietary needs was noted; a guest then replies with one it did not cover. The page says who, what, and that the step
// is open again, with the noted needs beside the new one. Pure; the food page only draws what this returns.
import { describe, it, expect } from 'vitest';
import { dietReopen } from '../../src/lib/dietReopen.js';

const guests = [
  { id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] },
  { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' },
];
// The diets were noted; the allergies were not (a guest's allergy reopens it, and it says the guest reported one, not that allergies were noted).
const noted = { dietaryNoted: true, dietaryNotedTags: ['Vegetarian'] };

describe('dietReopen', () => {
  it('names the guest and the need, and says the step is open again', () => {
    const r = dietReopen({ guests, ...noted });
    expect(r).not.toBeNull();
    expect(r.title).toBe('Kim has a shellfish allergy.');
    expect(r.line).toBe('A guest reported an allergy. It’s open again until you note this one.');
    expect(r.chips).toEqual([{ label: 'Shellfish allergy', isNew: true, allergy: true }, { label: 'Vegetarian', isNew: false, allergy: false }]);
  });
  it('says how many when two guests or two needs arrive', () => {
    const r = dietReopen({ guests: [...guests, { id: 'c', name: 'Lee', rsvp: 'yes', needs: 'nut allergy' }], ...noted });
    expect(r.title).toBe('2 new needs from replies.');
    expect(r.line).toBe('A guest reported an allergy. It’s open again until you note these.');
  });
  it('says nothing when every reported need is noted, or when nothing was ever noted', () => {
    expect(dietReopen({ guests, dietaryNoted: true, dietaryNotedTags: ['Vegetarian', 'Shellfish'] })).toBeNull();
    expect(dietReopen({ guests: [{ id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }] })).toBeNull();
  });

  // C24 board rows: "On your menu · nothing with shellfish" and "Dishes guests bring · 5 · ask them".
  const line = (item, extra = {}) => ({ id: 'p_' + item.toLowerCase().replace(/\W+/g, '_'), item, short: item, ...extra });
  const fp = (...list) => ({ list });
  it('On your menu says no dish name matches it (never an all-clear) when no dish the host buys is flagged for the new need', () => {
    const r = dietReopen({ guests, ...noted }, fp(line('Ribs'), line('Coleslaw'), line('Shrimp boil', { skipped: true })));
    expect(r.rows).toEqual([{ label: 'On your menu', value: 'no dish name says shellfish · read the labels' }]);
  });
  it('On your menu names the dishes to check when the menu has one (a skipped dish and a friend’s dish are not the host’s to check)', () => {
    const r = dietReopen({ guests, ...noted }, fp(line('Ribs'), line('Shrimp boil'), line('Crab dip'), line('Shrimp salad', { broughtByCommunity: true })));
    expect(r.rows[0]).toEqual({ label: 'On your menu', value: 'check Shrimp boil and Crab dip' });
    const three = dietReopen({ guests, ...noted }, fp(line('Shrimp boil'), line('Crab dip'), line('Lobster rolls')));
    expect(three.rows[0].value).toBe('check Shrimp boil, Crab dip and 1 more');
  });
  it('Dishes guests bring says how many to ask about; a need the menu words cannot be checked for makes no claim about the menu', () => {
    const r = dietReopen({ guests, ...noted }, fp(line('Ribs'), line('Mac', { broughtByCommunity: true }), line('Greens', { broughtByCommunity: true })));
    expect(r.rows).toEqual([{ label: 'On your menu', value: 'no dish name says shellfish · read the labels' }, { label: 'Dishes guests bring', value: '2 · ask them' }]);
    const d = dietReopen({ guests: [{ id: 'z', name: 'Zed', rsvp: 'yes', needs: 'diabetic-friendly' }], dietaryNoted: true, dietaryNotedTags: [] }, fp(line('Ribs'), line('Mac', { broughtByCommunity: true })));
    expect(d.rows.map((x) => x.label)).toEqual(['Dishes guests bring']);
  });
  it('has no rows when the page gives it no plan', () => {
    expect(dietReopen({ guests, ...noted }).rows).toEqual([]);
  });
  // C24 board: the footnote and the key "Tell the 5 bringers" exist only when someone brings a dish; the draft names the need, never the guest.
  it("offers to tell the bringers (count, footnote, draft) only when guests bring dishes, and the draft never names the guest", () => {
    const r = dietReopen({ guests, ...noted }, fp(line("Ribs"), line("Mac", { broughtByCommunity: true }), line("Greens", { broughtByCommunity: true })));
    expect(r.tell.count).toBe(2);
    expect(r.tell.text).toMatch(/shellfish allergy/i);
    expect(r.tell.text).not.toMatch(/Kim/);
    expect(r.foot).toBe("Their words, as they wrote them, stay on this page. Bringers aren’t told unless you send it.");
    const none = dietReopen({ guests, ...noted }, fp(line("Ribs")));
    expect(none.tell).toBeNull(); expect(none.foot).toBeNull();
  });
});
