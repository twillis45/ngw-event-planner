// ─── AN OPENED ITEM SPEAKS PLAINLY (owner, 12/2/2026: "Make sure items has
// host speak"; approved rule, artifact EkmYWitsoeA3FpUtsRMP4W) ───────────────
// A RATCHET. Every line of every playbook's shopping list, at 12 guests: the
// text an opened item shows a host carries none of the research words, and
// the opened item reads it from lib/itemHostVoice (not the badge and note).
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

  // That the opened item READS this module (and no longer shows the badge and
  // note) is a behavior claim, so it lives in hostv2/e2e/anOpenedItemSpeaksPlainly
  // at 390 and 1194, not as a source-text gate here (textGateRatchet).

  test('the price card says one plain phrase, never a word twice', () => {
    expect(priceLayerPhrase({ layer: 'regional', scopeLabel: 'area average' })).toBe('Average price for your area');
    expect(priceLayerPhrase({ layer: 'regional', scopeLabel: 'own BLS price' })).toBe('Average price for this item in your area');
    expect(priceLayerPhrase({ layer: 'national' })).toBe('National average price');
    expect(priceBasisPhrase('Estimate — no price source yet')).toBe('A rough estimate, no store price yet');
  });
});

// ─── TRIMMED (owner, 12/3/2026, on the Ice render: "Feels wordy and takes
// over a bit") ─────────────────────────────────────────────────────────────────
// The Amount header carries the rate for every line ("1½ lb a guest · 13
// guests"), so the sentence under it says only what the header cannot, in one
// short line, or nothing. The fold (closed) holds three short lines: the sum,
// what could change it, what it is based on.
describe('the header carries the rate; the sentence never repeats it', () => {
  const find = (type, id) => lines.find((l) => l.type === type && l.it.id === id);
  const voiceOf = (l, hint) => itemHostVoice(l.it, { guests: l.guests, hint });
  test('Ice', () => {
    const l = find('Birthday', 'p_ice');
    const v = voiceOf(l, 'about 1 × 20 lb bag');
    expect(v.head).toBe(`1½ lb a guest · ${l.guests} guests`);
    expect(v.say).toBe('Covers coolers and glasses. Add a bag if it’s hot.');
    expect(v.sum).toBe(`1½ lb × ${l.guests} guests = ${amountWords(l.it.qty)} lbs, about one 20 lb bag`);
    expect(v.changes).toBe('More if it’s hot, outdoors or runs long; less if the venue supplies ice.');
  });
  test('Paper plates', () => {
    const v = voiceOf(find('Birthday', 'p_tableware'));
    expect(v.head).toMatch(/^1½ sets a guest · \d+ guests$/);
    expect(v.say).toBe('People take a second plate for dessert. Napkins go faster: about 3 a guest.');
    expect(v.changes).toBe('Fewer for a sit-down meal, more for a long buffet.');
  });
  test('Pizza or grill proteins', () => {
    const v = voiceOf(find('Birthday', 'p_mains'));
    expect(v.say).toBe('Right for a casual party meal.');
    expect(v.changes).toBe('More for a big-appetite crowd, less with lots of sides.');
  });
  test('Cake or cupcakes', () => {
    const l = find('Birthday', 'p_cake');
    const v = voiceOf(l);
    expect(v.head).toBe(`1 cake for every 15 guests · ${l.guests} guests`);
    expect(v.say).toBe(`One covers your ${l.guests} guests.`);
    expect(v.changes).toBe('Cupcakes instead? Plan one a guest, plus a few.');
    expect(v.basedOn).toBe('A planning rule of thumb');
  });
  test('the split tableware lines and beer say one short thing', () => {
    const l = (id) => find('Birthday', id);
    expect(voiceOf(l('p_tableware_napkins')).say).toBe('Napkins go faster than plates; a few extra never hurt.');
    expect(voiceOf(l('p_tableware_cups')).say).toBe('One with every plate.');
    expect(voiceOf(l('p_tableware_cutlery')).say).toBe('A fork, knife and spoon with every plate.');
    const beer = lines.find((x) => x.it.id === 'p_beer' && /50% to beer/.test((x.it.provenance || {}).note || ''));
    expect(voiceOf(beer).say).toBe('About one drink an hour, half of it beer at a casual party.');
  });
  test('a flat line: the header says so, and no sentence', () => {
    const v = voiceOf(lines.find((x) => x.it.id === 'p_cleanup'));
    expect(v.head).toBe('For the whole party');
    expect(v.say).toBe(null);
  });
  test('every line has a header; no sentence repeats its rate or runs long', () => {
    const bad = [];
    for (const l of lines) {
      const v = voiceOf(l);
      if (!v.head) bad.push(`${l.type} · ${l.it.id}: no header`);
      const rate = (v.head || '').split(' · ')[0];
      if (v.say && /a guest|every \d+ guests/.test(rate) && v.say.includes(rate)) bad.push(`${l.type} · ${l.it.id}: repeats "${rate}"`);
      if (v.say && v.say.length > 80) bad.push(`${l.type} · ${l.it.id}: ${v.say.length} chars`);
    }
    expect(bad).toEqual([]);
  });
  test('the header and sum read in good English', () => {
    const heads = lines.map((l) => voiceOf(l).head || '');
    expect([...new Set(heads.filter((s) => /(?:^|[^\d.])(?:1|½|¼|¾) [a-z]+s a guest\b/.test(s) || /\/[a-z]/.test(s)))]).toEqual([]);
    expect([...new Set(heads.filter((s) => /\b(?:[2-9]|\d{2,}|\d+½) cup a guest/.test(s)))]).toEqual([]);
    expect([...new Set(heads.filter((s) => /\b(?:[2-9]|\d{2,})\S* [a-z]*[^s ] or [a-z]+ a guest/.test(s)))]).toEqual([]);
    const sums = lines.map((l) => voiceOf(l).sum || '');
    expect([...new Set(sums.filter((s) => /\/|\bLs\b/.test(s)))]).toEqual([]);
    const l = find('Birthday', 'p_ice');
    expect(voiceOf(l, 'about 2 × 20 lb bags').sum).toMatch(/, about two 20 lb bags$/);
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
