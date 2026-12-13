// SD1 · Messages (?neu=1): filter keys with the chosen one pressed in, "Newest first", each message a raised card with its status light, and the
// legend. Same sheet and data as the old look (mocked at the e2e bundle's fake host). Not built: the board's "Written for you / A rain note" card
// (nothing here knows the weather or the plan's gaps). Mobile only; not red-proofed.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const EVENT_ID = 'msgs-e2e';

const EVENT = {
  id: EVENT_ID, name: 'Vida’s Friendsgiving', type: 'Friendsgiving', createdAt: '2026-11-01',
  guestMode: 'list', venue: 'Pine Street Commons', startTime: '16:00', startTimeSource: 'host',
  guestEstimate: 8, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Maya Chen', email: 'maya@example.test' },
    { id: 'g2', name: 'Jordan Ellis', phone: '(410) 555-0102' },
  ],
  vendors: [{ id: 'v1', name: 'Rosa’s Catering', email: 'rosa@example.test' }],
  budget: [],
  // Jordan holds a job, so the helper engine names Jordan a helper (id g2).
  timeline: [{ id: 't1', task: 'Bring the ice', owner: 'Jordan Ellis' }],
};

const LEDGER = {
  // The invite, handed off from the host's own Messages app: host-attested.
  'You’re invited': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T14:00:00.000Z', about: { kind: 'guests' } },
  // Jordan's job, handed off by text with Jordan's link.
  'Jordan Ellis’s job': { status: 'handed_off', attested: true, channel: 'sms', at: '2026-11-20T13:00:00.000Z', about: { kind: 'helper', id: 'g2' } },
};

const SENT = {
  emails: [
    { id: 'm3', created_at: '2026-11-20T16:00:00Z', delivery: JSON.stringify({ intent: 'email', status: 'email-bounced', recipient_email: 'rosa@example.test', recipient_name: 'Rosa’s Catering', subject: 'Can you do 3pm?' }) },
    { id: 'm2', created_at: '2026-11-20T15:00:00Z', delivery: { intent: 'email', status: 'email-delivered', recipient_email: 'maya@example.test', recipient_name: 'Maya Chen', subject: 'You’re invited to Vida’s Friendsgiving', kind: 'invite' } },
    { id: 'c2', created_at: '2026-11-20T12:30:00Z', delivery: { intent: 'cohost_invite', status: 'accepted', recipient_email: 'pending@example.test', subject: 'You’re invited to co-host Vida’s Friendsgiving' } },
    { id: 'c1', created_at: '2026-11-20T12:00:00Z', delivery: { intent: 'cohost_invite', status: 'email-delivered', recipient_email: 'cohost@example.test', subject: 'You’re invited to co-host Vida’s Friendsgiving' } },
  ],
  cohosts: [
    { email: 'cohost@example.test', invited_at: '2026-11-20T12:00:00Z', joined_at: '2026-11-20T12:45:00Z' },
    { email: 'pending@example.test', invited_at: '2026-11-20T12:30:00Z', joined_at: null },
  ],
};

test.use({ timezoneId: 'America/New_York' });

// THE MESSAGES SHEET, ONE RELEASE MORE (#417 flip, 12/4/2026): with the part
// pages on (the default) Messages opens Updates and questions in the Guests kit
// with Everyone on (F-06), its "Everything that went out" read from the same
// timeline (lib/messageTimeline). The sheet's tests below open with ?parts=old.
// The same truths on the default path: "the default path: …" at the foot, plus
// messagesNeverCountWhatTheyCouldntRead (an unreachable history is the note
// alone; an empty one says nothing has gone out) and messagesLiveInUpdates.

const boot = async (page, { ev = EVENT, sent = SENT, status = 200, answers = [], query = '', synced = false } = {}) => {
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 401, json: { detail: 'Sign in' } }));
  await page.route(`${API}/api/events/${ev.id}/communication/sent`, (r) => r.fulfill({ status, json: status === 200 ? sent : { detail: 'Sign in' } }));
  await page.route(`${API}/api/events/${ev.id}/helper-confirmations`, (r) => r.fulfill({ status: 200, json: answers }));
  await page.addInitScript(([e, iso, sync]) => {
    localStorage.setItem('ngw-events', JSON.stringify([{ ...e, date: iso }]));
    if (sync) localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, dateIn(12), synced]);
  await page.goto('?elegant=1' + query);
  await settled(page);
};

const openMessages = async (page) => {
  await openSectionByName(page, 'Messages');
  await sheetSettled(page);
  await expect(page.locator('#sheet-title')).toHaveText('Messages');
  return page.locator('[data-messages]');
};

const row = (sheet, key) => sheet.locator(`[data-message="${key}"]`);


test('SD1 messages in the depth look', async ({ page }) => {
  await boot(page, { query: '&parts=old&neu=1', ev: { ...EVENT, sendLedger: LEDGER, helperLinkIds: ['g2'] },
    answers: [{ helper_key: 'g2', state: 'confirmed', note: null, submitted_at: '2026-11-20T13:30:00Z', updated_at: null }] });
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
  const sheet = await openMessages(page);
  await expect(sheet.locator('[data-msg-sort]')).toHaveText('Newest first');
  await expect(sheet.locator('[data-msg-legend]')).toContainText('Raised: waiting on you. Pressed in: gone, with its true status.');
  const tabs = sheet.locator('.neu-msg-tab');
  expect(await tabs.count()).toBeGreaterThan(2);
  await expect(tabs.first()).toHaveClass(/on/);
  for (const h of await tabs.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
  const cards = sheet.locator('[data-messages-list] > li');
  await expect(cards).toHaveCount(6);
  expect(await cards.first().evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('20px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
