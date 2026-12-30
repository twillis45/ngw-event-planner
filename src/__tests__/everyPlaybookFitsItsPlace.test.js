// THE SWEEP: every playbook, at every kind of place, and every playbook typed
// the ways a host types it (owner, 12/29/2026: "look for and test similar gaps
// across playbooks"). DIAG-restaurant.md and GAPS-workflow.md found these gaps
// by hand on a few types; each check below runs one gap class over all of them.
//
// KNOWN MISSES live in lib/__fixtures__/playbookSweepKnown.json, per check.
//   A miss that is not listed fails: something new broke.
//   A listed miss that no longer happens fails: take it off the list.
//   To take fixed ones off:  SWEEP_SHRINK=1 npm run test:one everyPlaybookFitsItsPlace
//   That command only ever removes. Nothing here can add to the list.
//
// The row checks read WORDS. They cannot tell whether a page folds a row away,
// and a row that says the wrong thing in other words gets past them.
import fs from 'fs';
import path from 'path';
import * as pb from '../lib/playbooks/index';
import * as drafts from '../lib/doItForMe';
import { buildVendorPlan } from '../lib/vendorPlan';
import { derivePlaceIntelligence } from '../lib/placeIntelligence';
import { placeQuestionsFor } from '../lib/placeQuestions';
import { hostSpending } from '../lib/hostSpending';
import { parseSmartEventText } from '../lib/smartParseEvent';
import { clausesNotUsed } from '../lib/heardClauses';
import { eventFromSentence } from '../lib/eventFromSentence';
import { venueFor } from '../lib/venueFor';

const NOW = new Date('2026-12-30T12:00:00');
jest.setTimeout(300000);
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const TYPES = pb.ALL_PLAYBOOKS.map((p) => p.type);
const TRIP_TYPES = ['Group Trip', 'Couples Trip', 'Team Retreat'];

// ── the plans ───────────────────────────────────────────────────────────────
// Denver, so a rule or custom from another region has no excuse to be there.
const inTown = { venueCity: 'Denver', venueState: 'CO', venueConfirmed: true };
const PLACES = {
  home: { venue: 'Home', venueKind: 'home', ...inTown },
  restaurant: { venue: 'Coyote Grill', venueKind: 'venue', ...inTown },
  hall: { venue: 'Elks Banquet Hall', venueKind: 'venue', ...inTown },
  hotel: { venue: 'Grand Hotel', venueKind: 'venue', ...inTown },
  park: { venue: 'Cheesman Park', venueKind: 'venue', venuePublic: true, ...inTown },
  trip: { venue: 'Rental house', venueKind: 'venue', venueCity: 'Santa Fe', venueState: 'NM', venueConfirmed: true, isDestination: true, guestsStayOvernight: true, endDate: '2027-06-14', guestCount: 8 },
};
const eventAt = (type, place, more = {}) => ({
  id: 'e', type, name: type, recordKind: 'host_event', guestCount: 40, guestCountSource: 'host', guestMode: 'count',
  date: '2027-06-12', startTime: '15:00', foodChoices: {}, guests: [], vendors: [], tasks: [], ...PLACES[place], ...more,
});
const items = (x, key = 'items') => (Array.isArray(x) ? x : (x && x[key]) || []);
// Every row a plan puts in front of her, as { on, id, text, group }.
function rowsOf(event) {
  return [
    ...pb.playbookChecklist(event, NOW).map((t) => ({ on: 'step', id: t.id.replace(/^pbt-e-/, ''), text: t.task, days: t.leadDays, detail: t.detail || t.note || t.why || '' })),
    ...pb.effectiveRos(event).map((r) => ({ on: 'day', id: r.id.replace(/^pb-ros-e-/, ''), text: r.segment, time: r.time })),
    ...items(pb.playbookFoodPlan(event), 'list').map((l) => ({ on: 'buy', id: l.id, text: l.item, group: l.group, note: l.note || '' })),
    ...items(pb.playbookCapacity(event)).map((r) => ({ on: 'rent', id: r.key, text: r.item, note: r.note || '' })),
    ...items(buildVendorPlan(event), 'categories').map((c) => ({ on: 'hire', id: c.category, text: c.category })),
    ...items(pb.playbookRisks(event)).map((r) => ({ on: 'risk', id: r.id, text: `${r.trigger}. ${r.mitigation}` })),
    // A day-of line made from a step is that step; count it once.
    ...items(pb.playbookDayOfChecklist(event)).filter((d) => !/^pbt-/.test(String(d.id || d.key))).map((d) => ({ on: 'dayof', id: String(d.id || d.key), text: `${d.label}. ${d.detail || ''}` })),
    ...items(derivePlaceIntelligence(event), 'sections').map((s) => ({ on: 'place', id: s.key, text: `${s.label}. ${s.detail || ''}` })),
  ];
}
let PLANS = null;
const plans = () => {
  if (!PLANS) {
    PLANS = {};
    TYPES.forEach((type) => {
      PLANS[type] = {};
      Object.keys(PLACES).forEach((place) => { PLANS[type][place] = rowsOf(eventAt(type, place)); });
    });
  }
  return PLANS;
};

// ── the sentences ───────────────────────────────────────────────────────────
const D = 'June 12 2027';
const SAYS = {
  plain: (t) => `${t}, ${D}, 40 people`,
  'at my house': (t) => `${t} at my house, ${D}, 40 people`,
  'at a restaurant in Denver, CO': (t) => `${t} at a restaurant in Denver, CO, ${D}, 40 people`,
  'at Coyote Grill': (t) => `${t} at Coyote Grill, ${D}, 40 people`,
  'at Olive Garden': (t) => `${t} at Olive Garden, ${D}, 40 people`,
  'at a banquet hall in Denver, CO': (t) => `${t} at a banquet hall in Denver, CO, ${D}, 40 people`,
  'at Ruby Hall': (t) => `${t} at Ruby Hall, ${D}, 40 people`,
  'at a hotel in Denver, CO': (t) => `${t} at a hotel in Denver, CO, ${D}, 40 people`,
  'at the Marriott ballroom': (t) => `${t} at the Marriott ballroom, ${D}, 40 people`,
  'at Cheesman Park': (t) => `${t} at Cheesman Park, ${D}, 40 people`,
  'at a park in Denver, CO': (t) => `${t} at a park in Denver, CO, ${D}, 40 people`,
  'church, then Ruby Hall': (t) => `${t} at St. Mark's Church then reception at Ruby Hall, ${D}, 40 people`,
  'weekend trip': (t) => `${t} weekend trip to Santa Fe, NM, June 11-13 2027, 8 people`,
  'everyone pays $40': (t) => `${t}, ${D}, 40 people, everyone pays $40`,
  '$500 deposit paid': (t) => `${t}, ${D}, 40 people, $500 deposit paid`,
  'venue is $6,000': (t) => `${t}, ${D}, 40 people, venue is $6,000`,
  '$2,000 budget': (t) => `${t}, ${D}, 40 people, $2,000 budget`,
  'rain date first': (t) => `${t}, rain date June 13 2027, 40 people, ${D}`,
  'RSVP date first': (t) => `${t}, RSVP by June 1 2027, ${D}, 40 people`,
  '40 women': (t) => `${t}, ${D}, 40 women`,
  '30 adults and 10 kids': (t) => `${t}, ${D}, 30 adults and 10 kids`,
  'dinner the night before': (t) => `${t} ${D}, dinner the night before, 40 people`,
  'rehearsal dinner June 11': (t) => `${t} ${D}, rehearsal dinner June 11 2027, 40 people`,
  '3pm to 7pm': (t) => `${t}, ${D}, 3pm to 7pm, 40 people`,
};
let HEARD = null;
const heard = () => {
  if (!HEARD) {
    HEARD = {};
    TYPES.forEach((type) => {
      HEARD[type] = {};
      Object.keys(SAYS).forEach((say) => {
        const text = SAYS[say](type);
        const made = eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'e', rsvpCode: 'r', now: NOW });
        HEARD[type][say] = { event: made.event || made, unused: clausesNotUsed(text) };
      });
    });
  }
  return HEARD;
};

// ── helpers ─────────────────────────────────────────────────────────────────
// A check returns { 'Type' or 'Type @ place': [misses] }, no empty lists.
const collect = (pairs) => {
  const out = {};
  pairs.forEach(([key, miss]) => { if (miss) (out[key] = out[key] || new Set()).add(miss); });
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v].sort()]));
};
const perType = (fn) => collect(TYPES.flatMap((t) => fn(t).map((miss) => [t, miss])));
const perPlace = (data, places, fn) => collect(TYPES.flatMap((t) => places.flatMap((p) => fn(data[t][p], t, p).map((miss) => [`${t} @ ${p}`, miss]))));
const said = (data, says, fn) => perType((t) => says.map((s) => { const m = fn(data[t][s], t, s); return m ? (m === true ? s : `${s}: ${m}`) : null; }));

// ── what a row may not say, by place ────────────────────────────────────────
const HOUSE = /dishwasher|clear (the )?sink|(?<!back of the )\bfridge\b|refrigerator|\boven\b|freezer|driveway|\bporch\b|\bneighbors\b|\bthe house\b|your (own )?(house|kitchen)\b|linens to soak|bathrooms? \+ kitchen/i;
const SELF_SERVE = /\b(cook|bake|fry|grill|marinate|brine|thaw|baste|chill|ice\b|coolers?|trash|recycling|leftovers|bus tub|food station|drinks? stations?|drink station|set the table|paper goods|disposables|cleanup kit|propane|charcoal|burner|make-ahead|snack bowls)\b/i;
const OUTDOORS = /canop|sunscreen|bug spray|light the (grill|pit|coals)|coals out/i;
const PAVILION = /pavilion|call the park|park facilities/i;
const VENUE_WORK = /\btour (and compare|venues?)|\btour, compare|\/shortlist|venue (contract|balance|hold|walk-?through|damage|RFP|manager)|(with|to|pay|issue) (the )?venue\b|venue or clubhouse|renting a room|load.?in (window|time|instructions)|vendors load in|fellowship hall|set the hall|leave the hall|room block/i;
const GROUP_TRIP = /visitors bureau|convention center|welcome bags? at the hotel|welcome letter|front desk|ballroom/i;
const HOUSE_SUPPLIES = /plates|\bcups\b|glasses|glassware|flutes|napkins|cutlery|forks|utensils|tablecloth|table covers|linens|paper (goods|towels)|disposable|dish soap|sponges|containers|\bfoil\b|wipes|trash|cleanup kit|charcoal|propane/i;
const HOUSE_RENTALS = /\btables?\b|\bchairs\b|coolers|ice chest|platters|chafer|chafing|warming|glassware|flutes|place settings|dispenser|linens|\bpot\b|burner|fryer|griddle|\bgrill\b|canop|\btent\b|\burn\b/i;
const PLAN_ROWS = ['step', 'day', 'dayof'];
function misfits(rows, type, place) {
  const inPlan = (re) => rows.filter((r) => PLAN_ROWS.includes(r.on) && re.test(r.text));
  const bad = [];
  if (place === 'home') bad.push(...inPlan(VENUE_WORK), ...inPlan(PAVILION), ...rows.filter((r) => r.on === 'hire' && /^(venue|restaurant)\b/i.test(r.text)));
  // She may cook at home the day before a party in a hall or a park, so there only the day itself counts.
  if (place === 'restaurant') bad.push(...inPlan(HOUSE), ...rows.filter((r) => r.on === 'place' && /rain backup/i.test(r.text) && !/not needed/i.test(r.text)));
  if (['hall', 'hotel', 'park'].includes(place)) bad.push(...inPlan(HOUSE).filter((r) => !(r.days < 0)));
  if (['restaurant', 'hall', 'hotel'].includes(place)) bad.push(...inPlan(PAVILION), ...inPlan(OUTDOORS));
  if (['restaurant', 'hotel'].includes(place)) {
    bad.push(...inPlan(SELF_SERVE));
    bad.push(...rows.filter((r) => r.on === 'buy' && (['Food', 'Drinks'].includes(r.group) || (r.group === 'Supplies' && HOUSE_SUPPLIES.test(r.text)))));
    bad.push(...rows.filter((r) => r.on === 'rent' && HOUSE_RENTALS.test(r.text)));
  }
  if (place === 'trip') bad.push(...inPlan(GROUP_TRIP));
  return [...new Set(bad)].map((r) => `${r.on}:${r.id}`);
}

// ── the steps a place needs ─────────────────────────────────────────────────
const HOUSE_STAFF = '(venue|restaurant|caterer|hall|hotel|manager)';
const COUNT = '(final count|final number|head ?count|guarantee|the count)';
const NEEDS = {
  'final count to the venue': { at: ['restaurant', 'hall', 'hotel'], re: new RegExp(`${COUNT}[^.;]{0,60}\\b${HOUSE_STAFF}|\\b${HOUSE_STAFF}\\b[^.;]{0,60}${COUNT}`, 'i') },
  'when the party ends': { at: ['home', 'restaurant', 'hall', 'hotel', 'park'], re: /end time|start and end|when (it|the party|the room) ends|hard.?out|curfew|until what time/i },
  'when she can get in': { at: ['restaurant', 'hall', 'hotel'], re: /load.?in|get in(to)? (the|early)|access time|set.?up (time|window|access)|when (you|we) can (get in|set up)|doors open to you/i },
  'tips': { at: ['restaurant', 'hall', 'hotel'], re: /\btips?\b(?! table)|gratuit/i },
  'restrooms': { at: ['park'], re: /restroom|bathroom|toilet|portable unit|porta/i },
  'permit or reservation': { at: ['park'], re: /permit|reserve the (pavilion|shelter|park|site|spot)|reservation/i },
  'rain plan': { at: ['park'], re: /\brain\b|forecast|weather|plan b\b|indoor fallback/i },
  'rain date': { at: ['park'], re: /rain date|backup date|postpone|move (it|the party) to/i },
  'thank-yous': { at: ['home', 'restaurant', 'hall', 'hotel', 'park', 'trip'], re: /thank/i },
};
const missingSteps = (rows, type, place) => {
  const steps = rows.filter((r) => r.on === 'step');
  const missing = Object.keys(NEEDS).filter((n) => NEEDS[n].at.includes(place) && !steps.some((s) => NEEDS[n].re.test(`${s.text} ${s.detail}`)));
  if (!steps.some((s) => s.days > 0)) missing.push('any step after the day');
  return missing;
};

// ── one region's word, shown to everyone ────────────────────────────────────
const STATES = 'Alabama|Alaska|Arizona|Arkansas|California|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|Wisconsin|Wyoming';
const REGION = new RegExp(`\\b(${STATES}|DMV|NYC|other states)\\b`);
// Names of a dish, a brand, a race or a publisher, not a place's rules.
const NOT_A_REGION = /Kentucky Derby|Louisiana Fish Fry|Louisiana\/Crystal|Texas Pete|Louisiana (hot|classic)|Michigan State Extension|Carolina\/Georgia shrimp/gi;
// A row that lists several regions and asks her to add her own is not one region's word.
const regional = (rows) => rows.filter((r) => !/add your region/i.test(r.text) && REGION.test(`${r.text} ${r.note || ''} ${r.detail || ''}`.replace(NOT_A_REGION, ''))).map((r) => `${r.on}:${r.id}`);

// ── words from the other side of the Atlantic (owner: US English) ───────────
const NOT_US = /\b(favours?|colours?|flavours?|neighbours?|honours?|licences?|centres?|centrepieces?|programmes?|cancell(ed|ing)|labell(ed|ing)|travell(ed|ing|ers?)|(alphabet|organ|personal|final|recogn|real|apolog)is(e|es|ed|er|ing|ation)|judgement|grey|cheques?|enrolment|catalogues?)\b/i;

// ── a choice that moves nothing ─────────────────────────────────────────────
const DRAFTS = ['draftInvite', 'draftGuestBrief', 'draftHelperBrief', 'draftVenueInquiry', 'draftDayBeforeDetails', 'draftShoppingList', 'draftDietaryNote', 'draftParkingInstructions'];
const attempt = (fn) => { try { return fn(); } catch (e) { return `threw ${e.message}`; } };
// Everything the pick could move, minus the call's own row (which echoes the pick).
function outcome(event, callId) {
  const plan = rowsOf(event).filter((r) => !r.id.includes(callId)).map((r) => [r.on, r.text, r.time, r.days]);
  const list = items(pb.playbookFoodPlan(event), 'list').map((l) => [l.item, l.qty, l.low, l.high]);
  const rent = items(pb.playbookCapacity(event)).map((r) => [r.item, r.qty]);
  const hires = items(buildVendorPlan(event), 'categories').map((c) => [c.category, c.estimateLow, c.estimateHigh]);
  const b = pb.playbookDecisionBoard(event, NOW);
  const calls = [...b.open, ...b.deferred, ...b.locked].map((c) => c.id).filter((id) => id !== callId).sort();
  const money = attempt(() => { const h = hostSpending(event); return [h.total, h.low, h.high, h.expected, h.foodEst]; });
  return JSON.stringify([plan, list, rent, hires, calls, money, DRAFTS.map((d) => attempt(() => drafts[d](event, { name: 'Sam' })))]);
}
const optionsOf = (d) => (d.options || []).map((o) => (typeof o === 'string' ? o : (o.value || o.label)));
const moves = (type, d, place, decide = outcome) => new Set(optionsOf(d).map((o) => decide(eventAt(type, place, { foodChoices: { [d.id]: o } }), d.id))).size > 1;
const deadChoices = (decide) => perType((type) => (pb.getPlaybook(type).decisions || [])
  .filter((d) => optionsOf(d).length > 1 && !['home', 'hall', 'park'].some((place) => moves(type, d, place, decide)))
  .map((d) => d.id));

// ── the checks ──────────────────────────────────────────────────────────────
const PLACE_WORDS = {
  'at my house': 'home', 'at a restaurant in Denver, CO': 'restaurant', 'at Coyote Grill': 'restaurant', 'at Olive Garden': 'restaurant',
  'at a banquet hall in Denver, CO': 'hall', 'at Ruby Hall': 'hall', 'at a hotel in Denver, CO': 'hotel', 'at the Marriott ballroom': 'hotel',
  'at Cheesman Park': 'park', 'at a park in Denver, CO': 'park',
};
const dayAfter = (rows) => rows.filter((r) => r.on === 'day');
const CHECKS = {
  'creation: the kind of party she typed': (h) => said(h, Object.keys(SAYS), ({ event }, t, s) => event.type !== t && !(s === 'weekend trip' && event.type === 'Group Trip') && `saved as ${event.type || 'nothing'}`),
  'creation: the name keeps her words': (h) => said(h, ['plain'], ({ event }, t) => !String(event.name).includes(t.replace(/^The /, '')) && `named ${event.name}`),
  'creation: the place she said': (h) => {
    const one = said(h, Object.keys(PLACE_WORDS), ({ event, unused }, t, s) => {
      const v = venueFor(event);
      if (v.placeKind === PLACE_WORDS[s]) return false;
      if (event.venue) return `read as ${v.placeKind || 'no known kind'}`;
      return unused.length ? 'dropped, and listed' : 'dropped, not listed';
    });
    const two = said(h, ['church, then Ruby Hall'], ({ event }) => !(/Mark/.test(event.venue) && /Ruby Hall/.test(JSON.stringify(event))) && `saved as ${event.venue || 'nothing'}`);
    TYPES.forEach((t) => { if (two[t]) one[t] = [...(one[t] || []), ...two[t]].sort(); });
    return one;
  },
  'creation: only a budget is a budget': (h) => said(h, ['everyone pays $40', '$500 deposit paid', 'venue is $6,000', '$2,000 budget'], ({ event }, t, s) => {
    const b = Number(event.totalBudget) || 0;
    return s === '$2,000 budget' ? b !== 2000 && `budget ${b}` : [40, 500, 6000].includes(b) && `budget ${b}`;
  }),
  'creation: the party date is the party date': (h) => said(h, ['plain', 'rain date first', 'RSVP date first', 'rehearsal dinner June 11'], ({ event }) => event.date !== '2027-06-12' && `saved on ${event.date}`),
  'creation: her headcount': (h) => said(h, ['plain', '40 women', '30 adults and 10 kids'], ({ event }) => (event.guestCount ?? event.guestEstimate) !== 40 && `planned for ${event.guestCount ?? event.guestEstimate}`),
  'creation: a local hotel is not a trip': (h) => said(h, ['at a hotel in Denver, CO', 'at the Marriott ballroom'], ({ event }, t) => !TRIP_TYPES.includes(t) && !!(event.isDestination || event.guestsStayOvernight) && 'called a trip'),
  'creation: her start and end time': (h) => perType((t) => [
    ['dinner the night before', 'rehearsal dinner June 11'].filter((s) => h[t][s].event.startTime !== h[t].plain.event.startTime).map((s) => `${s}: moved the start time`),
    /"(19:00|7:00 PM)"/.test(JSON.stringify(h[t]['3pm to 7pm'].event)) || h[t]['3pm to 7pm'].unused.some((u) => /7/.test(u)) ? [] : ['3pm to 7pm: end time dropped, not listed'],
  ].flat()),
  'plan: rows fit the place': (h, p) => perPlace(p, Object.keys(PLACES), misfits),
  'plan: the place changes the plan': (h, p) => perType((t) => ['restaurant', 'hall', 'hotel', 'park'].filter((place) => {
    const text = (rows) => JSON.stringify(rows.filter((r) => ['step', 'day', 'buy', 'rent'].includes(r.on)).map((r) => [r.on, r.text]));
    return text(p[t][place]) === text(p[t].home);
  })),
  'plan: the steps this place needs': (h, p) => perPlace(p, Object.keys(PLACES), missingSteps),
  'plan: no hunting for a venue she has': (h, p) => perPlace(p, ['restaurant', 'hall', 'hotel', 'park'], (rows) => rows.filter((r) => r.on === 'step' && /\btour (and compare|venues?)|\btour, compare|\/shortlist|venue RFP/i.test(r.text)).map((r) => r.id)),
  'plan: step titles of 60 or fewer, or a detail': (h, p) => collect(TYPES.flatMap((t) => Object.values(p[t]).flat().filter((r) => r.on === 'step' && r.text.length > 60 && !r.detail).map((r) => [t, r.id]))),
  'plan: no one region speaks for all': (h, p) => collect(TYPES.flatMap((t) => regional(['home', 'restaurant', 'hall', 'hotel', 'park'].flatMap((place) => p[t][place])).map((id) => [t, id]))),
  'plan: claims only what it holds': (h, p) => collect(TYPES.flatMap((t) => Object.values(p[t]).flat()
    .filter((r) => (r.on === 'day' && /\byou(’ve|'ve)? (booked|reserved|hired|rented)\b/i.test(r.text)) || (r.on === 'buy' && /the caterer provides/i.test(r.text)))
    .map((r) => [t, `${r.on}:${r.id}`]))),
  'plan: day times make sense': (h, p) => collect(TYPES.flatMap((t) => Object.values(p[t]).flatMap(dayAfter)
    .filter((r) => !r.time || (/^morning\b/i.test(r.text) && Number(r.time.slice(0, 2)) >= 12)).map((r) => [t, r.id]))),
  'plan: US spelling': (h, p) => collect(TYPES.flatMap((t) => Object.values(p[t]).flat().filter((r) => NOT_US.test(r.text)).map((r) => [t, `${r.on}:${r.id}: ${r.text.match(NOT_US)[0].toLowerCase()}`]))),
  'plan: a choice changes something': (h, p, decide) => deadChoices(decide),
  'plan: a no at the door changes something': () => perType((t) => {
    const need = { accessNeeds: [{ kind: 'step-free', phrase: 'she uses a walker', source: 'host-said' }] };
    const after = (place, more) => { const e = eventAt(t, place, { ...need, guestCount: 60, ...more }); return JSON.stringify([rowsOf(e).map((r) => [r.on, r.text]), placeQuestionsFor(e).map((q) => q.question)]); };
    return [
      after('hall', { venueStepFree: true }) === after('hall', { venueStepFree: false }) && 'step-free way in',
      after('park', { permitChecked: true }) === after('park', { permitChecked: false }) && 'park permit',
    ].filter(Boolean);
  }),
};

// ── the known misses ────────────────────────────────────────────────────────
const KNOWN_FILE = path.join(__dirname, '../lib/__fixtures__/playbookSweepKnown.json');
const KNOWN = JSON.parse(fs.readFileSync(KNOWN_FILE, 'utf8'));
// One line per type and place, so a change to the list reads as a change to one place.
const asText = (all) => `{\n${Object.keys(all).map((n) => ` ${JSON.stringify(n)}: {\n${Object.keys(all[n]).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(all[n][k])}`).join(',\n')}\n }`).join(',\n')}\n}\n`;
const flat = (found) => Object.keys(found).flatMap((k) => found[k].map((m) => `${k} | ${m}`));
const versus = (found, known) => {
  const f = new Set(flat(found)); const k = new Set(flat(known));
  return { fresh: [...f].filter((x) => !k.has(x)), stale: [...k].filter((x) => !f.has(x)) };
};
const run = (name, h = heard(), p = plans(), decide) => CHECKS[name](h, p, decide);

// The size of each list the day it was written (12/30/2026). A list may be shorter, never longer.
const CEILING = {
  'creation: the kind of party she typed': 130,
  'creation: the name keeps her words': 6,
  'creation: the place she said': 294,
  'creation: only a budget is a budget': 147,
  'creation: the party date is the party date': 98,
  'creation: her headcount': 46,
  'creation: a local hotel is not a trip': 46,
  'creation: her start and end time': 131,
  'plan: rows fit the place': 3271,
  'plan: the place changes the plan': 187,
  'plan: the steps this place needs': 1188,
  'plan: no hunting for a venue she has': 24,
  'plan: step titles of 60 or fewer, or a detail': 961,
  'plan: no one region speaks for all': 7,
  'plan: claims only what it holds': 11,
  'plan: day times make sense': 9,
  'plan: US spelling': 6,
  'plan: a choice changes something': 145,
  'plan: a no at the door changes something': 98,
};

describe('every playbook, at every kind of place', () => {
  test('the sweep covers every playbook', () => {
    expect(TYPES.length).toBeGreaterThanOrEqual(49);
    TYPES.forEach((t) => Object.keys(PLACES).forEach((place) => {
      expect([t, place, plans()[t][place].some((r) => r.on === 'step')]).toEqual([t, place, true]);
    }));
    expect(Object.keys(KNOWN).sort()).toEqual(Object.keys(CHECKS).sort());
  });
  test.each(Object.keys(CHECKS))('%s', (name) => {
    const { fresh, stale } = versus(run(name), KNOWN[name]);
    if (process.env.SWEEP_SHRINK && stale.length) {
      const gone = new Set(stale); const all = JSON.parse(fs.readFileSync(KNOWN_FILE, 'utf8'));
      all[name] = Object.fromEntries(Object.entries(all[name]).map(([k, v]) => [k, v.filter((m) => !gone.has(`${k} | ${m}`))]).filter(([, v]) => v.length));
      fs.writeFileSync(KNOWN_FILE, asText(all));
      expect(fresh).toEqual([]);
      return;
    }
    expect({ 'new misses': fresh, 'fixed, so take off the list': stale }).toEqual({ 'new misses': [], 'fixed, so take off the list': [] });
    expect(flat(KNOWN[name]).length).toBeLessThanOrEqual(CEILING[name]);
  });
});

// ── each check, seen failing ────────────────────────────────────────────────
// One fault a check, planted in a copy of what the app returned. The check has
// to name it as a NEW miss, or the check is decoration.
describe('each check catches a planted fault', () => {
  const heardWith = (say, patch, unused = []) => {
    const h = { ...heard(), Birthday: { ...heard().Birthday } };
    h.Birthday[say] = { event: { ...h.Birthday[say].event, ...patch }, unused };
    return [h, plans()];
  };
  const planWith = (place, change) => {
    const p = { ...plans(), Birthday: { ...plans().Birthday } };
    p.Birthday[place] = change(p.Birthday[place]);
    return [heard(), p];
  };
  const row = (r) => (rows) => [...rows, { on: 'step', id: 'planted', text: 'Planted', days: -1, detail: '', ...r }];
  const FAULTS = {
    'creation: the kind of party she typed': () => heardWith('at my house', { type: 'Wedding' }),
    'creation: the name keeps her words': () => heardWith('plain', { name: 'Event' }),
    'creation: the place she said': () => heardWith('at Ruby Hall', { venue: '' }),
    'creation: only a budget is a budget': () => heardWith('$2,000 budget', { totalBudget: '' }),
    'creation: the party date is the party date': () => heardWith('plain', { date: '2027-06-13' }),
    'creation: her headcount': () => heardWith('plain', { guestCount: 20 }),
    'creation: a local hotel is not a trip': () => heardWith('at the Marriott ballroom', { isDestination: true }),
    'creation: her start and end time': () => { const [h, p] = heardWith('plain', {}); h['Dinner Party'] = { ...h['Dinner Party'], 'dinner the night before': { event: { startTime: '09:00' }, unused: [] } }; return [h, p]; },
    'plan: rows fit the place': () => planWith('home', row({ text: 'Tour venues and sign the venue contract' })),
    'plan: the place changes the plan': () => { const [h, p] = planWith('home', (x) => x); p["New Year's Eve Party"] = { ...p["New Year's Eve Party"], restaurant: p["New Year's Eve Party"].home }; return [h, p]; },
    'plan: the steps this place needs': () => planWith('restaurant', (rows) => rows.filter((r) => !/thank/i.test(r.text))),
    'plan: no hunting for a venue she has': () => planWith('hall', row({ text: 'Tour venues' })),
    'plan: step titles of 60 or fewer, or a detail': () => planWith('home', row({ text: 'x'.repeat(61) })),
    'plan: no one region speaks for all': () => planWith('home', row({ text: 'Texas law says so' })),
    'plan: claims only what it holds': () => planWith('home', row({ on: 'day', text: 'The band you booked', time: '15:00' })),
    'plan: day times make sense': () => planWith('home', row({ on: 'day', text: 'Doors', time: null })),
    'plan: US spelling': () => planWith('home', row({ text: 'Set the favours out' })),
    'plan: a choice changes something': () => [heard(), plans(), () => 'the same plan'],
  };
  // Every type already misses both halves of this one, so nothing worse can be planted: only "stale" can go red.
  const ALL_MISS_ALREADY = ['plan: a no at the door changes something'];
  test('every check has a fault', () => {
    expect([...Object.keys(FAULTS), ...ALL_MISS_ALREADY].sort()).toEqual(Object.keys(CHECKS).sort());
    ALL_MISS_ALREADY.forEach((n) => expect(flat(KNOWN[n]).length).toBe(TYPES.length * 2));
  });
  test.each(Object.keys(FAULTS))('%s', (name) => {
    const [h, p, decide] = FAULTS[name]();
    expect(versus(run(name, h, p, decide), KNOWN[name]).fresh.length).toBeGreaterThan(0);
  });
  test('a listed miss that is fixed goes stale', () => {
    Object.keys(CHECKS).forEach((n) => expect(versus({}, KNOWN[n]).stale.length).toBe(flat(KNOWN[n]).length));
  });
});
