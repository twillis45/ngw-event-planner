// ─── THE NEW SHELL KEEPS EVERY FEATURE (owner, 11/29/2026) ────────────────────
// "Don't miss any current functionality." Shell S1 (?shell=new, the phone)
// moves the home's and the bar's features into four places. Each feature the
// current home and bar carry is listed in the approved renders' table
// (https://claude.ai/artifact/2txZ675EydzRP4v2jFH7Ey) and is guarded here where
// the new shell puts it. theShellHasFourTabs covers the bar itself, Create
// ("+ New plan"), the section rows and the default shell's negative control.
// Made-up plans; no real names, addresses or numbers.
import { test, expect, settled, dateIn, partTitle } from './fixtures.mjs';

const EV = {
  id: 'cust-shell-f', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(8), totalBudget: 900, vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' }, { id: 'g1', name: 'Bo Reed', phone: '555-0101' }],
};

const boot = async (page, ev = EV, q = '?elegant=1&shell=new') => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(q);
  await settled(page);
};
const tabs = (page) => page.locator('[data-shell-tabs]');
const tab = (page, name) => tabs(page).getByRole('button', { name, exact: true });
const box = (l) => l.boundingBox();
const overlaps = (a, b) => a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

test('each tab is a 44px target, and only the selected one wears the accent', async ({ page }) => {
  await boot(page);
  const all = tabs(page).getByRole('button');
  await expect(all).toHaveCount(4);
  for (let i = 0; i < 4; i++) {
    const b = await box(all.nth(i));
    expect(b.width, 'tab ' + i + ' width').toBeGreaterThanOrEqual(44);
    expect(b.height, 'tab ' + i + ' height').toBeGreaterThanOrEqual(44);
  }
  const colors = await all.evaluateAll((bs) => bs.map((b) => getComputedStyle(b).color));
  // The selected tab's color is its own; the other three share the quiet one.
  expect(new Set(colors.slice(1)).size).toBe(1);
  expect(colors[0]).not.toBe(colors[1]);
  // The bar keeps the home indicator's inset (it is measured from env()).
  const css = await page.evaluate(() => [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } })
    .map((r) => r.cssText).filter((t) => t.includes('.shell-tabs')).join('\n'));
  expect(css).toMatch(/safe-area-inset-bottom/);
  // The board ends at the bar: nothing scrolls under it.
  const app = await box(page.locator('.app'));
  const bar = await box(tabs(page));
  expect(app.y + app.height).toBeLessThanOrEqual(bar.y + 1);
});

test('Next step: the one question, one primary button above the bar, saying what happens', async ({ page }) => {
  await boot(page);
  await expect(page.locator('.hero .ask')).toBeVisible();
  // The one lit button is in the slot at the bottom, above the tab bar.
  const slot = page.locator('[data-shell-cta]');
  await expect(slot.locator('button')).toHaveCount(1);
  const btn = slot.locator('[data-pick-go]');
  await expect(btn).toHaveText(/^Go with /);
  const b = await box(btn); const bar = await box(tabs(page));
  expect(b.y + b.height).toBeLessThanOrEqual(bar.y);
  expect(b.height).toBeGreaterThanOrEqual(44);
  // Nothing else on the screen sits under it.
  const covered = await page.evaluate(() => {
    const r = document.querySelector('[data-pick-go]').getBoundingClientRect();
    return [...document.querySelectorAll('.app button, .app a')].filter((e) => {
      if (e.closest('[inert]')) return false;   // a closed panel takes no tap
      const q = e.getBoundingClientRect();
      if (!q.width || !q.height) return false;
      return q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom;
    }).map((e) => e.textContent.trim());
  });
  expect(covered).toEqual([]);
  // Our pick, the due tag and Other ways stay with the question.
  await expect(page.locator('.hero .decopt.pick')).toContainText(/our pick/i);
  await expect(page.locator('.hero')).toContainText(/\d+ days? late/i);
  // The other answers: rows already where they fit (11/30/2026), else one tap down.
  const before = await page.locator('.hero .decopt').count();
  if (await page.locator('.hero .decopt-disc').count()) {
    await page.locator('.hero .decopt-disc').click();
    await expect.poll(() => page.locator('.hero .decopt').count()).toBeGreaterThan(before);
  } else {
    expect(before).toBeGreaterThan(1);
  }
});

test('deciding says so once with Undo, and the next question takes the same place', async ({ page }) => {
  await boot(page);
  const q1 = await page.locator('.hero .ask').innerText();
  await page.locator('[data-shell-cta] [data-pick-go]').click();
  await expect(page.locator('[data-decided]')).toBeVisible();
  await expect(page.locator('[data-decided]').getByRole('button', { name: 'Undo' })).toBeVisible();
  await expect(page.locator('.hero .ask')).not.toHaveText(q1);
  await expect(tab(page, 'Next step')).toHaveAttribute('aria-current', 'page');
  await page.locator('[data-decided]').getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.hero .ask')).toHaveText(q1);
});

test('the plan name opens your plans: switch, rename, and + New plan', async ({ page }) => {
  await boot(page);
  await page.locator('[data-tt-title]').click();
  await expect(partTitle(page)).toHaveText('Your plans');
  await expect(page.locator('.sheet .frow', { hasText: 'Thanksgiving at ours' }).first()).toBeVisible();
  await expect(page.locator('.sheet [data-rename-open]').first()).toBeVisible();
  await expect(page.getByRole('button', { name: '+ New plan' })).toBeVisible();
});

test('What’s counted opens from the progress line on Next step and on Your plan', async ({ page }) => {
  await boot(page);
  await page.locator('[data-pp-prog] button').click();
  await expect(page.locator('#whats-counted')).toHaveClass(/open/);
  await expect(page.locator('#whats-counted')).toBeInViewport();
  await page.locator('[data-wc-bar]').click();
  await tab(page, 'Your plan').click();
  await page.locator('[data-yp-prog]').click();
  await expect(page.locator('#whats-counted')).toHaveClass(/open/);
  await expect(page.locator('[data-your-plan] #whats-counted')).toBeVisible();
});

test('Your plan holds Where you stand, the order, the risks and Who’s confirmed', async ({ page }) => {
  await boot(page);
  await tab(page, 'Your plan').click();
  const bento = page.locator('.bento');
  await expect(bento).toBeVisible();
  await expect(bento).toContainText('14');
  await expect(bento).toContainText('$900');
  await expect(page.locator('.then-fold')).toBeVisible();
  await expect(page.getByText('If the turkey is still frozen on the morning')).toBeVisible();
  await expect(page.locator('[data-who-confirmed]')).toBeVisible();
  // No small capitals on its headings (UX_12 §3).
  const caps = await page.locator('[data-your-plan] h2, [data-your-plan] h3, .bento-head, .board .shelf-label').evaluateAll((hs) =>
    hs.filter((h) => h.offsetParent && getComputedStyle(h).textTransform === 'uppercase').map((h) => h.textContent));
  expect(caps).toEqual([]);
});

test('every directory section is a row on Your plan, each with its state where the plan counts it', async ({ page }) => {
  await boot(page);
  await tab(page, 'Your plan').click();
  const yp = page.locator('[data-your-plan]');
  for (const name of ['Venue', 'Guests & invite', 'Food, drinks & supplies', 'Your money', 'People you’re hiring', 'Space, seats & helpers',
    'Who sits where', 'Your checklist', 'Calendar', 'Calls to make', 'What could go wrong', 'Messages']) {
    await expect(yp.locator('[data-yp-section]', { hasText: name }).first(), name).toBeVisible();
  }
  // The ledger's parts carry their state, the same one the progress segments show
  // (one reader, planRibbon): "Needs you" for the part the question is about,
  // "Open" for another open part, "Done" for a handled one.
  await tab(page, 'Next step').click();
  const seg = await page.locator('[data-seg="food"]').getAttribute('data-state');
  await tab(page, 'Your plan').click();
  await expect(yp.locator('[data-yp-section="food"] [data-yp-state]')).toHaveText({ now: 'Needs you', open: 'Open', done: 'Done' }[seg]);
  // Your money's row reads its page's Start to finish (one status rule, owner's
  // iPad review 12/4/2026): Done only when every step there is done and the
  // page is not asking its question. It used to say Done here over open steps.
  const budgetState = (await yp.locator('[data-yp-section="budget"] [data-yp-state]').textContent()) || '';
  await yp.locator('[data-yp-section="budget"]').first().click();
  const money = page.locator('[data-parts-kit="money"]').first();
  await money.waitFor();
  const asking = (await money.locator('[data-question]').count()) > 0;
  const fold = money.locator('[data-path-fold] .val');
  let done = 0; let total = 0;
  if (await fold.count()) { const m = /(\d+) of (\d+) done/.exec((await fold.first().textContent()) || ''); done = Number(m[1]); total = Number(m[2]); }
  else { const st = await money.locator('[data-path]').first().locator('[data-step]').evaluateAll((els) => els.map((el) => el.getAttribute('data-state'))); done = st.filter((x) => x === 'done').length; total = st.length; }
  expect(asking || total > 0, 'Your money has a Start to finish or a question').toBe(true);
  expect(budgetState === 'Done', `Your money says ${budgetState} while its page says ${asking ? 'a question' : done + ' of ' + total + ' done'}`).toBe(!asking && done === total);
  await page.keyboard.press('Escape');
  await tab(page, 'Your plan').click();
  await expect(yp.locator('[data-yp-part="datetime"] [data-yp-state]')).toHaveText('Done');
  await yp.locator('[data-yp-part="datetime"]').click();
  await expect(partTitle(page)).toHaveText('Date & time');
});

// A plan whose table has a need, so the allergy step is owed; she set it aside.
const ASIDE = {
  id: 'cust-shell-aside', name: 'Harvest dinner', type: 'Thanksgiving Hosting', date: dateIn(6), createdAt: '2026-11-20',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'yes' })),
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  startTime: '16:00', startTimeSource: 'host', totalBudget: 60000, budget: [], vendors: [], timeline: [],
  foodChoices: {
    hosting_model: 'Host cooks the whole meal', service_style: 'Sit-down — everyone at the table',
    serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local', turkey_method: 'Smoked',
    dietary_table: 'One or two needs — adjust dishes and label them', drinks: 'Wine with dinner, sparkling cider for everyone',
  },
  snoozed: { 'decision:dietary': dateIn(4) },
};
test('Set aside is on Your plan, with Bring back', async ({ page }) => {
  await boot(page, ASIDE);
  await expect(page.getByText(/Set aside for now/)).toBeHidden();
  await tab(page, 'Your plan').click();
  await expect(page.getByText(/Set aside for now/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'bring it back' }).first()).toBeVisible();
});

test('search: the round button on Your plan and ⌘K anywhere open the same palette', async ({ page }) => {
  await boot(page);
  await page.keyboard.press('Control+k');
  await expect(page.locator('.palette')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.palette')).toHaveCount(0);
  await tab(page, 'Your plan').click();
  await page.locator('[data-phone-search]').click();
  await expect(page.locator('.palette')).toBeVisible();
});

test('The Day and After are their own places', async ({ page }) => {
  await boot(page);
  await tab(page, 'The Day').click();
  await expect(page.locator('.app.dark-stage')).toHaveCount(1);
  await tab(page, 'After').click();
  await expect(tab(page, 'After')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-shell-cta]')).toHaveCount(0);
});

test('a finished plan lands on After, with After selected', async ({ page }) => {
  await boot(page, { ...EV, id: 'cust-shell-past', date: dateIn(-3), rsvpDeadline: dateIn(-10) });
  await expect(tab(page, 'After')).toHaveAttribute('aria-current', 'page');
  await tab(page, 'Next step').click();
  await expect(tab(page, 'Next step')).toHaveAttribute('aria-current', 'page');
});

test('a line with Undo sits in the page above the bar, never over the button', async ({ page }) => {
  await boot(page);
  // Undo on a decision answers in the quiet line.
  await page.locator('[data-shell-cta] [data-pick-go]').click();
  await page.locator('[data-decided]').getByRole('button', { name: 'Undo' }).click();
  const line = page.locator('[data-shell-line] .toast');
  await expect(line).toBeVisible();
  const l = await box(line); const bar = await box(tabs(page));
  expect(l.y + l.height).toBeLessThanOrEqual(bar.y);
  const cta = page.locator('[data-shell-cta] button');
  if (await cta.count()) expect(overlaps(l, await box(cta.first()))).toBe(false);
  await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
});
