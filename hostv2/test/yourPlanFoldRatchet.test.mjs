// ─── A ROW OF THE PHONE'S FOLDED "MORE" GROUP IS REACHED THROUGH ONE HELPER (12/24/2026) ────────────────────────────
// planDoors.js collapseExtras (dfe6d6953, 12/15/2026) draws Make it yours, Share with family, Co-hosts, Ask, Feeling stuck?, You & settings and the
// Pass only once the phone's "More" tile is open. Specs written before it looked for those rows without tapping More: 9 cells red in run 51630736645
// (7 pass-sheet cells, 2 roundFourPlateChrome). The tap now has ONE home, fixtures.mjs unfoldYourPlanMore. This keeps it so:
//   1. outside fixtures.mjs, a literal [data-yp-section="ask|family|cohosts|meaning|help|settings|pass"] selector needs the helper imported;
//   2. outside fixtures.mjs, no file names [data-yp-more] (a hand-rolled unfold is a second copy of the helper).
// Every list below only SHRINKS and is OWNED (owner: Todd Willis): adding an entry needs the owner; an entry whose file no longer violates fails too.
// Limit: a selector built from a variable (k) is not seen.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e');
const files = readdirSync(E2E).filter((f) => f.endsWith('.mjs') && f !== 'fixtures.mjs');
const code = (f) => readFileSync(path.join(E2E, f), 'utf8').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
const FOLDED = /data-yp-section=\\?["'](ask|family|cohosts|meaning|help|settings|pass)\\?["']/;
const lacksHelper = (f) => FOLDED.test(code(f)) && !/\bunfoldYourPlanMore\b/.test(code(f));
const namesMore = (f) => /data-yp-more/.test(code(f));

// Rule 1: reads a folded row without the helper.
const UNFOLDED_ROW = [
  'deskAfterMoneyAndPlan.spec.mjs',     // asserts desktop does/does not draw the folded rows (owner spec ruling pending, review 12/24); not a navigation
  'theShellHasFourTabs.spec.mjs',       // Feeling stuck? on the phone's Your plan: 4 known-red cells; to adopt the helper after the owner's say
];
// Rule 2: names the More tile itself (a hand-rolled unfold, or an assertion about the tile). Today's files, pre-helper.
const NAMES_MORE = [
  '_shouldClickScan.spec.mjs',                     // opens More to scan the rows: hand-rolled unfold
  'aFinishedSectionGoesToTheNext.spec.mjs',        // hand-rolled unfold
  'aHandOpenedCardClosesOnTheFirstDone.spec.mjs',  // hand-rolled unfold
  'aTileOpensAndClosesWithoutMovingTheList.spec.mjs', // hand-rolled unfold
  'aTurnedIpadLeavesNoStaleLayer.spec.mjs',        // hand-rolled unfold
  'deskAfterMoneyAndPlan.spec.mjs',                // asserts the More tile on desktop
  'everyDisabledControlShowsItsReason.spec.mjs',   // hand-rolled unfold
  'everyTileLabelIsWholeWords.spec.mjs',           // hand-rolled unfold
  'noBackNoTitleOnTheRail.spec.mjs',               // hand-rolled unfold
  'planListsMatch.spec.mjs',                       // reads the list's More tile
  'scoreFixesPlan.spec.mjs',                       // hand-rolled unfold
  'theIPadReviewTellsTheTruth.spec.mjs',           // hand-rolled unfold
  'theIpadPartsFollowTheirBoards.spec.mjs',        // hand-rolled unfold
];

describe('the phone\'s folded More rows have one door', () => {
  it('no spec reads a folded row without the helper, beyond the owned list', () => {
    expect(files.filter(lacksHelper).filter((f) => !UNFOLDED_ROW.includes(f))).toEqual([]);
  });
  it('no spec names the More tile, beyond the owned list', () => {
    expect(files.filter(namesMore).filter((f) => !NAMES_MORE.includes(f))).toEqual([]);
  });
  it('every owned entry still violates (the lists only shrink)', () => {
    expect(UNFOLDED_ROW.filter((f) => !lacksHelper(f))).toEqual([]);
    expect(NAMES_MORE.filter((f) => !namesMore(f))).toEqual([]);
  });
});
