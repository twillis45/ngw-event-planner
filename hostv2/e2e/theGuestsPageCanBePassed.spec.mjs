// ─── THE GUESTS PAGE NEVER HOLDS THE HOST (owner, 12/29 and 12/30/2026) ──────
// Three reports from the preview, one page:
//   1. "can't get past screen" on the reply-by question: every Guests setup question can be left ("Decide later"), nothing is saved as
//      its answer, and it can be answered later from "Your answers"; the date field offers only days replyByProblem accepts.
//   2. the add box cut off with the keyboard up, after a name was added: the field stays whole, and the page's foot is the visible foot.
//   3. "Can't put multiple lines": on touch, Return is a new line and the key adds every line; a mouse keeps Return adds.
// The "added" line's green dot sits beside its words.
// The keyboard is a stand-in (keyboardKit: only the visible area shrinks). No real iPad keyboard or date picker was used.
// Made-up plans (@example.com), every API mocked, nothing sent.
import { test, expect, openSectionByName } from './fixtures.mjs';
import { open, saved } from './zzHeroHonestyKit.mjs';
import { frames, keyboard, seen } from './keyboardKit.mjs';

const TODAY = '2026-12-30';
const PHONE = { name: '390x844 touch', w: 390, h: 844, touch: true, mobile: true };
const PAD = { name: '820x1180 touch', w: 820, h: 1180, touch: true, mobile: true };
const PAD_OWNER = { name: '834x1159 touch', w: 834, h: 1159, touch: true, mobile: true };
const PAD_SIDE = { name: '1194x834 touch', w: 1194, h: 834, touch: true, mobile: true };
const DESK = { name: '1440x900', w: 1440, h: 900, touch: false };

const BASE = { id: 'pass', name: 'Holiday Dinner', type: 'Party', createdAt: '2026-10-01', date: '2027-12-18', startTime: '18:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [], guests: [] };
const answered = { guestMode: 'list', guestEstimate: 25, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only' };
const plan = (over) => ({ ...BASE, ...over });
const ONLY_REPLY_BY = plan(answered);
const NOTHING = plan({});
const KIDS_COUNT = plan({ ...answered, guestMode: 'count', kidsPolicy: 'kids_welcome', rsvpDeadline: '2027-12-08' });
const g = (name, i) => ({ id: 'g' + i, name, rsvp: '', email: 'g' + i + '@example.com' });
const LIST = plan({ ...answered, guestEstimate: 15, rsvpDeadline: '2027-12-08', guests: ['Ana Ruiz', 'Rob Wu', 'Sam Ortiz'].map(g) });

async function guests(browser, vp, ev) {
  const got = await open(browser, { vp, ev, today: TODAY, theme: 'light', skipCalm: true });
  await openSectionByName(got.page, 'Guests');
  await expect(got.page.locator('[data-guests-kit="guests"]')).toBeVisible();
  await got.page.waitForTimeout(600);
  return got;
}
// The way back to the questions: the depth look's row, or the classic path's step.
const ANSWERS = '[data-neu-g-answers], [data-step="answers"]';
const later = (page) => page.locator('[data-decide-later]');
const dateField = (page) => page.locator('input[type="date"][aria-label="Reply-by date"]');
const KEPT = ['guestMode', 'guestEstimate', 'guestCountSource', 'plusOnePolicy', 'kidsPolicy', 'kidsCount', 'rsvpDeadline'];
const answersOf = (e) => JSON.stringify(KEPT.map((k) => (e[k] === undefined ? null : e[k])));

for (const vp of [PHONE, PAD]) {
  test(`reply-by ${vp.name}: only days that can be used, and it can be left`, async ({ browser }) => {
    const { ctx, page } = await guests(browser, vp, ONLY_REPLY_BY);
    try {
      expect(await dateField(page).evaluate((e) => [e.min, e.max])).toEqual(['2026-12-31', '2027-12-17']);
      await dateField(page).fill('2027-12-18');   // the party's own day, typed: the message stays
      await expect(page.locator('[data-problem]')).toHaveText('Replies need to be in before the party. Pick an earlier date.');
      await expect(later(page)).toHaveText('Decide later');
      await later(page).tap();
      await expect(dateField(page)).toHaveCount(0);
      const e = await saved(page);
      expect(e.rsvpDeadline || '').toBe('');
      expect(e.guestAsksLater).toEqual(['replyBy']);
      // still open: the step says so, and the answers sheet asks it again
      const step = page.locator(ANSWERS).first();
      await expect(step).toContainText('1 to answer');
      await expect(page.locator('[data-guests-kit="guests"]')).not.toContainText('no reply-by date');
      await step.tap();
      await page.locator('[data-answer="replyBy"]').getByRole('button', { name: /Our suggestion/ }).tap();
      await expect.poll(async () => (await saved(page)).rsvpDeadline).toMatch(/^2027-/);
    } finally { await ctx.close(); }
  });

  for (const [what, ev, n] of [['nothing answered', NOTHING, 5], ['how many are kids', KIDS_COUNT, 1]]) {
    test(`every question ${vp.name}: ${what}, each can be left and none is answered for her`, async ({ browser }) => {
      const { ctx, page } = await guests(browser, vp, ev);
      try {
        const before = answersOf(await saved(page));
        for (let i = 0; i < n; i++) {
          await expect(later(page), `question ${i + 1}`).toBeVisible();
          await later(page).tap();
          await page.waitForTimeout(250);
        }
        await expect(later(page)).toHaveCount(0);
        const e = await saved(page);
        expect(answersOf(e)).toBe(before);
        expect(e.guestAsksLater).toHaveLength(n);
        await expect(page.locator(ANSWERS).first()).toContainText(n + ' to answer');
        if (n === 5) await expect(page.locator(ANSWERS).first().locator('small')).toHaveText('');   // nothing answered, so the row words nothing
        else await expect(page.locator(ANSWERS).first()).toContainText('about 25 · by headcount');
        const text = await page.locator('[data-guests-kit="guests"]').innerText();
        for (const claim of ['no +1s', 'adults only', 'no reply-by date', ...(n > 1 ? ['by name'] : [])]) expect(text, claim).not.toContain(claim);
        await page.locator(ANSWERS).first().tap();
        for (const k of e.guestAsksLater) await expect(page.locator(`[data-answer="${k}"]`), k).toHaveCount(1);
      } finally { await ctx.close(); }
    });
  }
}

// ── MORE THAN ONE LINE ───────────────────────────────────────────────────────
const addBox = (page) => page.locator('#addname');
const whole = (box) => box.evaluate((e) => ({ hidden: e.scrollHeight - e.clientHeight, h: e.getBoundingClientRect().height }));

for (const vp of [PHONE, PAD]) {
  test(`add box ${vp.name}: Return is a new line, the key adds them all`, async ({ browser }) => {
    const { ctx, page } = await guests(browser, vp, LIST);
    try {
      await addBox(page).tap();
      const one = (await whole(addBox(page))).h;
      await page.keyboard.type('Lena Cho');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Kim Nash');
      expect(await addBox(page).inputValue()).toBe('Lena Cho\nKim Nash');
      expect((await saved(page)).guests).toHaveLength(3);
      await frames(page);
      const two = await whole(addBox(page));
      expect(two.hidden, 'no line is scrolled away').toBeLessThanOrEqual(1);
      expect(two.h).toBeGreaterThan(one);
      await page.getByRole('button', { name: 'Add 2 guests' }).first().tap();
      await expect.poll(async () => (await saved(page)).guests.length).toBe(5);
      expect((await whole(addBox(page))).h, 'the empty box is one line again').toBe(one);
    } finally { await ctx.close(); }
  });
}

test(`add sheet ${PAD.name}: the classic add box grows with its lines too`, async ({ browser }) => {
  const { ctx, page } = await guests(browser, PAD, LIST);
  try {
    await page.locator('[data-guests-kit="guests"] button[aria-label="Add names"]').first().tap();
    const box = page.locator('.gk-sheet #addname');
    await box.tap();
    for (const n of ['Lena Cho', 'Kim Nash', 'Tess Moon', 'Omar Haddad', 'Ivy Reed']) { await page.keyboard.type(n); await page.keyboard.press('Enter'); }
    expect((await box.inputValue()).split('\n')).toHaveLength(6);
    await frames(page);
    expect((await whole(box)).hidden).toBeLessThanOrEqual(1);
  } finally { await ctx.close(); }
});

test('add box with a mouse: Return adds, Shift+Return is a new line', async ({ browser }) => {
  const { ctx, page } = await guests(browser, DESK, LIST);
  try {
    await addBox(page).click();
    await page.keyboard.type('Lena Cho');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Kim Nash');
    expect((await saved(page)).guests).toHaveLength(3);
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await saved(page)).guests.length).toBe(5);
  } finally { await ctx.close(); }
});

// ── THE FIELD, WITH THE KEYBOARD UP ──────────────────────────────────────────
// [viewport, visible height]: the owner's upright iPad (their photo: 819 of 1159), a sideways one, a phone.
for (const [vp, visible] of [[PAD_OWNER, 819], [PAD_SIDE, 420], [PHONE, 500]]) {
  test(`keyboard ${vp.name} → ${visible}: the add box stays whole while names are added`, async ({ browser }) => {
    const { ctx, page } = await guests(browser, vp, LIST);
    try {
      await addBox(page).tap();
      await keyboard(page, vp, 'overlay', visible);
      await page.waitForTimeout(300);
      expect.soft(await seen(addBox(page), visible), 'opened').toBe('');
      await page.keyboard.type('Lena Cho');
      await page.getByRole('button', { name: /^(Add|＋|Add Lena Cho)$/ }).last().tap();
      await expect(page.locator('[data-guests-kit="guests"] p[data-done]').first()).toBeVisible();
      await page.waitForTimeout(400);
      expect.soft(await seen(addBox(page), visible), 'after an add').toBe('');
      await addBox(page).focus();
      for (const n of ['Kim Nash', 'Tess Moon', 'Omar Haddad']) { await page.keyboard.type(n); await page.keyboard.press('Enter'); }
      await page.waitForTimeout(400);
      expect.soft(await seen(addBox(page), visible), 'four lines').toBe('');
      // the page ends where the visible area ends, whatever the browser does to its own height units
      const foot = await page.locator('.stagewrap').first().evaluate((e) => e.getBoundingClientRect().bottom);
      expect.soft(Math.abs(foot - visible), 'the stage foot').toBeLessThanOrEqual(1);
    } finally { await ctx.close(); }
  });
}

// A browser that shrinks its height units with the keyboard but not the layout box: the covered strip must not be taken off twice.
test('keyboard: the stage reaches the visible foot when the height units shrink too', async ({ browser }) => {
  const { ctx, page } = await guests(browser, PAD_OWNER, LIST);
  try {
    await addBox(page).tap();
    await page.setViewportSize({ width: PAD_OWNER.w, height: 819 });
    await page.evaluate((h) => Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, get: () => h }), PAD_OWNER.h);
    await keyboard(page, PAD_OWNER, 'overlay', 819);
    const foot = await page.locator('.stagewrap').first().evaluate((e) => e.getBoundingClientRect().bottom);
    expect(Math.abs(foot - 819)).toBeLessThanOrEqual(1);
  } finally { await ctx.close(); }
});

// ── THE SAVED LINE ───────────────────────────────────────────────────────────
for (const vp of [PHONE, PAD_OWNER, DESK]) {
  test(`saved line ${vp.name}: the green dot is beside the words, not on a line of its own`, async ({ browser }) => {
    const { ctx, page } = await guests(browser, vp, LIST);
    try {
      await addBox(page).focus();
      await page.keyboard.type('Lena Cho');
      await page.getByRole('button', { name: /^(Add|＋|Add Lena Cho)$/ }).last().click();
      const line = page.locator('[data-guests-kit="guests"] p[data-done]').first();
      await expect(line).toBeVisible();
      const m = await line.evaluate((p) => {
        const r = document.createRange(); const t = [...p.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); r.selectNodeContents(t);
        const first = r.getClientRects()[0]; const box = p.getBoundingClientRect();
        return { indent: first.left - box.left, drop: first.top - box.top, lineH: first.height, dot: parseFloat(getComputedStyle(p, '::before').width) };
      });
      expect(m.indent, 'the words start after the dot').toBeGreaterThanOrEqual(m.dot);
      expect(m.drop, 'on the first line').toBeLessThan(m.lineH);
    } finally { await ctx.close(); }
  });
}

// ─── THE OTHER TWO BOXES THAT GROW (review of 8f97c6e46) ────────────────────
// Food's "Items to add" and the old guest list's "Add guest names": thirty pasted lines all show, the Add key is still reached,
// typing at the foot does not move the page, and there is no drag handle for the next redraw to undo.
const THIRTY = Array.from({ length: 30 }, (_, i) => 'Item Number ' + String.fromCharCode(65 + (i % 26)) + (i > 25 ? ' Two' : ''));
const scrollOf = (box) => box.evaluate((e) => { const out = [window.scrollY]; for (let n = e.parentElement; n; n = n.parentElement) if (n.scrollTop) out.push(n.scrollTop); return out.map(Math.round); });
async function checkBox(page, box, commit, count) {
  await box.fill(THIRTY.join('\n'));
  await frames(page);
  expect(await box.evaluate((e) => e.scrollHeight - e.clientHeight), 'every line shows').toBeLessThanOrEqual(1);
  expect(await box.evaluate((e) => getComputedStyle(e).resize), 'no drag handle').toBe('none');
  await box.evaluate((e) => { e.focus(); e.setSelectionRange(e.value.length, e.value.length); e.scrollIntoView({ block: 'end' }); });
  await frames(page);
  const before = await scrollOf(box);
  await page.keyboard.type('x');
  await frames(page);
  expect(await scrollOf(box), 'typing at the foot does not move the page').toEqual(before);
  await commit.tap();
  await expect.poll(async () => count(await saved(page))).toBe(30);
}

for (const vp of [PHONE, PAD]) {
  test(`food "Items to add" ${vp.name}: thirty lines, and Add is reached`, async ({ browser }) => {
    const ev = { ...BASE, ...answered, type: 'The Cookout', guestMode: 'count', guestCount: 20 };
    const { ctx, page } = await open(browser, { vp, ev, today: TODAY, theme: 'light', skipCalm: true });
    try {
      await openSectionByName(page, 'Food & supplies');
      await page.waitForTimeout(800);
      const box = page.getByRole('textbox', { name: 'Items to add, one per line' });
      const kit = page.locator('[data-parts-kit="food"]:not([data-under])');
      if (await kit.count()) {
        await kit.getByRole('button', { name: 'More', exact: true }).first().tap();
        await page.locator('[data-more="food"] [data-row="add"]').tap();
        await page.waitForTimeout(900);
      }
      if (!(await box.count())) await page.getByRole('button', { name: /Add an item you/ }).first().tap();
      await checkBox(page, box, page.locator('[data-food-add-commit]'), (e) => (e.foodAdd || []).length);
    } finally { await ctx.close(); }
  });

  test(`old guest list "Add guest names" ${vp.name}: thirty lines, and Add them is reached`, async ({ browser }) => {
    const { ctx, page } = await open(browser, { vp, ev: plan(answered), today: TODAY, theme: 'light', skipCalm: true });
    try {
      await page.goto('?elegant=1&neu=1&guests=old&theme=light&noanalytics=1');
      await openSectionByName(page, 'Guests');
      await page.waitForTimeout(800);
      await checkBox(page, page.locator('#roster-add'), page.getByRole('button', { name: 'Add them' }), (e) => (e.guests || []).length);
    } finally { await ctx.close(); }
  });
}

// ─── THE SEND STEP SAYS WHAT GUESTS CAN DO (review of 8f97c6e46, fix 1) ─────
// Plus-ones or kids left unanswered: the guest's invite offers them unless the plan says no, so the send step says so.
const INVITE_TASK = 'Send the invite with date, time, and a one-line "what we are playing"; ask for a rough RSVP to size food/seats';
const sendPlan = (over) => ({ ...BASE, type: 'Game Night', date: '2027-01-03', createdAt: '2026-12-24T12:00:00Z', venueConfirmed: true, venueAddress: '42 Elm Ct, Austin, TX 78701',
  guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', guests: ['Ana Ruiz', 'Rob Wu'].map(g), inviteLooksRightAt: '2026-12-29T12:00:00Z', dietaryNoted: true, allergiesNoted: true, rainPlan: 'Indoors',
  foodChoices: { game_type: 'Board games', food_model: 'Host provides snacks', drinks: 'Beer/wine/soda only', sourcing: 'cook' },
  foodGot: Object.fromEntries(['p_batch', 'p_beer_wine', 'p_board', 'p_cups_plates', 'p_dessert', 'p_dips', 'p_ice', 'p_napkins', 'p_salsa', 'p_scorepad', 'p_snacks', 'p_soda', 'p_trash'].map((k) => [k, true])),
  timeline: [{ id: 'pbt-pass-t_invite', task: INVITE_TASK, leadDays: -7, week: '1 week out', done: false, owner: '', category: 'planning', phase: 'guest' }], ...over });
const BY = 'Replies by isn’t set. Guests can still reply.';
const set = { plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only' };
const by = { rsvpDeadline: '2026-12-31' };
for (const [what, over, lines] of [
  ['both unanswered', { ...by }, ['Plus-ones and kids aren’t set. Guests can add both.']],
  ['plus-ones unanswered', { ...by, kidsPolicy: 'adults_only' }, ['Plus-ones aren’t set. Guests can still add one.']],
  ['kids unanswered', { ...by, plusOnePolicy: 'no_plus_ones' }, ['Kids aren’t set. Guests can still add them.']],
  ['both answered', { ...by, ...set }, []],
  ['nothing set, reply-by too', {}, [BY, 'Plus-ones and kids aren’t set. Guests can add both.']],
]) {
  test(`send step 390: ${what}`, async ({ browser }) => {
    const { ctx, page } = await open(browser, { vp: PHONE, ev: sendPlan(over), today: TODAY, theme: 'light', skipCalm: true });
    try {
      const step = page.locator('[data-neu-invite-step="right"]');
      await expect(step).toBeVisible();
      expect((await step.locator('.neu-ivstep-sub:not([data-ivstep-route])').allTextContents())).toEqual(lines);
      const send = page.getByRole('button', { name: /Send the invite/ }).first();
      await expect(send).toBeInViewport({ ratio: 1 });
      // Nothing of the key is under the tab bar, at rest, with no scroll of hers.
      await expect.poll(() => page.evaluate(() => {
        const key = document.querySelector('.neu-ivstep-send').getBoundingClientRect();
        const bar = document.querySelector('[data-shell-tabs]').getBoundingClientRect();
        return Math.max(0, Math.round(key.bottom - bar.top));
      }), { message: 'px of "Send the invite" under the tab bar' }).toBe(0);
      if (process.env.PASS_SHOT && !Object.keys(over).length) await page.screenshot({ path: process.env.PASS_SHOT });
    } finally { await ctx.close(); }
  });
}
