// ─── THE NUDGE CARD KEEPS ITS BUTTON (owner, iPad, 12/6/2026: "Where's the CTA here?") ──
// Next step read "Nudge the 4 who haven't replied." with the guest-count
// stepper under it and no button. editorKindFor gave every guests-domain card
// the count editor before it read the card's own focusField, so the nudge
// (focusField 'rsvp-nudge', which onCta routes to the nudge sheet) lost its CTA.
// Now a declared focusField decides; the domain fills in only when none is declared.
import { editorKindFor } from '../heroEditor';

test('the nudge card opens no in-place editor, so it shows its button', () => {
  expect(editorKindFor({ domain: 'guests', route: { tab: 'Guests', focusField: 'rsvp-nudge' } }, {})).toBe(null);
});

test('a guests card that names the count still gets the count editor', () => {
  expect(editorKindFor({ domain: 'guests', route: { tab: 'Guests', focusField: 'guests-entry' } }, {})).toBe('guests');
});

test('a guests card with no declared field still gets the count editor', () => {
  expect(editorKindFor({ domain: 'guests', route: { tab: 'Guests' } }, {})).toBe('guests');
});
