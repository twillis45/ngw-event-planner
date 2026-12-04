// ─── EVERY SHEET KEEPS THE COHESION RULES (cohesion batch B, 11/24/2026) ────
//
// UX_11 (owner-approved 11/24/2026) says a rule that can be measured is
// enforced by a test, and the owner's standing rule is that fixes are
// systemic: the test sweeps EVERY sheet, not the one screen a batch is about.
// This opens the board and every section door on the sample plan that has
// the most in it (Wanda's 50th: vendors, money, seating, lodging), plus an
// opened vendor with its status picker up, and runs three probes on each:
//
//   rule 9  every tap at least 44x44 (touch projects only, UX_03 rule 2);
//   rule 3  remove, delete and skip are last, alone, and name what they remove;
//   rule 2  every field has a visible label, not only a placeholder;
//   clip    nothing tappable sits within 12px of an ancestor that clips
//           sideways (touch only). Owner report, 11/24/2026: the iPad
//           landscape hero's lit button lost its left edge, focus ring and
//           attention ring to a card's overflow; iPadOS Safari has no
//           overflow-clip-margin to save it. Also run at that iPad's own
//           Safari landscape size, 1000x690 ("ipad-1000").
//
// THE LIST OF WHAT IS STILL OPEN. The sweep landed before the later batches,
// so it found violations those batches own. Each one is written down in
// cohesionSweepKnown.mjs under the batch that fixes it, and the test asserts
// the list EXACTLY, per sheet and per project: a new violation fails, and so
// does a fixed one that is still listed, so the list can only shrink, and
// each batch deletes its own lines as it lands. Nothing here is skipped.
//
// The clock is fixed so "N days to go" copy, and the wrapping it causes,
// is the same on every run.
import { test, expect, settled, sheetSettled, openSectionByName, openVendorCards } from './fixtures.mjs';
import { underFloor, destructiveNotLast, unlabeledFields, clippedSideways } from './floorProbes.mjs';
import { KNOWN } from './cohesionSweepKnown.mjs';
import { bpOf } from '../../src/lib/viewport.js';

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

test.use({ hasTouch: true });

const FLOOR = 44;
const TOUCH = /mobile|landscape|tablet/;
// The four gate geometries (phone, desktop, 13" iPad portrait, landscape).
const MEASURED = ['mobile', 'desktop', 'tablet-tall', 'landscape'];

const DOORS = [
  'Venue', 'Guests & invite', 'Food, drinks & supplies', 'Your money', 'People you’re hiring',
  'Space, seats & helpers', 'Who sits where', 'Your checklist', 'Calendar', 'Calls to make',
  'What could go wrong', 'Messages', 'Travel & where everyone stays', 'Split the costs',
  'Make it yours', 'Share with family', 'Co-hosts', 'Ask No Guesswork', 'The One-Event Pass',
  'You & settings',
];

const boot = async (page) => {
  await page.clock.setFixedTime(new Date('2026-12-01T10:00:00'));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  // Nothing leaves the page: every non-GET is refused, and the API is a 404.
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
  await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.goto('?elegant=1');
  await settled(page);
};

// THE OPEN SURFACE (flip triage, 12/3/2026): a door now opens a part page (or,
// one tap down, a sheet over it), and the probes take the LAST match of their
// root, so this is fixtures' partSurface: the sheet, else the part page that is
// not under one, else the Guests kit. '.sheet' alone matched nothing on a part
// page and the probes fell back to document.body.
const SURFACE = '.sheet, [data-parts-kit]:not([data-under]), [data-guests-kit]';

const sorted = (a) => [...new Set(a)].sort();
const probe = async (page, root, project) => ({
  9: TOUCH.test(project) ? sorted(await page.evaluate(underFloor, [root, FLOOR, null, false])) : [],
  3: sorted(await page.evaluate(destructiveNotLast, [root])),
  2: sorted(await page.evaluate(unlabeledFields, [root])),
  clip: TOUCH.test(project) ? sorted(await page.evaluate(clippedSideways, [root, 12])) : [],
});

const expected = (where, project) => {
  const k = KNOWN[where] || {};
  const pick = (rule) => [...new Set((k[rule] || []).filter(([projects]) => projects.includes(project)).map(([, s]) => s))].sort();
  return { 9: pick(9), 3: pick(3), 2: pick(2), clip: pick('clip') };
};

const check = (found, where, project) => {
  if (process.env.SWEEP_RECORD) console.log('SWEEP ' + JSON.stringify({ where, project, found }));
  expect(found, `${where} at ${project}: rules 9, 3, 2 and clip`).toEqual(expected(where, project));
};

test.describe('every sheet keeps the cohesion rules', () => {
  test.beforeEach(async ({}, info) => {
    test.skip(!MEASURED.includes(info.project.name), '[scope] measured at the four gate geometries');
  });

  test('the board', async ({ page }, info) => {
    await boot(page);
    await page.waitForTimeout(800);
    const found = await probe(page, '.app', info.project.name);
    // EVIDENCE WHEN IT FAILS (11/25/2026). On CI only, at 860x430, rule 9 found
    // the fold handle with a short tap box; every local run (full Chromium and
    // the headless shell, alone and under load) had it entirely below the
    // screen. The snapshot's content matched, so the difference is position or
    // scroll state. On a finding, attach the screen and where each flagged
    // control and every scrolled box sit, so the next run says why.
    if (found[9].length) {
      const where = await page.evaluate(() => {
        const box = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(r.left), Math.round(r.right)]; };
        const fold = document.querySelector('.efold');
        // As the probe judged it: scrolled to the middle, then read in place.
        if (fold) fold.scrollIntoView({ block: 'center', inline: 'center' });
        const column = fold ? (() => { const r = fold.getBoundingClientRect(); const out = []; for (let y = r.top - 8; y <= r.bottom + 8; y += 4) { const t = document.elementFromPoint(r.left + r.width / 2, y); out.push(`${Math.round(y)}:${t ? String(t.className || t.tagName).split(' ')[0] : 'none'}`); } return out; })() : null;
        const fonts = [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`);
        const scrolled = [...document.querySelectorAll('*')].filter((e) => e.scrollTop > 0)
          .map((e) => `${String(e.className || e.tagName).split(' ')[0]} scrollTop=${Math.round(e.scrollTop)} of ${e.scrollHeight - e.clientHeight}`);
        const atFold = fold ? (() => { const r = fold.getBoundingClientRect(); return [r.top + 2, r.top + r.height / 2, r.bottom - 2].map((y) => { const t = document.elementFromPoint(r.left + r.width / 2, y); return t ? String(t.className || t.tagName).split(' ')[0] : 'none'; }); })() : null;
        return { vh: innerHeight, scrollY, fold: fold && box(fold), atFold, column, fonts, scrolled, active: document.activeElement && String(document.activeElement.className || document.activeElement.tagName).slice(0, 40) };
      });
      await info.attach('board-at-failure.json', { body: JSON.stringify(where, null, 2), contentType: 'application/json' });
      await info.attach('board-at-failure.png', { body: await page.screenshot(), contentType: 'image/png' });
      console.log('BOARD-AT-FAILURE ' + JSON.stringify(where));
    }
    check(found, 'the board', info.project.name);
  });

  // THE FOLD HANDLE KEEPS THE HOUSE TAP HEIGHT (11/25/2026). On a short screen
  // the handle's padding is trimmed so it fits above the fold, and that left it
  // exactly 44px tall. CI's evidence: centered at a fractional offset
  // (194 to 237), the pixel walk counted 43, so rule 9 failed there and passed
  // everywhere else. The house minimum is --tap-min (46px), which exists to
  // clear that rounding. Measured directly, so it cannot depend on where the
  // handle happens to land.
  //
  // WHERE THE HANDLE EXISTS, BY GEOMETRY (12/4/2026; this skipped "no fold
  // handle" at mobile, tablet-tall and desktop by reading the page). The fold
  // belongs to the elegant board that slides up its rest from the bottom. Since
  // the new shell is the default it engages wherever navLayout
  // (src/lib/responsiveSurface.js) gives a phone pill, a portrait bar or a rail,
  // and there the board's rest is a tab or a column, not a fold. The one layout
  // left on the folding board is navLayout's 'menu': a tablet-band width held on
  // its side (bpOf 640-1023, wider than tall; 860x430 here). So the handle must
  // be laid out, 46px or taller, exactly there, and nowhere else.
  test('the fold handle keeps the house tap height', async ({ page }) => {
    await boot(page);
    const { width, height } = page.viewportSize();
    const folds = bpOf(width) === 'tablet' && width > height;
    const heights = await page.evaluate(() => [...document.querySelectorAll('.efold')]
      .map((e) => e.getBoundingClientRect().height).filter((h) => h > 0));
    if (!folds) {
      expect(heights, `${width}x${height} shows its rest without a fold, so no handle is laid out`).toEqual([]);
      return;
    }
    expect(heights.length, `${width}x${height} is the folding board: exactly one handle`).toBe(1);
    expect(heights[0], `fold handle height ${heights[0]}px`).toBeGreaterThanOrEqual(46);
  });

  for (const door of DOORS) {
    test(door, async ({ page }, info) => {
      test.setTimeout(60_000);
      await boot(page);
      await openSectionByName(page, door, { settle: 600 });
      await sheetSettled(page);
      check(await probe(page, SURFACE, info.project.name), door, info.project.name);
    });
  }

  // The vendor detail the audit measured (#7, #8, #9): a paid vendor opened,
  // with its status picker up.
  test('an opened vendor, with its status picker', async ({ page }, info) => {
    test.setTimeout(60_000);
    await boot(page);
    await openVendorCards(page, { settle: 600 });   // the cards, one tap down from the part page
    await sheetSettled(page);
    const card = page.locator('.sheet .vcard:has(button[data-vaction="booking"])').first();
    await card.locator('.vc-head').click();
    await expect(card).toHaveClass(/\bopen\b/);
    await card.locator('button[data-vaction="booking"]').click();
    await expect(card.locator('.vc-statuspick')).toBeVisible();
    await page.waitForTimeout(400);
    check(await probe(page, '.sheet', info.project.name), 'an opened vendor', info.project.name);
  });
});

// iPad Safari landscape (1000x690, owner report 11/24/2026): the clip rule,
// once, under the landscape project (touch on), on the same sheets.
test.describe('nothing tappable is clipped at iPad Safari landscape, 1000x690', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'landscape', '[scope] pins its own 1000x690; measured once');
    await page.setViewportSize({ width: 1000, height: 690 });
  });
  const clipOnly = async (page, root, where) => {
    const found = { 9: [], 3: [], 2: [], clip: sorted(await page.evaluate(clippedSideways, [root, 12])) };
    const want = expected(where, 'ipad-1000');
    if (process.env.SWEEP_RECORD) console.log('SWEEP ' + JSON.stringify({ where, project: 'ipad-1000', found }));
    expect(found, `${where} at 1000x690: clip`).toEqual({ ...want, 9: [], 3: [], 2: [] });
  };
  test('the board', async ({ page }) => {
    await boot(page);
    await page.waitForTimeout(800);
    await clipOnly(page, '.app', 'the board');
  });
  for (const door of DOORS) {
    test(door, async ({ page }) => {
      test.setTimeout(60_000);
      await boot(page);
      await openSectionByName(page, door, { settle: 600 });
      await sheetSettled(page);
      await clipOnly(page, SURFACE, door);
    });
  }
  test('an opened vendor, with its status picker', async ({ page }) => {
    test.setTimeout(60_000);
    await boot(page);
    await openVendorCards(page, { settle: 600 });   // the cards, one tap down from the part page
    await sheetSettled(page);
    const card = page.locator('.sheet .vcard:has(button[data-vaction="booking"])').first();
    await card.locator('.vc-name').click();
    await expect(card).toHaveClass(/\bopen\b/);
    await card.evaluate((el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    await clipOnly(page, '.sheet', 'an opened vendor');
  });
});
