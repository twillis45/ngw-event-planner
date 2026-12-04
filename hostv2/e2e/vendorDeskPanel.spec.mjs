// ─── THE DEAD THIRD, AND THE HUNT ───────────────────────────────────────────
//
// Two vendors-ruling items. Clause 6: at desktop a third of the sheet's width
// did nothing while an opened vendor pushed every card below it down the page.
// Sequence item 5: past about a dozen vendors a host stops reading the list and
// starts hunting through identical cards.
//
// Both are geometry and behavior claims, the class this repo has been burned on
// by reading CSS instead of measuring: a rule can be present and beaten, scoped
// to the wrong ancestor, or overridden a thousand lines later. All measured on
// a live drive.
import { test, expect, settled, openVendorCards } from './fixtures.mjs';

const boot = async (page) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
  });
  await page.goto('?elegant=1');
  await settled(page);
  await openVendorCards(page);
  await settled(page);
};

test.describe('the desktop detail panel', () => {
  test.skip(({ viewport }) => !viewport || viewport.width < 1280, '[scope] the dead third only exists at desktop');

  // THE OLD SHEET'S PANEL, ONE RELEASE MORE (owner, 12/1/2026). On the part
  // page (the default) an opened vendor is its own column beside the list, so
  // the face-and-detail split inside one card is the old sheet's: pinned to
  // ?parts=old. New-view equivalents: aDockedCardReadsCleanly "the docked vendor
  // card is one column, no band inside it" (:44) and groupAHasItsPages "a row
  // opens its card beside the list from 1024" (:237).
  test.describe('the old sheet (?parts=old)', () => {
    test.use({ partsOld: true });
    test('an opened card puts its detail BESIDE its face, not below it', async ({ page }) => {
      await boot(page);
      const cards = page.locator('.vcard');
      expect(await cards.count()).toBeGreaterThan(1);

      await cards.first().click();
      await settled(page);
      await page.waitForTimeout(500);

      const box = await page.locator('.vcard.open').first().evaluate((card) => {
        const head = card.querySelector('.vc-head');
        const more = card.querySelector('.vc-more');
        if (!head || !more) return null;
        const h = head.getBoundingClientRect();
        const m = more.getBoundingClientRect();
        return { headRight: h.right, moreLeft: m.left, moreTop: m.top, headTop: h.top, moreW: m.width };
      });
      expect(box, 'the open card has no detail region').not.toBeNull();
      // BESIDE: the detail starts right of where the face ends, and its top is
      // level with the face rather than stacked under it.
      expect(box.moreLeft).toBeGreaterThanOrEqual(box.headRight - 1);
      expect(Math.abs(box.moreTop - box.headTop)).toBeLessThan(60);
      expect(box.moreW).toBeGreaterThan(240);
    });
  });

  test('it is ON-DEMAND — a closed list is a single column', async ({ page }) => {
    // The ruling was explicit that this must never become a permanent third
    // pane. Without this, a rule that widened every card would pass the test
    // above and quietly change the resting sheet.
    await boot(page);
    // HEIGHT, not width. A `max-height:0; overflow:hidden` element still has
    // its full layout WIDTH -- only its height is clipped -- so the first
    // version of this asserted zero width on a perfectly closed panel and
    // failed. What "closed" means here is that it occupies no vertical space
    // and no column is reserved for it.
    const box = await page.locator('.vcard').first().evaluate((c) => {
      const m = c.querySelector('.vc-more');
      if (!m) return null;
      const r = m.getBoundingClientRect();
      return { h: r.height, cols: getComputedStyle(c).gridTemplateColumns };
    });
    expect(box.h).toBe(0);
    // ...and the card is not a two-column grid while it is shut.
    expect(box.cols === 'none' || box.cols === '' || !box.cols.includes(' ')).toBe(true);
  });
});

test.describe('the vendor toolbar', () => {
  test('a lens narrows the list and states its own count', async ({ page }) => {
    await boot(page);
    const bar = page.locator('.rtoolbar').last();
    if (!(await bar.count())) test.skip(true, 'fewer than 6 vendors — the toolbar is deliberately absent');

    const before = await page.locator('.vcard').count();

    // EVERY lens with a count, not one chosen lens. The first version tested
    // "Settled" alone and ran vacuously: that chip read 0 on this event, so
    // `after === claimed` was `0 === 0` and passed green while selecting it
    // rendered a fold button above an EMPTY list -- the lens filtered to
    // settled vendors and the partition then hid all of them in the collapsed
    // group. The host asked for a thing and was shown nothing.
    //
    // Walking the lenses means a fixture without settled vendors exercises the
    // promise through the lenses it does have, and a count of zero can never be
    // the whole evidence again.
    const chips = bar.locator('.chip');
    const n = await chips.count();
    expect(n).toBeGreaterThan(1);
    let tested = 0;
    for (let i = 0; i < n; i++) {
      const label = await chips.nth(i).innerText();
      const claimed = parseInt((label.match(/(\d+)\s*$/) || [])[1], 10);
      if (!Number.isFinite(claimed) || claimed === 0) continue;   // nothing to promise
      await chips.nth(i).click();
      await settled(page);
      const after = await page.locator('.vcard').count();
      // THE CHIP'S NUMBER IS A PROMISE. A lens that says 3 and shows 5 is worse
      // than no lens, because the host stops trusting every other count too.
      expect(after, `"${label.trim()}" showed ${after} rows`).toBe(claimed);
      expect(after).toBeLessThanOrEqual(before);
      tested += 1;
    }
    expect(tested, 'every lens read zero — nothing was actually tested').toBeGreaterThan(0);
  });

  test('search narrows by name, and clearing restores', async ({ page }) => {
    await boot(page);
    const bar = page.locator('.rtoolbar').last();
    if (!(await bar.count())) test.skip(true, 'fewer than 6 vendors');

    const all = await page.locator('.vcard').count();
    const firstName = (await page.locator('.vcard .vc-name').first().innerText()).trim().split(/\s+/)[0];
    await bar.locator('.rtool-q').fill(firstName);
    await settled(page);
    const narrowed = await page.locator('.vcard').count();
    expect(narrowed).toBeGreaterThan(0);
    expect(narrowed).toBeLessThanOrEqual(all);

    await bar.locator('.rtool-q').fill('');
    await settled(page);
    expect(await page.locator('.vcard').count()).toBe(all);
  });
});

test('a lens and a search together keep the chips honest', async ({ page }) => {
  // The gate tested search and lenses SEPARATELY and never combined them, which
  // is how counts drawn from the unfiltered array survived: type a query and
  // every chip was still quoting the whole list.
  await boot(page);
  const bar = page.locator('.rtoolbar').last();
  if (!(await bar.count())) test.skip(true, 'fewer than 6 vendors');

  const firstName = (await page.locator('.vcard .vc-name').first().innerText()).trim().split(/\s+/)[0];
  await bar.locator('.rtool-q').fill(firstName);
  await settled(page);

  // "Everyone" no longer carries a number (leaders put counts on GROUPS, never
  // on an all-lens), so the search-staleness protection this test exists for now
  // rides on the counted chips. Their sum must still describe the filtered list.
  const shown = await page.locator('.vcard').count();
  const folded = await (async () => {
    const f = page.locator('.fold-btn', { hasText: /settled/ });
    return (await f.count()) ? (parseInt(((await f.first().innerText()).match(/(\d+)/) || [])[1], 10) || 0) : 0;
  })();

  const everyone = bar.locator('.chip', { hasText: /Everyone/ }).first();
  expect((await everyone.innerText()).trim(),
    'the all-lens chip grew a count back').toBe('Everyone');

  const needs = bar.locator('.chip', { hasText: /Needs you/ }).first();
  const claimed = parseInt(((await needs.innerText()).match(/(\d+)\s*$/) || [])[1], 10);
  expect(claimed, 'the "Needs you" chip still quotes the unfiltered list').toBe(shown);
  // And the fold, which states its own number, accounts for the rest.
  const settledChip = bar.locator('.chip', { hasText: /^Settled/ }).first();
  if (await settledChip.count()) {
    const nSettled = parseInt(((await settledChip.innerText()).match(/(\d+)\s*$/) || [])[1], 10);
    expect(nSettled, 'the Settled chip disagrees with the fold it describes').toBe(folded);
  }
});

test('the visible rows and the fold ACCOUNT FOR every counted chip', async ({ page }) => {
  // Three times in two sittings the same arithmetic fault shipped, each time
  // surviving because `ev-x-wanda` has zero settled vendors and every
  // assertion about counting them held by accident.
  //
  // My first attempt at closing that drove the status control to MAKE one
  // settled, and skipped: the picker's options are not labeled "Confirmed",
  // and confirming alone does not settle a vendor anyway (worry and COI also
  // gate it). A skipping test is exactly as vacuous as `0 === 0`.
  //
  // So this asserts the invariant that holds at ANY settled count, including
  // zero: "Everyone N" counts every vendor, the default view folds the settled
  // ones behind their own labeled number, and those two must account for N
  // between them with nothing unexplained. It passes today with folded = 0,
  // and it goes red the moment a settled vendor exists and the chip stops
  // matching — which is the fault, caught without needing the fixture to
  // reach the state first.
  await boot(page);
  const bar = page.locator('.rtoolbar').last();
  if (!(await bar.count())) test.skip(true, 'fewer than 6 vendors');

  // The count moved off "Everyone" and onto the groups, so the invariant is now
  // stated over those: what the host can reach in the default view is the
  // "Needs you" rows plus whatever the settled fold is holding, and the two
  // chips must agree with the two groups. This still goes red the moment a
  // settled vendor exists and a number stops matching -- without needing the
  // fixture to reach that state first, which is what the old form bought.
  const everyone = await (async () => {
    const needs = bar.locator('.chip', { hasText: /Needs you/ }).first();
    const n = parseInt(((await needs.innerText()).match(/(\d+)\s*$/) || [])[1], 10);
    const sc = bar.locator('.chip', { hasText: /^Settled/ }).first();
    const s2 = (await sc.count()) ? (parseInt(((await sc.innerText()).match(/(\d+)\s*$/) || [])[1], 10) || 0) : 0;
    return n + s2;
  })();
  expect(Number.isFinite(everyone)).toBe(true);

  const rows = await page.locator('.vcard').count();
  // COUNT FIRST. `.innerText()` on a locator that matches nothing waits out the
  // whole timeout rather than throwing, so the `.catch(() => '')` never runs and
  // the test dies at 30s instead of reading zero. A `catch` cannot rescue a call
  // that never rejects.
  const fold = page.locator('.fold-btn', { hasText: /settled/ });
  const folded = (await fold.count())
    ? (parseInt(((await fold.first().innerText()).match(/(\d+)/) || [])[1], 10) || 0)
    : 0;

  expect(rows + folded,
    `chips total ${everyone} over ${rows} rows + ${folded} folded — ${everyone - rows - folded} unaccounted`)
    .toBe(everyone);
});
