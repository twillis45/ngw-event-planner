// ─── A WORD BESIDE EVERY MARK, AND THE MARK INSIDE ITS PLATE (?neu=1; owner 12/29/2026, "Build B, with a word beside every mark") ──────────
// A mark alone is color and shape; the word says which state. Checked where a mark names a part or a moment: the Your plan tiles, the sidebar's
// tiles, The Day's whole list, and Next step's late rows (which also wear the "!", not plain amber). Over budget's mark stays inside its plate (phone).
// Also (owner 12/29, review round 2 of 12/30/2026): open checklist steps, More for today's rows, thank-you faces, helper faces, a "maybe" guest,
// the date and call rows, the hollow well of a step still to do, and the sidebar's "Keep it on track" names at 1440x900.
// EXCEPT THE PLAN TILES' "Open" AND "Done" (owner 12/30/2026, supersedes the above for these tiles only): the hollow ring and the check say
// them, so no word is drawn there; each tile still speaks its state to a screen reader. "Needs you" and a count of what is left are still drawn.
// Which marks stand without a word, and where each other mark's word is written: test/theWordlessMarksAreOwned.test.mjs.
import { test, expect, settled, goToStage, quietDateIn, dateIn, openSectionByName } from './fixtures.mjs';
import { VPS, open, toPlan, collect } from './dotDomeFixture.mjs';
import { bootDay, ROS, DONE_UP_TO } from './theDayParityFixture.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';
import { bootSpace, PLAN, openHelpers } from './spaceSheetFixture.mjs';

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
  test(`every Your plan tile with a mark speaks its state, and draws the word that adds something: ${vp.width}`, async ({ page }) => {
    await open(page, vp, 'dark'); await toPlan(page, vp);
    const got = await page.evaluate(([src, words]) => {
      const shown = new Function('return ' + src)();
      return [...document.querySelectorAll('.board[data-shell-view="plan"] .yp-row')].filter((r) => r.getClientRects().length && (r.querySelector('.yp-st') || r.hasAttribute('data-before-day')))
        .map((r) => { const st = r.querySelector('.yp-st'); const why = r.querySelector('.neu-yp-why'); const word = r.querySelector('.neu-yp-word');
          const needs = r.hasAttribute('data-before-day') || st.classList.contains('is-now');
          const said = needs ? words[1] : st.classList.contains('is-done') ? words[0] : words[2];
          return { k: r.getAttribute('data-yp-section') || r.getAttribute('data-yp-part'), needs,
            bad: st && st.textContent !== said ? 'speaks ' + st.textContent + ', the mark is ' + said
              : needs ? shown(why || word, '.yp-row') : why || word ? 'draws ' + (why || word).textContent : null }; });
    }, [shown.toString(), WORDS]);
    expect(got.length, 'tiles with a mark').toBeGreaterThan(5);
    expect(got.filter((x) => x.needs).length, 'tiles that need you').toBeGreaterThan(0);
    expect(got.filter((x) => !x.needs).length, 'open and done tiles').toBeGreaterThan(0);
    expect(got.filter((x) => x.bad), 'tiles whose word is wrong, missing or cut').toEqual([]);
  });
}

for (const vp of [DESK, { name: 'IL', width: 1180, height: 820 }, { name: 'W', width: 1920, height: 1080 }]) {
  test(`every sidebar tile with a mark speaks its state, and draws only "Needs you": ${vp.width}`, async ({ page }) => {
    await open(page, vp, 'dark'); await settled(page);
    const got = await page.evaluate(([src, words]) => {
      const shown = new Function('return ' + src)();
      return [...document.querySelectorAll('.srail .srail-g:has(.srail-prog) > .srail-row')].filter((r) => r.getClientRects().length && r.querySelector('.yp-st'))
        // the word is the mark's: amber (something left before the day, or needs you) says Needs you, the check says Done, the empty well Open
        .map((r) => { const w = r.querySelector('.yp-st'); const needs = r.hasAttribute('data-before-day') || w.classList.contains('is-now');
          const want = needs ? words[1] : w.classList.contains('is-done') ? words[0] : words[2];
          const b = w.getBoundingClientRect();
          return { k: r.textContent, needs, bad: (w.textContent === want ? null : 'says ' + w.textContent + ', the mark is ' + want)
            || (needs ? shown(w, '.srail-row') : b.width > 1 || b.height > 1 ? 'drawn' : null)
            // still part of the button's spoken name
            || (r.getAttribute('aria-labelledby').split(' ').includes(w.id) ? null : 'not spoken') }; });
    }, [shown.toString(), WORDS]);
    expect(got.length, 'sidebar tiles with a mark').toBeGreaterThan(5);
    expect(got.filter((x) => x.needs).length, 'tiles that need you').toBeGreaterThan(0);
    expect(got.filter((x) => !x.needs).length, 'open and done tiles').toBeGreaterThan(0);
    expect(got.filter((x) => x.bad), 'sidebar tiles whose word is wrong, missing or cut').toEqual([]);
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
      const t = b.querySelector('.neu-vpd-row-t');
      return { mark, word, lines, atX: at ? Math.round(at.getBoundingClientRect().left - b.getBoundingClientRect().left) : null, tX: Math.round(t.getBoundingClientRect().left - b.getBoundingClientRect().left) };
    }));
    expect(rows.filter((r) => r.lines > 1), 'times that wrap').toEqual([]);
    // the mark has one column: the 18px drawn check and the 14px marks leave times and titles where they are (review 12/30/2026).
    // Measured from each row's own left edge: upright the list runs in two columns.
    expect([...new Set(rows.filter((r) => r.atX !== null).map((r) => r.atX))], 'times start in one column').toHaveLength(1);
    expect([...new Set(rows.filter((r) => r.mark !== 'sum').map((r) => r.tX))], 'titles start in one column').toHaveLength(1);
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

// ── REVIEW ROUND 2 (12/30/2026): the marks that still had no word ──
const guest = (n, name, rsvp, more = {}) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com', ...more });
const step = (id, task, leadDays, more = {}) => ({ id, task, leadDays, week: 'Week of', done: false, owner: '', category: 'planning', phase: 'shopping', ...more });
const ROWS = { id: 'e2e-mark-rows', name: 'Test Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: quietDateIn(24), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  guests: [guest(1, 'Jordan Hale', 'Yes'), guest(2, 'Dee Park', 'Maybe'), guest(3, 'Ana Ruiz', 'Pending')],
  timeline: [step('t1', 'Buy the charcoal', -3), step('t2', 'Pick up the ice', -1), step('t3', 'Set out the chairs', 0, { phase: 'setup' }), step('t4', 'Book the date', -90, { done: true, phase: 'planning' })] };
const wide = async (page, plan, section) => { await page.setViewportSize({ width: 1440, height: 900 }); await bootNeu(page, plan, { section }); await settled(page); };

test('every checklist step says done, late, due now, up next or open', async ({ page }) => {
  await wide(page, ROWS, 'Your checklist');
  const phases = page.locator('[data-neu-ck-phase]');
  const rows = [];
  for (let i = 0; i < await phases.count(); i++) {
    if ((await phases.nth(i).getAttribute('aria-expanded')) !== 'true') await phases.nth(i).click();
    rows.push(...await page.locator('[data-neu-ck-steps] .neu-ck-step').evaluateAll((els) => els.map((r) => ({
      mark: ['is-done', 'is-late', 'is-now', 'is-open'].find((c) => r.querySelector('.neu-light').classList.contains(c)), says: (r.querySelector('small') || {}).textContent || '' }))));
  }
  const WANT = { 'is-done': /^Done\b/, 'is-late': /\bLate\b/, 'is-now': /^Up next\b/, 'is-open': /^(Open|Due now)\b/ };
  expect(rows.filter((r) => r.mark === 'is-open').length, 'open steps are on the list').toBeGreaterThan(0);
  expect(rows.filter((r) => !WANT[r.mark].test(r.says)), 'steps whose words are not their mark’s').toEqual([]);
});

test('every row of More for today says on now, behind or open', async ({ page }) => {
  await bootDay(page, { width: 390, height: 844 });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await goToStage(page, 'The Day'); await settled(page);
  await page.locator('[data-neu-live-more]').first().click();
  const rows = await page.locator('[data-neu-more-sheet] [data-neu-more-row]').evaluateAll((els) => els.map((r) => ({
    mark: r.classList.contains('is-now') ? 'now' : r.classList.contains('is-late') ? 'late' : 'open', says: (r.querySelector('.neu-live-sub') || {}).textContent || '' })));
  expect(rows.filter((r) => r.mark === 'open').length, 'rows not started yet').toBeGreaterThan(0);
  const WANT = { now: /^On now$/, late: /^Behind · /, open: /^Open$/ };
  expect(rows.filter((r) => !WANT[r.mark].test(r.says)), 'rows whose words are not their mark’s').toEqual([]);
});

test('every thank-you face says thanked, skipped or open under the name', async ({ page }) => {
  const past = { ...ROWS, id: 'e2e-mark-thanks', date: dateIn(-2), timeline: [], guests: [guest(1, 'Jordan Hale', 'Yes', { thankYouSent: true }), guest(2, 'Dee Park', 'Yes', { thankYouSkipped: true }), guest(3, 'Ana Ruiz', 'Yes')] };
  await page.setViewportSize({ width: 390, height: 844 });
  await bootNeu(page, past); await settled(page);
  const field = page.locator('.neu-af-count');
  await field.fill('3'); await page.locator('[data-turnout-record]').click();
  const tray = page.locator('.neu-af-tray').first();
  await expect(tray.locator('.neu-af-token')).toHaveCount(3);
  expect(await tray.locator('.neu-af-token').evaluateAll((els) => els.map((t) => { const w = t.querySelector('.neu-af-word'); const n = t.querySelector('.neu-af-name');
    return n.textContent + ': ' + (w && w.getClientRects().length && w.scrollWidth <= w.clientWidth + 1 && w.getBoundingClientRect().top >= n.getBoundingClientRect().bottom - 1 ? w.textContent : 'no word under the name'); })))
    .toEqual(['Jordan: Thanked', 'Dee: Skipped', 'Ana: Open']);
});

test('a maybe guest says Maybe under the name', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await bootNeu(page, ROWS, { section: 'Guests' }); await settled(page);
  const maybe = page.locator('.neu-g-tok:has(.neu-g-disc.r-maybe)');
  await expect(maybe.first()).toBeVisible();
  expect(await maybe.evaluateAll((els) => els.map((t) => (t.querySelector('.neu-g-tokw') || {}).textContent || 'no word'))).toEqual(['Maybe']);
  expect(await page.locator('.neu-g-tok:not(:has(.neu-g-disc.r-maybe)) .neu-g-tokw').count(), 'nobody else says it').toBe(0);
});

// UPDATED 1/1/2027 (owner approved 12/28: the faces moved to the Helpers screen, where the word is the heading over each person).
for (const [name, confirmed, n] of [['some confirmed', { a: true }, 1], ['all confirmed', { a: true, b: true }, 2]]) {
  test(`a helper face with a check has its word under the name: ${name}`, async ({ page }) => {
    const tk = (id, owner) => ({ id, task: 'Dish ' + id, owner, week: 'This month' });
    await bootSpace(page, { vp: { width: 1440, height: 900 }, plan: PLAN({ id: 'e2e-mark-faces', type: 'Cookout', date: '2026-12-31', guestMode: 'count', guestEstimate: 12, rainPlan: 'Indoors', timeline: [tk('a', 'Jordan Ellis'), tk('b', 'Rae Whitfield')], helperConfirmed: confirmed }) });
    await openHelpers(page);
    const people = await page.locator('[data-hp-person]').evaluateAll((els) => els.map((b) => { const list = b.closest('[data-hp-list]'); const head = list && list.previousElementSibling;
      return { state: list && list.getAttribute('data-hp-list'), word: head && head.getClientRects().length ? head.textContent.trim() : '' }; }));
    expect(people).toHaveLength(2);
    expect(people.filter((p) => p.word !== { confirmed: 'Confirmed', waiting: 'Not confirmed' }[p.state]), 'heading that does not match the person').toEqual([]);
    expect(people.filter((p) => p.state === 'confirmed'), 'the confirmed say so').toHaveLength(n);
  });
}

for (const section of ['Date & time', 'Calls to make']) {
  test(`every row with a ring on ${section} says its state`, async ({ page }) => {
    await wide(page, { ...ROWS, id: 'e2e-mark-doors' }, section);
    const rows = await page.locator(section === 'Date & time' ? '.neu-dt-row:has(.neu-light)' : '.neu-calls-row').evaluateAll((els) => els.filter((r) => r.getClientRects().length)
      .map((r) => ({ late: !!r.querySelector('.neu-light.is-late'), says: [...r.querySelectorAll('.neu-dt-row-s, [data-call-due]')].map((x) => x.textContent).join(' ') })));
    expect(rows.length, 'rows with a mark').toBeGreaterThan(0);
    expect(rows.filter((r) => !(r.late ? /late/i : /\b(Open|Done|Next)\b/).test(r.says)), 'rows with no state word').toEqual([]);
  });
}

// a hollow well is still a mark: a step to do wears the open light, like the other states (and is carved like them)
test('every Start to finish step draws a mark, the step to do included', async ({ page }) => {
  await wide(page, ROWS, 'Calls to make');
  await expect(page.locator('.neu-vp-mark').first()).toBeVisible();
  expect(await page.locator('.neu-vp-mark').evaluateAll((els) => els.filter((m) => m.getClientRects().length && !m.querySelector('.neu-light, svg')).length), 'bare wells').toBe(0);
});

// the sidebar scrolls; the row under "Keep it on track" is still read at rest at 1440x900 (review round 2, C)
test('the "Keep it on track" keys show their name and any word at rest: 1440x900', async ({ page }) => {
  await open(page, DESK, 'dark'); await settled(page);
  const got = await page.locator('.srail .srail-g:has(.srail-prog)').evaluate((group) => {
    const head = [...group.querySelectorAll('*')].find((e) => !e.children.length && e.textContent.trim() === 'Keep it on track').getBoundingClientRect();
    const below = [...group.querySelectorAll(':scope > .srail-row')].filter((r) => r.getBoundingClientRect().top >= head.bottom - 1);
    const first = below[0].getBoundingClientRect().top;
    return below.filter((r) => Math.abs(r.getBoundingClientRect().top - first) < 2).map((r) => ({ k: r.querySelector('.neu-yp-key').textContent,
      hidden: [r.querySelector('.neu-yp-key'), r.querySelector('.yp-st:not(.sr-only)')].filter((w) => { if (!w) return false; const b = w.getBoundingClientRect(); const at = document.elementFromPoint(b.left + b.width / 2, b.bottom - 2); return !(at && r.contains(at)); }).map((w) => w.textContent) }));
  });
  expect(got.length, 'keys in that row').toBeGreaterThan(1);
  expect(got.filter((x) => x.hidden.length), 'keys whose name or word is out of view').toEqual([]);
});

// owner 12/30/2026 ("Do status dots fit tiles?"): the sidebar's word sits directly under the name, in the taller row too
test('every sidebar word sits directly under the name: 1440', async ({ page }) => {
  await open(page, DESK, 'dark'); await settled(page);
  const gaps = await page.locator('.srail .srail-g:has(.srail-prog) > .srail-row:has(.yp-st:not(.sr-only))').evaluateAll((rows) => rows.map((r) => ({
    k: r.querySelector('.neu-yp-key').textContent, gap: Math.round(r.querySelector('.yp-st').getBoundingClientRect().top - r.querySelector('.neu-yp-key').getBoundingClientRect().bottom) })));
  expect(gaps.length, 'tiles with a drawn word').toBeGreaterThan(0);
  expect(gaps.filter((x) => x.gap > 2), 'words that float below their name').toEqual([]);
});

// ── REVIEW ROUND 3 (12/30/2026) ──
// the mark's circle stays off the letters of the face it sits on
const onInitials = (faces) => faces.map((f) => {
  const mark = f.querySelector('.neu-light, .neu-af-tick, .neu-g-mark'); if (!mark) return null;
  const range = document.createRange(); const text = [...f.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); range.selectNodeContents(text);
  const t = range.getBoundingClientRect(), m = mark.getBoundingClientRect(); const cx = m.left + m.width / 2, cy = m.top + m.height / 2;
  // a line box is taller than its capitals: take the middle 0.72 of it
  const top = t.top + t.height * 0.14, bottom = t.bottom - t.height * 0.14;
  const clear = Math.hypot(Math.max(t.left - cx, 0, cx - t.right), Math.max(top - cy, 0, cy - bottom)) - m.width / 2;
  return { who: text.textContent.trim(), clear: Math.round(clear * 10) / 10 };
}).filter(Boolean);
const thanks = async (page, vp) => {
  const past = { ...ROWS, id: 'e2e-mark-thanks3', date: dateIn(-2), timeline: [], guests: [guest(1, 'Jordan Hale', 'Yes', { thankYouSent: true }), guest(2, 'Dee Park', 'Yes', { thankYouSkipped: true }), guest(3, 'Mo Wu', 'Yes')] };
  await page.setViewportSize(vp); await bootNeu(page, past); await settled(page);
  await page.locator('.neu-af-count').fill('3'); await page.locator('[data-turnout-record]').click();
  const tray = page.locator('.neu-af-tray').first(); await expect(tray.locator('.neu-af-token')).toHaveCount(3); await settled(page);
  return tray;
};
for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`no thank-you mark covers the initials: ${vp.width}`, async ({ page }) => {
    const tray = await thanks(page, vp);
    const got = await tray.locator('.neu-af-disc').evaluateAll(onInitials);
    expect(got).toHaveLength(3);
    expect(got.filter((x) => x.clear < 0), 'marks over the letters').toEqual([]);
  });
}
test('a pressed thank-you face holds its word inside, with room', async ({ page }) => {
  const tray = await thanks(page, { width: 390, height: 844 });
  const room = await tray.locator('.neu-af-token').evaluateAll((els) => els.map((t) => Math.round(t.getBoundingClientRect().bottom - t.querySelector('.neu-af-word').getBoundingClientRect().bottom)));
  expect(room.filter((r) => r < 4), 'faces whose word sits on the edge').toEqual([]);
});
test('no helper check covers the initials', async ({ page }) => {
  const tk = (id, owner) => ({ id, task: 'Dish ' + id, owner, week: 'This month' });
  // both are guests, so both faces carry initials and the helping mark (owner 12/28: the Helpers screen)
  await bootSpace(page, { vp: { width: 1440, height: 900 }, plan: PLAN({ id: 'e2e-mark-faces3', type: 'Cookout', date: '2026-12-31', guestMode: 'list', guests: [guest(1, 'Mo Wu', 'Yes'), guest(2, 'Rae Whitfield', 'Yes')], rainPlan: 'Indoors', timeline: [tk('a', 'Mo Wu'), tk('b', 'Rae Whitfield')], helperConfirmed: { a: true } }) });
  await openHelpers(page);
  const got = await page.locator('[data-hp-person] .hp-av').evaluateAll(onInitials);
  expect(got).toHaveLength(2);
  expect(got.filter((x) => x.clear < 0), 'marks over the letters').toEqual([]);
});

// a door can never be done, so it carries no ring and no "Open"
test('the date page’s doors have no ring and no state word', async ({ page }) => {
  await wide(page, { ...ROWS, id: 'e2e-mark-doors3' }, 'Date & time');
  const rows = await page.locator('.neu-dt-row').evaluateAll((els) => els.filter((r) => r.getClientRects().length).map((r) => ({
    t: r.querySelector('.neu-dt-row-t').textContent, ring: !!r.querySelector('.neu-light'), says: (r.querySelector('.neu-dt-row-s') || {}).textContent || '' })));
  const doors = rows.filter((r) => /^(Change the day|Your calendar|Your days|More than one day\?)$/.test(r.t));
  expect(doors.length, 'doors on the page').toBeGreaterThan(1);
  expect(doors.filter((r) => r.ring || r.says), 'doors wearing a state').toEqual([]);
});

// owner 12/30/2026 ("14 px ok"): a smaller mark sits no closer to its tile's outline than the 16px mark did (measured then: 0.69px on Your plan, 4.79px in the sidebar)
const CLEAR = { plan: 0.69, sidebar: 4.79 };
const edgeClearance = (rows) => rows.map((el) => {
  const a = getComputedStyle(el, '::after'), cs = getComputedStyle(el), box = el.getBoundingClientRect(); if (a.content === 'none' || !box.width) return null;
  const r = parseFloat(a.width) / 2;
  const cx = box.left + parseFloat(cs.borderLeftWidth) + parseFloat(a.left) + r, cy = box.top + parseFloat(cs.borderTopWidth) + parseFloat(a.top) + r;
  const R = Math.min(parseFloat(cs.borderTopRightRadius), box.width / 2, box.height / 2);
  const qx = Math.abs(cx - (box.left + box.width / 2)) - (box.width / 2 - R), qy = Math.abs(cy - (box.top + box.height / 2)) - (box.height / 2 - R);
  return R - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)) - r;
}).filter((x) => x !== null);
for (const [width, height] of [[390, 844], [768, 1024], [1365, 900], [1440, 900]]) {
  test(`no tile’s mark sits closer to the edge than the 16px mark did: ${width}`, async ({ page }) => {
    const vp = { name: 'x', width, height };
    await open(page, vp, 'dark'); await settled(page);
    const side = await page.locator('.srail .srail-g:has(.srail-prog) > .srail-row:has(.yp-st)').evaluateAll(edgeClearance);
    if (side.length) expect(Math.min(...side), 'sidebar').toBeGreaterThanOrEqual(CLEAR.sidebar);
    await toPlan(page, vp); await settled(page);
    const plan = await page.locator('.board[data-shell-view="plan"] .yp-row').evaluateAll(edgeClearance);
    expect(plan.length, 'Your plan tiles with a mark').toBeGreaterThan(5);
    expect(Math.min(...plan), 'Your plan').toBeGreaterThanOrEqual(CLEAR.plan);
  });
}
