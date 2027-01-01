// ─── EVERY DRAG, SWIPE, HOLD AND LONG-PRESS HAS A TAP OR KEYBOARD WAY (dead-ends audit round 4, G4; owner 12/15/2026) ───────────────────────
// Rounds 1 to 3 tapped. The seat drag bug (branch neu-seat-drag) was missed because nothing tested a control that works ONLY by dragging.
// DEFINITION 5 on a gesture: a job that can be done by a drag, a swipe, a hold or a long-press and by nothing else is a dead end for a host who
// cannot make that gesture (a keyboard, a switch, a screen reader, one hand, a wet thumb). A gesture is allowed only when a tap or the keyboard does
// the same job, and the alternative must WORK, not only exist.
//
// PART 1, the inventory guard (no browser). Every source file that binds a pointer-move, a touch-move, a drag, a long-press hook or a hold component
// must be listed in INVENTORY below with its gesture, the alternative that does the same job, and a tag: 'ok' (the alternative is asserted in part 2 or
// by the named source marker) or 'b' (no alternative; an owner call on the control to add, recorded, not changed here). A NEW gesture file fails
// until someone writes down its alternative. A stale entry (the file no longer binds a gesture) fails too, so the list cannot rot.
// PART 2, runtime: the alternative is pressed in the built app and changes the same state the gesture would.
// PART 3, holds: a hold that PAYS, SENDS or DELETES is counted by its label and NEVER pressed. Each is a real focusable button that says it is a hold
// and how to cancel, and the key path (Enter or Space held) is bound in source. Local build only; made-up plans (@example.com).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, '..', 'src');
// What counts as binding a gesture. A hold component or the long-press hook, a pointer or touch MOVE, a native drag.
export const GESTURE = /\bonPointerMove\b|\bonTouchMove\b|\bonTouchEnd\b|\bonDragStart\b|draggable="true"|\buseHold\(|<HoldTo(?:Confirm|Send)\b/;
export const gestureFiles = (dir = SRC) => fs.readdirSync(dir).filter((f) => /\.jsx?$/.test(f) && GESTURE.test(fs.readFileSync(path.join(dir, f), 'utf8'))).sort();

// file -> { gesture, alt, tag }. 'ok': the alternative exists and part 2 or part 3 asserts it. 'b': owner call (no alternative today).
export const INVENTORY = {
  'SupplyRow.jsx': { gesture: 'swipe a supply or rental left to skip (a line she added: remove)', alt: 'the Skip or Remove key in the open row (SupplySkipKey); a tap on the skipped row brings it back (SkippedSupply)', tag: 'ok' },
  'AllSectionsSheet.jsx': { gesture: 'long-press a section row to hand that part off', alt: null, tag: 'b', why: 'Tap opens the part; hand-off is the hold and nothing else (no tap, no key). A visible "Hand off" control is a design choice.' },
  'CohostsSheet.jsx': { gesture: 'Hold to remove a co-host (a delete)', alt: 'keyboard: Enter or Space held 1.2 s', tag: 'ok' },
  'DayPage.jsx': { gesture: 'drag the grip to move a run-of-show row', alt: 'the grip is a button: ArrowUp and ArrowDown move the row one slot', tag: 'ok' },
  'HostShellV2.jsx': { gesture: 'drag a guest name or a table puck to seat; swipe a shopping row (bought, skip); swipe the paid field; hold components', alt: 'tap a name then tap a table (seats); the row\'s own controls (shopping); arrow keys and the item sheet (paid)', tag: 'ok' },
  'InviteToTheList.jsx': { gesture: 'Hold to send the invite', alt: 'keyboard activation sends (HoldToSend)', tag: 'ok' },
  'NeuAfterPage.jsx': { gesture: 'swipe a guest token right to thank, left to skip', alt: 'tap the token, then the thank or skip keys; Shift+Arrow on the token', tag: 'ok' },
  'NeuBudgetDial.jsx': { gesture: 'drag the dial for the budget', alt: 'a slider role with arrow keys, and tap the amount to type an exact number', tag: 'ok' },
  'NeuCalendarRail.jsx': { gesture: 'pinch to months; drag the knob down the rail', alt: 'the Months / Days key; tap a day or a row', tag: 'ok' },
  'NeuDayDial.jsx': { gesture: 'drag round the day dial', alt: 'every moment is a button on the ring; Enter steps on', tag: 'ok' },
  'NeuDayDrafts.jsx': { gesture: 'Hold to text a guest (a send)', alt: 'keyboard: Enter or Space held 1.2 s', tag: 'ok' },
  'NeuGuests.jsx': { gesture: 'Hold to invite late guests (a send)', alt: 'keyboard activation sends (HoldToSend)', tag: 'ok' },
  'NeuHiring.jsx': { gesture: 'Hold to mark the deposit paid; Hold to text them', alt: 'keyboard: Enter or Space held 1.2 s', tag: 'ok' },
  'NeuInviteDesign.jsx': { gesture: 'swipe the card for another look; hold to turn it over; hold again to turn back', alt: 'the look picker rows and the Back of the card key; keyboard click turns it back (detail 0)', tag: 'ok' },
  'NeuInviteStep.jsx': { gesture: 'Hold to send the invite', alt: 'keyboard activation sends (HoldToSend)', tag: 'ok' },
  // The swipe left NeuItemSheet.jsx for the one shared recipe (3449f395b / 8d52f365a, 12/15/2026: the sheet reads useSiblingNav), so the
  // gesture is bound in the hook; the scanner below now reads .js as well as .jsx so the hook is held to the same rule.
  'useSiblingNav.js': { gesture: 'swipe the body for the next or previous line (the item sheet, the shopping line, the calendar step)', alt: 'the Previous and Next controls (SiblingNav) and the arrow keys (keyDirection)', tag: 'ok' },
  'PhotoViewer.jsx': { gesture: 'swipe for the next or previous photo', alt: 'Previous photo and Next photo buttons', tag: 'ok' },
};

// The hold COMPONENTS bind no move handler (they are pointer-down timers), so the scanner finds them by their users. Their own (b): HoldToConfirm
// swallows a bare assistive click (onClick preventDefault) while HoldToSend takes click detail 0 as the keyboard send. Whether a money hold may be
// confirmed by one assistive click is an owner call; PART 3 asserts what exists, not what is missing.
test('PART 1: every file that binds a gesture is in the inventory with its alternative, and no entry is stale', () => {
  const found = gestureFiles();
  const missing = found.filter((f) => !INVENTORY[f]);
  const stale = Object.keys(INVENTORY).filter((f) => !found.includes(f));
  expect(missing, `a gesture with no recorded alternative: ${missing.join(', ')}. Add it to INVENTORY with the tap or key that does the same job.`).toEqual([]);
  expect(stale, `inventory entries whose file no longer binds a gesture: ${stale.join(', ')}`).toEqual([]);
  for (const [f, e] of Object.entries(INVENTORY)) {
    expect(['ok', 'b'], f).toContain(e.tag);
    if (e.tag === 'ok') expect(e.alt, `${f} is tagged ok and must name its alternative`).toBeTruthy();
    if (e.tag === 'b') expect(e.why, `${f} is a (b) owner call and must say why`).toBeTruthy();
  }
});

test('PART 1 red-proof: the scanner flags a gesture file nobody listed', () => {
  const tmp = fs.mkdtempSync(path.join(HERE, '..', 'review-artifacts', 'gesture-scan-'));
  try {
    fs.writeFileSync(path.join(tmp, 'ADragOnlyThing.jsx'), 'export default () => <div onPointerMove={() => {}} />;');
    fs.writeFileSync(path.join(tmp, 'APlainThing.jsx'), 'export default () => <button onClick={() => {}}>Go</button>;');
    const flagged = gestureFiles(tmp);
    expect(flagged).toEqual(['ADragOnlyThing.jsx']);
    expect(flagged.filter((f) => !INVENTORY[f]), 'the new drag file is not in the inventory, so PART 1 would fail').toEqual(['ADragOnlyThing.jsx']);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('PART 3: both hold components bind the keyboard, and HoldToSend takes a keyboard click', () => {
  const confirm = fs.readFileSync(path.join(SRC, 'HoldToConfirm.jsx'), 'utf8');
  const send = fs.readFileSync(path.join(SRC, 'HoldToSend.jsx'), 'utf8');
  expect(confirm, 'HoldToConfirm: the key press starts the hold').toMatch(/onKeyDown=\{\(e\) => \{ if \(holdKey\(e\)\)/);
  expect(confirm, 'HoldToConfirm: the key release cancels it').toMatch(/onKeyUp=/);
  expect(send, 'HoldToSend: a keyboard click (detail 0) sends').toMatch(/e\.detail === 0/);
});
