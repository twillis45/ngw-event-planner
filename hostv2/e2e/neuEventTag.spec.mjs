// SO8 · The tag, offered and never pushed (?neu=1): suggestion keys that say where each came from, "Type my own", "No tag" once one is on,
// and the line that rides on the invite and the recap, word for word from hashtagLine. Nothing says a tag is unused. Mobile only; not red-proofed.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName, openPartMore } from './fixtures.mjs';

const EVENT = {
  id: 'ht-e2e', name: 'Vida’s Friendsgiving', type: 'friendsgiving', createdAt: '2026-11-01',
  guestMode: 'list', venue: 'Pine Street Commons', startTime: '16:00', startTimeSource: 'host', hostName: 'Vida Ramos',
  guests: [{ id: 'g1', name: 'Ana Ruiz', rsvp: 'Yes' }], vendors: [], budget: [], timeline: [],
};

const boot = (page, extra = {}) => page.addInitScript(([ev, iso]) => {
  localStorage.setItem('ngw-events', JSON.stringify([{ ...ev, date: iso }]));
  localStorage.setItem('ngw-hostv2-last-event', ev.id);
  localStorage.setItem('ngw-v2-splash-seen', '1');
  localStorage.setItem('ngw-welcomed', '1');
  localStorage.setItem('ngw-v2-welcomed', '1');
  localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
}, [{ ...EVENT, ...extra }, '2026-11-26']);

// The event as the app stored it: the base list plus this event's patch layer.
const stored = (page) => page.evaluate(() => {
  const base = (JSON.parse(localStorage.getItem('ngw-events') || '[]') || []).find((e) => e.id === 'ht-e2e') || {};
  let patch = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.includes('ht-e2e') && k.includes('patch')) { try { patch = { ...patch, ...JSON.parse(localStorage.getItem(k)) }; } catch { /* not json */ } }
  }
  return { ...base, ...patch };
});

const openIdentity = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?elegant=1&neu=1');
  await settled(page);
  // "Make it yours" is the identity sheet; reach it the way a host does.
  const door = page.getByRole('button', { name: /Make it yours/ }).first();
  if (await door.count()) await door.click();
  else {
    await openSectionByName(page, 'Make it yours');
  }
  // "Make it yours" opens its part page since the flip (#417); the sheet is its ⋯.
  await openPartMore(page, 'meaning', 'All five on one page');
  await sheetSettled(page);
  await expect(page.locator('#sheet-title')).toHaveText('Make it yours');
  return page.locator('[data-event-hashtag]');
};


test('SO8 pick one, see the line, type your own, No tag', async ({ page }) => {
  await boot(page);
  const box = await openIdentity(page);
  await box.scrollIntoViewIfNeeded();
  await expect(box.locator('.neu-tag-title')).toHaveText('Pick one');
  await expect(box).not.toContainText(/\bavailable\b|\bunused\b|not taken|is free/i);
  const picks = box.locator('[data-hashtag-suggestion]');
  expect(await picks.count()).toBeGreaterThan(0);
  const first = (await picks.first().locator('b').innerText()).trim();
  await expect(box.locator('[data-tag-line] small')).toHaveText('Sharing photos from the day? Tag them ' + first + '.');
  for (const h of await box.locator('.neu-tag-key').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
  await picks.first().click();
  await expect(box.locator('.neu-tag-title')).toHaveText('Your tag');
  await expect(box.locator('.neu-tag-key[aria-pressed="true"] b')).toHaveText(first);
  expect((await stored(page)).hashtag).toBe(first);
  await box.getByRole('button', { name: /^Type my own/ }).click();
  await box.getByRole('textbox', { name: 'Your own hashtag' }).fill('vida’s friends giving!');
  await box.getByRole('button', { name: 'Use #VidasFriendsGiving', exact: true }).click();
  expect((await stored(page)).hashtag).toBe('#VidasFriendsGiving');
  await box.locator('[data-hashtag-remove]').click();
  expect((await stored(page)).hashtag || '').toBe('');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
