// ─── A HELPER MESSAGE SAYS EACH THING ONCE (owner live check, 12/5/2026, D9) ──
// On a copied plan ("Spring Fling (copy)"), the message the host sends a helper
// read "(copy)" twice, the event's name twice, and two parentheses back to back:
// the draft's subject line named the event, and its first line named it again
// with the date in parentheses after the name's own "(copy)".
//
// Read here as the host sees it, in the draft "Draft helper messages" opens,
// at 390. The composer is lib/doItForMe draftHelperMessage; its unit sweep is
// src/lib/__tests__/aHelperMessageSaysEachThingOnce.test.js. Nothing is sent.
import { test, expect, settled, openSectionByName, openPartMore, dateIn } from './fixtures.mjs';

const NAME = 'Spring Fling (copy)';
const EV = {
  id: 'cust-helper-copy', name: NAME, type: 'Birthday', date: dateIn(14), createdAt: new Date(Date.now() - 10 * 864e5).toISOString(),
  guestMode: 'list', venue: 'Rosewood Hall', venueAddress: '12 Elm St, Bowie, MD 20715',
  startTime: '18:00', startTimeSource: 'host',
  guests: [{ id: 'g-jordan', name: 'Jordan Lee', phone: '(555) 010-0142', email: 'jordan@example.com', rsvp: 'Yes' }],
  vendors: [], budget: [],
  timeline: [{ id: 't-tables', task: 'Set up the tables', owner: 'Jordan Lee', week: 'Week of' }],
};

const count = (text, needle) => text.split(needle).length - 1;

test('the helper message names the event once, with balanced parentheses', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Maggie Park' }));
  }, EV);
  // Nothing leaves the page: any request that is not a GET is refused.
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.continue() : route.abort()));
  await page.goto('?elegant=1');
  await settled(page);
  // UPDATED 12/28/2026 (HELPERS.md): the messages are on Helpers, under More.
  await openSectionByName(page, 'Helpers');
  await page.locator('[data-view="helpers"] .pageacts').getByRole('button', { name: 'More' }).click();
  await page.locator('[data-helper-draft]').click();

  const draft = page.locator('textarea.draft-body');
  await expect(draft).toBeVisible();
  const text = await draft.inputValue();
  expect(text).toContain('Jordan');
  expect(text).toContain('Set up the tables');
  expect(count(text, NAME), `the event's name, in:\n${text}`).toBe(1);
  expect(count(text, '(copy)'), `"(copy)", in:\n${text}`).toBe(1);
  let depth = 0;
  for (const ch of text) { depth += ch === '(' ? 1 : ch === ')' ? -1 : 0; expect(depth).toBeGreaterThanOrEqual(0); }
  expect(depth).toBe(0);
  expect(text, 'two parentheses back to back').not.toMatch(/\)\s*\(/);
});
