// ─── EACH PLAN PART HAS ITS PAGE (owner, 11/29/2026: "Use your recommendations
// to finish the development"; renders https://claude.ai/artifact/FgRvZoqgSx56wfua5etj1m)
// Behind ?parts=new, Food, drinks & supplies, Venue and Your money open as the
// Guests kit's page: the questions one at a time, then the path start to finish,
// and one bottom button that is always the lit step. Without the flag the old
// sheet opens, unchanged. Every feature of the old sheet stays reachable: what
// the page doesn't hold opens the old sheet's own section over it, and Back
// returns to the page. Phone 390×844 and iPad 1194×834. Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName, quietDateIn } from './fixtures.mjs';

// The food section's door: "The spread & shopping" on main, "Food & drinks"
// or "Food, drinks & supplies" once #361 lands. One pattern for all three.
const FOOD = /The spread|Food/;
const BASE = {
  createdAt: '2026-11-20', date: dateIn(20), guestCount: 14, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};
const POTLUCK = 'Potluck — host makes the main, friends each bring an assigned dish';
const PLANS = {
  foodNew: { ...BASE, id: 'pp-food-new', name: 'Friendsgiving at ours', type: 'Friendsgiving', vendors: [] },
  food: { ...BASE, id: 'pp-food', name: 'Friendsgiving at ours', type: 'Friendsgiving', vendors: [], foodChoices: { hosting_model: POTLUCK } },
  venueNone: { ...BASE, id: 'pp-venue-none', name: 'Rosa’s 40th', type: 'Birthday Party', vendors: [] },
  // The kind of place is asked first (owner 12/20/2026; 716494803): a plan with no venue asks the kind, so the "where" tests use a plan that has answered it.
  venueNoneKind: { ...BASE, id: 'pp-venue-none-kind', name: 'Rosa’s 40th', type: 'Birthday Party', vendors: [], venueKind: 'venue', venueConfirmed: true },
  venueAsk: { ...BASE, id: 'pp-venue-ask', name: 'Rosa’s 40th', type: 'Birthday Party', vendors: [], venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD' },
  venue: { ...BASE, id: 'pp-venue', name: 'Rosa’s 40th', type: 'Birthday Party', vendors: [], venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true },
  // The live check's plan (a dinner with nothing decided yet).
  dinner: { id: 'E2E_TEST_parts', name: 'E2E_TEST_ Parts dinner', type: 'Dinner Party', createdAt: dateIn(-3), date: dateIn(30),
    startTime: '18:00', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] },
  // Money asserts prices, so its plans sit on a date with no price premium
  // (fixtures quietDateIn): dateIn(20) walked into Christmas week on 12/2/2026
  // and "Covers your plan" went away with no code change.
  moneyNone: { ...BASE, date: quietDateIn(20), id: 'pp-money-none', name: 'Rosa’s 40th', type: 'Birthday Party', vendors: [] },
  money: { ...BASE, date: quietDateIn(20), id: 'pp-money', name: 'Rosa’s 40th', type: 'Birthday Party', totalBudget: 2400,
    vendors: [{ id: 'v1', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true, email: 'events@example.com', phone: '(555) 010-4477' }] },
};

// vp is [width, height, shell]: shell runs the same page under ?shell=new (#363).
const boot = async (page, [w, h, shell], ev, flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  // The flip (12/1/2026): no flag is the new view, so the old-view rows name
  // ?parts=old / ?shell=old, kept for one release (see fixtures.mjs).
  await page.goto((flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old') + (shell ? '&shell=new' : '&shell=old'));
  await settled(page);
  // A page seeds once: a second boot on the same page keeps the first plan (12/26/2026, the venue and food columns were measured on the money plan). One page per plan.
  expect(await page.evaluate(() => localStorage.getItem('ngw-hostv2-last-event')), 'the plan on screen is the plan asked for').toBe(ev.id);
};
const open = async (page, door, part) => {
  await openSectionByName(page, door, { settle: 700 });
  const kit = page.locator(`[data-parts-kit="${part}"]`);
  await expect(kit).toBeVisible();
  // A page that is not asking a question opens with its path folded: open it.
  if (!(await kit.locator('[data-question]').count())) await ensurePath(kit);
  return kit;
};
// The old sheet is up OVER the page, which stays behind it out of reach (owner,
// 11/30/2026: a card opened from a part page never floats over the home board);
// Escape (its Back) returns to the page.
const oldSheetThenBack = async (page, part, title) => {
  await expect(page.locator(`[data-parts-kit="${part}"]`)).toHaveAttribute('data-under', '');
  await expect(page.locator(`[data-parts-kit="${part}"]`)).toHaveAttribute('inert', '');
  const sheet = page.locator('.sheet[role="dialog"]').last();
  await expect(sheet).toBeVisible();
  if (title) await expect(page.locator('#sheet-title')).toHaveText(title);
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('Escape');
  await expect(page.locator(`[data-parts-kit="${part}"]`)).toBeVisible();
  await expect(page.locator(`[data-parts-kit="${part}"]`)).not.toHaveAttribute('data-under', '');
};
// The lit step and the bottom button are one source.
// THE HYBRID PAGE (owner, 11/30/2026): the path is folded to one row, "Start
// to finish · N of M done", that opens in place and stays open for the visit.
const ensurePath = async (kit) => {
  // From 1440 the path is its own column, always open (no fold row).
  if (await kit.locator('[data-path-aside]').count()) { await expect(kit.locator('[data-path]')).toBeVisible(); return; }
  const fold = kit.locator('[data-path-fold] button');
  await expect(fold).toBeVisible();
  if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await expect(kit.locator('[data-path]')).toBeVisible();
};
const litIsTheButton = async (kit, step, label) => {
  await ensurePath(kit);
  await expect(kit.locator('[data-step][data-state="now"]')).toHaveCount(1);
  await expect(kit.locator(`[data-step="${step}"]`)).toHaveAttribute('data-state', 'now');
  await expect(kit.locator('[data-part-action]')).toHaveText(label);
};
const more = async (page, kit, key) => {
  await kit.getByRole('button', { name: 'More' }).click();
  const row = page.locator(`[data-more] [data-row="${key}"]`);
  await expect(row).toBeVisible();
  await row.click();
};

// THE PAGES HOLD IN THE NEW SHELL TOO (#363 merged 11/29/2026): every test runs
// in today's shell and under ?shell=new, where the doors are the Your plan tab
// (phone) and the sidebar (iPad).
// Phone and iPad in both shells, plus desktop and wide (owner, 11/30/2026: every check).
for (const vp of [[390, 844], [1194, 834], [390, 844, true], [1194, 834, true], [1366, 1024], [1440, 900], [1920, 1080]]) {
  const at = vp[0] + (vp[2] ? ' new shell' : '');

  test(`${at}: with ?parts=old each door opens the old sheet, unchanged`, async ({ page }) => {
    await boot(page, vp, PLANS.food, false);
    for (const [door, title] of [[FOOD, FOOD], ['Venue', 'Venue'], ['Your money', 'Your money']]) {
      await openSectionByName(page, door, { settle: 600 });
      await expect(page.locator('#sheet-title')).toHaveText(title);
      await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
      await page.keyboard.press('Escape');
    }
  });

  test(`${at}: food asks how the food is happening, then shows the path`, async ({ page }) => {
    await boot(page, vp, PLANS.foodNew);
    const kit = await open(page, FOOD, 'food');
    await expect(kit.locator('[data-question="approach"]')).toBeVisible();
    await expect(kit.getByRole('heading', { name: 'How is the food happening?' })).toBeVisible();
    // The question's button names the engine's pick (owner, 11/29/2026).
    await expect(kit.locator('[data-part-action]')).toHaveText(/^Go with /);
    await kit.locator('[data-choice="Potluck"]').first().click();
    await ensurePath(kit);
    await expect(kit.locator('[data-step="approach"]')).toHaveAttribute('data-state', 'done');
    await expect(kit.locator('[data-step="approach"] .val')).toHaveText('Potluck');
    // The engine's next food call leads: its step is lit and its button is the pick.
    await litIsTheButton(kit, 'menu', /^Go with /);
  });

  // THE PAGE HOLDS STILL WHEN A CARD OVER IT CLOSES (final re-measure, 12/3/2026).
  // A part page rises once, when it arrives. Closing a card it opened is not an
  // arrival: the page was there the whole time. ad2a25218 replayed the rise on
  // every close (the page dropped to 320px below, at 0.4 opacity, and climbed
  // back), and a tap on ⋯ during that climb opened nothing (desktop, 1194).
  test(`${at}: the page holds still when a card over it closes`, async ({ page }) => {
    await boot(page, vp, PLANS.food);
    const kit = await open(page, FOOD, 'food');
    await kit.locator('[data-step="menu"]').click();
    await oldSheetThenBack(page, 'food');
    const now = await kit.evaluate((k) => ({
      rising: k.getAnimations().filter((a) => a.animationName === 'sheetrise' && a.playState === 'running').length,
      transform: getComputedStyle(k).transform, opacity: getComputedStyle(k).opacity,
    }));
    expect(now).toEqual({ rising: 0, transform: 'none', opacity: '1' });
  });

  test(`${at}: food keeps every feature reachable, and Back returns to the page`, async ({ page }) => {
    await boot(page, vp, PLANS.food);
    let kit = await open(page, FOOD, 'food');
    await expect(kit.locator('[data-step]')).toHaveCount(6);
    await expect(kit.locator('[data-part-rows="groups"] [data-row]')).not.toHaveCount(0);
    await expect(kit.locator('[data-part-rows="groups"]')).toContainText('Decor, cleanup and rentals');
    // The steps: the menu's calls, dietary needs, who brings what, the list.
    await kit.locator('[data-step="menu"]').click();
    await oldSheetThenBack(page, 'food');
    await kit.locator('[data-step="diet"]').click();
    await expect(page.locator('.sheet').last()).toContainText('That’s everyone');
    await oldSheetThenBack(page, 'food');
    await kit.locator('[data-step="bring"]').click();
    await oldSheetThenBack(page, 'food');
    await kit.locator('[data-part-rows="groups"] [data-row]').first().click();
    await oldSheetThenBack(page, 'food');
    await kit.locator('[data-how]').click();
    await oldSheetThenBack(page, 'food');
    // The ⋯ sheet: the list's tools.
    await more(page, kit, 'copy');
    await expect(page.locator('#sheet-title')).toHaveText('Your shopping list');
    await oldSheetThenBack(page, 'food');
    await more(page, kit, 'add');
    await expect(page.locator('.sheet').last().locator('textarea').first()).toBeVisible();
    await oldSheetThenBack(page, 'food');
    for (const key of ['prices', 'share', 'everything', 'sourcing']) {
      await more(page, kit, key);
      await oldSheetThenBack(page, 'food');
    }
    await kit.getByRole('button', { name: 'More' }).click();
    await expect(page.locator('[data-more] [data-row="instacart"]')).toBeVisible();
  });

  test(`${at}: venue asks where it is, then home or venue, then shows the path`, async ({ page }) => {
    await boot(page, vp, PLANS.venueNoneKind);
    let kit = await open(page, 'Venue', 'venue');
    await expect(kit.locator('[data-question="where"]')).toBeVisible();
    await expect(kit.locator('[data-venue-capture] input').first()).toBeVisible();
  });

  // The kind of place is asked first (owner 12/20/2026): a plan with nothing said about the venue opens on the kind, not on "where".
  test(`${at}: venue with nothing set asks the kind of place first`, async ({ page }) => {
    await boot(page, vp, PLANS.venueNone);
    const kit = await open(page, 'Venue', 'venue');
    await expect(kit.locator('[data-question="kind"]')).toBeVisible();
    await expect(kit.locator('[data-question="where"]')).toHaveCount(0);
  });

  test(`${at}: venue, home or venue, then the path; the space and booking open their sheets`, async ({ page }) => {
    await boot(page, vp, PLANS.venueAsk);
    const kit = await open(page, 'Venue', 'venue');
    await expect(kit.locator('[data-question="kind"]')).toBeVisible();
    await kit.locator('[data-choice="A venue"]').click();
    await ensurePath(kit);
    await expect(kit.locator('[data-step]')).toHaveCount(4);
    await litIsTheButton(kit, 'space', /\S/);
    await expect(kit.locator('[data-step="booked"] .val')).toHaveText('Not booked yet');
    await kit.locator('[data-step="space"]').click();
    // UPDATED 12/18/2026: the Space sheet no longer links to Decor, cleanup and rentals (it stays on the shopping list, its one home); the step still opens the sheet.
    await expect(page.locator('#sheet-title')).toHaveText('About the place');   // UPDATED 12/28/2026: the place's sheet (owner approved)
    await oldSheetThenBack(page, 'venue', 'About the place');
    await kit.locator('[data-step="booked"]').click();
    await oldSheetThenBack(page, 'venue', 'People you’re hiring');
    await kit.locator('[data-step="where"]').click();
    await oldSheetThenBack(page, 'venue', 'Venue');
    await kit.locator('[data-part-rows="space"] [data-row]').first().click();
    await oldSheetThenBack(page, 'venue', 'About the place');
    await more(page, kit, 'everything');
    await oldSheetThenBack(page, 'venue', 'Venue');
  });

  test(`${at}: money asks how much, with today's budget ask`, async ({ page }) => {
    await boot(page, vp, PLANS.moneyNone);
    const kit = await open(page, 'Your money', 'money');
    await expect(kit.locator('[data-question="budget"]')).toBeVisible();
    await expect(kit.getByRole('heading', { name: 'How much do you want to spend?' })).toBeVisible();
    await expect(kit.locator('[data-budget-ask]')).not.toBeEmpty();
  });

  test(`${at}: money shows the path; owed to vendors is lit; every door opens`, async ({ page }) => {
    await boot(page, vp, PLANS.money);
    const kit = await open(page, 'Your money', 'money');
    await expect(kit.locator('[data-step]')).toHaveCount(4);
    await expect(kit.locator('[data-step="budget"] .val')).toHaveText('$2,400');
    await expect(kit.locator('[data-step="owed"] .val')).toHaveText('$600');
    await litIsTheButton(kit, 'owed', 'Review vendor payments');
    await kit.locator('[data-part-action]').click();
    await oldSheetThenBack(page, 'money', 'People you’re hiring');
    await expect(kit.locator('[data-part-rows="costs"] [data-row]')).not.toHaveCount(0);
    await kit.locator('[data-step="spent"]').click();
    await expect(page.locator('.sheet').last().getByRole('button', { name: 'Record payment' })).toBeVisible();
    await oldSheetThenBack(page, 'money', 'Your money');
    await kit.locator('[data-step="cost"]').click();
    await oldSheetThenBack(page, 'money', 'Your money');
    await more(page, kit, 'split');
    await oldSheetThenBack(page, 'money', 'Split the costs');
    await more(page, kit, 'everything');
    await oldSheetThenBack(page, 'money', 'Your money');
  });

  // THE STRONG HERO HEADLINE (owner, 11/29/2026; UX_12 §4): each page opens
  // with one large headline, the figure its sheet's hero shows (44, 52 from
  // 1024 · 800), above the path; a page that opens on a question asks it at
  // display size. Nothing else on the screen is that large.
  test(`${at}: each page opens with one large headline: its sheet's figure, or its question`, async ({ context }) => {
    const measure = (kit, sel) => kit.evaluate((root, s) => {
      const f = root.querySelector(s);
      const cs = getComputedStyle(f);
      const big = [...root.querySelectorAll('*')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
        && el.getBoundingClientRect().height && parseFloat(getComputedStyle(el).fontSize) >= 36);
      const path = root.querySelector('[data-path]');
      return { size: parseFloat(cs.fontSize), weight: cs.fontWeight, big: big.length, above: !path || f.getBoundingClientRect().bottom <= path.getBoundingClientRect().top
        // From 1440 the path is its own column beside the page: first by reading order, not below.
        || f.getBoundingClientRect().right <= path.getBoundingClientRect().left };
    }, sel);
    const fig = vp[0] >= 1024 ? 52 : 44;
    for (const [ev, door, part, text] of [[PLANS.food, FOOD, 'food', /^\$[\d,]+–\$[\d,]+$/], [PLANS.venue, 'Venue', 'venue', /^Lakeside Pavilion$/], [PLANS.money, 'Your money', 'money', /^\$[\d,]+$/]]) {
      const page = await context.newPage();
      await boot(page, vp, ev);
      const kit = await open(page, door, part);
      await expect(kit.locator('[data-part-hero] .fig')).toHaveText(text);
      expect(await measure(kit, '[data-part-hero] .fig'), part).toEqual({ size: fig, weight: '800', big: 1, above: true });
      await page.close();
    }
    // A page that opens on a question: "Where is it?" is the headline.
    const page = await context.newPage();
    await boot(page, vp, PLANS.venueNoneKind);
    const kit = await open(page, 'Venue', 'venue');
    await expect(kit.locator('[data-question] .gk-q')).toHaveText('Where is it?');
    const m = await measure(kit, '[data-question] .gk-q');
    expect(m.size, 'question size').toBeGreaterThanOrEqual(36);
    expect({ weight: m.weight, big: m.big }).toEqual({ weight: '800', big: 1 });
    await page.close();
  });

  // THE PART PAGES SIT AGAINST THE SIDEBAR (owner, 11/30/2026): on iPad
  // landscape, desktop and wide, the page starts 32px from the pane's edge and
  // runs up to the old sheet's 780px, never a centred column with a gap.
  test(`${at}: on a wide layout the page sits against the sidebar at the old sheet's width`, async ({ page }) => {
    test.skip(vp[0] < 1024, 'phone and portrait keep their own frame');
    await boot(page, vp, PLANS.money);
    const kit = await open(page, 'Your money', 'money');
    const m = await kit.evaluate((root) => {
      const pane = root.querySelector('.gk-app').getBoundingClientRect();
      // The page's own column; from 1440 the path is a second grid column beside it.
      const sec = root.querySelector('.partpage');
      const box = sec.getBoundingClientRect();
      const col = sec.classList.contains('with-aside') ? parseFloat(getComputedStyle(sec).gridTemplateColumns) : box.width;
      const pp = { left: box.left, width: col, right: box.left + col };
      const aside = sec.querySelector('[data-path-aside]');
      const btn = root.querySelector('[data-part-action]');
      const b = btn ? btn.getBoundingClientRect() : null;
      return { inset: Math.round(pp.left - pane.left), width: Math.round(pp.width), room: Math.round(pane.width), btnRight: b ? Math.round(b.right - pp.right) : null,
        aside: aside ? Math.round(aside.getBoundingClientRect().width) + 32 : 0 };
    });
    expect(m.inset, 'starts against the pane edge').toBeLessThanOrEqual(36);
    // The old sheet's measure, beside the path's column from 1440 too.
    expect(m.width, 'the old sheet’s measure').toBe(Math.min(780, m.room - 64 - m.aside));
    if (m.btnRight != null) expect(Math.abs(m.btnRight), 'button on the same column').toBeLessThanOrEqual(2);
  });

  // THE PATH IS ITS OWN COLUMN FROM 1440 (owner, 11/30/2026, on the renders:
  // "Yes"): Food, Venue and Money are one column, so on a wide screen the right
  // was an empty band. There "Start to finish" stands open beside the page,
  // headed, with no fold row; below 1440 it stays folded to one row.
  test(`${at}: from 1440 Start to finish is its own open column beside the page`, async ({ context }) => {
    test.skip(!!vp[2], 'the same frame in both shells; checked in today’s');
    let page;
    for (const [plan, door, part] of [['money', 'Your money', 'money'], ['venue', 'Venue', 'venue'], ['food', FOOD, 'food']]) {
      // the last plan's page is shut first: left open, its app answers the next plan's seed by writing its own last-event
      if (page) await page.close();
      page = await context.newPage();
      await boot(page, vp, PLANS[plan]);
      const kit = page.locator(`[data-parts-kit="${part}"]`);
      await openSectionByName(page, door, { settle: 700 });
      await expect(kit).toBeVisible();
      if (kit && await kit.locator('[data-question]').count()) continue;
      if (vp[0] < 1440) {
        await expect(kit.locator('[data-path-fold] button')).toBeVisible();
        await expect(kit.locator('[data-path-aside]')).toHaveCount(0);
        continue;
      }
      await expect(kit.locator('[data-path-fold]')).toHaveCount(0);
      const aside = kit.locator('[data-path-aside]');
      await expect(aside).toBeVisible();
      await expect(aside.getByRole('heading', { name: 'Start to finish' })).toBeVisible();
      await expect(aside.locator('[data-step]')).not.toHaveCount(0);
      const m = await kit.evaluate((root) => {
        const r = (sel) => root.querySelector(sel).getBoundingClientRect();
        const hero = r('[data-part-hero]'); const side = r('[data-path-aside]'); const pane = r('.gk-app');
        return { gap: Math.round(side.left - hero.right), top: Math.round(side.top - hero.top), inside: side.right <= pane.right + 1,
          width: Math.round(side.width), sideways: document.scrollingElement.scrollWidth > window.innerWidth };
      });
      expect(m.gap, 'beside the page, not under it').toBeGreaterThanOrEqual(24);
      expect(Math.abs(m.top), 'level with the headline').toBeLessThanOrEqual(80);
      expect(m.inside).toBe(true);
      expect(m.width).toBeGreaterThanOrEqual(260);
      expect(m.sideways).toBe(false);
    }
  });

  test(`${at}: each page keeps the floors: 44px targets, 11px text, no sideways scroll`, async ({ context }) => {
    for (const [ev, door, part] of [[PLANS.food, FOOD, 'food'], [PLANS.venue, 'Venue', 'venue'], [PLANS.money, 'Your money', 'money']]) {
      const page = await context.newPage();
      await boot(page, vp, ev);
      const kit = await open(page, door, part);
      await ensurePath(kit);
      const bad = await kit.evaluate((root) => {
        const out = [];
        for (const el of root.querySelectorAll('button, a[href], [role="radio"]')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
          if (r.height < 43.5 || r.width < 43.5) out.push('target ' + (el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
        }
        for (const el of root.querySelectorAll('*')) {
          if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < 11) out.push('text ' + el.textContent.trim().slice(0, 30) + ' ' + fs);
        }
        const view = root.querySelector('.view');
        if (view && view.scrollWidth > view.clientWidth + 1) out.push('sideways scroll ' + view.scrollWidth + ' > ' + view.clientWidth);
        return out;
      });
      expect(bad, part).toEqual([]);
      await page.close();
    }
  });

  // ── THE ENGINE'S RECOMMENDATIONS ARE KEPT (owner, 11/29/2026: "For the
  // step-by-step, don't lose the application or engine recommended") ─────────
  test(`${at}: food: the call shows our pick with its reason, and the button goes with it`, async ({ page }) => {
    await boot(page, vp, PLANS.foodNew);
    const kit = await open(page, FOOD, 'food');
    const pick = kit.locator('[data-our-pick]');
    await expect(pick).toHaveCount(1);
    await expect(pick).toContainText('Our pick');
    await expect(pick).toHaveAttribute('aria-checked', 'true');
    await expect(kit.locator('[data-engine-why]')).not.toBeEmpty();
    const label = await pick.locator('.nm').first().evaluate((n) => n.firstChild.textContent.trim());
    await expect(kit.locator('[data-part-action]')).toHaveText('Go with ' + label.charAt(0).toLowerCase() + label.slice(1));
    await kit.locator('[data-part-action]').click();
    // Answered, the page leaves the question for the hybrid page; its path is folded.
    await ensurePath(kit);
    await expect(kit.locator('[data-step="approach"] .val')).toHaveText(label);
  });

  test(`${at}: food: the engine's next call lights its step, shows its pick and reason, and is the button`, async ({ page }) => {
    await boot(page, vp, PLANS.food);
    const kit = await open(page, FOOD, 'food');
    const card = kit.locator('[data-engine-pick]');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Our pick');
    await expect(card.locator('[data-engine-why]')).not.toBeEmpty();
    const step = await card.getAttribute('data-engine-step');
    await expect(kit.locator('[data-step][data-state="now"]')).toHaveAttribute('data-step', step);
    const pickName = (await card.locator('.row .nm').first().textContent()).trim();
    const btn = kit.locator('[data-part-action="engine"]');
    await expect(btn).toHaveText('Go with ' + pickName.charAt(0).toLowerCase() + pickName.slice(1));
    const before = await kit.locator('[data-step="menu"] .val').textContent();
    await btn.click();
    await expect(kit.locator('[data-step="menu"] .val')).not.toHaveText(before);
  });

  // THE LIT STEP IS WHAT THE BUTTON DOES (live check of #367 on 957c3707): on
  // this dinner the engine's next action was "Plan food" (gx_catering) and the
  // path lit Bought while the menu read later. The lit step is the menu or the
  // approach, never Bought, and the button's words belong to it.
  test(`${at}: food: a "Plan food" next action lights the menu or the approach, never Bought`, async ({ page }) => {
    await boot(page, vp, PLANS.dinner);
    const kit = await open(page, FOOD, 'food');
    const lit = kit.locator('[data-step][data-state="now"]');
    await expect(lit).toHaveCount(1);
    const step = await lit.getAttribute('data-step');
    const label = ((await kit.locator('[data-part-action]').textContent()) || '').trim();
    expect({ step, label }).toEqual({ step: expect.stringMatching(/^(menu|approach)$/), label });
    expect({ step, label, fits: /food|menu|plan|decide|cook|cater|potluck|go with/i.test(label) }).toEqual({ step, label, fits: true });
  });

  test(`${at}: venue: the engine's next venue action lights its step and is the button`, async ({ page }) => {
    await boot(page, vp, PLANS.venue);
    const kit = await open(page, 'Venue', 'venue');
    const btn = kit.locator('[data-part-action="engine"]');
    await expect(btn).toBeVisible();
    await expect(btn).not.toHaveText(/^(Continue|Next|Go)$/);
    await expect(kit.locator('[data-step][data-state="now"]')).toHaveCount(1);
    await expect(kit.locator('[data-step="space"]')).toHaveAttribute('data-state', 'now');
    await btn.click();
    await oldSheetThenBack(page, 'venue');
  });

  test(`${at}: money: the budget ask keeps "Covers your plan" and "Plan with $…"`, async ({ page }) => {
    await boot(page, vp, PLANS.moneyNone);
    const kit = await open(page, 'Your money', 'money');
    const ask = kit.locator('[data-budget-ask]');
    await expect(ask).toContainText('Covers your plan');
    await expect(ask.getByRole('button', { name: /^Plan with \$[\d,]+$/ })).toBeVisible();
    await expect(ask).toContainText('How we got these');
  });
}
