// ─── WAVE 2 GROUP A: PEOPLE YOU'RE HIRING AND CALLS TO MAKE HAVE THEIR PAGES ──
// (Wave 2 spec, frozen 11/30/2026, §3.) Behind ?parts=new both open as a part
// page: the path start to finish, one bottom button that is the lit step, and
// the engine's pick with its reason. Without the flag the old sheet opens,
// unchanged. Every feature of the old sheet stays reachable: rows and steps open
// the old sheet over the page (the vendor's own card, a call's own card), and
// Back returns to the page. Phone 390×844 and iPad 1194×834, in today's shell
// and under ?shell=new. Made-up plans and people only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const BASE = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
};
const PLANS = {
  none: { ...BASE, id: 'ga-none', name: 'Dana’s send-off', type: 'Retirement Party', vendors: [] },
  some: { ...BASE, id: 'ga-some', name: 'Dana’s send-off', type: 'Retirement Party', vendors: [
    { id: 'a', name: 'Sam’s Sound', category: 'DJ', status: 'Inquired', phone: '(555) 010-2211' },
    { id: 'b', name: 'Lena Photo', category: 'Photographer', status: 'Booked', depositAmt: 200, cost: 900, email: 'lena@example.com' },
    { id: 'c', name: 'Uncle Ray', category: 'Grill', isInformal: true },
  ] },
};
const VENDORS = PART_NAME.vendors;
const CALLS = 'Calls to make';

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
};
const open = async (page, door, part) => {
  await openSectionByName(page, door, { settle: 700 });
  const kit = page.locator(`[data-parts-kit="${part}"]`);
  await expect(kit).toBeVisible();
  // A page that is not asking a question opens with its path folded: open it.
  if (!(await kit.locator('[data-question]').count())) await ensurePath(kit);
  return kit;
};
// THREE COLUMNS FROM 1024 (owner, 11/30/2026; first 1194, then "Go with
// recommendations": iPad mini and Air landscape too): beside the sidebar, the
// page stays up as the list and its card docks to its right. Below that the
// card opens over the page, which stays behind it.
const SPLIT = 1024;
const split = (page) => page.viewportSize().width >= SPLIT;
// The old sheet is up (beside the page from 1024, over it below); Escape (its
// Back) returns to the page alone. Beside the list, a card opened on one item
// shows that item alone, titled with its name (`item`; owner, 11/30/2026:
// "Selected item only"); below 1024 it is the whole sheet, as before.
const oldSheetThenBack = async (page, part, title, item = null) => {
  if (split(page)) await besideThePage(page, part);
  else await overThePage(page, part);
  await expect(page.locator('.sheet[role="dialog"]').last()).toBeVisible();
  await expect(page.locator('#sheet-title')).toHaveText(split(page) && item ? item : title);
  await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
  await page.keyboard.press('Escape');
  // Beside the sidebar the page goes back to its lead item (if it has one);
  // below 1024, to the page alone.
  if (!split(page)) await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
  await expect(page.locator(`[data-parts-kit="${part}"]`)).toBeVisible();
};
// Below 1024 the card opens OVER the page it came from (owner, 11/30/2026: at
// 834 it floated over the home board): the page stays mounted behind it, out
// of reach until the card closes, and the board is not what shows around it.
const overThePage = async (page, part) => {
  const under = page.locator(`[data-parts-kit="${part}"]`);
  await expect(under).toHaveCount(1);
  await expect(under).toHaveAttribute('data-under', '');
  await expect(under).toHaveAttribute('inert', '');
  await expect(under).toBeVisible();
};
// The list and the card side by side: the card starts where the list ends, runs
// to the pane's right edge, is the wider of the two, nothing covers the list,
// and nothing scrolls sideways.
const besideThePage = async (page, part) => {
  const kit = page.locator(`[data-parts-kit="${part}"]`);
  await expect(kit).toBeVisible();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  await expect(sheet).toBeVisible();
  await expect(page.locator('.sheet-scrim')).toBeHidden();
  const m = await page.evaluate(({ part }) => {
    const r = (el) => el.getBoundingClientRect();
    const k = r(document.querySelector(`[data-parts-kit="${part}"]`));
    const s = r([...document.querySelectorAll('.sheet[role="dialog"]')].pop());
    const w = r(document.querySelector('.stagewrap'));
    // What is on top in the middle of the list is the list.
    const hit = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2);
    return { gap: Math.round(s.left - k.right), toEdge: Math.round(w.right - s.right), top: Math.round(s.top - k.top),
      list: Math.round(k.width), card: Math.round(s.width), listOnTop: !!(hit && hit.closest(`[data-parts-kit="${part}"]`)),
      sideways: document.scrollingElement.scrollWidth > window.innerWidth };
  }, { part });
  expect(m.gap, 'the card starts where the list ends').toBeGreaterThanOrEqual(0);
  expect(m.gap).toBeLessThanOrEqual(2);
  expect(Math.abs(m.toEdge), 'the card runs to the pane’s edge').toBeLessThanOrEqual(2);
  expect(Math.abs(m.top), 'list and card share a top').toBeLessThanOrEqual(2);
  expect(m.list, 'the list column').toBeGreaterThanOrEqual(340);
  expect(m.card, 'the card is the wider column').toBeGreaterThan(m.list);
  expect(m.listOnTop, 'nothing covers the list').toBe(true);
  expect(m.sideways).toBe(false);
};
// THE HYBRID PAGE (owner, 11/30/2026): the path is folded to one row, "Start
// to finish · N of M done", that opens in place and stays open for the visit.
const ensurePath = async (kit) => {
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
// lib/partPaths goWithLabel: the option's head, its first letter lowered.
const goWith = (label) => { const t = String(label).replace(/\s*\/.*$/, '').trim(); return 'Go with ' + (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t); };

// Phone and iPad in both shells, plus desktop and wide (owner, 11/30/2026: every check).
for (const vp of [[390, 844], [834, 1194], [1024, 768], [1180, 820], [1194, 834], [390, 844, true], [1194, 834, true], [1440, 900], [1920, 1080]]) {
  const at = vp[0] + (vp[2] ? ' new shell' : '');

  test(`${at}: with ?parts=old both doors open the old sheet, unchanged`, async ({ page }) => {
    await boot(page, vp, PLANS.some, false);
    for (const door of [VENDORS, CALLS]) {
      await openSectionByName(page, door, { settle: 600 });
      await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
      await expect(page.locator('#sheet-title')).toHaveText(door);
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
    }
  });

  test(`${at}: people you’re hiring: no one yet, the one step is the button and opens the sheet`, async ({ page }) => {
    await boot(page, vp, PLANS.none);
    const kit = await open(page, VENDORS, 'vendors');
    await expect(kit.locator('[data-step]')).toHaveCount(1);
    // No one yet: the figure alone (owner's iPad review, 12/4/2026, superseding
    // #379's empty-state sentence): no "Who you’ve hired" eyebrow over it and no
    // "No vendors on this event yet." under it, which said the same thing twice more.
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('No one hired yet');
    await expect(kit.locator('[data-part-hero] .lbl')).toHaveCount(0);
    await expect(kit.locator('[data-part-guide]')).toHaveCount(0);
    await litIsTheButton(kit, 'who', 'Add who you’re hiring');
    await kit.locator('[data-part-action]').click();
    await oldSheetThenBack(page, 'vendors', VENDORS);
  });

  test(`${at}: people you’re hiring: the path, the named button, and every vendor one tap down`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    const kit = await open(page, VENDORS, 'vendors');
    await expect(kit.locator('[data-step]')).toHaveText([/Who you need.*2 on your list/s, /Booked.*1 of 2 booked/s, /Deposits paid.*1 owed/s, /They have the details.*0 of 1 sent/s, /Confirmed for the day.*1 of 2 confirmed/s]);
    await expect(kit.locator('[data-step="who"]')).toHaveAttribute('data-state', 'done');
    await litIsTheButton(kit, 'booked', 'Book Sam’s Sound');
    // The hybrid page: the headline, then the old sheet's own sentence under it.
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('1 of 2');
    await expect(kit.locator('[data-part-guide]')).toHaveText('1 not booked yet — their rows below say which.');
    await expect(kit.locator('.sub')).toHaveCount(0);
    // The button opens Sam's card on the old sheet; Back returns here.
    await kit.locator('[data-part-action]').click();
    await oldSheetThenBack(page, 'vendors', VENDORS, 'Sam’s Sound');
    // Amber says what needs her: Lena's deposit, not her status.
    const lena = kit.locator('[data-part-rows="vendors"] [data-row="vendor-b"]');
    await expect(lena.locator('.val')).toHaveText('Deposit owed');
    await expect(lena.locator('.val')).toHaveClass(/warn/);
    await expect(kit.locator('[data-part-rows="vendors"] [data-row="vendor-a"] .val')).toHaveText('Inquired');
    // The sheet's host words for a status, not the stored value (Booked reads "Locked in").
    await expect(lena).toContainText('Locked in');
    await expect(kit.locator('[data-part-rows="helping"] [data-row="vendor-c"]')).toContainText('Uncle Ray');
    await lena.click();
    await oldSheetThenBack(page, 'vendors', VENDORS, 'Lena Photo');
    // A later step opens the vendor it is about, at its section.
    await kit.locator('[data-step="paid"]').click();
    await oldSheetThenBack(page, 'vendors', VENDORS, 'Lena Photo');
    await kit.locator('[data-part-rows="suggest"] [data-row="suggest"]').click();
    await oldSheetThenBack(page, 'vendors', VENDORS);
    await more(page, kit, 'everyone');
    await oldSheetThenBack(page, 'vendors', VENDORS);
    await kit.getByRole('button', { name: 'More' }).click();
    for (const k of ['market', 'suggest', 'csv']) await expect(page.locator(`[data-more] [data-row="${k}"]`)).toBeVisible();
  });

  test(`${at}: calls to make: one call leads with our pick and its reason, and the button goes with it`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    const kit = await open(page, CALLS, 'calls');
    await expect(kit.locator('[data-step="now"]')).toHaveAttribute('data-state', 'now');
    await expect(kit.locator('[data-step][data-state="now"]')).toHaveCount(1);
    const card = kit.locator('[data-next-call]');
    await expect(card).toHaveCount(1);
    const id = await card.getAttribute('data-next-call');
    // Asked as the hero asks it: a question.
    await expect(card.locator('.gk-q')).toHaveText(/\?$/);
    const pick = card.locator('[data-our-pick]');
    await expect(pick).toHaveCount(1);
    await expect(card.locator('[data-engine-why]')).not.toBeEmpty();
    const label = await pick.getAttribute('data-choice');
    await expect(kit.locator('[data-part-action]')).toHaveText(goWith(label));
    // The lead call is said once: not again under "Also open".
    await expect(kit.locator(`[data-part-rows="open"] [data-row="call-${id}"]`)).toHaveCount(0);
    const before = Number((await kit.locator('[data-step="now"] .val').innerText()).match(/\d+/)[0]);
    await kit.locator('[data-part-action]').click();
    await expect(kit.locator('[data-step="now"] .val')).toHaveText(before - 1 ? (before - 1) + ' to settle' : 'None');
    await expect(kit.locator(`[data-next-call="${id}"]`)).toHaveCount(0);
  });

  test(`${at}: calls to make: every other call, the shelf and the settled fold are one tap down`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    const kit = await open(page, CALLS, 'calls');
    const first = kit.locator('[data-part-rows="open"] [data-row]').first();
    const label = await first.locator('.nm').evaluate((n) => (n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild.textContent : '').trim() || null);
    await first.click();
    await oldSheetThenBack(page, 'calls', CALLS, label);
    for (const k of ['everything', 'pin', 'why']) {
      await more(page, kit, k);
      await oldSheetThenBack(page, 'calls', CALLS);
    }
    const settled = kit.locator('[data-part-rows="later"] [data-row="settled"]');
    if (await settled.count()) { await settled.click(); await oldSheetThenBack(page, 'calls', CALLS); }
  });

  // THREE COLUMNS FROM 1024 (owner, 11/30/2026: sidebar · list · open card).
  // A row opens its card beside the list; another row swaps the card in place;
  // Back closes the card and leaves the list as it was.
  test(`${at}: a row opens its card beside the list from 1024, over it below`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    for (const [door, part, rows] of [[VENDORS, 'vendors', '[data-part-rows="vendors"] [data-row]'], [CALLS, 'calls', '[data-part-rows="open"] [data-row]']]) {
      const kit = await open(page, door, part);
      const name = (i) => kit.locator(rows).nth(i).locator('.nm').evaluate((n) => (n.firstChild && n.firstChild.nodeType === 3 ? n.firstChild.textContent : '').trim());
      // THE LEAD ITEM (owner, 11/30/2026: "Open the lead item"): beside the
      // sidebar the third column is never empty. Before any tap it shows the
      // vendor the lit button is about, or the first call still open after the
      // one the page asks; below 1024 nothing opens by itself.
      if (split(page)) {
        await besideThePage(page, part);
        await expect(page.locator('#sheet-title')).toHaveText(part === 'vendors' ? 'Sam’s Sound' : await name(0));
      } else await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
      let shown = await name(0);
      await kit.locator(rows).first().click();
      if (!split(page)) { await oldSheetThenBack(page, part, door); }
      else {
        await besideThePage(page, part);
        // The card is that one item, not the sheet again: its name is the
        // title, and the page's own headline is not repeated beside it.
        await expect(page.locator('#sheet-title')).toHaveText(shown);
        await expect(page.locator('.sheet[role="dialog"]')).not.toContainText(part === 'vendors' ? 'Booked so far' : /\d+ to settle/);
        const n = await kit.locator(rows).count();
        if (n > 1) {
          shown = await name(1);
          await kit.locator(rows).nth(1).click();
          await besideThePage(page, part);
          await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(1);
          await expect(page.locator('#sheet-title')).toHaveText(shown);
        }
        await oldSheetThenBack(page, part, door, shown);
        // Closing a tapped card returns to the lead; closing the lead returns
        // to the page alone (Escape goes inward, live check of #393, 12/1/2026),
        // and the next Escape closes the page.
        await besideThePage(page, part);
        await expect(page.locator('#sheet-title')).toHaveText(part === 'vendors' ? 'Sam’s Sound' : await name(0));
        await page.keyboard.press('Escape');
        await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
        await expect(kit).toBeVisible();
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
    }
  });

  // THE STRONG HERO HEADLINE (owner, 11/29/2026; UX_12 §4): each page opens
  // with one large headline at the big-figure size (44, 52 from 1024) · 800,
  // above the path, and nothing else on the screen is that large.
  test(`${at}: each page opens with one display-size headline at the top`, async ({ context }) => {
    for (const [door, part, figure] of [[VENDORS, 'vendors', /^1 of 2$/], [CALLS, 'calls', /^\d+ to settle$/]]) {
      const page = await context.newPage();
      await boot(page, vp, PLANS.some);
      const kit = await open(page, door, part);
      const fig = kit.locator('[data-part-hero] .fig');
      await expect(fig).toHaveText(figure);
      const m = await kit.evaluate((root) => {
        const f = root.querySelector('[data-part-hero] .fig');
        const cs = getComputedStyle(f);
        const big = [...root.querySelectorAll('*')].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
          && el.getBoundingClientRect().height && parseFloat(getComputedStyle(el).fontSize) >= 36);
        return { size: parseFloat(cs.fontSize), weight: cs.fontWeight, big: big.length, above: f.getBoundingClientRect().bottom <= root.querySelector('[data-path]').getBoundingClientRect().top };
      });
      expect(m, part).toEqual({ size: vp[0] >= 1024 ? 52 : 44, weight: '800', big: 1, above: true });
      await page.close();
    }
  });

  // THE HYBRID PAGE (owner, 11/30/2026: "go with the hybrid for all five pages").
  // Headline and one sentence, the content, then the path folded to one row;
  // folded, the lit button is still the lit step, and the list stays open after
  // a card is opened and closed.
  test(`${at}: the hybrid page folds its path to one row that opens in place`, async ({ page }) => {
    await boot(page, vp, PLANS.some);
    await openSectionByName(page, VENDORS, { settle: 700 });
    const kit = page.locator('[data-parts-kit="vendors"]');
    await expect(kit).toBeVisible();
    const fold = kit.locator('[data-path-fold] button');
    await expect(fold).toHaveText(/Start to finish\s*1 of 5 done/);
    await expect(fold).toHaveAttribute('aria-expanded', 'false');
    await expect(kit.locator('[data-path]')).toHaveCount(0);
    await expect(kit.locator('[data-part-action]')).toHaveText('Book Sam’s Sound');
    // The content comes before the folded path.
    const order = await kit.evaluate((r) => r.querySelector('[data-part-rows="vendors"]').compareDocumentPosition(r.querySelector('[data-path-fold]')) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(order).toBeTruthy();
    // The chevron says which way the row goes: across while folded, down once
    // open (live check of #379, 11/30/2026).
    const turn = () => fold.locator('.gk-chev').evaluate((c) => Math.round(Math.atan2(...(() => { const m = new DOMMatrix(getComputedStyle(c).transform); return [m.b, m.a]; })()) * 180 / Math.PI));
    expect(await turn()).toBe(0);
    await fold.click();
    await expect.poll(turn).toBe(90);
    await litIsTheButton(kit, 'booked', 'Book Sam’s Sound');
    await kit.locator('[data-step="booked"]').click();
    await oldSheetThenBack(page, 'vendors', VENDORS, 'Sam’s Sound');
    await expect(kit.locator('[data-path]')).toBeVisible();
  });

  test(`${at}: both pages keep the floors: 44px targets, 11px text, no sideways scroll`, async ({ context }) => {
    for (const [door, part] of [[VENDORS, 'vendors'], [CALLS, 'calls']]) {
      const page = await context.newPage();
      await boot(page, vp, PLANS.some);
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
}
