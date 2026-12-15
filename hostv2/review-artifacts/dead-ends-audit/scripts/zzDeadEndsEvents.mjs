// Shared by the sweep and the gaps specs (a spec file must not import another spec file).
import { readFileSync, existsSync } from 'node:fs';
const ROOT = '/private/tmp/claude-501/s/510490168880/scratchpad/dead-ends-audit/hostv2/review-artifacts/dead-ends-audit/';
const DATA = ROOT + 'data/';
export const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const TYPES = ['Anniversary', 'Baby Shower', 'Bachelorette Party', 'Bachelor Party', 'Get-Together', 'Birthday', 'Board Meeting', 'Bridal Shower', 'Brunch', 'Card Party', 'Client Dinner', 'Conference', 'Couples Trip', 'Crab Feast', 'Crawfish Boil', 'Day Party', 'Dinner Party', 'Elopement', 'Engagement Party', 'Ethiopian Coffee Ceremony', 'Fish Fry', 'Friendsgiving', 'Fundraiser / Gala', 'Game Night', 'Gender Reveal', 'Graduation', 'Group Trip', 'Halloween Party', 'Holiday Party', 'Housewarming', 'Juneteenth Cookout', 'Kwanzaa Gathering', 'Low Country Boil', "New Year's Eve Party", 'PTA / Booster Fundraiser', 'Pupusa Gathering', 'Quinceañera', 'Repast', 'Retirement Party', 'Reunion', 'Sunday Dinner', 'Surprise Proposal', 'Sweet 16', 'Team Retreat', 'Thanksgiving Hosting', 'The Cookout', 'Vow Renewal', 'Watch Party', 'Wedding'];
const TRIP = /trip/i;
const withTimeline = { couples: 'couples-trip', wedding: 'wedding', birthday: 'birthday', elopement: 'elopement', group: 'group-trip' };
const FILE = { 'couples-trip': 'couples', wedding: 'wedding', birthday: 'birthday', elopement: 'elopement', 'group-trip': 'group' };
export const eventFor = (ts, state) => {
  const type = ts === 'honeymoon' ? 'Couples Trip' : (TYPES.find((t) => slug(t) === ts) || ts);
  const f = FILE[ts] && DATA + 'event-' + FILE[ts] + '.json';
  let ev = f && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { id: 'zz-' + ts, name: type, type, date: '2027-06-10', endDate: TRIP.test(type) ? '2027-06-14' : undefined, venueCity: TRIP.test(type) ? 'Cancun' : 'Asheville, NC', venueCountry: TRIP.test(type) ? 'Mexico' : undefined, isDestination: TRIP.test(type) || undefined, guestMode: 'count', guestEstimate: 20, guestCount: 20, totalBudget: 8000, budget: [], vendors: [], guests: [], timeline: [] };
  if (ts === 'honeymoon') ev = { ...ev, name: 'Our honeymoon', createdFromText: 'our honeymoon in Cancun in June, just the two of us', honoree: 'us' };
  const tl = ev.timeline || []; const n = tl.length;
  const k = { new: 0, mid: Math.floor(n / 2), nearly: Math.max(0, n - 2), done: n, late: 0, over: Math.floor(n / 2), under: Math.floor(n / 2), nodate: Math.floor(n / 2), noguests: Math.floor(n / 2) }[state] ?? Math.floor(n / 2);
  ev = { ...ev, timeline: tl.map((t, i) => ({ ...t, done: i < k })) };
  if (state === 'over') ev = { ...ev, totalBudget: 1000, budget: [{ id: 'lodging', category: 'Lodging', budgeted: 2500, actual: 2400 }] };
  if (state === 'under') ev = { ...ev, totalBudget: 40000, budget: [{ id: 'lodging', category: 'Lodging', budgeted: 2500, actual: 300 }] };
  if (state === 'nodate') { ev = { ...ev, date: '', endDate: '' }; }
  if (state === 'noguests') ev = { ...ev, guestEstimate: 0, guestCount: 0, guests: [] };
  return ev;
};
export const CLOCK = { late: '2027-06-08T10:00:00', new: '2026-12-14T10:00:00', done: '2027-06-20T10:00:00' };
