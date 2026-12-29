// ─── ONE HELPER MESSAGE, ONE SHEET (owner, 12/18/2026) ──────────────────────
// "where are all of the place that a helper is added and sent email. we have inconsistent ways to email.
//  looks like some have comms and some dont and 1 email isn't personalized. all should be using single source
//  and capable of send to the individual what they are helping with or bring etc"
//
// Every door that writes to a helper opens the SAME comms sheet on the ONE message (doItForMe.draftHelperMessage):
//   · Text goes to the helper's own number when the plan has one;
//   · an Email button appears only when the helper has an address, and sends the words the host READ;
//   · a handoff or send is recorded under that helper, so it lands under "Helpers" in Messages;
//   · their confirm link is made first; when it can't be, the draft opens without it and says so.
// The sheet's words are pinned in jest (draftHelperMessage.test.js); the server's refusals in pytest. Here: the shipped UI.
// The mint, the email and the Messages read are mocked at fake hosts; nothing real is sent. All names are synthetic.
import { test, expect, sheetSettled, openSectionByName, revealChecklistStep, openPartMore } from './fixtures.mjs';
import { boot, storedLedger, codeFor } from './helperSheetFixture.mjs';

const openChecklist = async (page, taskText) => {
  await openSectionByName(page, 'Your checklist');
  await sheetSettled(page);
  await revealChecklistStep(page, taskText);
};
const sendDoor = (page, first) => page.getByRole('button', { name: `Send ${first} their job`, exact: true });
const draft = (page) => page.locator('textarea.draft-body');
const emailButton = (page) => page.locator('[data-helper-email]');

test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); });

test('a helper with a phone AND an email: their words, their link, Text to their number, Email with the words the host read', async ({ page }) => {
  const calls = await boot(page);
  await openChecklist(page, 'Bring folding chairs');
  await sendDoor(page, 'Jordan').click();
  await expect(draft(page)).toBeVisible();
  expect(calls.mint).toEqual([{ helper_name: 'Jordan Avery', helper_id: 'g-jordan' }]);

  const words = await draft(page).inputValue();
  expect(words).toContain('Quick confirm for Friendsgiving at Pine Street');
  expect(words).toContain('Hi Jordan — you’re helping out on');
  expect(words).toContain('Bring folding chairs');
  expect(words).toContain('Unlock the hall — 3:00 PM');             // their own time, from the run of show
  expect(words).toContain('“I can do it”');
  expect(words).toContain('?helper=' + codeFor('Jordan Avery'));
  expect(words).not.toContain('Sam');
  expect(words).not.toMatch(/\bsent\b|delivered/i);
  expect((words.match(/12 Pine Street/g) || []).length).toBe(1);

  // Text goes to THEIR number, with the words the host sees.
  const text = page.locator('a[data-contact="text"]');
  const href = await text.getAttribute('href');
  expect(href.startsWith('sms:5550100101?&body=')).toBe(true);
  expect(decodeURIComponent(href.split('&body=')[1])).toBe(words);

  // Email names the act and the person, and the words the host READ are what goes.
  await expect(emailButton(page)).toHaveText('Email Jordan their job');
  const edited = words.replace('Hi Jordan —', 'Hi Jordan, (edited by the host) —');
  await draft(page).fill(edited);
  await emailButton(page).click();
  await expect(page.locator('.helper-email-line')).toHaveText('Emailed — the email service accepted it. Delivery shows in Messages.');
  expect(calls.email).toHaveLength(1);
  expect(calls.email[0].helper_name).toBe('Jordan Avery');
  expect(calls.email[0].helper_id).toBe('g-jordan');
  expect(calls.email[0].subject).toBe('Quick confirm for Friendsgiving at Pine Street');
  expect(calls.email[0].body).toContain('(edited by the host)');
  expect(calls.email[0].body).toContain('Bring folding chairs');
  expect(calls.email[0].body).not.toContain('Quick confirm for');     // the subject rides as the subject, not line one
  expect(Object.keys(calls.email[0]).sort()).toEqual(['body', 'helper_id', 'helper_name', 'subject']);   // never an address; the guest's id says which of two same-named guests

  // Recorded ONCE on this device, as the app's own verified send, under THIS helper.
  const led = await storedLedger(page);
  expect(Object.keys(led)).toEqual(['Jordan Avery’s job']);
  expect(led['Jordan Avery’s job']).toMatchObject({ status: 'accepted', attested: false, channel: 'email', to: 'jordan.helper@example.test', about: { kind: 'helper', id: 'g-jordan' } });
  await expect(emailButton(page)).toBeDisabled();                       // already emailed: not a second one by accident
});

test('a helper with only a phone: Text goes to the number, there is no Email button, and Mark it sent files it under Helpers', async ({ page }) => {
  const calls = await boot(page);
  await openChecklist(page, 'Pick up the ice');
  await sendDoor(page, 'Sam').click();
  await expect(draft(page)).toBeVisible();
  expect(calls.mint).toEqual([{ helper_name: 'Sam Ortiz', helper_id: 'g-sam' }]);
  const words = await draft(page).inputValue();
  expect(words).toContain('Hi Sam —');
  expect(words).toContain('Pick up the ice');
  expect(words).not.toContain('Bring folding chairs');
  expect(await page.locator('a[data-contact="text"]').getAttribute('href')).toMatch(/^sms:5550100102\?&body=/);
  await expect(emailButton(page)).toHaveCount(0);
  expect(calls.email).toEqual([]);

  // The Text tap opens their composer and records that the host handed it off: nothing says "sent".
  await page.locator('a[data-contact="text"]').click();
  expect(await page.evaluate(() => window.__smsOpened.length)).toBe(1);
  const led = await storedLedger(page);
  expect(led['Sam Ortiz’s job']).toMatchObject({ status: 'handed_off', attested: true, channel: 'sms', about: { kind: 'helper', id: 'g-sam' } });
});

test('a helper with neither: the text opens with no recipient, there is no Email button, and Mark it sent still files it under them', async ({ page }) => {
  const calls = await boot(page);
  await openChecklist(page, 'Set out the cups');
  await sendDoor(page, 'Taylor').click();
  await expect(draft(page)).toBeVisible();
  expect(await page.locator('a[data-contact="text"]').getAttribute('href')).toMatch(/^sms:\?&body=/);
  await expect(emailButton(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Mark it sent — I sent it myself' }).click();
  const led = await storedLedger(page);
  expect(led['Taylor Brooks’s job']).toMatchObject({ status: 'handed_off', attested: true, channel: 'other', about: { kind: 'helper', id: 'g-taylor' } });
  expect(calls.email).toEqual([]);
});

test('a link that cannot be made: the draft opens WITHOUT it, says so, and never claims one', async ({ page }) => {
  const calls = await boot(page, { mint: 500 });
  await openChecklist(page, 'Bring folding chairs');
  await sendDoor(page, 'Jordan').click();
  await expect(draft(page)).toBeVisible();
  expect(calls.mint.length).toBeGreaterThan(0);
  const words = await draft(page).inputValue();
  expect(words).not.toMatch(/helper=|I can do it|https?:/);
  expect(words).toContain('Can you confirm you’re still good for these?');
  await expect(page.locator('.sheet').last()).toContainText('Couldn’t make Jordan’s link just now. This message goes without it.');
});

test('signed out: the draft still opens, says it can’t make the link, and offers no Email button', async ({ page }) => {
  const calls = await boot(page, { signedIn: false, mint: 401 });
  await openChecklist(page, 'Bring folding chairs');
  await sendDoor(page, 'Jordan').click();
  await expect(draft(page)).toBeVisible();
  await expect(page.locator('.sheet').last()).toContainText('Sign in to make Jordan’s link. This message goes without it.');
  await expect(emailButton(page)).toHaveCount(0);
  expect(calls.email).toEqual([]);
});

test('"Draft helper messages" is the same sheet: the first helper opens, the next one waits its turn with its own link', async ({ page }) => {
  const calls = await boot(page);
  // UPDATED 12/28/2026 (HELPERS.md): the messages are on Helpers, under More.
  await openSectionByName(page, 'Helpers');
  await sheetSettled(page);
  await page.locator('[data-view="helpers"] .pageacts').getByRole('button', { name: 'More' }).click();
  await page.locator('[data-helper-draft]').click();
  await expect(draft(page)).toBeVisible();
  const first = await draft(page).inputValue();
  expect(first).toMatch(/Hi (Jordan|Sam|Taylor) —/);
  expect(calls.mint).toHaveLength(1);                                   // only the one in front of the host
  const next = page.getByRole('button', { name: /^Next: .* \(2 left\)/ });
  await expect(next).toBeVisible();
  await next.click();
  await expect.poll(() => calls.mint.length).toBe(2);
  await expect.poll(() => draft(page).inputValue()).not.toBe(first);   // the sheet swaps once the next link is made
  const second = await draft(page).inputValue();
  const hi = (t) => (t.match(/Hi (\w+) —/) || [])[1];
  expect(hi(second)).toBeTruthy();
  expect(hi(second)).not.toBe(hi(first));                               // a different person, their own words
});

test('a failed email says so in place, and records it as failed, never as accepted', async ({ page }) => {
  const calls = await boot(page, { email: { status: 200, json: { ok: false, status: 'failed', message_id: '1' } } });
  await openChecklist(page, 'Bring folding chairs');
  await sendDoor(page, 'Jordan').click();
  await emailButton(page).click();
  const line = page.locator('.helper-email-line');
  await expect(line).toHaveText('The email service didn’t take it. The email didn’t go out.');
  await expect(line).toHaveAttribute('role', 'alert');
  expect(calls.email).toHaveLength(1);
  const led = await storedLedger(page);
  expect(led['Jordan Avery’s job']).toMatchObject({ status: 'failed', attested: false });
  await expect(emailButton(page)).toBeEnabled();                        // a failed send left nothing behind: try again
});

test('Messages lists an emailed helper ONCE, from the server’s answer, with their own reply on that row', async ({ page }) => {
  const sent = { cohosts: null, emails: [{ id: 'm1', created_at: new Date().toISOString(), delivery: { intent: 'email', kind: 'helper', status: 'email-delivered', recipient_email: 'jordan.helper@example.test', recipient_name: 'Jordan Avery', subject: 'Quick confirm for Friendsgiving at Pine Street' } }] };
  const ledger = { 'Jordan Avery’s job': { status: 'accepted', attested: false, channel: 'email', at: new Date().toISOString(), to: 'jordan.helper@example.test', about: { kind: 'helper', id: 'g-jordan' } } };
  await boot(page, { sent, ledger, query: '&parts=old' });
  await openSectionByName(page, 'Messages');
  await sheetSettled(page);
  const sheet = page.locator('[data-messages]');
  await expect(sheet).toBeVisible();
  const rows = sheet.locator('[data-message]').filter({ hasText: 'Jordan Avery' });
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Delivered');
  await expect(rows.first()).toContainText('by email');
});

test('on a tablet the sheet scrolls and the Email button can be reached and tapped inside it', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  const calls = await boot(page);
  await openChecklist(page, 'Bring folding chairs');
  await sendDoor(page, 'Jordan').click();
  await expect(draft(page)).toBeVisible();
  await emailButton(page).scrollIntoViewIfNeeded();
  const box = await emailButton(page).boundingBox();
  const sheet = await page.locator('.sheet').last().boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(sheet.y);
  expect(box.y + box.height).toBeLessThanOrEqual(sheet.y + sheet.height + 1);
  await emailButton(page).click();
  await expect(page.locator('.helper-email-line')).toContainText('Emailed');
  expect(calls.email).toHaveLength(1);
});

// ─── THE HELPER SHEET IN THE DEPTH LOOK (owner, 12/18/2026: "doesn't look like the neumorphic design") ──────
// Email is the sheet's one primary key and is in view WITHOUT scrolling on a phone and a tablet, in the plain look and
// behind ?neu=1; Voice is one compact key that opens its list; and re-voicing keeps the helper's name, jobs and link.
for (const neu of [false, true]) {
  for (const [w, h] of [[390, 844], [820, 1180]]) {
    test(`the Email key is in view without scrolling at ${w}x${h}${neu ? ' (depth look)' : ''}, Voice is one key, and re-voicing keeps the facts`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      const calls = await boot(page, { neu });
      await openChecklist(page, 'Bring folding chairs');
      await sendDoor(page, 'Jordan').click();
      await expect(draft(page)).toBeVisible();
      await sheetSettled(page);
      const key = emailButton(page);
      await expect(key).toBeVisible();
      const box = await key.boundingBox();
      const sheet = await page.locator('.sheet').last().boundingBox();
      expect(box.y + box.height, 'Email key bottom vs the viewport').toBeLessThanOrEqual(h);
      expect(box.y + box.height, 'Email key bottom vs the sheet').toBeLessThanOrEqual(sheet.y + sheet.height);
      expect(box.height).toBeGreaterThanOrEqual(44);
      // Voice: one compact key, its list shut until asked.
      const voice = page.locator('[data-helper-voice]');
      await expect(voice).toHaveAttribute('data-helper-voice', 'shut');
      await expect(voice.getByRole('radio').first()).toBeHidden();
      const vkey = voice.locator('.hd-voice-key');
      expect((await vkey.boundingBox()).height).toBeLessThan(80);
      await vkey.click();
      await expect(voice).toHaveAttribute('data-helper-voice', 'open');
      await voice.getByRole('radio', { name: 'Warmer' }).click();
      const words = await draft(page).inputValue();
      expect(words).toContain('Hi Jordan');
      expect(words).toContain('Bring folding chairs');
      expect(words).toContain('Unlock the hall — 3:00 PM');
      expect(words).toContain('?helper=' + codeFor('Jordan Avery'));
      expect(words).not.toMatch(/\b(friends|guests|everyone)\b/i);
      expect(calls.email).toEqual([]);
    });
  }
}
