// THE ROW'S LIT KEY NAMES THE OPEN WORK, AS THE PAGE DOES (owner 12/16/2026; census gaps left by the first key-names pass).
// Your plan's plate (the row view) lights partPathFor -> litKeyFor. The page lights its own key. When a page has work open, the row must
// say the same work: Food's approach call (the page's "Go with <the engine's pick>"), Guests' open answers ("Your answers · N to answer"),
// and a Vendors step the engine leads with no vendor to name. One source: litKeyFor reads what partPathFor hands it.
import { describe, it, expect } from 'vitest';
import { playbookFoodPlan } from '@app/lib/playbooks';
import { engineChoice, goWithLabel, shortPick } from '@app/lib/partPaths';
import { isContainerLabel } from '@app/lib/partPath';
import { partPathFor, litKeyFor, pathStatus } from '../src/partPathFor.js';

const guests = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i % 3 === 0 ? 'Pending' : 'Yes', email: 'g' + i + '@example.com' }));
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const base = (o) => ({ createdAt: '2026-11-01', vendors: [], guests: [], timeline: [], budget: [], guestCountSource: 'host', ...o });
const COOKOUT = base({ id: 'c', name: 'Lee’s cookout', type: 'Backyard BBQ', date: dateIn(12), startTime: '15:00', venueKind: 'home', venue: 'Home', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestCount: 20, guests: guests(20), totalBudget: 500 });
const WEDDING = base({ id: 'w', name: 'Ana and Ben', type: 'Wedding', date: dateIn(120), startTime: '16:00', venue: 'Elm Court Hall', venueKind: 'venue', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestCount: 80, guests: guests(12), totalBudget: 20000,
  vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 2500, depositPaid: true, depositAmt: 500 }] });
const asRow = (page, x) => { const r = partPathFor(page, { event: x.event, engine: x.engine || null, foodPlan: x.foodPlan || null, noKitchen: false, capacity: null, spend: null, a: {} }); return r && { ...r, asking: false }; };
const plan = (ev) => playbookFoodPlan(ev, {});

describe('the row (plate) key names the open work', () => {
  for (const [name, ev] of [['cookout', COOKOUT], ['wedding', WEDDING]]) {
    it(`${name}: Food's approach call lights the page's own words`, () => {
      const r = asRow('food', { event: ev, foodPlan: plan(ev) });
      expect(r.s.qs[0]).toBe('approach');
      const pick = engineChoice(ev, r.s.approachCall.id).proposed.value;
      expect(litKeyFor(r)).toBe(goWithLabel(shortPick(pick)));
    });
    it(`${name}: Guests with answers open says what is open, by the step's own count`, () => {
      const r = asRow('guests', { event: ev });
      expect(r.s.qs.length).toBeGreaterThan(0);
      const k = litKeyFor(r);
      expect(k).toBe('Answer the ' + r.s.qs.length + ' guest questions');
      expect(isContainerLabel(k)).toBe(false);
    });
  }
  it('Guests with one answer open says so in the singular', () => {
    const ev = { ...COOKOUT, date: dateIn(60), plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', guestModeSource: 'host', rsvpDeadline: '' };
    const r = asRow('guests', { event: ev });
    expect(r.s.qs).toEqual(['replyBy']);
    expect(litKeyFor(r)).toBe('Answer the guest question');
  });
  it('wedding Vendors: an engine lead on "Booked" with no vendor to name still names the work', () => {
    const r = asRow('vendors', { event: WEDDING, engine: { lead: { step: 'booked', label: '' } } });
    expect(pathStatus(r.path)).not.toBe('done');
    const k = litKeyFor(r);
    expect(k, 'a step that is open and led by the engine lights a key with words').toBeTruthy();
    expect(isContainerLabel(k)).toBe(false);
  });
  it('Guests with every answer given does not say "Answer"', () => {
    const ev = { ...COOKOUT, plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(5), guestModeSource: 'host' };
    const r = asRow('guests', { event: ev });
    expect(r.s.qs).toEqual([]);
    expect(litKeyFor(r) || '').not.toMatch(/^Answer/);
  });
});
