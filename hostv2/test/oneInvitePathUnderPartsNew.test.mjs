// ONE INVITE PATH (owner report, 12/2/2026, about 11:45 PM EST: "Old invite
// path showing up under parts=new"). Under ?parts=new every way into the
// invite opens the Guests kit's own page and sheet; the old Guest list's
// invites block, the old send sheet (InviteToTheList) and the old nudge draft
// open only on the old path (?parts=old, or no flag until the default flips).
// No duplicate surfaces.
import { describe, it, expect } from 'vitest';
import { inviteDoorFor, kitSheetForDoor, kitPageForSheet } from '../src/sendingDoors.js';

const NEW = { guestsKitOn: true, partsNew: true };
const OLD = { guestsKitOn: true, partsNew: false };

describe('under parts=new every invite door opens the kit', () => {
  it('"Invite your guest list" (confirm) opens Your invite with Send the invite up', () => {
    expect(inviteDoorFor({ draft: 'invite', mode: 'confirm', sendsInvite: true }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'invite', open: 'send' });
  });
  it('a send with no mode yet (hero, Copy the invite) is the same send sheet', () => {
    expect(inviteDoorFor({ draft: 'invite', sendsInvite: true }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'invite', open: 'send' });
  });
  it('"Text it yourself" (copy) opens the kit\'s Copy the invite', () => {
    expect(inviteDoorFor({ draft: 'invite', mode: 'copy', sendsInvite: true }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'invite', open: 'copy' });
  });
  it('"Invite message" (save) opens the kit\'s Edit the words', () => {
    expect(inviteDoorFor({ draft: 'invite', mode: 'save' }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'invite', open: 'words' });
  });
  it('the checklist, alerts and the hero (guests-invites) open Your invite', () => {
    expect(inviteDoorFor({ route: { kind: 'guests', focus: 'invites' } }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'invite', open: null });
  });
  it('a note to everyone (guests-invites-<id>: "Draft guest update", "Tell your guests") opens Updates', () => {
    expect(inviteDoorFor({ route: { kind: 'guests', focus: 'invites' }, focusField: 'guests-invites-ev1' }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'updates', open: null });
    expect(inviteDoorFor({ route: { kind: 'guests', focus: 'invites' }, focusField: 'guests-invites' }, NEW))
      .toEqual({ kind: 'guests-kit', page: 'invite', open: null });
  });
  it('the nudge opens the kit\'s Guests with its nudge sheet up', () => {
    expect(inviteDoorFor({ draft: 'nudge' }, NEW)).toEqual({ kind: 'guests-kit', page: 'guests', open: 'nudge' });
    expect(inviteDoorFor({ route: { kind: 'guests', focus: 'nudge' } }, NEW)).toEqual({ kind: 'guests-kit', page: 'guests', open: 'nudge' });
  });
  it('the door\'s sheet reaches the kit page, and the page is the kit\'s', () => {
    const s = inviteDoorFor({ draft: 'invite', mode: 'confirm', sendsInvite: true }, NEW);
    expect(kitSheetForDoor(s)).toBe('send');
    expect(kitPageForSheet(s, { ...NEW, peopleMode: false })).toBe('invite');
  });
  it('other drafts are not invite doors', () => {
    expect(inviteDoorFor({ draft: 'other' }, NEW)).toBeNull();
    expect(inviteDoorFor({ route: { kind: 'guests', focus: 'updates' } }, NEW)).toBeNull();
  });
});

describe('the old path keeps its old sheets', () => {
  it('without parts=new nothing is rerouted', () => {
    expect(inviteDoorFor({ draft: 'invite', mode: 'confirm', sendsInvite: true }, OLD)).toBeNull();
    expect(inviteDoorFor({ route: { kind: 'guests', focus: 'invites' } }, OLD)).toBeNull();
    expect(inviteDoorFor({ draft: 'nudge' }, OLD)).toBeNull();
  });
  it('with the Guests kit off (?guests=old) nothing is rerouted', () => {
    expect(inviteDoorFor({ draft: 'invite', sendsInvite: true }, { guestsKitOn: false, partsNew: true })).toBeNull();
  });
  it('"What went out" still opens Your invite on its sheet', () => {
    expect(kitSheetForDoor({ kind: 'invite-sent' })).toBe('sent');
  });
});

// THE GUEST LIST'S FOCUSED DOORS (Guests path audit, 12/3/2026, F-04 / F-05):
// the board's "Guests — handled" chip and ribbon (the count, guests-entry), the
// board's questions line and "Updates to everyone" opened the old Guest list.
// Under ?parts=new each opens the kit page that holds it. Guest photos have no
// kit page yet, so the kit's own "Photos from guests" opens the old sheet one
// tap down (`legacy`) until they get one.
describe('under parts=new the Guest list\'s focused doors open the kit', () => {
  const P = { ...NEW, peopleMode: false };
  it('the count (guests-entry: the chip, the ribbon) opens Guests', () => {
    expect(kitPageForSheet({ kind: 'guests', focus: 'entry' }, P)).toBe('guests');
  });
  it('questions and updates to everyone open Updates and questions', () => {
    expect(kitPageForSheet({ kind: 'guests', focus: 'questions' }, P)).toBe('updates');
    expect(kitPageForSheet({ kind: 'guests', focus: 'updates' }, P)).toBe('updates');
  });
  it('a sheet the kit opened one tap down stays the old sheet', () => {
    expect(kitPageForSheet({ kind: 'guests', focus: 'updates', legacy: true }, P)).toBeNull();
  });
  it('without parts=new the focused doors keep the old sheet', () => {
    expect(kitPageForSheet({ kind: 'guests', focus: 'entry' }, { ...OLD, peopleMode: false })).toBeNull();
    expect(kitPageForSheet({ kind: 'guests', focus: 'questions' }, { ...OLD, peopleMode: false })).toBeNull();
  });
});

// PHOTOS HAVE THEIR KIT HOME (Guests path audit F-05, 12/3/2026; UX_12 §8a
// line 209): guest photos live under the kit's Updates and questions. Under
// ?parts=new the board's photos row opens Updates with "Photos from guests" up.
describe('under parts=new guest photos open Updates and questions', () => {
  const P = { ...NEW, peopleMode: false };
  it('the board\'s photos row opens Updates with the photos sheet up', () => {
    const s = { kind: 'guests', focus: 'photos' };
    expect(kitPageForSheet(s, P)).toBe('updates');
    expect(kitSheetForDoor(s)).toBe('photos');
  });
  it('without parts=new the photos keep the old sheet', () => {
    expect(kitPageForSheet({ kind: 'guests', focus: 'photos' }, { ...OLD, peopleMode: false })).toBeNull();
  });
});

// MESSAGES FOLDS INTO UPDATES AND QUESTIONS (Guests path audit F-06; owner,
// 12/3/2026: "Do the recommended", option a). The kit's "Everything that went
// out" gains an Everyone view (guests, vendors, co-hosts, helpers: the same
// timeline the Messages sheet reads). Under ?parts=new, Messages in All
// sections and search opens Updates and questions with Everyone on; under
// ?parts=old the Messages sheet stays as it was.
describe('under parts=new Messages opens Updates and questions, with Everyone on', () => {
  const P = { ...NEW, peopleMode: false };
  it('every Messages door lands on Updates, Everyone', () => {
    const s = { kind: 'messages', entry: 'section_list' };
    expect(kitPageForSheet(s, P)).toBe('updates');
    expect(kitSheetForDoor(s)).toBe('everyone');
  });
  it('without parts=new the Messages sheet stays', () => {
    expect(kitPageForSheet({ kind: 'messages' }, { ...OLD, peopleMode: false })).toBeNull();
  });
});
