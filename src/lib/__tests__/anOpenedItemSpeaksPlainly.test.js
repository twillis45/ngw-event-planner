// ─── AN OPENED ITEM SPEAKS PLAINLY (owner, 12/2/2026: "Make sure items has
// host speak"; approved rule, artifact EkmYWitsoeA3FpUtsRMP4W) ───────────────
// A RATCHET. Every line of every playbook's shopping list, at 12 guests: the
// text an opened item shows a host carries none of the research words, and
// the opened item reads it from lib/itemHostVoice (not the badge and note).
import fs from 'fs';
import path from 'path';
import { ALL_PLAYBOOKS, playbookFoodPlan } from '../playbooks';
import { openedItemHostText, itemHostVoice, BANNED_HOST_WORDS, priceLayerPhrase, priceBasisPhrase, amountWords } from '../itemHostVoice';

// Each playbook's list as a host who cooks would see it (the fullest list).
const plans = ALL_PLAYBOOKS.map((pb) => {
  const choices = {};
  for (const d of pb.decisions || []) {
    if (d.id !== 'food_style' && d.id !== 'hosting_model') continue;
    const o = (d.options || []).find((x) => /cook|grill|yourself|host makes/i.test(x));
    if (o) choices[d.id] = o;
  }
  const ev = { id: 'speak', type: pb.type, date: '2099-06-10', guestCount: 12, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], foodChoices: choices };
  let plan = null;
  try { plan = playbookFoodPlan(ev, { priceFactor: 1 }); } catch (_e) { plan = null; }
  return { type: pb.type, plan };
}).filter((p) => p.plan && Array.isArray(p.plan.list));

const lines = plans.flatMap((p) => p.plan.list.map((it) => ({ type: p.type, it, guests: p.plan.guests })));

describe('an opened item speaks plainly', () => {
  test('the corpus is the whole list (every playbook, a thousand-odd lines)', () => {
    expect(plans.length).toBeGreaterThanOrEqual(40);
    expect(lines.length).toBeGreaterThan(900);
  });

  test('no line’s host text carries a research word', () => {
    const bad = [];
    for (const { type, it, guests } of lines) {
      for (const t of openedItemHostText(it, { guests }, { layer: 'regional', scopeLabel: 'area average' })) {
        if (BANNED_HOST_WORDS.some((re) => re.test(t))) bad.push(`${type} · ${it.id}: ${t}`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('the opened item reads lib/itemHostVoice, not the research badge and note', () => {
    const shell = fs.readFileSync(path.join(__dirname, '../../../hostv2/src/HostShellV2.jsx'), 'utf8');
    expect(shell).toMatch(/itemHostVoice\(/);
    // Today's shape: the badge, then the note, under Amount.
    expect(shell).not.toMatch(/\{claim\.hostLabel\}\{claimDetail \? ` — \$\{claimDetail\}` : ''\}/);
    // The ice card's research lines are gone from the opened item.
    expect(shell).not.toMatch(/rec\.recommendationStateLabel\} — \{rec\.assumption\}/);
  });

  test('the price card says one plain phrase, never a word twice', () => {
    expect(priceLayerPhrase({ layer: 'regional', scopeLabel: 'area average' })).toBe('Average price for your area');
    expect(priceLayerPhrase({ layer: 'regional', scopeLabel: 'own BLS price' })).toBe('Average price for this item in your area');
    expect(priceLayerPhrase({ layer: 'national' })).toBe('National average price');
    expect(priceBasisPhrase('Estimate — no price source yet')).toBe('A rough estimate, no store price yet');
  });
});

describe('the approved four read as rendered', () => {
  const find = (type, id) => lines.find((l) => l.type === type && l.it.id === id);
  test('Ice', () => {
    const l = find('Birthday', 'p_ice');
    const v = itemHostVoice(l.it, { guests: l.guests, hint: 'about one 20 lb bag' });
    expect(v.say).toBe('About 1½ lb a guest covers chilling drinks and filling glasses. Grab an extra bag if it’s hot or the coolers are opened a lot.');
    expect(v.sum).toBe(`1½ lb a guest × ${l.guests} guests = ${amountWords(l.it.qty)} lbs, about one 20 lb bag`);
  });
  test('Paper plates', () => {
    const l = find('Birthday', 'p_tableware');
    const v = itemHostVoice(l.it, { guests: l.guests });
    expect(v.say).toBe('About 1½ sets a guest, since people take a second plate for dessert or seconds. Napkins go faster: plan on about 3 a guest.');
    expect(v.changes).toBe('a sit-down meal needs fewer; a long buffet needs more');
  });
  test('Pizza or grill proteins', () => {
    const l = find('Birthday', 'p_mains');
    expect(itemHostVoice(l.it, { guests: l.guests }).say).toBe('About ½ lb of the main a guest is right for a casual party meal.');
  });
  test('Cake or cupcakes', () => {
    const l = find('Birthday', 'p_cake');
    const v = itemHostVoice(l.it, { guests: l.guests });
    expect(v.say).toBe(`One cake serves about 15, so one covers your ${l.guests} guests.`);
    expect(v.basedOn).toBe('A planning rule of thumb');
  });
});
