// ─── $13,200 IS A NUMBER UNTIL IT IS A NUMBER PER PERSON ──────────────────
//
// Driving the Santa Fe 80th on 2026-10-06, the budget ask read:
//
//   A number to plan around
//   $13,200                                        Typical · est.
//   For 30 at a birthday, typical lands near $13,200. …
//   These ranges run wider because guests are traveling in —
//   travel-scale costs are part of the numbers.
//   [ Use $13,200 ]  [ Change ]
//
// Two things are missing from the one screen that turns an estimate into the
// host's committed budget with a single tap.
//
// 1. THE PER-HEAD FIGURE. $13,200 across 30 people is $440 each. That is the
//    number a host can actually sanity-check against a dinner they have been
//    to; the total is the number they cannot. It is pure arithmetic on two
//    figures already on screen, so there is nothing to ground and nothing to
//    invent.
//
// 2. WHAT IT DOES NOT COVER. `notIncludedFor` has existed in the estimator
//    since the family-aware intake work and names, for a destination event,
//    "Airfare and ground transfers", "Lodging beyond the group block",
//    "Travel insurance, visas, or permits". Grepped 2026-10-06: its ONLY
//    reader in the tree is the CRA-side BudgetEstimateHint. The hostv2 ask
//    renders none of it, so the sentence a host gets instead is "travel-scale
//    costs are part of the numbers" — which, read plainly, says the opposite
//    of what the engine means. The engine's list is the shipped truth; a
//    stray comment in totalEstimate.js claiming the band "is meant to cover
//    airfare, lodging and insurance" contradicts it and is reported on its
//    own, not acted on here.
//
// Scoped: the exclusions line is for destination estimates only. A church
// hall lunch does not need to be told it excludes visas.
import { test, expect, planExpectedFromSheet, budgetChoiceNote } from './fixtures.mjs';

const SEED = "Mom's 80th birthday in Santa Fe New Mexico on June 14 2027, "
  + 'about 30 people flying in for 3 nights, dinner at an adobe courtyard, '
  + 'she uses a walker and the altitude is hard on her';

// The exclusions moved behind a `<details>` fold on 2026-10-06, after the
// host read five lines of grey run-on between the hero and the commit button.
// A closed fold is not in innerText, so these tests open it first — which is
// also the honest assertion: the claim was never "eight lines are shouted at
// the host", it is "the host can reach all eight".
const openExclusions = async (page) => {
  const opened = await page.evaluate(() => {
    const d = [...document.querySelectorAll('details')]
      .find((x) => /things? not included/i.test(x.innerText || ''));
    if (!d) return false;
    d.open = true;
    return true;
  });
  expect(opened, 'the exclusions fold is on the budget ask').toBe(true);
};

const toBudget = async (page) => {
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch { /* private mode */ }
  });
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first().fill(SEED);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await expect(page.getByText(/How much do you want to spend\?/i)).toBeVisible({ timeout: 20000 });
};
// The ask's sentence ("… for N at a …") is one tap down since 11/26/2026 ("As
// rendered is fine"): the tests that read it open "How we got these" first. The
// wall-of-text test does not, because a closed fold is what it guards.
const openWhy = async (page) => {
  await page.locator('.hero [data-budget-why] summary').first().click();
  await expect(page.locator('.hero [data-budget-why]').first()).toHaveAttribute('open', '');
};

test('THE PER-HEAD FIGURE: the ask shows what the total is per person', async ({ page }) => {
  await toBudget(page);
  await openWhy(page);
  // The ask's own words, not the page's: the first "$" on the page was the
  // rail's pass row ("$39 · one event") once every rail carried it.
  const txt = await page.evaluate(() => (document.querySelector('.hero') || document.body).innerText || '');

  // Read the total off the screen rather than pinning $13,200 — the bands
  // move, the arithmetic does not, and a test that pins the band fails for a
  // reason that has nothing to do with what it is guarding.
  const total = Number((txt.match(/\$([\d,]+)/) || [])[1]?.replace(/,/g, ''));
  // "For N at a …" or "… for N at a …" (owner's short copy, 11/24/2026).
  const guests = Number((txt.match(/for (\d+) at an? /i) || [])[1]);
  expect(Number.isFinite(total) && total > 0).toBe(true);
  expect(Number.isFinite(guests) && guests > 0).toBe(true);

  const perHead = Math.round(total / guests);
  expect(txt).toMatch(new RegExp(`\\$${perHead}\\b[^\\n]*a head|\\$${perHead} each`, 'i'));
});

test('WHOSE MONEY: a destination ask names what the host is NOT paying for', async ({ page }) => {
  await toBudget(page);
  await openExclusions(page);
  const txt = await page.evaluate(() => document.body.innerText || '');
  // The engine's own words, not a paraphrase invented here.
  expect(txt).toMatch(/Airfare and ground transfers/i);
  expect(txt).toMatch(/Lodging beyond the group block/i);
});

// ── THE WIRE WAS 3 OF 8, AND THE COMMIT SAID OTHERWISE ────────────────────
// Bench B of the 2026-10-06 review board opened the first version of this
// wire and found it imported the raw 3-line TRAVEL_LOGISTICS_NOT_INCLUDED
// constant while its own comment claimed the exclusions were wired "in the
// engine's own words". For a destination Birthday `notIncludedFor` returns
// EIGHT lines; the host was shown three. The five missing ones were gifts and
// favors, outfits for the guest of honor, tips beyond service charge,
// pre- or post-event gatherings — and cake, which on an 80th birthday is the
// one that bites.
//
// Worse, the line was gated on `est.destinationAdjusted`, so every ordinary
// non-destination event in hostv2 got no exclusion disclosure at all and the
// frozen CRA stayed the only surface that had ever rendered the full list.
test('THE WHOLE LIST: a destination ask names every exclusion the engine holds', async ({ page }) => {
  await toBudget(page);
  await openExclusions(page);
  const txt = await page.evaluate(() => document.body.innerText || '');
  // All eight, in the engine's own words. Named individually rather than
  // counted, so a regression says WHICH line went missing.
  for (const line of [
    /airfare and ground transfers/i,
    /lodging beyond the group block/i,
    /travel insurance, visas, or permits/i,
    /gifts, favors, and thank-you cards/i,
    /outfits and accessories for the guest of honor/i,
    /tips and gratuities beyond service charge/i,
    /cake \/ dessert when not included with catering/i,
    /pre- or post-event gatherings/i,
  ]) expect(txt).toMatch(line);
});

test('AND THE ORDINARY CASE TOO: a local event still hears what it excludes', async ({ page }) => {
  // The gate that hid this. A church-hall lunch has no airfare to disclose,
  // but it still has a cake and it still has tips.
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private */ } });
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await page.getByPlaceholder(/crab feast/i).first()
    .fill("Mom's 80th birthday party on June 14 2027, about 45 people at the church hall in Baltimore, sit-down lunch");
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await expect(page.getByText(/How much do you want to spend\?/i)).toBeVisible({ timeout: 20000 });
  await openExclusions(page);
  const txt = await page.evaluate(() => document.body.innerText || '');
  expect(txt).toMatch(/cake \/ dessert when not included with catering/i);
  expect(txt).toMatch(/tips and gratuities beyond service charge/i);
  // …and it is NOT told about visas, which it does not need.
  expect(txt).not.toMatch(/travel insurance, visas, or permits/i);
});

test('EVERY TIER IS CHECKABLE, not just the middle one', async ({ page }) => {
  // Tufte, Bench B: the whole argument for the per-head figure is that the
  // total is not checkable and the per-head is. Lean and All-out are equally
  // uncheckable and were left that way, so the honesty reached one of three
  // numbers. Read off the screen rather than pinned, because the bands move.
  await toBudget(page);
  await openWhy(page);
  const txt = await page.evaluate(() => document.body.innerText || '');
  const guests = Number((txt.match(/for (\d+) at an? /i) || [])[1]);
  expect(Number.isFinite(guests) && guests > 0).toBe(true);
  // A choice row: label, its note when it has one, then amount. The note is
  // captured and checked exactly by state below (budget audit K, 12/5/2026).
  const NOTE = '(?:((?:Less than|Covers) (?:your plan’s \\$[\\d,]+|the \\$[\\d,]+ priced so far))\\s+)?';
  const tier = (label, extra = '') => {
    const m = txt.match(new RegExp(label + '\\s+' + NOTE + extra + '\\$([\\d,]+)'));
    return m ? { note: m[1] || '', amount: Number(m[2].replace(/,/g, '')) } : { note: null, amount: NaN };
  };
  const L = tier('Lean'), A = tier('All-out', '(?:Covers your plan\\s+)?'), M = tier('Mid.range');
  const lean = L.amount;
  const allout = A.amount;
  expect(Number.isFinite(lean) && Number.isFinite(allout)).toBe(true);
  // Owner, 11/26/2026: "Per head for each". Every choice row carries its own
  // per-head, on screen at once, so each tier is checkable without a tap.
  const rows = await page.locator('.hero .optrow').allInnerTexts();
  const rowOf = (rx) => (rows.find((t) => rx.test(t.trim())) || '').replace(/\s+/g, ' ');
  expect(rowOf(/^Lean/), 'Lean row').toContain(`$${Math.round(lean / guests)} a head`);
  expect(rowOf(/^All-out/), 'All-out row').toContain(`$${Math.round(allout / guests)} a head`);
  const mid = M.amount;
  expect(rowOf(/^Mid.range/), 'Mid-range row').toContain(`$${Math.round(mid / guests)} a head`);
  // Each note is exactly the one its state calls for: "Less than your plan’s
  // $X" under the plan's expected cost, "Covers your plan’s $X" on the lit
  // choice that covers it, none otherwise or when the plan has no figure. X is
  // read off the money sheet, another surface.
  const litFig = Number(((txt.match(/Plan with \$([\d,]+)/) || [])[1] || '').replace(/,/g, ''));
  expect(litFig, 'premise: the lit button names its figure').toBeGreaterThan(0);
  // A trip to Santa Fe: stay and travel are not priced (H3), so the sheet and each note say "priced so far".
  const planX = await planExpectedFromSheet(page, 'priced so far');
  expect(planX, 'premise: the plan has a priced figure').toBeGreaterThan(0);
  const X = '$' + planX.toLocaleString('en-US');
  for (const [name, t] of [['Lean', L], ['Mid-range', M], ['All-out', A]]) {
    expect(t.note, `${name}'s note (plan $${planX}, row $${t.amount})`).toBe(budgetChoiceNote(t.amount, planX, t.amount === litFig).replace(`your plan’s ${X}`, `the ${X} priced so far`));
  }
});

// ── AND THE SCREEN STAYS READABLE, WHICH IS WHY THE FOLD EXISTS ──────────
// The reason for the fold, gated so it cannot quietly come undone. Both the
// reduction seat and the data-ink seat warned that eight items in one run-on
// sentence would bury the ask; it shipped that way and the host said so
// within the hour. A count and two named items is the summary; the engine's
// words are one tap away.
test('THE ASK IS NOT A WALL OF TEXT: the exclusions are summarised, not spilled', async ({ page }) => {
  await toBudget(page);
  const closed = await page.evaluate(() => document.body.innerText || '');
  // Closed by default…
  // The summary's words since the owner's 11/24/2026 copy ruling.
  expect(closed).toMatch(/things? not included/i);
  // …and the long tail is NOT on screen until asked for.
  expect(closed).not.toMatch(/pre- or post-event gatherings/i);
  expect(closed).not.toMatch(/tips and gratuities beyond service charge/i);
  // The summary still earns its place: it says how many, and names something
  // with real money behind it rather than being a bare chevron.
  expect(closed).toMatch(/\b8 things not included\b/i);
});

// ── "TYPICAL" WAS THE MIDPOINT OF A GUESS ────────────────────────────────
//
// Host, 2026-10-06: "is typical actually typical for budget or median because
// they are different".
//
// They are, and the label was the wrong one. Measured:
//
//   typical = round(((lowTotal + highTotal) / 2) / 100) * 100
//
// — the arithmetic MIDPOINT of an authored band. The band it is a midpoint of
// is PER_HEAD_BY_FAMILY, whose own provenance record reads tier 'estimate',
// confidence 'low', with the note "Closing a coverage gap with an unsourced
// band makes the COVERAGE honest, not the NUMBER."
//
// So the word claimed a measured central tendency nothing here has measured.
// And the error has a direction: event spend is right-skewed — a long tail of
// expensive events — so the midpoint of a range sits ABOVE its median. It
// overstated the basis AND the figure, on the screen where one tap commits.
//
// THE NUMBER IS UNCHANGED. A midpoint is a defensible thing to lead with when
// it is all you have; calling it typical was not.
//
// THIS IS AN E2E AND NOT A JEST GATE, on the ratchet's own instruction and on
// today's evidence. A source-reading version took three attempts and the
// red-proof killed two of them — the second passed with the old label
// reinstated, because this screen writes its label as
//   `${cond ? 'Typical · est.' : 'Typical'}`
// and the gate's interpolation-stripper deleted the string it existed to
// check. Reading innerText cannot be fooled that way: whatever the source
// shape, the host either sees the word or does not.
test('A MIDPOINT IS NOT A TYPICAL: the label says what the number is', async ({ page }) => {
  await toBudget(page);
  await openWhy(page);
  const txt = await page.evaluate(() => document.body.innerText || '');

  // (premise) this really is the budget ask, carrying its figures.
  expect(txt).toMatch(/How much do you want to spend\?/i);
  expect(txt).toMatch(/a head/i);

  expect(txt).not.toMatch(/\btypical\b/i);
  expect(txt).toMatch(/middle of the range|mid[-\u2011]range/i);

  // And the honesty that was already there survives — the cheap way to pass
  // the line above is to delete the sentence.
  expect(txt).toMatch(/not a quote/i);
  expect(txt).toMatch(/est\./);
});
