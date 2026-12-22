// ─── EVERY CONTROL, NOT A LIST OF CLASSES ───────────────────────────────────
//
// `tapTargets.spec.mjs` already checks the 44px floor, but it enumerates a
// NAMED LIST of classes. A sweep on 2026-08-07 found two offenders it could not
// see, because neither was on the list:
//
//   ‹ Sections   67 x 16 px — on EVERY sheet, and it is how a host leaves one
//   .navseg-b    85 x 37 px — on the sheet that IS the mobile navigation
//
// This spec sweeps everything instead. Two measurement rules make it honest,
// both learned by getting them wrong first:
//
//  1. `cursor: pointer` INHERITS, so every span inside a button looks tappable.
//     Only the OUTERMOST control counts.
//  2. Several controls here meet the floor via an absolutely-positioned
//     ::after hit-area expander rather than their own box — that is the
//     deliberate fix where padding would move the layout (adding min-height to
//     .ev-eyebrow pushed the fold peek off-screen on 2026-08-06). The effective
//     hit box is the element UNIONED with its pseudo-elements, so `.sheet-back`
//     legitimately measures 16px tall and 44px tappable.
import { test, expect } from '@playwright/test';
import { settled, openWhatsCounted, partTitle, withShellOld, withOldViews } from './fixtures.mjs';

const EV = {
  id: 'E2E_TEST_tapfloor', type: 'Birthday', name: 'Tap floor', isDestination: true,
  venueCity: 'Santa Fe', venueState: 'NM', date: '2027-06-20', endDate: '2027-06-24',
  guestMode: 'count', guestEstimate: 12, guestCount: 12, totalBudget: 4000,
  budget: [], guests: [], vendors: [], timeline: [],
};

const FLOOR = 44;

// ── KNOWN-OPEN, NAMED RATHER THAN SILENTLY SKIPPED ──────────────────────────
// `.pill` status chips are real routing buttons and measure 267x28. They are
// NOT fixed here, and the reason is measured, not assumed: in a stacked list
// the gap between consecutive pills is 7px, so giving each a 44px ::after hit
// area — the technique used for .sheet-back — would overlap its neighbor by
// 8px and let one row steal the next row's taps. Closing it properly means
// raising the pill's real height and the list's rhythm together (28+7 -> e.g.
// 36+8), which changes a core Studio Matte atom used across many surfaces.
// That is a design ruling, not a test fix.
//
// Listed here so it is a DECISION with a reason rather than an omission. Any
// OTHER control under the floor still fails.
// The readiness pills were the one known exception; cohesion #38 (owner,
// 11/24/2026) made them 44 px, so the exception is gone, as its premise test said.
const KNOWN_OPEN = [];
const surprising = (offenders) => offenders.filter(o => !KNOWN_OPEN.some(re => re.test(o.cls)));

const sweep = (page) => page.evaluate((FLOOR) => {
  const out = [];
  const seen = new Set();
  // `summary` JOINS THIS SWEEP (2026-10-07) — and the honest version of why,
  // because my first note got it half wrong. A summary is activatable and was
  // none of the three selectors here, so this file could not see one. But the
  // sibling sweep `nothingPressableIsUnderTheFloor` HAS listed `summary` all
  // along and was green anyway: it drives the home shell and the lodging
  // cockpit, and neither opens the budget ask where the exclusions fold lives.
  // So the selector was one gap and the SURFACE was the bigger one — the same
  // fault as the creation screen. Widening this alone would have fixed
  // neither; the budget-ask sweep below is the other half.
  for (const el of document.querySelectorAll('button, a, [role=button], summary')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;         // retired/hidden controls
    if (el.parentElement && el.parentElement.closest('button,a,[role=button]')) continue;
    let top = box.top, bot = box.bottom, left = box.left, right = box.right;
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(el, pseudo);
      if (!ps || ps.content === 'none' || ps.position !== 'absolute') continue;
      const ph = parseFloat(ps.height), pw = parseFloat(ps.width);
      if (Number.isFinite(ph)) { const cy = box.top + box.height / 2; top = Math.min(top, cy - ph / 2); bot = Math.max(bot, cy + ph / 2); }
      if (Number.isFinite(pw)) { const cx = box.left + box.width / 2; left = Math.min(left, cx - pw / 2); right = Math.max(right, cx + pw / 2); }
    }
    // A COMPUTED PSEUDO-ELEMENT IS NOT A TAP TARGET (2026-08-15).
    //
    // The block above used to be the whole story, and it credited geometry that
    // getComputedStyle reports but a finger can never reach. `.spread-link` got
    // a 44px `::after` that computed as position:absolute / height:44px and was
    // clipped to nothing by an `overflow:clip` ancestor whose box ended at the
    // button's exact bottom edge. This sweep would have called it 44px and moved
    // on — certifying a control that was dead to touch.
    //
    // So expansion now has to survive a hit test: probe just inside each grown
    // edge and keep the growth only where the probe actually resolves to this
    // element. Where it does not, fall back to the element's own box, which is
    // the honest number. This is the same reason `spreadLinkTapFloor.spec.mjs`
    // clicks a real coordinate instead of asserting a computed one.
    // `hit.contains(el)` must NOT count here, however natural it looks. The
    // clipped expander's own ancestor is what elementFromPoint returns at the
    // dead coordinate, so accepting ancestors makes every clipped pseudo-element
    // "reachable" and turns this probe back into the geometry check it replaces.
    // Only the element itself or something inside it means a tap lands on it.
    const reaches = (x, y) => {
      const hit = document.elementFromPoint(x, y);
      return !!hit && (hit === el || el.contains(hit));
    };
    const cx = Math.min(Math.max((left + right) / 2, 1), window.innerWidth - 1);
    const cy = Math.min(Math.max((top + bot) / 2, 1), window.innerHeight - 1);
    if (top < box.top && !reaches(cx, top + 2)) top = box.top;
    if (bot > box.bottom && !reaches(cx, bot - 2)) bot = box.bottom;
    if (left < box.left && !reaches(left + 2, cy)) left = box.left;
    if (right > box.right && !reaches(right - 2, cy)) right = box.right;
    const h = Math.round(bot - top), w = Math.round(right - left);
    if (h >= FLOOR && w >= FLOOR) continue;
    const label = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 28);
    const key = `${el.className}|${label}|${h}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ cls: String(el.className).slice(0, 34) || el.tagName, label, w, h });
  }
  return out;
}, FLOOR);

// `old`: the old shell, ?shell=old (the default until 12/1/2026, kept one
// release more). The tests that reach their surface through the phone pill
// (All sections, its phase segments, the old index and its back control) are
// the old shell's. New shell: theNewShellKeepsEveryFeature "each tab is a 44px
// target" (:34), everyActionIsReallyFortyFour, smallLinksAreTappable.
async function boot(page, { old = false, parts = false } = {}) {
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto(parts ? withOldViews('./') : old ? withShellOld('./') : './', { waitUntil: 'domcontentloaded' });
  await settled(page);
}

test('the readiness pills clear the floor (was the known-open exception; cohesion #38)', async ({ page }) => {
  // This was the premise that the pill was still under the floor, kept so the
  // exception could not outlive the defect. The defect is fixed (11/24/2026),
  // the exception is deleted, and the premise is now the floor itself.
  await boot(page);
  await openWhatsCounted(page);
  const pills = await page.evaluate(() => [...document.querySelectorAll('button.pill')]
    .map(p => Math.round(p.getBoundingClientRect().height)).filter(h => h > 0));
  expect(pills.length, 'the pills were measured').toBeGreaterThan(0);
  expect(Math.min(...pills)).toBeGreaterThanOrEqual(FLOOR);
});

test('the home surface clears the 44px floor', async ({ page }) => {
  await boot(page);
  // Premise: an empty result must mean "measured and clean", never "measured
  // nothing". A trivial DOM is how the first version of this sweep reported a
  // spotless mobile experience while looking at the welcome screen.
  expect(await page.locator('button').count()).toBeGreaterThan(5);
  expect(surprising(await sweep(page))).toEqual([]);
});

test('the home surface with the food decision UNSETTLED clears it too', async ({ page }) => {
  // THE STATE BLIND SPOT (2026-08-15). `EV` above has food settled, and a whole
  // family of controls — `.spread-link` among them — renders only while it is
  // not. That is how a 187x17 control lived on the home surface while this file
  // was green: the sweep was honest, and the offender was never on screen.
  //
  // A sweep is only as complete as the STATES its fixture reaches. This boots
  // the same surface in the other state rather than trusting one fixture to
  // stand for the surface.
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    // `EV` above cannot be reused as-is: it has no `venue` and is a destination
    // event, so the venue blocker owns the hero and the food decision never
    // surfaces at all. Reusing it made this test pass against a KNOWN-BROKEN
    // control — it was measuring a surface the control was not on, which is the
    // exact failure this test exists to end. Hence the venue, and hence the
    // premise assertion below.
    //
    // Allergies noted (11/21/2026), as in spreadLinkTapFloor: unnoted, the hero
    // is the allergy step ("Note dietary needs on the food plan"), answered at the
    // allergy counts, which carries no spread link — the food decision never
    // reaches the hero and the premise below fails for the same reason as above.
  }, { ...EV, id: 'E2E_unsettled', name: 'Unsettled', venue: 'The Lodge',
       isDestination: false, endDate: undefined, dietaryNoted: true, allergiesNoted: true });
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await settled(page);
  // The splash sits over the page after load and makes every hit test report the
  // overlay — which silently turns the sweep's new reachability probe into a
  // machine that finds nothing. Wait it out before measuring anything.
  await page.waitForFunction(() => !document.querySelector('.splash'), null, { timeout: 15_000 });
  // Premise, same as above: empty must mean measured-and-clean. Plus the one
  // this test was added for — the unsettled-only control must actually BE here,
  // or the sweep below is measuring the wrong screen and reporting a clean bill.
  expect(await page.locator('button').count()).toBeGreaterThan(5);
  await expect(page.locator('button.spread-link')).toHaveCount(1);
  expect(surprising(await sweep(page))).toEqual([]);
});

test('the account panel clears it — a surface this sweep had never measured', async ({ page }) => {
  // The 2026-08-15 audit found the account panel was simply not covered: the
  // sweep walked the home surface, the section directory and one sheet, and
  // nothing else. An unmeasured surface reads exactly like a clean one in the
  // report, which is the same false-zero shape as the state gap above.
  //
  // Reached the way a PHONE reaches it. The `.wm-you` rail control carrying
  // aria-label "You and your account" exists in the DOM at 393px but is not
  // visible — it belongs to the desktop rail. On mobile the route is the
  // eyebrow, then a directory row, and that row is labeled "You & settings".
  // Same destination, two names; the naming is logged, not fixed here.
  await boot(page, { old: true });   // the pill's doors: ?shell=old
  // The phone's door since owner rulings 1 and 4 (11/23/2026): the pill's All
  // sections, then the index's "You & settings" tile (the ☰ row's twin).
  await page.locator('[data-tt-bar]').getByRole('button', { name: 'All sections', exact: true }).click();
  await page.waitForTimeout(1500);
  const row = page.locator('.sheet [data-door="settings"]').first();
  const rowName = (await row.locator('span').first().innerText()).trim();
  await row.click();
  await expect(partTitle(page)).toBeVisible();
  // ONE NAME FOR ONE DESTINATION (host ruling, 2026-08-15). This row said
  // "You & settings" and the sheet it opens said "You & your account", so a
  // host had no way to tell they were the same place. The row and the thing it
  // opens must agree — that is the property, not either particular string.
  expect(rowName).toBe((await partTitle(page).innerText()).trim());
  // Premise: prove the panel actually opened before believing an empty sweep.
  await expect(partTitle(page)).toHaveText(/account|settings/i);
  // ...and that there were controls on it to measure. Clean must mean measured.
  expect(await page.locator('.sheet button, .sheet a').count()).toBeGreaterThan(2);
  // MEASURE A SHEET AT REST (WebKit full run, 11/17/2026). The sweep hit-tests
  // each control's 44px expander with elementFromPoint; while the sheet is
  // still sliding in, the probe lands on the moving panel. Desktop WebKit
  // finishes later than Chromium, so 14 controls read 30-37px there — and, at
  // rest, Back answers 20px above and below its text in both engines.
  // Only time-based animations that END count: a looping one (iterations
  // Infinity) or a scroll-driven one (duration 'auto' — the board's strataFocus
  // tiles) stays "running" for as long as the page lives.
  await page.waitForFunction(() => document.getAnimations()
    .filter((a) => { const t = a.effect && a.effect.getTiming(); return t && t.iterations !== Infinity && t.duration !== 'auto'; })
    .every((a) => a.playState !== 'running'));
  expect(surprising(await sweep(page))).toEqual([]);
});

test('the section directory clears it too — including the phase segments', async ({ page }) => {
  await boot(page, { old: true });   // the pill's doors: ?shell=old
  // The phase segments are the pill's, on the board (owner ruling 4,
  // 11/23/2026); measured there, then the directory its All sections opens.
  await expect(page.locator('[data-tt-bar] .tt-seg-b').first()).toBeVisible();
  expect(surprising(await sweep(page))).toEqual([]);
  await page.locator('[data-tt-bar]').getByRole('button', { name: 'All sections', exact: true }).click();
  await page.waitForTimeout(1500);
  await expect(page.locator('.sheet [data-door]').first()).toBeVisible();
  expect(surprising(await sweep(page))).toEqual([]);
});

test('the back control on a sheet is tappable, without moving the layout', async ({ page }) => {
  // Its doors open sheets with a back control only with the old sheets too
  // (?parts=old); a part page's Back is its own (everySheetHasAGrabberAndDone).
  await boot(page, { old: true, parts: true });   // ?shell=old&parts=old
  // The directory is the pill's All sections on a phone (owner ruling 4, 11/23/2026).
  const openDirectory = () => page.locator('[data-tt-bar]').getByRole('button', { name: 'All sections', exact: true }).click().catch(() => {});
  await openDirectory();
  await page.waitForTimeout(1500);
  // Walk doors until one opens a sheet that renders the back control.
  let opened = false;
  for (const i of [5, 3, 4, 1, 0]) {
    const row = page.locator('.sheet [data-door]').nth(i);
    if (!(await row.count())) continue;
    await row.click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1500);
    if (await page.locator('.sheet-back').count()) { opened = true; break; }
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await openDirectory();
    await page.waitForTimeout(1000);
  }
  expect(opened, 'no sheet rendered the back control').toBe(true);

  const m = await page.evaluate(() => {
    const el = document.querySelector('.sheet-back');
    const b = el.getBoundingClientRect();
    const ps = getComputedStyle(el, '::after');
    const ph = parseFloat(ps.height);
    return { box: Math.round(b.height), pseudo: Number.isFinite(ph) ? Math.round(ph) : null };
  });
  // The box stays small ON PURPOSE — padding here would push the sheet title
  // down. The hit area comes from the expander.
  expect(m.pseudo).toBeGreaterThanOrEqual(FLOOR);
  expect(surprising(await sweep(page))).toEqual([]);
});

// ── THE SURFACE THE SWEEP NEVER VISITED (2026-10-06) ──────────────────────
// Bench C of the re-score board, measured: this file's fixture sets
// `guestCount: 12`, which SETTLES the guest ask so its stepper never mounts,
// and its sheet walk iterates `.navrow`, where "Guests" does not appear — it
// is a tile on the plan surface, not a directory row. So the four stepper
// pills had never been measured by the gate built to measure exactly them.
// The file's own header warns that "a sweep is only as complete as the STATES
// its fixture reaches"; this is that warning coming true in its own file.
//
// THE RULING THAT UNBLOCKED IT. UX_03 rule 2 read "44px tall" — one axis —
// while `sweep` here has always checked both. A 35x46 pill passed the written
// doctrine and failed the instrument, so writing this test before the ruling
// risked building a guard around something doctrine permitted. Owner ruled
// 2026-10-06: 44 is two axes, doctrine corrected, and the expander cannot
// help because `left:0;right:0` pins it to the control's own width.
test('the guest stepper is measured, and clears the floor on BOTH axes', async ({ page }) => {
  // UNSET, deliberately — the opposite of this file's own EV fixture. A
  // settled count renders a summary row; the stepper only exists while the
  // ask is open, which is why `guestCount: 12` kept it off screen.
  const UNSET = { ...EV, id: 'E2E_TEST_tapfloor_unset', guestCount: undefined, guestEstimate: undefined };
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, UNSET);
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await settled(page);

  const reached = await page.evaluate(() => {
    const el = [...document.querySelectorAll('button,[role="button"],a,.frow,.tab,.tile')]
      .find((x) => /guest/i.test((x.innerText || '').trim()));
    if (!el) return false;
    el.click();
    return true;
  });
  expect(reached, 'a guest surface is reachable from the plan').toBe(true);
  await page.waitForTimeout(1500);

  // PREMISE BEFORE VERDICT. An empty offender list means nothing unless the
  // controls were actually on screen — which is precisely how this gate read
  // clean for weeks while never rendering the thing it guards.
  const pills = await page.locator('button.mini').count();
  expect(pills, 'stepper pills are rendered on this surface').toBeGreaterThan(0);

  const boxes = await page.evaluate(() => [...document.querySelectorAll('button.mini')]
    .map((b) => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((b) => b.w > 0 && b.h > 0));
  for (const b of boxes) {
    expect(b.w, `mini width ${b.w}x${b.h}`).toBeGreaterThanOrEqual(FLOOR);
    expect(b.h, `mini height ${b.w}x${b.h}`).toBeGreaterThanOrEqual(FLOOR);
  }
  expect(surprising(await sweep(page))).toEqual([]);
});

// ─── THE CREATION SCREEN, WHICH THIS SWEEP HAD NEVER SEEN ───────────────────
// `boot()` seeds an event and lands on home, so every test above measures a
// host who already HAS a plan. The first screen of the product was outside the
// sweep entirely — and that is where a 162x34 voice link shipped, in the same
// commit pair that ruled the floor is 44px on both axes. The gate boasted of
// closing this blind-spot class for the guest stepper while standing in
// another one.
test('the creation screen clears it too — the first screen of the product', async ({ page }) => {
  // Clearing storage opens a SEEDED DEMO EVENT, not this screen — the app ships
  // sample events. Same route `typingIsSubmitting.spec.mjs` uses.
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('./?elegant=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await settled(page);

  // PREMISE. The create screen is deliberately sparse, so "5 buttons" would be
  // wrong here — but empty still has to mean measured. Name the two controls
  // that must be present, so a blank stage cannot read as clean.
  const buttons = await page.locator('button').count();
  expect(buttons, 'controls are rendered on the creation screen').toBeGreaterThan(2);
  await expect(page.locator('button.voice-door')).toHaveCount(1);

  expect(surprising(await sweep(page))).toEqual([]);
});

// ─── THE BUDGET ASK, WHICH NO TAP SWEEP HAD EVER OPENED ─────────────────────
// Every sweep in this file and in `nothingPressableIsUnderTheFloor` drives the
// home shell, a sheet, or the cockpit. None opens the one screen where a host
// commits a number — so the exclusions fold's `<summary>` sat there unmeasured
// while both files were green, one of them with `summary` in its selector.
test('the budget ask clears the floor — including its disclosure fold', async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.clear(); } catch { /* private mode */ } });
  await page.addInitScript((ev) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, { ...EV, id: 'E2E_TEST_tapfloor_budget', totalBudget: 0, isDestination: true });
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('./?elegant=1');
  await settled(page);
  await page.evaluate(() => {
    const el = [...document.querySelectorAll('button,[role="button"],a')]
      .find((x) => /set your budget/i.test((x.innerText || '').trim()));
    if (el) el.click();
  });
  await page.waitForTimeout(1200);
  await settled(page);

  // PREMISE, and it is the whole point of the test: the fold must really be on
  // screen, or an empty offender list means "measured nothing" again.
  const folds = await page.locator('details.excl-fold > summary').count();
  expect(folds, 'the exclusions fold is rendered on the budget ask').toBeGreaterThan(0);
  expect(await page.locator('button').count()).toBeGreaterThan(3);

  expect(surprising(await sweep(page))).toEqual([]);

  // ── AND THE MARKER IS OURS, NOT THE PLATFORM'S ─────────────────────────
  // A bench's objection: the fold's open/closed signal was the browser's own
  // triangle, which is the same native-widget leak that had just been removed
  // from the number fields one element over. Asserted on COMPUTED STYLE rather
  // than on a screenshot, because "I looked and it seemed fine" is how the
  // first version of this shipped.
  const marker = await page.evaluate(() => {
    const sum = document.querySelector('details.excl-fold > summary');
    if (!sum) return null;
    const after = getComputedStyle(sum, '::after');
    return {
      listStyle: getComputedStyle(sum).listStyleType,
      glyph: (after.content || '').replace(/["']/g, ''),
    };
  });
  expect(marker, 'the fold summary is on screen').not.toBeNull();
  // `list-style: none` is what suppresses the standards marker; webkit's own
  // pseudo-element is hidden by its own rule and cannot be read this way.
  expect(marker.listStyle).toBe('none');
  // U+25BE, the glyph the menu and WHERE YOU STAND already use. Not a chevron:
  // a chevron is reserved for a handler that routes, and a fold settles here.
  expect(marker.glyph).toBe('\u25BE');
});
