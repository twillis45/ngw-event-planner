// ─── NO SMALL CAPITALS ON THE BOARD, FOOD & DRINKS OR WHAT'S COUNTED (UX_12) ──
//
// UX_12 (owner decisions, 11/25/2026): "Eyebrows — Banned. No small capitals
// label above a heading, anywhere." §3: a section is a sentence-case heading
// over its own panel. T2 (11/26/2026): all sans, "no serif guide line on
// question screens". Five surfaces from the 11/29/2026 screenshots at 390 and
// on iPad still broke it:
//   1  Food & drinks: "YOUR CHOICES" and "BRINGING · 0 OF 8 SPOKEN FOR"
//   2  the board's date line: "THU, DEC 17 · 18 DAYS" above the name
//   3  "THEN, IN ORDER" over the next steps
//   4  What's counted: "WHAT'S COUNTED", its headline and its group labels
//   5  the question screen's guide line, "Mostly on course — …", in italic serif
// Each is read as the host sees it: the rendered words in sentence case, no
// uppercase transform and no small-caps variant, and the guide line in the
// sans. Made-up plan; no real names.
import { test, expect, settled, dateIn, openSectionByName, openWhatsCounted, partSurface, goToStage, openPartMore } from './fixtures.mjs';

const ALL_SET = {
  hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
  turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone',
  drinks: 'Wine with dinner, sparkling cider for everyone',
  service_style: 'Sit-down — everyone at the table',
  serve_time: 'Late afternoon, around 4 or 5',
  overnight_guests: 'No — everyone is local',
};
// A $50 food line under a dinner for 12 puts spending past her number, which is
// what puts "Mostly on course — …" under the budget question.
const EVENT = {
  id: 'no-small-caps', name: 'Thanksgiving at the Lanes', type: 'Thanksgiving Hosting', date: dateIn(18),
  startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 50, foodChoices: ALL_SET,
  guests: [], budget: [{ id: 'food', category: 'Food', budgeted: 50, actual: 0 }], vendors: [], timeline: [],
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
};

// "Then, in order" is the board's list after the hero's one ask, so it needs
// a plan with several open steps: three days out, nothing set but the hall.
const THEN_EVENT = {
  id: 'no-small-caps-then', name: 'Friendsgiving at Elm Court', type: 'Friendsgiving', date: dateIn(3),
  createdAt: new Date(Date.now() - 20 * 864e5).toISOString(),
  venue: 'Elm Court Hall', venueCity: 'Springfield', venueState: 'VA', indoorOutdoor: 'indoor',
  guestMode: 'count', guestCount: 15, guests: [], vendors: [], budget: [], timeline: [],
};

const boot = async (page, w, h, ev = EVENT) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};

// How the host reads it: the rendered words, and what the type does to them.
const read = (loc) => loc.evaluate((el) => {
  const cs = getComputedStyle(el);
  return { text: el.innerText.trim(), tt: cs.textTransform, caps: cs.fontVariantCaps, ff: cs.fontFamily, fs: parseFloat(cs.fontSize), style: cs.fontStyle };
});
const noCaps = (r, what) => {
  expect(r.tt, `${what}: text-transform`).not.toBe('uppercase');
  expect(r.caps, `${what}: font-variant-caps`).not.toMatch(/small-caps|unicase|titling-caps/);
  expect(r.text, `${what}: rendered words are not all capitals`).not.toBe(r.text.toUpperCase());
};
const SERIF = /newsreader|georgia|times|(^|,\s*)serif\s*($|,)/i;

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`the board: the date line and the guide line — ${w}x${h}`, async ({ page }) => {
    await boot(page, w, h);
    // 2. The date line above (iPad) or under (phone) the name.
    const date = page.locator('[data-tt-head] .tt-r1');
    await expect(date).toBeVisible();
    const d = await read(date);
    noCaps(d, 'the date line');
    expect(d.text).toMatch(/· \d+ days$/);

    // 5. The guide line under the question: sans, upright, secondary size, same words.
    // Since 12/3/2026 (owner OK "Ok all", Guests audit F-14) this board's hero IS
    // the budget ("Bring the plan inside your budget."), and the line under it no
    // longer repeats the overspend: one headline. The guide line's type (sans,
    // upright, secondary size) is measured where it still speaks, in
    // aLateStepLeadsAsItself.spec.mjs ("our pick" over a late call).
    await expect(page.locator('.hero h2.ask').first()).toHaveText('Bring the plan inside your budget.');
    await expect(page.locator('.hero .verdict', { hasText: /spending|Mostly on course|Worth a look/i })).toHaveCount(0);
  });

  test(`the board: "Then, in order" over the next steps — ${w}x${h}`, async ({ page }) => {
    await boot(page, w, h, THEN_EVENT);
    // On the new shell (the default since 12/1/2026) Next step is the one
    // question; the board's "Then, in order" lives in Your plan.
    if (await page.locator('[data-shell-tabs], [data-shell-side], [data-shell-menu]').count()) await goToStage(page, 'Your plan');
    // 3. "Then, in order" over the next steps.
    await expect(page.locator('.then-fold .ef-row').first()).toBeVisible();
    const then = page.locator('.then-fold .ef-sect');
    await expect(then).toBeVisible();
    const t = await read(then);
    expect(t.text).toBe('Then, in order');
    noCaps(t, '"Then, in order"');
  });

  test(`What's counted: its bar, its headline and its labels — ${w}x${h}`, async ({ page }) => {
    await boot(page, w, h);
    await openWhatsCounted(page);
    const bar = page.locator('#whats-counted .wc-bar-t');
    await expect(bar).toBeVisible();
    const b = await read(bar);
    expect(b.text).toBe('What’s counted');
    noCaps(b, 'the What’s counted bar');
    // The rebuilt panel (12/17/2026) has no "Your plan, part by part" heading: its headline and its group labels are sentence case.
    const head = page.locator('#whats-counted [data-wc-head]');
    await expect(head).toBeVisible();
    noCaps(await read(head), 'the What’s counted headline');
    for (const lab of await page.locator('#whats-counted .neu-wc-lab:visible').all()) noCaps(await read(lab), 'a What’s counted group label');
  });

  test(`Food & drinks: "Your choices" and "Bringing" are sentence-case headings — ${w}x${h}`, async ({ page }) => {
    await boot(page, w, h);
    await openSectionByName(page, /Food, drinks/i);
    await settled(page);
    // A part page (the default since 12/1/2026); the whole sheet is its ⋯.
    await openPartMore(page, 'food', 'Everything on one page');
    await settled(page);
    const sheet = partSurface(page);
    const choices = sheet.locator('[data-food-section="choices"] .shelf-label').first();
    await expect(choices).toBeVisible();
    const c = await read(choices);
    expect(c.text).toBe('Your choices');
    noCaps(c, '"Your choices"');
    const bringing = sheet.locator('[data-food-section="bringing"] .shelf-label').first();
    await expect(bringing).toBeVisible();
    const r = await read(bringing);
    expect(r.text).toMatch(/^Bringing · \d+ of \d+ spoken for$/);
    noCaps(r, '"Bringing"');
    // A heading over its panel (UX_12 §3): it reads larger than the rows under it.
    for (const [x, what] of [[c, 'Your choices'], [r, 'Bringing']]) expect(x.fs, `${what} is a heading size`).toBeGreaterThanOrEqual(17);
  });
}
