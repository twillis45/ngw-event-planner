// ─── SELECT SEVERAL GUESTS (owner 12/17/2026, slice 3): THE STATIC GUARDS ───
// The browser half is e2e/guestsSelectMany.spec.mjs (every project) and guestsSelectManyMeasured.spec.mjs (390, 820, 1194, 1440, dark and light); the pure half
// is src/lib/__tests__/guestBulk.test.js (jest). These pin what a later edit must not quietly undo: one patch per bulk action (one Undo), the one write being
// guests[i].rsvp (no host-entered basis, a later row), the bar in the page's one place, the new stylesheet on tokens only, and nothing in a frozen file.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(here, '..', '..', p), 'utf8');
const bulk = read('src/lib/guestBulk.js');
const page = read('src/guestsKit/GuestsPage.jsx');
const bar = read('src/guestsKit/GuestSelectBar.jsx');
const room = read('hostv2/src/NeuGuests.jsx');
const pair = read('hostv2/src/NeuGuestsPair.jsx');
const nudge = read('src/lib/replyNudge.js');
const neuCss = read('hostv2/src/neu.css');
const css = read('hostv2/src/neu-guest-select.css');
const strip = (c) => c.replace(/\/\*[\s\S]*?\*\//g, '');

describe('a bulk action is ONE change, so it has one Undo', () => {
  it('each bulk edit returns a single { patch, msg }, and the page saves it with one save() call', () => {
    expect(bulk).toMatch(/export function bulkMarkEdit/);
    expect(bulk).toMatch(/export function bulkRemoveEdit/);
    expect(page).toMatch(/const markSel = \(v\) => \{ const ed = bulkMarkEdit\(ev, sel, v\); if \(ed && save\(ed\) !== false\)/);
    expect(page).toMatch(/const removeSel = \(\) => \{ const ed = bulkRemoveEdit\(ev, sel\); if \(ed && save\(ed\) !== false\)/);
    // the selection never loops over save(): no per-guest write
    expect(page).not.toMatch(/sel\.(forEach|map)\([^)]*save\(/);
  });
  it('a bulk mark writes only guests[i].rsvp: no basis, source or marked-by field (that is a later row, P0-2)', () => {
    const body = strip(bulk.slice(bulk.indexOf('export function bulkMarkEdit'), bulk.indexOf('export function bulkRemoveEdit')));
    expect(body).toMatch(/\{ \.\.\.g, rsvp: value \}/);
    expect(body).not.toMatch(/rsvpVia|rsvpBasis|markedBy|markedByHost|Source|hostEntered|attested/i);
    expect(body).toMatch(/patch: \{ guests: gs \}/);
  });
});

describe('selecting sends nothing; the nudge keeps the 3-day rule for a list', () => {
  it('the nudge reaches the sheet (NudgeSheet, its own button sends); selecting and marking import no sender', () => {
    expect(page).toMatch(/nudgeMany && <NudgeSheet ev=\{ev\} save=\{save\} only=\{sel\}/);
    for (const src of [bulk, bar]) expect(src).not.toMatch(/sendInviteEmails|emailNudgeTo|commApi|fetch\(|navigator\.share|sms:/);
  });
  it('replyNudge: a list of ids keeps the 3-day rule, a single id still bypasses it', () => {
    expect(nudge).toMatch(/const onlyList = Array\.isArray\(only\) \? new Set\(only\) : null;/);
    expect(nudge).toMatch(/if \(\(only == null \|\| onlyList\) && nudgedRecently\(g, now\)\)/);
  });
  it('the line under the nudge names the guest and never guesses a pronoun', () => {
    expect(strip(bulk)).toMatch(/no phone or email, so they won’t get the nudge/);
    expect(strip(bulk)).toMatch(/Selecting sends nothing\./);
    expect(strip(bulk)).not.toMatch(/\b(he|she|his|her)\b['’]?s? (won|has|have)/i);
  });
});

describe('the bar is the page’s one place for select mode’s actions', () => {
  it('the saved line with Undo is drawn in the bar while selecting, and nowhere else', () => {
    expect(page).toMatch(/\{!pairShows && !selecting && status\}/);
    expect(page).toMatch(/status: selecting \? null : status/);
    expect(page).toMatch(/saved=\{status\}/);
    expect(bar).toMatch(/\{saved\}/);
  });
  it('it replaces the page’s bottom key on a phone; in the pair it is the right plate’s selection panel, and the top bar carries a plain Done (UX_13 §2)', () => {
    expect(page).toMatch(/pairShows \? null : selecting \? barEl : actionEl/);
    expect(page).toMatch(/panel=\{pairOk \?/);
    expect(pair).toMatch(/selecting \? barEl/);
    expect(pair).toMatch(/data-select-done/);
    expect(pair).toMatch(/onClick=\{onDone\}/);
    expect(page).not.toMatch(/departs from UX_13/);
  });
  it('the rows are the kit’s own GuestRow with a check: the neu room draws no row of its own', () => {
    expect(room).toMatch(/\(reply \|\| helpOn \|\| selecting\) && row && \(selecting \|\| !adding\)/);
    expect(page).toMatch(/pick=\{selecting \?/);
    expect(room + pair).not.toMatch(/function GuestRow|onPointer(Down|Move|Up)/);
  });
  it('the selection is only what is shown: trimmed on every render', () => {
    expect(page).toMatch(/const sel = selecting \? trimSelection\(picked, selectIds\) : \[\];/);
  });
});

describe('the stylesheet: one new file, imported once, tokens only, reduced motion honored, no selected rule of its own', () => {
  it('neu.css imports it exactly once', () => { expect(neuCss.match(/neu-guest-select\.css/g)).toHaveLength(1); });
  const code = strip(css);
  it('no hex or rgb color, no millisecond or cubic-bezier literal; px only for the 2px focus ring', () => {
    expect(code).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(code).not.toMatch(/\b\d+(\.\d+)?m?s\b(?!\w)/);
    expect(code).not.toMatch(/cubic-bezier/);
    const px = [...code.replace(/env\([^)]*\)/g, '').matchAll(/(\d+(?:\.\d+)?)px/g)].map((m) => m[0]);
    expect(px.every((p) => p === '2px'), px.join()).toBe(true);
    for (const m of code.matchAll(/[^;{}]*\b2px\b[^;{}]*/g)) expect(m[0], 'only the focus ring uses 2px').toMatch(/outline/);
  });
  it('it honors prefers-reduced-motion', () => { expect(code).toMatch(/@media \(prefers-reduced-motion: reduce\)/); expect(code).toMatch(/transition:none/); });
  it('it writes no selected-state rule: the checked row is the one recipe (neu-selected.css, aria-checked)', () => {
    expect(code).not.toMatch(/aria-(pressed|selected|checked|current)|\.is-on\b|\.on\b|\.selected\b|\.is-selected\b/);
    expect(page).toMatch(/role: 'checkbox', 'aria-checked': pick\.on/);
  });
});

describe('what is not touched', () => {
  it('the frozen shell and the invite files are not part of this change', () => {
    for (const f of ['src/App.js', 'hostv2/src/NeuInviteDesign.jsx', 'hostv2/src/NeuInviteStep.jsx', 'hostv2/src/neu-invite.css']) expect(fs.existsSync(path.join(here, '..', '..', f)), f).toBe(true);
    expect(page + bar + bulk).not.toMatch(/NeuInviteDesign|NeuInviteStep|neu-invite/);
  });
});
