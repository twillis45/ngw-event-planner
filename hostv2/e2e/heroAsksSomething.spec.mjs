// ─── THE HERO MUST ASK SOMETHING, NOT "YOUR NEXT STEP." ─────────────────────
//
// heroAsk.js documented this hole at length and could not close it:
//
//   "A 26-CHARACTER CUTOFF DECIDES WHETHER THE HOST SEES THE ASK ... the
//    retirement party's open decision is authored as a question — 'At home, a
//    restaurant, or the workplace?' (40 chars) — and the host got the
//    placeholder 'Your next step.' Game Night's 'What kind of games?' (20
//    chars) IS promoted. Same kind of item, opposite treatment, decided by
//    string length alone."
//
// Two earlier fix attempts were reverted because the authored question could not
// survive the projections between producer and hero. Measured before this fix:
// 16% of hero states across 10 event types showed the placeholder, and a WEDDING
// showed it for SIX consecutive stages (T-180 through T-7) — months of the one
// sentence on the screen saying nothing.
//
// The engine gate proves the rate is 0. This file proves a HOST sees it, on the
// three states that were broken, because "the engine returns the right string"
// has never been the same claim as "the screen shows it".
import { test, expect, dateIn, settled } from './fixtures.mjs';

const EV = 'test-day-before-vendors';
// The noon trick (setHours(12) before toISOString) is safe only while the UTC
// offset is inside +/-12. At UTC+14 (Pacific/Kiritimati) it still slides a day,
// so this uses the local formatter like every other spec.
const isoIn = (d) => dateIn(d);

// The wedding's expectation CHANGED on 2026-08-21 and the change is correct.
// Before the checklist reconcile, the wedding's own budget task was never on
// the list — `event.timeline` was frozen at creation, so switching this fixture
// to a Wedding never brought the wedding playbook's tasks with it. With the
// reconcile live, that task arrives carrying its authored T-365 lead, and 120
// days out it is 245 days past its window: 120 + 245 = 365, the engine applying
// its own number exactly.
//
// So the hero now leads with the money instead of the ceremony, and that is the
// better answer — for a wedding four months out with no budget agreed, the
// budget is the decision every other decision waits on. What this test has
// always guarded is that the hero asks something REAL and specific rather than
// a placeholder, and it still does.
const CASES = [
  // The fixture carries totalBudget 6000, so "Agree total budget" was a re-ask
  // and is now settled by the data (decisionSettledByData, 11/21/2026). The head
  // is the wedding's own authored question, as heroAskNeverPlaceholder asserts.
  //
  // 11/30/2026 (owner, live: "This question and cta or response don't match";
  // PR #378): the decisions bundle now has ONE lead, the child whose priority
  // put the bundle first (the same child its `ask` already named,
  // bundleCarriesConsequence). Here that is "Who pays?", so the hero asks it,
  // with its own options. Before, the hero asked items[0] (the ceremony) while
  // the bundle's ask said "Who pays?": the card named a different call from
  // the one that ranked it. Still a real, specific question, as this file guards.
  ['a wedding four months out', { type: 'Wedding', date: isoIn(120) }, /who pays/i],
  // 11/16/2026 (owner's live hunt, item 4): this fixture books a venue, and a
  // booked venue now SETTLES the venue call — asking "at home, a restaurant, or
  // the workplace?" over a booked venue was a decision that could never
  // unblock. To keep guarding what this case is for (the 40-character authored
  // question surviving to the hero), the case runs with no vendors booked.
  // 11/21/2026: a NAMED place now has its kind asked in the hero ("What kind of
  // place is The Ironwood Room?"), so the venue is cleared too, as in
  // heroAskNeverPlaceholder.test.js, and the authored question is what is left.
  //
  // 12/3/2026 (coordinator ruling, #417 flip triage; owner approved
  // hero-step-plain 12/3/2026): the hero asks the most pressing STEP, said
  // plainly, so on the phone this reads "Pick the place in Annapolis." where
  // the desktop still reads the authored question. Both are real asks of the
  // same open call. The intent stays (the hero asks something, never a
  // status): h2.ask is a non-empty ask, a question or an imperative, about
  // the venue call. It no longer has to be the authored wording.
  ['a retirement party a month out', { type: 'Retirement Party', date: isoIn(30), vendors: [], venue: '', venueKind: '' }, { venueAsk: true }],
  ['a birthday two weeks out', { type: 'Birthday Party', date: isoIn(14) }, /is there a theme/i],
];

const boot = async (page, patch) => {
  await page.addInitScript(([id, p]) => {
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-hostv2-patch-' + id, JSON.stringify(p));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, patch]);
  await page.goto('?elegant=1');
  await settled(page);
};

const heroText = (page) => page.evaluate(() => {
  const h = document.querySelector('.hero-card, .hero');
  return (h && h.innerText) || '';
});

for (const [name, patch, expected] of CASES) {
  test(`${name} is asked a real question`, async ({ page }) => {
    await boot(page, patch);
    const hero = await heroText(page);
    // PREMISE — the hero rendered at all. Without this the placeholder check
    // below passes on an empty node.
    expect(hero.length).toBeGreaterThan(20);
    if (expected instanceof RegExp) expect(hero).toMatch(expected);
    else {
      // A real ask: the hero's question line, a whole sentence that asks
      // (ends "?") or tells her the step (ends "."), about the venue call,
      // and never the verdict's status words.
      const ask = ((await page.locator('.hero h2.ask').first().textContent()) || '').trim();
      expect(ask.length, 'the hero has a question line').toBeGreaterThan(0);
      expect(ask, 'a whole sentence that asks or tells the step').toMatch(/^[A-Z].*[?.]$/);
      expect(ask, 'about the open venue call (the kind is asked first: "Where is it?")').toMatch(/\b(place|venue|restaurant|workplace|at home)\b|^where is it\?$/i);
      expect(ask, 'an ask, not a status').not.toMatch(/^(your next step|mostly on course|on course|all set|handled|done)\b/i);
    }
    expect(hero).not.toMatch(/your next step/i);
  });
}

// The other half of item 4: with the venue booked, the settled venue call is
// not asked; the hero asks the next real thing instead.
test('a retirement party with its venue booked is not asked where it is', async ({ page }) => {
  await boot(page, { type: 'Retirement Party', date: isoIn(30) });
  const hero = await heroText(page);
  expect(hero.length).toBeGreaterThan(20);
  expect(hero).not.toMatch(/at home, a restaurant, or the workplace/i);
  expect(hero).not.toMatch(/your next step/i);
});

test('the placeholder is absent from the whole screen', async ({ page }) => {
  await boot(page, { type: 'Wedding', date: isoIn(120) });
  const body = await page.evaluate(() => document.body.innerText || '');
  expect(body).not.toMatch(/your next step/i);
});
