// NO ALCOHOL TAKES THE BAR AWAY, AND NOTHING ELSE (1/2/2027). An Engagement Party with a caterer and no alcohol lost the caterer:
// "Book photographer; confirm arrival window + insurance". And it still poured champagne and set up a bar. Every playbook, every
// answer that turns the drinks off.
import * as pb from '../playbooks';

const booked = [{ id: 'v', name: 'Fork Catering', category: 'Catering', status: 'Booked', cost: 900 }];
const ev = (type, foodChoices) => ({ id: 'e', type, date: '2027-06-12', guestCount: 30, guestMode: 'count', foodChoices, guests: [], vendors: booked });
const optionsOf = (d) => (d.options || []).map((o) => String((o && (o.value || o.label)) || o));
const dry = pb.ALL_PLAYBOOKS.flatMap((p) => {
  const call = (p.decisions || []).find((d) => d.drinksCall === true);
  if (!call) return [];
  const caterers = (p.decisions || []).flatMap((d) => optionsOf(d).filter((o) => /cater/i.test(o)).map((o) => ({ [d.id]: o })));
  return [{}, ...caterers].flatMap((picks) => optionsOf(call)
    .map((o) => ({ type: p.type, on: ev(p.type, picks), off: ev(p.type, { ...picks, [call.id]: o }) }))
    .filter((c) => pb.barOff(c.off)));
});

test('the answers that turn the drinks off are found', () => {
  expect(dry.length).toBeGreaterThan(10);
});

test('a step that books someone still books them with no alcohol (the bartender aside)', () => {
  const who = /\b(caterer|photographer|florist|baker|DJ|officiant|planner)\b/gi;
  const named = (s) => [...new Set((String(s).match(who) || []).map((w) => w.toLowerCase()))];
  const lost = new Set();
  for (const { type, on, off } of dry) {
    const after = new Map(pb.playbookChecklist(off).map((r) => [r.id, r.task]));
    for (const r of pb.playbookChecklist(on)) {
      if (!/^pbt-e-/.test(r.id) || !after.has(r.id) || !/\b(book|hire|confirm)\b/i.test(r.task)) continue;
      for (const w of named(r.task)) if (!named(after.get(r.id)).includes(w)) lost.add(`${type}: ${w} | ${after.get(r.id)}`);
    }
  }
  expect([...lost]).toEqual([]);
});

test('no moment pours champagne and no gear note sets up a bar or beer', () => {
  const bad = new Set();
  for (const { type, off } of dry) {
    for (const m of pb.playbookHeartMoments(off)) if (/champagne/i.test(m)) bad.add(`${type} moment: ${m}`);
    // The gear lines written for no alcohol (`whenChoice: { bar: false }`).
    const cap = pb.playbookCapacity(off);
    const written = (pb.getPlaybook(type).rentalsGap || []).filter((r) => r.whenChoice && r.whenChoice.bar === false).map((r) => r.note);
    for (const i of (cap && cap.items) || []) if (written.includes(i.note) && /\bbar\b|\bbeer\b|champagne|\bwine\b/i.test(i.note)) bad.add(`${type} gear: ${i.note}`);
  }
  expect([...bad]).toEqual([]);
});
