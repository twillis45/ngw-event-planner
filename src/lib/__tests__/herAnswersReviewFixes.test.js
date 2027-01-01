// Wave 3 batch 6, review round 1 (REVIEW-w3-b6.md, must-fix 2 to 11 and the step buttons). Each block sweeps every playbook kind.
import * as pb from '../playbooks';
import { splitStep } from '../calmerOrder';
import { stepHead } from '../playbooks/hostSteps';
import { stepTargetKey } from '../stepTarget';
import { eventFromSentence } from '../eventFromSentence';
import { parseSmartEventText } from '../smartParseEvent';
import { OUTDOOR_TYPE, mayBeOutdoors } from '../placeIntelligence';

const NOW = new Date('2027-01-01T12:00:00');
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const ev = (type, more = {}) => ({ id: 'e', type, name: type, date: '2027-06-12', startTime: '15:00', guestCount: 40, guestCountSource: 'host', guestMode: 'count', foodChoices: {}, guests: [], vendors: [], timeline: [], venue: 'Home', venueKind: 'home', venueCity: 'Denver', venueState: 'CO', ...more });
const list = (x, k = 'items') => (Array.isArray(x) ? x : (x && x[k]) || []);
const steps = (e) => pb.playbookChecklist(e, NOW);
const risks = (e) => list(pb.playbookRisks(e));
const rows = (e) => [
  ...steps(e).map((t) => t.task),
  ...list(pb.effectiveRos(e)).map((r) => r.segment),
  ...list(pb.playbookFoodPlan(e), 'list').map((l) => l.item),
  ...risks(e).map((r) => `${r.trigger}. ${r.mitigation}`),
  ...list(pb.playbookDayOfChecklist(e)).map((d) => `${d.label}. ${d.detail || ''}`),
  ...list(pb.playbookCapacity(e)).map((r) => r.item),
];
const TYPES = pb.ALL_PLAYBOOKS.map((p) => p.type);

describe('2: thunder, and cold, on a kind held outside', () => {
  const held = TYPES.filter((t) => OUTDOOR_TYPE.test(t));
  const heard = (e) => risks(e).filter((r) => /hear thunder/.test(r.trigger)).length;
  test('at a plain home or with no place set, unless she says indoors', () => {
    expect(held.length).toBeGreaterThan(8);
    expect(held.filter((t) => heard(ev(t)) !== 1)).toEqual([]);
    expect(held.filter((t) => heard(ev(t, { venue: '', venueKind: '' })) !== 1)).toEqual([]);
    expect(held.filter((t) => heard(ev(t, { indoorOutdoor: 'indoor' })) !== 0)).toEqual([]);
    expect(heard(ev('Dinner Party'))).toBe(0);
  });
  const cold = (e) => steps(e).filter((r) => /^(Plan for the cold|Tell guests to dress warmly)/.test(r.task)).map((r) => r.id.split('-hs-')[1]);
  const january = (t, more) => ev(t, { date: '2027-01-16', venueState: 'MN', ...more });
  test('a restaurant or a hall is indoors unless she says otherwise: no cold, no thunder', () => {
    ['Luigi’s Restaurant', 'The Hall', 'The Garden Hall', 'Hilton Hotel', 'Joe’s Bar'].forEach((venue) => held.forEach((t) => {
      const e = january(t, { venue, venueKind: 'venue' });
      expect([venue, t, cold(e), heard(e), risks(e).some((r) => r.id === 'r_shared_cold')]).toEqual([venue, t, [], 0, false]);
    }));
    expect(heard(january('The Cookout', { venue: 'The Hall', venueKind: 'venue', indoorOutdoor: 'outdoor' }))).toBe(1);
    expect(cold(january('The Cookout', { venue: 'The Hall', venueKind: 'venue', indoorOutdoor: 'outdoor' }))).toEqual(['cold-plan', 'cold-guests']);
  });
  test('a room’s name or her note that says outdoors wins: thunder, and both cold steps', () => {
    const outside = ['Hilton Hotel Terrace', 'Luigi’s Restaurant Patio', 'Courthouse Lawn', 'Rooftop at the Hilton Hotel', 'Parish Hall Courtyard', 'Community Center Back Yard',
      'Office Rooftop Deck', 'Banquet Hall Outdoor Pavilion', 'Marriott Pool Deck', 'The Grill Beer Garden', 'Clubhouse Lawn', 'VFW Hall (outside)', 'Rooftop Bar', 'Joe’s Bar Patio',
      'Westin Poolside', 'Community Center Gazebo', 'Tent at the Hotel'];
    const inside = ['The Hall', 'The Garden Hall', 'Hilton Garden Inn', 'Olive Garden', 'Luigi’s Restaurant', 'Park Hyatt Hotel', 'Park Avenue Ballroom', 'Lakeview Banquet Hall', 'Riverside Grill',
      'Lake Street Diner', 'Parkside Tavern', 'Outback Steakhouse', 'City Hall', 'The Office', 'Joe’s Bar', 'Deckard’s Restaurant', 'Lawndale Community Center',
      'Courtyard by Marriott', 'Pavilion Hall', 'Pool Hall', 'The Barn Banquet Hall'];
    const got = (venue, more) => {
      const e = january('The Cookout', { venue, venueKind: 'venue', ...more });
      return [heard(e) > 0, cold(e).join()];
    };
    expect(outside.filter((v) => String(got(v)) !== 'true,cold-plan,cold-guests')).toEqual([]);
    expect(inside.filter((v) => String(got(v)) !== 'false,')).toEqual([]);
    ['Ceremony on the lawn outdoors', 'Dinner is on the patio', 'We will be out in the yard', 'Photos in the park after'].forEach((notes) => expect([notes, ...got('Hilton Hotel', { notes })]).toEqual([notes, true, 'cold-plan,cold-guests']));
    ['Park in the back lot', 'No outside food allowed', 'They have no patio', 'Garden view room', 'Bring a deck of cards'].forEach((notes) => expect([notes, ...got('Hilton Hotel', { notes })]).toEqual([notes, false, '']));
    expect(got('Hilton Hotel Terrace', { indoorOutdoor: 'indoor' })).toEqual([false, '']);
  });
  const got = (venue, more) => {
    const e = january('The Cookout', { venue, venueKind: 'venue', ...more });
    return String([heard(e) > 0, cold(e).join()]);
  };
  test('a name that ends in a park, beach, lake or farm warns, and tells guests nothing: a town ends that way too', () => {
    ['Town Hall Park', 'Town Hall Park, Springfield', 'Hyatt Resort Beach', 'Bistro on the Lake', 'Sheraton Pool', 'Courthouse Steps', 'Hall Pavilion', 'Hall’s Farm', 'Hotel vineyard',
      'Hyatt Hotel Orland Park', 'Hilton Hotel Overland Park', 'Allegria Hotel Long Beach'].forEach((v) => expect([v, got(v)]).toEqual([v, 'true,cold-plan']));
    ['Hampton Inn Orland Park', 'Comfort Suites Overland Park'].forEach((v) => expect([v, got(v).includes('cold-guests')]).toEqual([v, false]));
    expect(got('Wash Park')).toBe('true,cold-plan,cold-guests');
  });
  test('her note about the garden counts; a garden view or a garden room does not', () => {
    ['Ceremony in the garden', 'Garden ceremony', 'Ceremony in the hotel gardens', 'Vows under the gazebo', 'Photos by the pool', 'Vows in the vineyard']
      .forEach((notes) => expect([notes, got('Hilton Hotel', { notes })]).toEqual([notes, 'true,cold-plan,cold-guests']));
    ['Garden view room', 'We booked the garden room', 'Dinner after at Olive Garden', 'Order a yard sign', 'Smoking outside only', 'No dogs on the lawn', 'No smoking on the patio']
      .forEach((notes) => expect([notes, got('Hilton Hotel', { notes })]).toEqual([notes, 'false,']));
  });
  test('the rain reader and the thunder reader read one list of words', () => {
    ['Vows under the gazebo', 'Drinks in the courtyard', 'Poolside toast', 'Cake on the pool deck', 'Set up in the yard'].forEach((notes) => expect([notes, mayBeOutdoors({ type: 'Dinner Party', venue: 'The Vault', notes })]).toEqual([notes, true]));
    ['Order a yard sign', 'Smoking outside only', 'No dogs on the lawn', 'No outside food allowed'].forEach((notes) => expect([notes, mayBeOutdoors({ type: 'Dinner Party', venue: 'The Vault', notes })]).toEqual([notes, false]));
  });
  test('yards of fabric are not a yard, and "on the deck" is outside', () => {
    ['Order 3 yards of tulle', '10 yards of fabric', 'Buy yard games', 'Yard sale Saturday'].forEach((notes) => expect([notes, got('Hilton Hotel', { notes })]).toEqual([notes, 'false,']));
    ['Set up in the yard', 'Cocktails on the deck', 'Out on the deck'].forEach((notes) => expect([notes, got('Hilton Hotel', { notes })]).toEqual([notes, 'true,cold-plan,cold-guests']));
    expect(got('Hilton Hotel', { notes: 'Bring a deck of cards' })).toBe('false,');
  });
  test('guests are told "we’ll be outside" only when the place or her answer says so', () => {
    held.forEach((t) => {
      expect([t, cold(january(t))]).toEqual([t, ['cold-plan']]);
      expect([t, cold(january(t, { venue: '', venueKind: '' })).includes('cold-guests')]).toEqual([t, false]);
      expect([t, cold(january(t, { indoorOutdoor: 'outdoor' }))]).toEqual([t, ['cold-plan', 'cold-guests']]);
      expect([t, cold(january(t, { venue: 'Wash Park', venueKind: 'venue' }))]).toEqual([t, ['cold-plan', 'cold-guests']]);
    });
    expect(risks(january('The Cookout')).map((r) => r.id)).toContain('r_shared_cold');
  });
});

test('3: a weather line that offers a tent or any cover says thunder means a solid building or a car', () => {
  const SHELTER = /\b(tents?|canopy|canopies|garage|carport|pavilion|under cover)\b/i;
  const WEATHER = /rain|weather|storm|thunder|washout/i;
  const bad = new Set();
  TYPES.forEach((type) => ['home', 'park', 'hall'].forEach((kind) => {
    const e = ev(type, { venueKind: kind, venue: kind === 'home' ? 'Home' : 'Wash Park', indoorOutdoor: 'outdoor' });
    const lines = [...rows(e), ...list((pb.getPlaybook(type) || {}).contingencies).filter((c) => WEATHER.test(`${c.when} ${c.plan}`) || /^c.?_?(weather|rain)/.test(c.id))
      .map(() => (pb.playbookContingencyForWeather(e, { kind: 'rain', risk: 'high' }) || {}).plan || '')];
    lines.forEach((l) => { if (!/^Tent \+ flooring/.test(l) && SHELTER.test(l) && WEATHER.test(l) && !/solid building/i.test(l)) bad.add(`${type}: ${l}`); });
  }));
  expect([...bad]).toEqual([]);
});

test('4: a dry choice holds against every other answer', () => {
  const DRY = /^(no alcohol|dry\b|zero-proof|family-friendly \/ dry|mocktails \+ soft drinks only)|\(family-friendly\)$/i;
  const ALCOHOL = /bartender|champagne(?! and grass)|\b(beer|wine|wines|mimosa|liquor|bourbon|juleps?|whites|bubbly|prosecco)\b(?! (vinegar|license))|liquor license|alcohol license|last call|batch (the )?cocktail|signature[- ]cocktail|themed cocktail|cocktail pitcher|\bfinal bar\b|\bthe bar\b|\bBar \/|over-?serv|too drunk|\bdrank\b|drinks? (far )?more than|\bdrinking\b(?! water)|has been drinking|who drank/i;
  const OK = /nearby bar|against the bar|drinking water|drinking glasses|non-alcoholic beer|n\/a bubbly|lock up your liquor|no drinking, tobacco|who is not drinking|the bar or the kitchen|away from the bar|last call (at|on) the (stand|grill)|wimbledon whites|last call at 12:30/gi;
  const bad = new Set();
  pb.ALL_PLAYBOOKS.forEach((p) => {
    const call = (p.decisions || []).find((d) => d.drinksCall);
    if (!call) return;
    const others = (p.decisions || []).filter((d) => d !== call).flatMap((d) => (d.options || []).map((o) => ({ [d.id]: typeof o === 'string' ? o : o.label })));
    call.options.map(String).filter((o) => DRY.test(o)).forEach((o) => [{}, ...others].forEach((other) => {
      const e = ev(p.type, { foodChoices: { ...other, [call.id]: o } });
      const teen = /teen|18 to 20/i.test(e.foodChoices.age_band || '');
      rows(e).forEach((r) => { if (teen && /under 21/.test(r)) return; if (ALCOHOL.test(r.replace(OK, ''))) bad.add(`${p.type}: ${r}`); });
    }));
  });
  expect([...bad]).toEqual([]);
});

const owing = (category) => ({ id: 'v', name: 'Rosa', category, status: 'Booked', cost: 500, depositPaid: true, depositAmt: 300 });

test('5: every shared step’s heading is its title, never half a sentence of the words under it', () => {
  const e = ev('Dinner Party', { kidsCount: 8, vendors: [owing('Catering')] });
  const pay = steps(e).find((r) => /^Pay what is still owed/.test(r.task));
  expect(splitStep(pay.task)).toEqual({ lead: 'Pay what is still owed', detail: 'Rosa: $200.' });
  steps(e).filter((r) => /-hs-/.test(r.id)).forEach((r) => expect(splitStep(r.task).detail).toBe(r.detail || ''));
});

test('6: money still owed has a pay step after the day; a hired rental company has a return step', () => {
  const PAYS = /still owed|balance|invoice|\bpay (the|every|your|each)\b|final payment|settle (up|the)/i;
  const after = (e) => steps(e).filter((r) => r.leadDays >= 0).map((r) => r.task);
  const noPay = TYPES.filter((t) => { const a = after(ev(t, { vendors: [owing('Photography')] })); return a.length && !a.some((s) => PAYS.test(s)); });
  expect(noPay).toEqual([]);
  ['Team Retreat', 'PTA / Booster Fundraiser', 'Group Trip', 'Couples Trip'].forEach((t) => expect([t, after(ev(t, { vendors: [owing('Photography')] })).some((s) => /^Pay what is still owed/.test(s))]).toEqual([t, true]));
  const noReturn = TYPES.filter((t) => { const e = ev(t, { vendors: [owing('Rentals')] }); const a = after(e); return a.length && !isQuiet(e) && !a.some((s) => /rental|return the/i.test(s)); });
  expect(noReturn).toEqual([]);
});
const isQuiet = (e) => ['Repast', 'Board Meeting', 'Conference', 'Client Dinner', 'Team Retreat'].includes(e.type);

test('7: a mourning plan with children never says party', () => {
  expect(rows(ev('Repast', { kidsCount: 6 })).filter((r) => /\bpart(y|ies)\b/i.test(r))).toEqual([]);
});

describe('8: a graduation already saved keeps what it had', () => {
  const buys = (e) => list(pb.playbookFoodPlan(e), 'list').filter((l) => /beer|wine/i.test(l.item)).map((l) => l.id);
  test('saved before: still beer and wine, with its drive-home risk', () => {
    expect(buys(ev('Graduation')).length).toBeGreaterThan(0);
    expect(risks(ev('Graduation')).some((r) => r.hazard === 'impaired-driving')).toBe(true);
  });
  test('made new: none until she says the adults drink', () => {
    const text = 'Graduation party June 12 2027, 40 people';
    const made = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'e', rsvpCode: 'r', now: NOW });
    const e = made.event || made;
    expect(e.type).toBe('Graduation');
    expect(buys(e)).toEqual([]);
    // …unless a bartender or alcohol is already on it.
    expect(buys({ ...e, vendors: [{ id: 'b', name: 'Lee', category: 'Bartender', status: 'Booked' }] }).length).toBeGreaterThan(0);
  });
  test('only a booked bartender or bar service keeps beer and wine on a new plan', () => {
    const made = (v) => buys(ev('Graduation', { drinksStartDry: true, vendors: [{ id: 'v', ...v }] })).length > 0;
    expect([
      { name: 'Sweet Table Candy Bar', category: 'Desserts', status: 'Booked' },
      { name: 'Sweet Table', category: 'Candy bar', status: 'Booked' },
      { name: 'The Bean', category: 'Coffee bar', status: 'Booked' },
      { name: 'Wineglass Photography', category: 'Photography', status: 'Booked' },
      { name: 'Lee', category: 'Bartender', status: 'Considering' },
    ].filter(made)).toEqual([]);
    expect(['Bartender', 'Bartending', 'Bar service', 'Bar / Beverage', 'Mobile bar', 'Bartender(s)', 'Mobile bartender', 'Bar / Bartender', 'Bartender / Bar service', 'Bar & Beverage'].filter((category) => !made({ name: 'Lee', category, status: 'Booked' }))).toEqual([]);
  });
  test('on every kind, a drink line she bought or paid stays, whatever she picks next', () => {
    const DRY = /^(no alcohol|dry\b|zero-proof|family-friendly \/ dry)/i;
    const lost = [];
    pb.ALL_PLAYBOOKS.forEach((p) => {
      const call = (p.decisions || []).find((d) => d.drinksCall);
      const dry = call && call.options.map(String).find((o) => DRY.test(o));
      if (!dry) return;
      const before = list(pb.playbookFoodPlan(ev(p.type, { drinksStartDry: true, foodChoices: { [call.id]: call.options.map(String).find((o) => !DRY.test(o)) } })), 'list');
      before.filter((l) => /beer|wine|liquor|champagne/i.test(l.item)).forEach((l) => {
        const now = list(pb.playbookFoodPlan(ev(p.type, { foodChoices: { [call.id]: dry }, foodGot: { [l.id]: true } })), 'list');
        if (!now.some((x) => x.id === l.id)) lost.push(`${p.type}: ${l.id}`);
      });
    });
    expect(lost).toEqual([]);
  });
});

test('9: every two-hour food rule says one hour above 90°F, however it writes the hours', () => {
  const bad = new Set();
  TYPES.forEach((t) => rows(ev(t, { venueKind: 'park', venue: 'Wash Park' })).concat(list((pb.getPlaybook(t) || {}).risks).map((r) => `${r.trigger}. ${r.mitigation}`)).forEach((r) => {
    if (/\b(two|2)[ -]?h(our|r)?s?\b/i.test(r) && /food|leftover|perishable|fridge|refrigerat|chill|egg|sitting out|sits out|left out|room temp/i.test(r) && !/90°F/.test(r)) bad.add(`${t}: ${r}`);
  }));
  expect([...bad]).toEqual([]);
});

test('10: an elopement with phone photos and no alcohol keeps both answers', () => {
  const e = ev('Elopement', { foodChoices: { drinks: 'No alcohol', photography: 'Self/timer + phone' } });
  const day = steps(e).find((r) => /officiant/i.test(r.task) && /check the forecast/i.test(r.task));
  expect(day.task).not.toMatch(/photographer|champagne/i);
  expect(day.task).toMatch(/without alcohol/);
});

test('11: a trip sends no thank-you to its own travelers', () => {
  ['Couples Trip', 'Group Trip'].forEach((t) => expect(steps(ev(t, { guestCount: 8 })).filter((r) => /^Thank the people who came/.test(r.task))).toEqual([]));
});

test('buttons: security and restrooms open the place rules; the cold plan opens the day plan, not a tent', () => {
  const key = (id) => stepTargetKey(ev('The Cookout'), { id: `pbt-e-${id}` });
  expect([key('hs-size-security'), key('hs-size-restrooms'), key('hs-cold-plan')]).toEqual(['place-rules', 'place-rules', 'day']);
});

test('the watch party’s trash risk says trash, with no alcohol too', () => {
  const r = risks(ev('Watch Party', { foodChoices: { alcohol: 'Dry / family-friendly' } })).find((x) => x.id === 'r_trash');
  expect(r.mitigation).toMatch(/recycling bag/);
});

test('5: a big Up next line shows the title, with the words underneath', () => {
  const allergy = steps(ev('Dinner Party')).find((r) => /^Ask about food allergies/.test(r.task));
  expect(stepHead(allergy)).toEqual({ head: 'Ask about food allergies', under: allergy.detail });
  expect(stepHead({ id: 'x', task: 'Settle: how full' })).toEqual({ head: 'Settle: how full', under: '' });
});
