// ─── THE NEXT STEP ASKS THE KIND OF PLACE BEFORE THE PLACE (owner ruling 12/20/2026) ─────────────────────────────────────────────
// A local birthday that knows only its town led with "Pick the place in Anaheim." The kind (a private home, a venue, a public place)
// is asked first for every event and is never assumed, so the hero's ask is the kind question, by DECLARED kind, whatever the town.
// Once the host has said the kind (the name still pending), the ask is the place again. The words live once, in heroAsk's ASK_KINDS.
import { selectEventNextAction, eventPlan } from '../../CommandCenter';
import { heroAskFor, ASK_KINDS } from '../heroAsk';
import { editorKindFor } from '../heroEditor';
import { venueFor } from '../venueFor';

const future = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); };
const ev = (over = {}) => ({ id: 'e-hk', name: 'Test Birthday', type: 'Birthday', recordKind: 'host_event', date: future(40), guestMode: 'count', guestEstimate: 30,
  guestCountSource: 'host', totalBudget: 2400, guests: [], vendors: [], budget: [], timeline: [], venue: '', venueKind: '', venueCity: 'Anaheim', venueState: 'CA', ...over });

describe('a town and no kind: the kind is asked, not the place', () => {
  test('the top ask declares the kind question and the hero speaks it', () => {
    const e = ev();
    expect(venueFor(e).kindState).toBe('unanswered');
    const top = selectEventNextAction(e);
    expect(top.blockerType).toBe('venue-selection');
    expect(top.askKind).toBe('venue-kind');
    expect(top.ask).toBeUndefined();
    expect(heroAskFor(top, e)).toBe(ASK_KINDS['venue-kind']);
    expect(heroAskFor(top, e)).not.toMatch(/Pick the place/);
    expect(editorKindFor({ ...top, route: top.primaryRoute }, e)).toBe('venue');   // the hero's venue editor is where the keys sit
  });
  test('nothing said at all asks it too (the town does not change the question)', () => {
    const e = ev({ venueCity: '', venueState: '' });
    expect(heroAskFor(eventPlan(e).nextActions[0], e)).toBe(ASK_KINDS['venue-kind']);
  });
  test('a kind said with the name pending asks the place again', () => {
    const e = ev({ venueKind: 'venue', venueConfirmed: true });
    const top = selectEventNextAction(e);
    expect(top.askKind).toBeUndefined();
    expect(heroAskFor(top, e)).toBe('Pick the place in Anaheim.');
  });
  test('a trip asks where they are staying, not where it is', () => {
    const e = ev({ type: 'Trip', name: 'Test Trip', venueCity: '', venueState: '', venueCountry: 'Portugal' });
    const top = selectEventNextAction(e);
    expect(top.blockerType).toBe('venue-selection');
    expect(top.askKind).toBe('venue-kind-trip');
    expect(heroAskFor(top, e)).toBe(ASK_KINDS['venue-kind-trip']);
    expect(heroAskFor(top, e)).toBe('Where are you staying?');
  });
});
