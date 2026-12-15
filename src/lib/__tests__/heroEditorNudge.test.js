// F-R3-1 (audit R3, owner 12/15/2026 "no dead ends"): "Nudge the 8 who haven't replied." is a guests-domain ask, and
// DOMAIN_EDITORS gave every guests ask the headcount stepper, so the hero drew a stepper and chips and no key to the nudge.
// Same cause as the seat ask (isSeatingAsk). The nudge ask has no in-place editor; its door is its route.
import { editorKindFor, isNudgeAsk } from '../heroEditor';

const NUDGE = { key: 'rsvp-chase', domain: 'guests', route: { tab: 'Guests', focusField: 'rsvp-nudge' }, ask: 'Nudge the 8 who haven’t replied.' };

describe('the reply-nudge ask has no headcount editor', () => {
  test('isNudgeAsk reads the route the ask declares', () => {
    expect(isNudgeAsk(NUDGE)).toBe(true);
    expect(isNudgeAsk({ domain: 'guests', route: { tab: 'Guests', focusField: 'guests-entry' } })).toBe(false);
    expect(isNudgeAsk(null)).toBe(false);
  });
  test('editorKindFor gives the nudge ask no editor, so its route key is the door', () => {
    expect(editorKindFor(NUDGE, { guestMode: 'list' })).toBe(null);
  });
  test('a plain headcount ask still gets the headcount editor', () => {
    expect(editorKindFor({ domain: 'guests', route: { tab: 'Guests', focusField: 'guests-entry' } }, {})).toBe('guests');
  });
});
