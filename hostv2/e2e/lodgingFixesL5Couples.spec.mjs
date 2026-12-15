// L5 (lodging audit 2026-12-14, C2): COUPLES WORDS FOR TWO PEOPLE. The booked stage of a two-person trip said "A block
// is a phone call", "Find their group sales desk", "what the group gets told", "Final headcount due" and "Who's
// booked a room". Seed: a couples trip, 2 guests. A group trip is unchanged.
import { test, expect } from './fixtures.mjs';
import { groupBooked, coupleBooked, bootCockpit, bodyText } from './lodgingFixesSeed.mjs';

const GROUPISH = /group|block|headcount|who.s booked/i;

test('L5 the couple\'s booked stage has no group, block, headcount or who\'s-booked words', async ({ page }) => {
  await bootCockpit(page, coupleBooked({ guests: [{ id: 'a', name: 'Sam', rsvp: 'yes' }, { id: 'b', name: 'Jordan', rsvp: 'yes' }] }));
  const main = await page.locator('.lc-wrap').innerText();
  expect(main.replace(/\s+/g, ' ')).not.toMatch(GROUPISH);
  // aria labels read aloud count too
  const labels = await page.evaluate(() => [...document.querySelectorAll('.lc-wrap [aria-label]')].map((e) => e.getAttribute('aria-label')).join(' | '));
  expect(labels).not.toMatch(GROUPISH);
});

test('L5 a group trip keeps its group words', async ({ page }) => {
  await bootCockpit(page, groupBooked({ lodgingOptions: [], lodging: { hotelName: 'The Grand Hotel', from: 'typed off the confirmation', code: 'G1', totalCost: 3200 },
    foodChoices: { dest_lodging: 'A room block I guarantee fills' }, guests: [{ id: 'a', name: 'Sam', rsvp: 'yes' }] }));
  const t = await bodyText(page);
  // 12/15/2026 owner rule: never a search link in place of a contact. The stay's number is typed (Who to call) and the Bookings contact block holds the add control.
  expect(t).not.toMatch(/Find their group sales desk|Find their number/);
  expect(t).toMatch(/Save who to call/);
  expect(t).toMatch(/Final headcount due/);
  expect(t).toMatch(/WHAT THE GROUP GETS TOLD/i);
});
