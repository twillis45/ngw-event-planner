// ─── THE MONTH LISTS THE PICKED DAY (owner, 12/6/2026: "Option c is fine") ───
// On the iPad each month day named its first two items, one line each, and a
// 78px cell cut them mid-word. Option C, at every width: a day shows dots only
// (one per item, up to three, then +N; late is an amber ring, glyph audit W1), today is picked when
// the month opens, a tap picks another day, and the picked day's items are
// listed in full, wrapped, under the grid. Every day cell keeps one height
// however busy the day is, and the day numbers line up across a row (the
// render of option C had a dotted day's number ~7px above an empty day's).
// Made-up plan with long step names and busy days; every request that is not
// a GET is aborted.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';

const LONG = {
  today: [
    'Call the rental company about the forty folding chairs and the two long banquet tables for the backyard',
    'Confirm the final headcount with the caterer, the vegetarian plates and when the warming trays arrive',
    'Pick up the linen tablecloths from the dry cleaner on Main Street before they close at six',
    'Send the neighbors a note about parking along the street on the night of the party',
  ],
  later: [
    'Borrow the extra serving platters and the big punch bowl from Aunt Ruth across town',
    'Buy the candles, the matches and the little glass holders for every table outside',
    'Iron the tablecloths and the cloth napkins so they are ready the evening before',
    'Polish the silver serving spoons and the cake knife that came from the wedding',
  ],
  late: 'Decide on the menu with everyone’s allergies and the two dishes Grandma always brings',
};
const ALL = [...LONG.today, ...LONG.later, LONG.late];

// The event is 30 days out: a lead of −30 lands today, −28 two days out, −33 three days ago (late).
const EV = {
  id: 'cust-month-picked', name: 'Backyard supper', type: 'Dinner Party', createdAt: new Date(Date.now() - 40 * 864e5).toISOString(),
  date: dateIn(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [],
  timeline: [
    ...LONG.today.map((task, i) => ({ id: 't' + i, task, leadDays: -30 })),
    ...LONG.later.map((task, i) => ({ id: 'l' + i, task, leadDays: -28 })),
    { id: 'late', task: LONG.late, leadDays: -33 },
  ],
};

const boot = async (page, [w, h], theme) => {
  await page.setViewportSize({ width: w, height: h });
  // Fake data only: nothing leaves the page but reads.
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-calendar-view', 'month');
    localStorage.setItem('ngw-theme', th);
  }, [EV, theme]);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calendar');
  const cal = page.locator('[data-calendar]');
  await expect(cal.locator('[data-cal-month]')).toBeVisible();
  return cal;
};
// A day may sit in the next or last month: step until its cell is in view.
const cellFor = async (cal, iso) => {
  const sel = `.cal-cell[data-date="${iso}"]:not(.is-out)`;
  const way = iso < dateIn(0) ? 'Previous month' : 'Next month';
  for (let i = 0; i < 2 && !(await cal.locator(sel).count()); i += 1) await cal.getByRole('button', { name: way }).click();
  return cal.locator(sel);
};
const longDay = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

// The picked day's list: every one of `labels` is there, in full, and nothing in the list is clipped.
const listedWhole = async (cal, labels) => {
  const list = cal.locator('[data-cal-picked]');
  for (const l of labels) await expect(list).toContainText(l);
  const clipped = await list.evaluate((root) => [...root.querySelectorAll('.cal-item, .cal-item *')].flatMap((el) => {
    const cs = getComputedStyle(el);
    const bad = [];
    if (cs.textOverflow === 'ellipsis') bad.push('text-overflow:ellipsis');
    if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none') bad.push('line-clamp');
    if (el.scrollWidth > el.clientWidth + 1 && cs.display !== 'inline') bad.push(`scrollWidth ${el.scrollWidth} > clientWidth ${el.clientWidth}`);
    return bad.length ? [`${el.className || el.tagName}: ${bad.join(', ')} — “${(el.textContent || '').slice(0, 40)}”`] : [];
  }));
  expect(clipped, 'nothing in the picked day’s list is cut').toEqual([]);
};

for (const vp of [[1194, 834], [834, 1194], [390, 844]]) {
  for (const theme of ['light', 'dark']) {
    const at = `${vp.join('x')} ${theme}`;

    test(`(a b c g) a day shows dots only, every cell one height, numbers in line, no sideways scroll — ${at}`, async ({ page }) => {
      const cal = await boot(page, vp, theme);
      const cells = await cal.locator('.cal-cell').evaluateAll((els) => els.map((c) => {
        const r = c.getBoundingClientRect(); const n = c.querySelector('.cal-num').getBoundingClientRect();
        return { date: c.dataset.date, row: [...c.parentElement.parentElement.children].indexOf(c.parentElement), text: c.textContent, h: r.height, numTop: n.top };
      }));
      expect(cells.length).toBeGreaterThanOrEqual(28);
      // (a) A cell holds its number and, when busy, dots and "+N": no item's words.
      for (const c of cells) {
        expect.soft(c.text.replace(/\s+/g, ''), `${c.date} holds only its number and +N`).toMatch(/^\d{1,2}(\+\d+)?$/);
        for (const l of ALL) expect.soft(c.text).not.toContain(l.slice(0, 12));
      }
      // The busy day is in view on open: today (four of ours).
      const today = cal.locator(`.cal-cell[data-date="${dateIn(0)}"]:not(.is-out)`);
      await expect.soft(today.locator('.cal-mdot')).toHaveCount(3);
      await expect.soft(today.locator('.cal-more')).toBeVisible();
      // (b) One height for every day cell, busy or empty.
      const hs = cells.map((c) => c.h);
      expect.soft(Math.max(...hs) - Math.min(...hs), `cell heights ${[...new Set(hs)].join(', ')}`).toBeLessThanOrEqual(0.5);
      // (c) The numbers line up across each row (±1px).
      const rows = {};
      for (const c of cells) (rows[c.row] = rows[c.row] || []).push(c.numTop);
      for (const [r, tops] of Object.entries(rows)) {
        expect.soft(Math.max(...tops) - Math.min(...tops), `row ${r} number tops ${tops.join(', ')}`).toBeLessThanOrEqual(1);
      }
      // (g) No sideways scroll, on the page or in the calendar.
      const over = await page.evaluate(() => {
        const d = document.scrollingElement; const c = document.querySelector('[data-calendar]');
        return { page: d.scrollWidth - d.clientWidth, cal: c.scrollWidth - c.clientWidth };
      });
      expect.soft(over.page, 'page scrolls sideways').toBeLessThanOrEqual(0);
      expect.soft(over.cal, 'calendar scrolls sideways').toBeLessThanOrEqual(0);
    });

    test(`(d e) today is picked and listed whole; a tap picks another day — ${at}`, async ({ page }) => {
      const cal = await boot(page, vp, theme);
      // (d) Today is picked on open, and its items are listed whole under the grid.
      const today = cal.locator(`.cal-cell[data-date="${dateIn(0)}"]:not(.is-out)`);
      await expect(today).toHaveAttribute('aria-pressed', 'true');
      await expect(cal.locator('.cal-cell[aria-pressed="true"]')).toHaveCount(1);
      await expect(cal.locator('[data-cal-picked] .cal-group-label')).toHaveText(longDay(dateIn(0)));
      // From 1024 the page puts the list beside the month (.cal-monthwrap, owner 12/8/2026); under it below that.
      const placed = await cal.evaluate((root) => {
        const p = root.querySelector('[data-cal-picked]').getBoundingClientRect();
        const m = root.querySelector('[data-cal-month]').getBoundingClientRect();
        return innerWidth >= 1024 ? p.left >= m.right && p.top < m.bottom : p.top >= m.bottom;
      });
      expect(placed, vp[0] >= 1024 ? 'the list sits beside the grid' : 'the list sits under the grid').toBe(true);
      await listedWhole(cal, LONG.today);
      // (e) Tapping another day picks it and lists its items.
      const other = await cellFor(cal, dateIn(2));
      await other.click();
      await expect(other).toHaveAttribute('aria-pressed', 'true');
      await expect(cal.locator('.cal-cell[aria-pressed="true"]')).toHaveCount(1);
      await expect(cal.locator('[data-cal-picked] .cal-group-label')).toHaveText(longDay(dateIn(2)));
      await listedWhole(cal, LONG.later);
      for (const l of LONG.today) await expect(cal.locator('[data-cal-picked]')).not.toContainText(l);
    });

    test(`(f) a late day is marked by a ring, in amber, and its cell says it is late — ${at}`, async ({ page }) => {
      const cal = await boot(page, vp, theme);
      const late = await cellFor(cal, dateIn(-3));
      // Late is a SHAPE: an amber and a muted dot measure 1.39:1 (light) and 1.17:1 (dark), so
      // color alone never told them apart (glyph audit W1). The ring stays visible and amber: --warn-mark, the one token the glyph tone `warn` reads.
      const ring = late.locator('.cal-mlate');
      await expect(ring).toHaveCount(1);
      await expect(ring).toBeVisible();
      await expect(ring).toHaveAttribute('data-glyph', 'ring');
      const [got, warn, plain, round] = await ring.evaluate((el) => {
        const probe = document.createElement('i'); probe.style.color = 'var(--warn-mark)'; el.parentElement.appendChild(probe);
        const w = getComputedStyle(probe).color; probe.remove();
        const other = document.querySelector('.cal-mdot');
        return [getComputedStyle(el).color, w, other ? getComputedStyle(other).backgroundColor : null, el.tagName.toLowerCase()];
      });
      expect(round, 'the late marker is a drawn glyph, the normal one a dot').toBe('svg');
      expect(got).toBe(warn);
      if (plain) expect(plain).not.toBe(warn);
      // The cell says it for a screen reader: the marks are aria-hidden.
      await expect(late).toHaveAttribute('aria-label', /, 1 late$/);
      // Its item is in the list when the day is picked.
      await late.click();
      await listedWhole(cal, [LONG.late]);
    });
  }
}
