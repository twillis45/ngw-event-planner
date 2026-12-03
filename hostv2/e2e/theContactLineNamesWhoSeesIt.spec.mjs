// ─── THE CONTACT LINE NAMES WHO SEES IT (owner, 12/3/2026, wording A) ───────
// On the reply page, under "How to reach you — optional": "Only your host sees
// it" was wrong when there are co-hosts. The line now names the host and
// anyone hosting with them; with no host name it says "your hosts". The guest
// is a stranger (the invite from the mocked backend). Made-up names; nothing
// is sent.
import { test, expect } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'contact-line-names-0001';
const EVENT = { id: 'ev-contact-line', name: 'Supper at ours', type: 'Dinner Party', date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: CODE, goingCount: 2 };

const open = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: ev } }));
  await page.goto('?rsvp=' + CODE);
  await expect(page.getByRole('radio', { name: /Yes, I.m in/i }).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2600);   // past the staged entrance
  await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
  const label = page.getByText('How to reach you — optional', { exact: true });
  await label.scrollIntoViewIfNeeded();
  return label.locator('xpath=following-sibling::p[1]');
};

test('with a host name: it names her, and anyone hosting with her', async ({ page }) => {
  const line = await open(page, { ...EVENT, hostNames: 'Vida Ramos' });
  await expect(line).toHaveText('Optional. Vida will use this to send you updates and day-of details. Only Vida and anyone hosting with them can see it.');
});

test('with no host name: your host, and your hosts', async ({ page }) => {
  const line = await open(page, EVENT);
  await expect(line).toHaveText('Optional. Your host will use this to send you updates and day-of details. Only your hosts can see it.');
});

// The note under "Send my reply" (InviteV2 replyFoot), the same clause.
const note = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: ev } }));
  await page.goto('?rsvp=' + CODE);
  const p = page.locator('.inv2-delivery').first();
  await expect(p).toBeAttached({ timeout: 15_000 });
  return p;
};

test('the reply note, with a host name: only she and anyone hosting with her see it', async ({ page }) => {
  await expect(await note(page, { ...EVENT, hostNames: 'Vida Ramos' })).toHaveText('Your reply goes straight to your host’s plan — nothing to install, no account. Only Vida and anyone hosting with them see it; the guest list stays private.');
});

test('the reply note, with no host name: only your hosts see it', async ({ page }) => {
  await expect(await note(page, EVENT)).toHaveText('Your reply goes straight to your host’s plan — nothing to install, no account. Only your hosts see it; the guest list stays private.');
});
