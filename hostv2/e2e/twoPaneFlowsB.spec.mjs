// ─── TWO-PANE FLOWS B IN THE DEPTH LOOK (?neu=1; canvas BX-hiring, BX-risks, BX-seats, BX-space, BX-venue; owner 12/12/2026) ──────────
// "Parity is not name only, the new screens are not copies of the current layout." On a wide screen each flow is two raised plates:
// a list or master pane and its detail. The first is the smaller of size.colMain and half the row less the gutter, the second takes the
// rest (one content column, owner 12/18 and 12/25/2026). Checked in a real browser at desktop 1440x900 and iPad landscape 1180x820: the geometry against
// neuTokens.json (the column widths, the pane radius, padding and gap), the neumorphism audit per pane (gaps, rhythm, inside, one light, contrast,
// one lit key, nothing covered), that every control is 44px, and that a tap in one pane answers in the other and writes the plan.
// Every screen is saved to review-shots/desk-bxb/ to be read. Made-up plan only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn, openPartMore, railColumns } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/desk-bxb/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ name: '1440x900', width: 1440, height: 900 }, { name: '1180x820', width: 1180, height: 820 }];
const NAMES = ['Todd', 'Jordan Ellis', 'Rae Whitfield', 'Kim Park', 'Marcus Lee', 'Tasha Reed', 'Lena Cho', 'Sam Ortiz', 'Dee Nash', 'Ana Ruiz', 'Pat Hale', 'Lee Moss'];
const guests = NAMES.map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes', email: 'g' + i + '@example.com', ...(i < 4 ? { table: 1 } : i < 7 ? { table: 2 } : {}) }));
const EV = {
  id: 'e2e-bxb', name: 'Todd’s Winter Cookout', type: 'Cookout', honoree: 'Todd', createdAt: '2026-10-01', date: dateIn(10), startTime: '14:00', startTimeSource: 'host',
  venue: 'Our place', venueKind: 'home', venueConfirmed: true, venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', guests,
  vendors: [
    { id: 'v1', name: 'Party Rentals', category: 'Party Rentals', status: 'Deposit Paid', cost: 440, depositAmt: 220, depositPaid: true, phone: '555-0101', email: 'rent@example.com' },
    { id: 'v2', name: 'Fired Up BBQ', category: 'Catering', status: 'Contracted', cost: 600, depositAmt: 150, phone: '555-0102' },
  ],
  timeline: [{ id: 't1', task: 'Run the grill', owner: 'Jordan Ellis' }, { id: 't2', task: 'Drinks and ice', owner: 'Rae Whitfield' }],
  helperConfirmed: { t1: true },
  borrowed: [{ id: 'b1', what: '2 pop-up canopies', from: 'Aunt Dee' }, { id: 'b2', what: 'Folding chairs', from: 'Marcus' }],
  budget: [],
};

const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();   // an upcoming plan opens on the calm entry
  await page.waitForTimeout(600);
};
// The merged shell's sidebar keys carry only the plan's sections; "What could go wrong" is in the Your plan page's "Keep it on track" group,
// so a flow that is not a sidebar key is opened from there ({ fromPlan }), as a person would.
const open = async (page, name, { fromPlan = false } = {}) => {
  if (fromPlan) { await page.getByRole('button', { name: /^Your plan/ }).first().click(); await expect(page.locator('[data-your-plan]')).toBeVisible(); }
  await page.getByRole('button', { name }).first().click();
  // Your plan is master and detail at wide widths: a first tap opens the section's plate, its lit Open key (or a second tap) opens the page
  const dp = page.locator('[data-dp-key]'); if (fromPlan && await dp.count()) await dp.first().click();
  await page.waitForTimeout(1200);                                  // the page rises from its row; shoot it at rest
};
const event = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; });
const px = (n) => n + 'px';
const shot = (page, vp, name) => page.screenshot({ path: SHOTS + name + '-' + vp.name + '.png' });
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

/** Two raised plates side by side on the column frame, to the tokens; every control 44px; the audit per pane. */
const twoPanes = async (page, frame, vp, { allow = [] } = {}) => {
  const panes = page.locator(frame + ' > section');
  expect(await panes.count()).toBe(2);
  const [a, b] = [await rect(panes.nth(0)), await rect(panes.nth(1))];
  const col = await railColumns(page, vp.width);
  expect(Math.abs(a.width - col.first), 'the first plate is at most colMain (' + a.width + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
  expect(Math.abs(b.width - col.second), 'the second plate takes the rest of the row (' + b.width + ' vs ' + col.second + ')').toBeLessThanOrEqual(0.5);
  expect(Math.abs(a.left - col.left) + Math.abs(b.right - col.right), 'the two plates fill the frame').toBeLessThanOrEqual(0.5);
  expect(Math.abs(a.top - b.top), 'the panes start together').toBeLessThanOrEqual(1);
  expect(Math.abs(a.bottom - b.bottom), 'the panes end together').toBeLessThanOrEqual(1);
  expect(Math.round(b.left - a.right), 'the gap between the panes').toBe(TOK.space.gapWide);
  expect(a.bottom, 'the panes fit the screen').toBeLessThanOrEqual(vp.height);
  const css = await panes.nth(0).evaluate((el) => { const c = getComputedStyle(el); return { r: c.borderTopLeftRadius, p: c.paddingTop, bg: c.backgroundColor, sh: c.boxShadow }; });
  expect(css.r).toBe(px(TOK.radius.hero));
  // UPDATED 12/30/2026: the pane that carries the screen's name (owner 12/18/2026, option B; neu-panel-top.css) starts one name line lower.
  for (const i of [0, 1]) {
    const s = await panes.nth(i).evaluate((el) => {
      const c = getComputedStyle(el); const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;height:var(--neu-sn-h)';
      el.appendChild(probe); const snH = probe.getBoundingClientRect().height; probe.remove();
      return { pt: parseFloat(c.paddingTop), sides: [c.paddingRight, c.paddingBottom, c.paddingLeft], host: el.hasAttribute('data-sn-host'), snPt: parseFloat(c.getPropertyValue('--sn-pt')), snH };
    });
    expect(s.sides, 'side and bottom padding, pane ' + (i + 1)).toEqual(Array(3).fill(px(TOK.space.pad)));
    if (s.host) expect(s.snPt, 'the pane\u2019s own padding under the name').toBe(TOK.space.pad);
    expect(s.pt, 'top padding, pane ' + (i + 1)).toBe(TOK.space.pad + (s.host ? s.snH : 0));
  }
  expect(css.sh, 'raised, not flat').not.toBe('none');
  await noSideScroll(page);
  const small = await page.locator(frame).evaluate((root) => [...root.querySelectorAll('button, a[href], input, textarea, select')]
    // a seat token at a table is 34px with a 44px hit area drawn by its ::before (neu-seats.css), the same token as on the phone
    .filter((el) => !el.closest('.neu-s-slot'))
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44 || x.w < 44));
  expect(small, 'controls under 44px').toEqual([]);
  expect((await page.locator(frame + ' .neu-af-cta').count()), 'at most one lit key on the screen').toBeLessThanOrEqual(1);
  for (const i of [0, 1]) {
    const found = (await neuAudit(page, frame + ' > section:nth-child(' + (i + 1) + ')', { rhythm: TOK.space.gap })).filter((v) => !allow.some((re) => re.test(v)));
    expect.soft(found, 'neumorphism standards, pane ' + (i + 1) + ' of ' + frame).toEqual([]);
  }
};

for (const vp of VIEWPORTS) {
  test.describe('two panes at ' + vp.name, () => {
    test('What could go wrong: the lead risk and the rest beside the tiers; a tier opens its first risk; covering one clears it', async ({ page }) => {
      await boot(page, vp);
      await open(page, /What could go wrong/, { fromPlan: true });
      const f = '[data-neu-bx="risks"]';
      await expect(page.locator(f)).toBeVisible();
      await expect(page.locator('.gk-part[data-beside]'), 'no card docks beside a screen that draws its own detail').toHaveCount(0);
      await twoPanes(page, f, vp);
      await expect(page.locator(f + ' [data-bx-risk]')).toHaveCount(1);
      await expect(page.locator(f + ' [data-bx-tier]')).toHaveCount(3);
      expect(await page.locator(f + ' .neu-bx-risk-t').evaluate((el) => getComputedStyle(el).fontSize)).toBe(px(TOK.type.readout));
      expect(await page.locator(f + ' .neu-bx-fig').first().evaluate((el) => getComputedStyle(el).fontSize)).toBe(px(TOK.type.heroPhone));
      await shot(page, vp, 'risks');
      const lead = await page.locator(f + ' [data-bx-risk]').getAttribute('data-bx-risk');
      await page.locator(f + ' [data-bx-tier="1"]').click();                            // one tap: the tier's first risk is the card
      await expect(page.locator(f + ' [data-bx-risk]')).not.toHaveAttribute('data-bx-risk', lead);
      await expect(page.locator(f + ' [data-bx-tier="1"]')).toHaveAttribute('aria-pressed', 'true');
      const was = await page.locator(f + ' .neu-bx-fig').first().textContent();
      const id = await page.locator(f + ' [data-bx-risk]').getAttribute('data-bx-risk');
      await page.locator(f + ' [data-bx-covered]').click();                              // I've covered this
      await expect.poll(async () => ((await event(page)).riskStatus || {})[id]).toBe('dismissed');
      await expect(page.locator(f + ' .neu-bx-fig').first()).not.toHaveText(was);
      await shot(page, vp, 'risks-covered');
    });

    test('Who sits where: the list beside the floor; a picked name is seated by a tap on a table; a table drags and is kept', async ({ page }) => {
      await boot(page, vp);
      await open(page, /Who sits where/);
      const f = '[data-neu-bx="seating"]';
      await expect(page.locator(f)).toBeVisible();
      await twoPanes(page, f, vp);
      await expect(page.locator(f + ' .neu-bx-fig').first()).toHaveText('7 of 12');
      await expect(page.locator(f + ' [data-bx-puck]')).toHaveCount(2);
      await expect(page.locator(f + ' [data-bx-puck="1"] .neu-bx-star')).toHaveCount(1);   // the honoree sits at table 1
      await expect(page.locator(f + ' .neu-af-cta')).toHaveCount(0);                      // someone is seated, so the spread is not offered
      const floor = await rect(page.locator(f + ' [data-bx-floor]'));
      expect(Math.round(floor.height)).toBe(TOK.size.floor);
      const puck = await rect(page.locator(f + ' [data-bx-puck="1"]'));
      expect(Math.round(puck.width)).toBe(TOK.size.puck);
      await shot(page, vp, 'seats');
      // tap a name in the tray, then a table on the floor: seated in two taps, with no sheet opened
      const tray = page.locator(f + ' [data-seat-tray] .neu-g-tok').first();
      await tray.click();
      await page.locator(f + ' [data-bx-puck="2"]').click();
      await expect.poll(async () => (await event(page)).guests.filter((g) => g.table === 2).length).toBe(4);
      await expect(page.locator(f + ' .neu-bx-fig').first()).toHaveText('8 of 12');
      await expect(page.locator(f + ' [data-seat-hint]'), 'the chosen name is let go once seated').toHaveText('Drag a name onto a table, or tap a name, then a table.');
      // drag table 2 across the floor: its place is kept as fractions
      const p2 = await rect(page.locator(f + ' [data-bx-puck="2"]'));
      await page.mouse.move(p2.left + p2.width / 2, p2.top + p2.height / 2);
      await page.mouse.down();
      await page.mouse.move(p2.left + p2.width / 2 - 120, p2.top + p2.height / 2 + 60, { steps: 6 });
      await page.mouse.up();
      await expect.poll(async () => { const t = ((await event(page)).tablePos || {})[2]; return t ? 'x' + Math.round(t.x * 100) : null; }).not.toBeNull();
      const moved = await rect(page.locator(f + ' [data-bx-puck="2"]'));
      expect(moved.left, 'the table moved left').toBeLessThan(p2.left - 60);
      // the list view
      await page.locator(f + ' [data-bx-view="list"]').click();
      await expect(page.locator(f + ' [data-bx-tablelist] .neu-bx-row')).toHaveCount(2);
      await shot(page, vp, 'seats-list');
    });

    // UPDATED 12/28/2026 (owner approved, HELPERS.md): Space & seats is two screens, Helpers and Gear, each with its list beside the one picked.
    // Confirming is one tap on the picked person and "It's back" one tap on the picked thing.
    // Removed: doing either from the list without picking first; HELPERS.md puts both on the person or the thing (owner approved 12/29 EST).
    test('Helpers: the list beside the person; confirming is one tap on the person', async ({ page }) => {
      await boot(page, vp);
      await open(page, /^Helpers/);
      const f = '[data-neu-helpers-pair] > .neu-bx';
      await expect(page.locator(f)).toBeVisible();
      await twoPanes(page, f, vp);
      await expect(page.locator(f + ' button[data-hp-person]')).toHaveCount(2);                     // two helpers
      await expect(page.locator('[data-view="helpers"] [data-hp-add]')).toBeVisible();              // and Add
      await shot(page, vp, 'helpers');
      await page.locator(f + ' button[data-hp-person]', { hasText: 'Rae' }).click();
      await page.locator(f + ' [data-hp-set="yes"]').click();
      await expect.poll(async () => ((await event(page)).helperConfirmed || {}).t2).toBe(true);
      await expect(page.locator(f + ' [data-hp-list="waiting"]')).toHaveCount(0);                   // nobody left to confirm
      await shot(page, vp, 'helpers-done');
    });

    test('Gear: the list beside the thing; marking a loan returned is one tap on it', async ({ page }) => {
      await boot(page, vp);
      await open(page, /^Gear/);
      const f = '[data-neu-gear-pair] > .neu-bx';
      await expect(page.locator(f)).toBeVisible();
      await twoPanes(page, f, vp);
      await expect(page.locator(f + ' [data-gear-list="borrowed"] button.hp-row')).toHaveCount(2);
      await shot(page, vp, 'gear');
      await page.locator(f + ' [data-gear-list="borrowed"] button.hp-row').first().click();
      await page.locator(f + ' [data-gear-key="back"]').click();
      await expect.poll(async () => ((await event(page)).borrowed || []).filter((b) => b.returned).length).toBe(1);
      await shot(page, vp, 'gear-done');
    });

    test('Venue: the venue page beside the risks about the place', async ({ page }) => {
      await boot(page, vp);
      await open(page, /^Venue/);
      const f = '[data-neu-bx="venue"]';
      await expect(page.locator(f)).toBeVisible();
      await twoPanes(page, f, vp);
      await expect(page.locator(f + ' [data-bx-pane="venue"] [data-part-hero]')).toBeVisible();      // the page's own headline, in the left plate
      await expect(page.locator(f + ' [data-bx-pane="risk"] [data-bx-risk]')).toBeVisible();          // the risk about the place, in the right
      await expect(page.locator(f + ' [data-bx-pane="venue"] .navbar')).toBeHidden();                 // no second Back and title inside a plate
      await shot(page, vp, 'venue');
    });

    test('People you’re hiring: the page on the left, the vendor card with its status ladder on the right, two equal raised plates (HR5 beside HR4)', async ({ page }) => {
      await boot(page, vp);
      await open(page, /People you’re hiring/);
      const list = page.locator('.gk-part[data-beside] > .tablet');
      const card = page.locator('.sheet > .sheet-body').first();
      await expect(card).toBeVisible({ timeout: 10_000 });
      const [c, l] = [await rect(card), await rect(list)];                                            // owner 12/12: the page, then the card
      const col = await railColumns(page, vp.width);   // owner 12/26/2026, "Keep new, update tests": the column rule's widths (fixtures.mjs)
      expect(Math.abs(l.width - col.first), 'the list plate width (' + l.width + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(c.width - col.second), 'the card width (' + c.width + ' vs ' + col.second + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(l.left - col.left) + Math.abs(c.right - col.right), 'the two plates fill the frame').toBeLessThanOrEqual(0.5);
      expect(Math.round(c.left - l.right), 'the gap').toBe(TOK.space.gapWide);
      // the plates keep the stage's padding, as the sidebar does (neuTokens space.stageX / stageY; stageXIL on every side of a landscape iPad)
      // the right margin is stageY under the column rule (owner 12/26/2026); top and bottom are unchanged
      const padX = TOK.space.stageY, padY = vp.width === 1440 ? TOK.space.stageY : TOK.space.stageXIL;
      expect(Math.round(vp.width - c.right), 'the right margin is the stage’s right padding').toBe(padX);
      expect([Math.round(c.top), Math.round(vp.height - c.bottom)], 'the plates keep the stage’s top and bottom padding').toEqual([padY, padY]);
      expect(Math.abs(c.top - l.top) + Math.abs(c.bottom - l.bottom), 'the plates start and end together').toBeLessThanOrEqual(2);
      for (const loc of [list, card]) {
        expect(await loc.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe(px(TOK.radius.hero));
        expect(await loc.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none');
      }
      await expect(page.locator('.sheet .sheet-head strong')).toBeHidden();                           // the card's head already names the vendor
      // the page's own Back and its bar band are gone: its first row (the strip) starts under the pad and the one More key, not under a dead band
      await expect(page.locator('.gk-part[data-beside] .navbar')).toBeHidden();
      const strip = await rect(page.locator('.gk-part[data-beside] .neu-hr-strip').first());
      expect(strip.top - l.top, 'no dead band above the page').toBeLessThanOrEqual(TOK.space.pad * 3);
      // the status ladder (the vendor's own, from the plan) is in the right plate: five steps, the vendor's own step stands
      // the card is the vendor the page's step is about: Fired Up BBQ, whose deposit is owed (merely recommended insurance no longer leads; batch 2 item 21, owner 12/29/2026)
      await expect(card.locator('.vcard.open')).toContainText('Fired Up BBQ');
      await card.locator('[data-vtabkey="status"]').click();
      const steps = card.locator('.vc-statuspick .vc-pill');
      await expect(steps).toHaveCount(5);
      await expect(card.locator('.vc-statuspick .vc-pill[aria-pressed="true"]')).toHaveText(['Agreed']);
      expect((await rect(steps.first())).left, 'the ladder is in the card, right of the page').toBeGreaterThan(l.right);
      await noSideScroll(page);
      await shot(page, vp, 'hiring');
    });
  });
}

// ─── HIRING ON A WINDOW WIDER THAN THE STAGE (owner's Mac, window ≈ 2560; 12/21/2026) ──────────────────────────────────────────────────────
// The stage is capped at stageMax and centered; the list pane is fixed to the window, the vendor card is absolute inside the stage. Above stageMax the card
// used window coordinates inside the stage, so it was narrower than the list (250px at 2560), and the Next step board showed through beside it.
// Opened from the sidebar after booting into Next step, as a host does: the list is the column rule's first plate (owner 12/26/2026), the card takes the rest and ends at the stage's right side less the column inset, and nothing
// between the list and the card's right edge is the board.
const WIDE = [{ name: '1728x1000', width: 1728, height: 1000 }, { name: '2000x1125', width: 2000, height: 1125 }, { name: '2560x1440', width: 2560, height: 1440 }];
for (const vp of WIDE) {
  test('People you’re hiring above the stage cap: the card takes the rest after the list, ends at the stage’s side, and nothing shows through, ' + vp.name, async ({ page }) => {
    await boot(page, vp);
    await expect(page.locator('.sheet')).toHaveCount(0);                                             // opened FROM Next step, not booted into Hiring
    await open(page, /People you’re hiring/);
    const card = page.locator('.sheet > .sheet-body').first();
    await expect(card).toBeVisible({ timeout: 10_000 });
    const part = page.locator('.gk-part[data-beside]');
    const [c, l, p, s, stage] = [await rect(card), await rect(part.locator('> .tablet')), await rect(part), await rect(page.locator('.sheet').first()), await rect(page.locator('.stagewrap').first())];
    // the list is the first column and the card takes the rest of the stage (owner 12/26/2026, "Keep new, update tests": the column rule)
    expect(Math.abs(l.width - TOK.size.colMain), 'the list plate is the first column (' + l.width + ' vs ' + TOK.size.colMain + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs(c.left - l.right - TOK.space.gapWide), 'the card starts the column gap after the list (' + (c.left - l.right) + ')').toBeLessThanOrEqual(0.5);
    expect(Math.abs((stage.right - TOK.space.stageY) - c.right), 'the card ends at the stage’s right side less the column inset').toBeLessThanOrEqual(1);
    const hits = await page.evaluate(({ x0, x1, y0, y1 }) => {
      const bad = [];
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
        const x = x0 + (x1 - x0) * i / 8, y = y0 + (y1 - y0) * j / 8;
        const el = document.elementFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1));
        if (!el || !el.closest('.gk-part, .sheet')) bad.push([Math.round(x), Math.round(y), el ? (el.className || el.tagName).toString().slice(0, 40) : 'none']);
      }
      return bad;
    }, { x0: p.right, x1: c.right, y0: c.top, y1: c.bottom });
    expect(hits, 'points between the list and the card’s right edge that land on the board').toEqual([]);
    await noSideScroll(page);
  });
}

// ─── HIRING AFTER A CARD IS CLOSED (owner's Mac, window 1512; 12/21/2026) ───────────────────────────────────────────────────────────────────
// Done used to close the lead vendor's card, so nothing was docked beside the list, the shell stopped marking the page `beside`, and the plate rules (which key
// on that mark) left the list unframed with its header card floating across the whole stage. Wherever the two panes apply in the depth look the list stays the
// framed plate and the lead vendor stays open in the detail plate, as Risks keeps its first risk open: the lead card draws no Done (the sidebar is the way out,
// as on the Calendar), and a card the host opened by hand closes back to the lead.
for (const vp of [{ name: '1512x900', width: 1512, height: 900 }, { name: '1440x900', width: 1440, height: 900 }, { name: '1180x820', width: 1180, height: 820 }, { name: '1024x768', width: 1024, height: 768 }]) {
  test('People you’re hiring after a vendor card is closed: the list stays a framed raised plate and the lead stays open beside it, ' + vp.name, async ({ page }) => {
    await boot(page, vp);
    await open(page, /People you’re hiring/);
    const card = page.locator('.sheet > .sheet-body').first();
    const list = page.locator('.gk-part > .tablet');
    await expect(card).toBeVisible({ timeout: 10_000 });
    const [list0, card0] = [await rect(list), await rect(card)];
    const same = (a, b) => ['left', 'right', 'top', 'bottom'].map((k) => Math.round(a[k]) - Math.round(b[k]));
    // the lead card is the detail plate and has no Done to close it
    await expect(card.getByRole('button', { name: /^Done$/ })).toHaveCount(0);
    // a card opened by hand: its Done closes back to the lead, which is open again at once
    await openPartMore(page, 'vendors', 'Everyone, card by card');
    await page.waitForTimeout(900);
    const done = page.locator('.sheet').getByRole('button', { name: /^Done$/ });
    await expect(done, 'a card opened by hand keeps its Done').toHaveCount(1);
    await done.click();
    await page.waitForTimeout(1200);
    await expect(page.locator('.gk-part[data-beside]'), 'the list is still marked beside a card').toBeVisible();
    await expect(card, 'the detail plate with the vendor’s page is still there').toBeVisible();
    await expect(card.locator('.vcard')).toBeVisible();
    expect(same(await rect(list), list0), 'the list plate is where it was beside the card').toEqual([0, 0, 0, 0]);
    expect(same(await rect(card), card0), 'the detail plate is where it was').toEqual([0, 0, 0, 0]);
    for (const loc of [list, card]) {
      expect(await loc.evaluate((el) => getComputedStyle(el).boxShadow), 'a raised plate').not.toBe('none');
      expect(await loc.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe(px(TOK.radius.hero));
    }
    await noSideScroll(page);
    // Escape goes inward: from the lead card it closes the page (the sidebar is the way on), it does not leave an unframed page
    await page.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
    await expect(page.locator('.gk-part')).toHaveCount(0);
  });
}
