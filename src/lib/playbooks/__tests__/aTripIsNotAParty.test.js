// ─── A TRIP IS NOT A PARTY (trips e2e audit, owner 12/12/2026) ───────────────
// Register: demo/docs/audits/2026-12-12_TRIPS_E2E_AUDIT.json. What the engine
// said about two trips that is party language:
//  - The Day (run of show) timed every beat "before guests arrive" / "as guests
//    arrive" on a trip for two, who have no guests (T-004).
//  - The Day's list for two people added the party basics "Food safety … hot
//    food hot … safe internal temps" and "Trash + cleanup ready … bags staged,
//    paper towels out" (T-005), and the safety walk added "Power & outlets — plan
//    where music, lights, and warmers plug in" and "stage bags and a bus tub
//    before guests arrive" (T-006).
//  - The start time it proposed said "Most couples trips are afternoon
//    gatherings" / "Most group trips are afternoon gatherings" (T-003).
// Each is read off one authored field on the trip playbooks (`meta.arrivers`)
// and the pair declaration, never the type's name.
import { playbookRunOfShow, playbookDayOfChecklist, playbookInfraPrompts } from '../index';
import { proposeStartTime } from '../../startTime';

const couples = { id: 'c', type: 'Couples Trip', name: 'Anniversary', date: '2027-06-10', endDate: '2027-06-14', guestMode: 'count', guestCount: 2, guestEstimate: 2, isDestination: true, foodChoices: {} };
const group = { id: 'g', type: 'Group Trip', name: 'Nashville', date: '2027-03-05', endDate: '2027-03-07', guestMode: 'count', guestCount: 8, guestEstimate: 8, isDestination: true, foodChoices: {} };
const party = { id: 'p', type: 'Birthday', name: 'Bday', date: '2027-03-05', guestMode: 'count', guestCount: 20, guestEstimate: 20, foodChoices: {} };

describe('The Day times a trip from the arrival, not from guests', () => {
  test('a trip for two: "before you arrive", "as you arrive", never "guests"', () => {
    const rels = playbookRunOfShow(couples).map((r) => r.rel);
    expect(rels.join(' | ')).not.toMatch(/guests/);
    expect(rels).toContain('as you arrive');
    expect(rels.some((r) => /before you arrive$/.test(r))).toBe(true);
  });
  test('a group trip: "before everyone arrives"', () => {
    const rels = playbookRunOfShow(group).map((r) => r.rel);
    expect(rels.join(' | ')).not.toMatch(/guests/);
    expect(rels).toContain('as everyone arrives');
  });
  test('a party is unchanged', () => {
    expect(playbookRunOfShow(party).map((r) => r.rel).join(' | ')).toMatch(/guests arrive/);
  });
});

describe('a trip for two gets no party-hosting basics', () => {
  test('The Day list: no food-safety or trash-station row for two; the emergency basics stay', () => {
    const ids = playbookDayOfChecklist(couples).items.map((i) => i.id);
    expect(ids).not.toContain('food');
    expect(ids).not.toContain('cleanup');
    expect(ids).toContain('emergency');
  });
  test('the safety walk: no food, outlets or trash station for two', () => {
    const keys = playbookInfraPrompts(couples).prompts.map((p) => p.key);
    expect(keys).not.toEqual(expect.arrayContaining(['food']));
    expect(keys).not.toContain('power');
    expect(keys).not.toContain('trash');
    expect(keys).toContain('emergency');
  });
  test('a party keeps them', () => {
    expect(playbookDayOfChecklist(party).items.map((i) => i.id)).toEqual(expect.arrayContaining(['food', 'cleanup']));
    expect(playbookInfraPrompts(party).prompts.map((p) => p.key)).toEqual(expect.arrayContaining(['food', 'power']));
  });
});

describe('the proposed start time of a trip is an arrival, not a gathering', () => {
  test.each([['Couples Trip', couples], ['Group Trip', group]])('%s', (_t, ev) => {
    const p = proposeStartTime({ ...ev, startTime: '' });
    expect(p.why).not.toMatch(/gathering/i);
    expect(p.why).toMatch(/arriv/i);
  });
  test('a party keeps its sentence', () => {
    // round 2 wording (owner 12/24/2026): the sentence names the kind of event, never the word "gatherings" (was /gatherings/)
    expect(proposeStartTime({ ...party, startTime: '' }).why).toMatch(/^Most .+ are in the (morning|afternoon|evening), so .+ is our suggestion\./);
  });
});
