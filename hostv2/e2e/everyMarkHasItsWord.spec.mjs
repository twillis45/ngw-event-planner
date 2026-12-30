// ─── A WORD BESIDE EVERY MARK, AND THE MARK INSIDE ITS PLATE (?neu=1; owner 12/29/2026, "Build B, with a word beside every mark") ──────────
// A mark alone is color and shape; the word says which state. Checked where a mark names a part or a moment: the Your plan tiles, the sidebar's
// tiles, The Day's whole list, and Next step's late rows (which also wear the "!", not plain amber). Over budget's mark stays inside its plate (phone).
// Without a word by the owner's ruling (12/30/2026, step trackers and tick rows): test/wordlessMarkExceptions.json.
// NOT checked here and still without a state word: open checklist steps, More for today's not-started rows, thank-you faces, the small counted lights (guests, seats, sent).
import { test, expect, settled, goToStage, quietDateIn } from './fixtures.mjs';
import { VPS, open, toPlan, collect } from './dotDomeFixture.mjs';
import { bootDay, ROS, DONE_UP_TO } from './theDayParityFixture.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const WORDS = ['Done', 'Needs you', 'Open'];
const [DESK, PHONE] = VPS;
const NARROW = { name: 'P360', width: 360, height: 780 };

// shown whole: it takes room, nothing of it is clipped away, and it sits inside its host
const shown = (el, hostSel) => {
  if (!el) return 'no word';
  const r = el.getBoundingClientRect(), h = el.closest(hostSel).getBoundingClientRect(), cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || r.width < 8 || r.height < 8) return 'hidden';
  if (el.scrollWidth > el.clientWidth + 1) return 'cut off';
  if (r.left < h.left - 1 || r.right > h.right + 1 || r.top < h.top - 1 || r.bottom > h.bottom + 1) return 'outside its tile';
  return null;
};

for (const vp of [DESK, PHONE, NARROW]) {
  test(`every Your plan tile with a mark says its state or why, whole: ${vp.width}`, async ({ page }) => {
    await open(page, vp, 'dark'); await toPlan(page, vp);
    const got = await page.evaluate((src) => {
      const shown = new Function('return ' + src)();
      return [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].filter((r) => r.getClientRects().length && (r.querySelector('.yp-st') || r.hasAttribute('data-before-day')))
        .map((r) => ({ k: r.getAttribute('data-yp-section') || r.getAttribute('data-yp-part'), bad: shown(r.querySelector('.neu-yp-why') || r.querySelector('.neu-yp-word'), '.yp-row') }));
    }, shown.toString());
    expect(got.length, 'tiles with a mark').toBeGreaterThan(5);
    expect(got.filter((x) => x.bad), 'tiles whose word is missing or cut').toEqual([]);
  });
}

for (const vp of [DESK, { name: 'IL', width: 1180, height: 820 }, { name: 'W', width: 1920, height: 1080 }]) {
  test(`every sidebar tile with a mark says its state, whole: ${vp.width}`, async ({ page }) => {
    await open(page, vp, 'dark'); await settled(page);
    const got = await page.evaluate(([src, words]) => {
      const shown = new Function('return ' + src)();
      return [...document.querySelectorAll('.srail .srail-g:has(.srail-prog) > .srail-row')].filter((r) => r.getClientRects().length && r.querySelector('.yp-st'))
        // the word is the mark's: amber (something left before the day, or needs you) says Needs you, the check says Done, the empty well Open
        .map((r) => { const w = r.querySelector('.yp-st'); const want = r.hasAttribute('data-before-day') || w.classList.contains('is-now') ? words[1] : w.classList.contains('is-done') ? words[0] : words[2];
          return { k: r.textContent, bad: shown(w, '.srail-row') || (w.textContent === want ? null : 'says ' + w.textContent + ', the mark is ' + want) }; });
    }, [shown.toString(), WORDS]);
    expect(got.length, 'sidebar tiles with a mark').toBeGreaterThan(5);
    expect(got.filter((x) => x.bad), 'sidebar tiles whose word is missing or cut').toEqual([]);
  });
}

// The whole day is a list beside the dial from 768px up; under that the phone draws no list. Upright (under 1024) the finished rows fold into one
// row that says how many are done; wider, each stands with its check.
for (const vp of [{ width: 820, height: 1180 }, { width: 1194, height: 834 }, { width: 1440, height: 900 }]) {
  test(`The Day's whole list says done, late, on now or open beside every mark: ${vp.width}`, async ({ page }) => {
    await bootDay(page, vp);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day'); await settled(page);
    const rows = await page.locator('[data-neu-vp-day] .neu-vpd-row').evaluateAll((els) => els.filter((b) => b.getClientRects().length).map((b) => {
      const l = b.querySelector('.neu-light'), w = b.querySelector('.neu-vpd-now'), sum = b.hasAttribute('data-neu-vp-sum');
      const mark = l ? ['is-late', 'is-now', 'is-open'].find((c) => l.classList.contains(c)) : b.querySelector('svg[data-glyph="tick"]') ? (sum ? 'sum' : 'is-done') : null;
      const word = w && w.getClientRects().length && w.scrollWidth <= w.clientWidth + 1 ? w.textContent : sum && / done/.test(b.textContent) ? 'done' : null;
      // the time stays on one line: the column is as wide as its longest time
      const at = b.querySelector('.neu-vpd-row-at'); let lines = 1;
      if (at && at.firstChild && at.firstChild.nodeType === 3) { const range = document.createRange(); range.selectNodeContents(at.firstChild); lines = range.getClientRects().length; if (at.scrollWidth > at.clientWidth + 1) lines = 2; }
      return { mark, word, lines };
    }));
    expect(rows.filter((r) => r.lines > 1), 'times that wrap').toEqual([]);
    const WORD = { sum: 'done', 'is-done': 'Done', 'is-late': 'Late', 'is-now': 'On now', 'is-open': 'Open' };
    expect(rows.filter((r) => r.word !== WORD[r.mark]), 'rows whose word is not their mark\'s').toEqual([]);
    if (vp.width >= 1024) {
      expect(rows).toHaveLength(ROS.length);
      expect(rows.filter((r) => r.mark === 'is-done').length, 'done rows are on the list').toBeGreaterThanOrEqual(DONE_UP_TO);
    } else expect(rows.filter((r) => r.mark === 'sum'), 'the finished rows are one row that says done').toHaveLength(1);
  });
}

// the "Then, in order" list is beside the sidebar; a phone's Next step draws no late row
for (const vp of [DESK, { name: 'IL', width: 1180, height: 820 }]) {
  test(`a late row on Next step wears the "!", beside the word late: ${vp.width}`, async ({ page }) => {
    await open(page, vp, 'dark'); await settled(page);
    const got = await page.evaluate(() => {
      const p = document.createElement('i'); p.style.backgroundImage = 'var(--neu-dot-late-face)'; document.body.appendChild(p); const face = getComputedStyle(p).backgroundImage; p.remove();
      return [...document.querySelectorAll('.ef-row .ef-why, .watch-row .ef-why')].filter((w) => /days? late\b/.test(w.textContent) && w.closest('.ef-row, .watch-row').getClientRects().length).map((w) => {
        // the row's one mark: its own beside the sidebar, else the one before the words
        const marks = [[w.closest('.ef-row, .watch-row'), '::before'], [w, '::before']].map(([e, ps]) => getComputedStyle(e, ps)).filter((cs) => cs.content !== 'none' && cs.content !== 'normal' && parseFloat(cs.width) >= 12);
        return { text: w.textContent, faces: marks.map((cs) => (cs.backgroundImage === face ? 'late' : 'other')) };
      });
    });
    expect(got.length, 'late rows on Next step').toBeGreaterThan(0);
    expect(got.filter((r) => r.faces.join() !== 'late'), 'late rows without exactly one "!"').toEqual([]);
  });
}

const OVER = { id: 'e2e-mark-over', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], totalBudget: 600,
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' }, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 100 }] };
// phone widths: the desk's money page says "over" in a pill and draws no mark on the figure
for (const w of [360, 390, 412, 430]) for (const theme of ['dark', 'light']) {
  test(`over budget's mark trails its figure inside the plate: ${w} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 844 });
    await bootNeu(page, OVER, { section: 'Your money', query: '&neu=1&theme=' + theme }); await settled(page);
    const { dots } = await page.evaluate(collect, [{ kind: 'over', state: 'needs', sel: '[data-part="money"] .parthero .fig.warn', pseudo: '::before' }]);
    const d = dots.find((x) => x.kind === 'over');
    expect(d && d.box, 'the over-budget mark is drawn and nothing covers it').toBeTruthy();
    const at = await page.locator('[data-part="money"] .parthero .fig.warn').first().evaluate((fig) => {
      let plate = fig.parentElement; while (plate && getComputedStyle(plate).boxShadow === 'none') plate = plate.parentElement;
      const r = (e) => e.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(fig); const t = range.getBoundingClientRect();
      return { plate: plate && { l: r(plate).left, r: r(plate).right }, textRight: t.right, textLeft: t.left };
    });
    expect(at.plate, 'the figure stands on a plate').toBeTruthy();
    expect(d.box.x, 'the mark trails the figure').toBeGreaterThanOrEqual(at.textRight - 1);
    expect(d.box.x + d.box.w, 'inside the plate').toBeLessThanOrEqual(at.plate.r - 1);
    expect(d.box.x + d.box.w, 'inside the screen').toBeLessThanOrEqual(w);
  });
}
