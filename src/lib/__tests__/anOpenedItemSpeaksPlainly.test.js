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

// ─── COMMIT 2: a sentence for every line, in good English ────────────────────
// Measured 12/2/2026 at 12 guests: 342 of 1,051 lines had no sentence at all
// (flat lines such as trash bags, one kit whatever the count), and the rate
// sentence said "About 1 servings a guest" and "About ½ bottles a guest".
describe('every opened item has a sentence a host would say', () => {
  const voiceOf = (l) => itemHostVoice(l.it, { guests: l.guests });
  test('no line is left without one', () => {
    const missing = lines.filter((l) => !voiceOf(l).say).map((l) => `${l.type} · ${l.it.id}`);
    expect(missing).toEqual([]);
  });
  test('one or less of a thing is singular; a slash reads as "or"', () => {
    const bad = lines.map((l) => voiceOf(l).say || '')
      .filter((s) => /(?:^|[^\d.])(?:1|½|¼|¾) [a-z]+s a guest\b/.test(s) || /\/[a-z]/.test(s));
    expect([...new Set(bad)]).toEqual([]);
  });
  test('more than one of a thing is plural, every part of it; the sum reads the same way', () => {
    const says = lines.map((l) => voiceOf(l).say || '');
    expect([...new Set(says.filter((s) => /\b(?:[2-9]|\d{2,}|\d+½) cup a guest/.test(s)))]).toEqual([]);
    expect([...new Set(says.filter((s) => /\b(?:[2-9]|\d{2,})\S* [a-z]*[^s ] or [a-z]+ a guest/.test(s)))]).toEqual([]);
    const sums = lines.map((l) => voiceOf(l).sum || '');
    expect([...new Set(sums.filter((s) => /\/|\bLs\b/.test(s)))]).toEqual([]);
  });
  test('a flat line says it is for the whole party', () => {
    const l = lines.find((x) => x.type === 'Birthday' && x.it.id === 'p_cleanup')
      || lines.find((x) => x.it.id === 'p_cleanup');
    expect(voiceOf(l).say).toBe('One for the whole party.');
  });
  test('the split tableware lines name their own thing, not "sets"', () => {
    const l = (id) => lines.find((x) => x.type === 'Birthday' && x.it.id === id);
    expect(voiceOf(l('p_tableware_napkins')).say).toBe('One napkin with every plate, about 1½ a guest. Napkins go faster than plates, so a few extra never hurt.');
    expect(voiceOf(l('p_tableware_cups')).say).toBe('One cup with every plate, about 1½ a guest.');
    expect(voiceOf(l('p_tableware_cutlery')).say).toBe('A fork, knife and spoon with every plate, about 1½ sets a guest.');
  });
  test('beer says the rule its note gives', () => {
    const l = lines.find((x) => x.it.id === 'p_beer' && /50% to beer/.test((x.it.provenance || {}).note || ''));
    expect(voiceOf(l).say).toBe('About 1½ cans or bottles a guest. People have about one drink an hour, and at a casual party about half of that is beer.');
  });
  test('the bag hint reads in words', () => {
    const l = lines.find((x) => x.type === 'Birthday' && x.it.id === 'p_ice');
    expect(itemHostVoice(l.it, { guests: l.guests, hint: 'about 1 × 20 lb bag' }).sum).toMatch(/, about one 20 lb bag$/);
    expect(itemHostVoice(l.it, { guests: l.guests, hint: 'about 2 × 20 lb bags' }).sum).toMatch(/, about two 20 lb bags$/);
  });
});

// ─── COMMIT 3: "Based on …" names the quantity's source plainly ──────────────
describe('a source is named the way a host would say it', () => {
  // eslint-disable-next-line global-require
  const { SOURCE_NAMES } = require('../itemSourceNames');
  const cited = [...new Set(lines.flatMap((l) => ((l.it.provenance || {}).sources) || []))];
  test('every guide a quantity cites has a short name (a store price page is not a quantity guide)', () => {
    const guides = cited.filter((id) => !/^https?:/.test(id));
    expect(guides.length).toBeGreaterThanOrEqual(13);
    expect(guides.filter((id) => !SOURCE_NAMES[id])).toEqual([]);
    expect(cited.filter((id) => /^https?:/.test(id) && SOURCE_NAMES[id])).toEqual([]);
  });
  test('names are short and plain', () => {
    for (const n of Object.values(SOURCE_NAMES)) {
      expect(n.length).toBeLessThanOrEqual(70);
      expect(BANNED_HOST_WORDS.some((re) => re.test(n))).toBe(false);
    }
  });
  test('the approved lines read as rendered', () => {
    const l = (id) => lines.find((x) => x.type === 'Birthday' && x.it.id === id);
    expect(itemHostVoice(l('p_ice').it, { guests: 12 }).basedOn).toMatch(/^Based on party-drink planning guides/);
    expect(itemHostVoice(l('p_tableware').it, { guests: 12 }).basedOn).toBe('Based on a party-supply seller’s guide, so it may run a little high');
  });
});
