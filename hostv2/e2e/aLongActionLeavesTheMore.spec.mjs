// ─── A LONG ACTION LEAVES THE PAGE'S ⋯ (flip triage, 12/2/2026) ─────────────
//
// Measured: on the Calls part page of a Friendsgiving, the lit action reads
// "Go with potluck — host makes the main, friends each bring an assigned
// dish". In the pane bar it wraps to three lines and hangs down over the
// title row, where the page's ⋯ sits; a tap on ⋯ landed on the action. The
// rule: the page's ⋯ always takes its own tap, however long the action.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';

const EVENT = {
  id: 'longact-ev', name: 'Friendsgiving at Jordan’s', type: 'Friendsgiving', createdAt: '2026-11-01',
  date: '2026-11-21', startTime: '17:00', startTimeSource: 'host',
  venueCity: 'Annapolis, MD', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  guests: [], vendors: [], budget: [], timeline: [],
};

test('the Calls page’s ⋯ takes its own tap beside a long action', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-15T12:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Calls to make');
  const kit = page.locator('[data-parts-kit="calls"]');
  await expect(kit).toBeVisible({ timeout: 8000 });
  await settled(page);
  const action = kit.locator('[data-part-action]').first();
  await expect(action).toBeVisible();
  // 12/10/2026: the action label is now a short sentence ("Go with potluck"), so
  // the long label this was measured on no longer occurs naturally. Put it back
  // by hand: the rule under test is that the ⋯ takes its tap however long the
  // action is, not that today's copy happens to be long.
  await action.evaluate((b) => {
    b.textContent = 'Go with potluck — host makes the main, friends each bring an assigned dish';
  });
  const label = (await action.innerText()).trim();
  expect(label.length).toBeGreaterThan(40);
  const more = kit.getByRole('button', { name: 'More', exact: true }).first();
  await expect(more).toBeVisible();
  const hit = await more.evaluate((b) => {
    const r = b.getBoundingClientRect();
    const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { mine: b === at || b.contains(at), at: at ? at.outerHTML.slice(0, 120) : null };
  });
  expect(hit, `the ⋯ is covered by ${hit.at}`).toMatchObject({ mine: true });
});
