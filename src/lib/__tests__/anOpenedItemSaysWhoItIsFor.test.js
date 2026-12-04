// ─── AN OPENED ITEM SAYS WHO IT IS FOR (owner OK, 12/2/2026) ─────────────────
// Decision 1 of the diet spec (artifact WBsfHEE6FC9YhhczVXQ942): the line's
// diet note shows on the opened item. The engine wrote "So your vegetarian/
// vegan guests have a real main" since #16, and no screen ever showed it.
// lib/itemHostVoice is the one source of an opened item's text, so the note
// comes through it, and its ratchet's banned words apply.
import { itemHostVoice, openedItemHostText, BANNED_HOST_WORDS } from '../itemHostVoice';
import { playbookFoodPlan } from '../playbooks/index';
import { localISO } from '../dates';

const date = (() => { const d = new Date(); d.setDate(d.getDate() + 40); return localISO(d); })();
const plan = (type, dietCounts) => playbookFoodPlan({ id: 'e', type, date, guestMode: 'count', guestCount: 12, guestEstimate: 12, foodChoices: { sourcing: 'We cook it ourselves' }, dietCounts });
const line = (p, id) => (p.list || []).find((i) => i.id === id);

test('the meatless main says who it is for', () => {
  const it = line(plan('Cookout', { Vegetarian: 1, Pescatarian: 2 }), 'diet-veg');
  expect(itemHostVoice(it, { guests: 12 }).diet).toBe('So your vegetarian and pescatarian guests have a real main, not just sides.');
});

test('the fish main says who it is for (pescatarians alone, owner option B 12/3/2026)', () => {
  const it = line(plan('Cookout', { Pescatarian: 2 }), 'diet-fish');
  expect(itemHostVoice(it, { guests: 12 }).diet).toBe('So your pescatarian guests have a real main, not just sides.');
});

test('a stand-in says who it is for and what to check', () => {
  const it = line(plan('Cookout', { 'Gluten-free': 1 }), 'diet-gf-p_buns');
  expect(itemHostVoice(it, { guests: 12 }).diet).toMatch(/^So your gluten-free guest has gluten-free buns too\. Check the package says certified gluten-free/);
});

test('a line that stays carries its diet notes', () => {
  const it = line(plan('Cookout', { Halal: 1 }), 'p_chicken');
  expect(itemHostVoice(it, { guests: 12 }).diet).toBe('A guest keeps halal: buy halal-certified meat and check the certification.');
});

test('a line with no diet says nothing about diets', () => {
  const it = line(plan('Cookout', {}), 'p_chicken');
  expect(itemHostVoice(it, { guests: 12 }).diet).toBeNull();
});

test('the diet note is host text: the banned words never appear', () => {
  const p = plan('Cookout', { Pescatarian: 2, 'Gluten-free': 1, 'Nut allergy': 1, Halal: 1 });
  for (const it of p.list) {
    for (const s of openedItemHostText(it, { guests: 12 })) {
      for (const re of BANNED_HOST_WORDS) expect([it.id, s, re.test(s)]).toEqual([it.id, s, false]);
    }
  }
});
