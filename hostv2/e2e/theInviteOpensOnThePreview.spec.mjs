// ─── YOUR INVITE OPENS ON THE PREVIEW (owner-approved invite renders, frames
// 1, 2 and 7a, 12/4/2026) ────────────────────────────────────────────────────
// Measured on main (a8b0d70) at 390: the preview started 774px down, below the
// bottom bar. After (frame 1): the page guests open comes first, 240px high,
// at about 108px; then Message, Rules and Design as one row each, Copy as its
// own row, and one lit button, the send (here "Invite 3 new guests").
// Frame 2: a gap is fixed in its row. A suggested hour is confirmed with one
// tap ("That's right"; it took 5 through two Date & time screens), and the
// saved line says so with Undo. Send stays off, with the reason above it.
// Frame 7a: the rules have one home, the Rules page, one row per rule with its
// answer, the reply-by date included; the design page no longer holds it.
// Every text this page adds is measured at 4.5:1 or better, every row 44px.
// Signed out, made-up names, @example.com, 555-01XX. Nothing is sent.
import fs from 'node:fs';
import { test, expect, settled, dateIn, contrastOf, partTitle } from './fixtures.mjs';

const SEED = JSON.parse(fs.readFileSync(new URL('../../src/lib/__tests__/fixtures/guestsAuditSeed.json', import.meta.url), 'utf8'));
// inviteStyle 'auto' is the render's "Match my event"; a plan with none reads
// "Today’s cream" (lib/inviteTone inviteStyleLabel), the code's fact.
const READY = { ...SEED.plan, date: dateIn(16), rsvpDeadline: dateIn(8), inviteStyle: 'auto' };
const kit = (page) => page.locator('[data-guests-kit="invite"]');
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const SHORT = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
// The seed (11/24 send, 3 guests added since) is the late case: its line sits
// under the rows, so the preview is still first.
const LONG = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

const open = async (page, ev, { w = 390, h = 844, theme = 'dark' } = {}) => {
  await page.setViewportSize({ width: w, height: h });
  // Nothing leaves: any write to the network is refused.
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [ev, theme]);
  await page.goto('?elegant=1&open=invite');
  await settled(page);
  await expect(partTitle(page)).toHaveText('Your invite', { timeout: 10_000 });
  await page.waitForTimeout(400);
};
// The enabled lit buttons a host can see on the page and its bar.
const lit = (page) => kit(page).locator('.primary:visible:not([disabled])');
const reads = async (loc) => { const c = await contrastOf(loc); expect(c.ratio, JSON.stringify(c)).toBeGreaterThanOrEqual(c.need); return c.ratio; };

for (const theme of ['dark', 'light']) {
  test(`${theme} at 390: the preview comes first, then Message, Rules and Design, and one lit Send`, async ({ page }) => {
    await open(page, READY, { theme });
    const frame = kit(page).locator('[data-preview-frame]');
    const box = await frame.boundingBox();
    test.info().annotations.push({ type: 'preview-top', description: `${theme}: ${Math.round(box.y)}px, ${Math.round(box.height)}px high` });
    expect(box.y).toBeLessThanOrEqual(120);
    expect(Math.round(box.height)).toBe(240);
    // The rows, in the render's order, each with its answer.
    const rows = kit(page).locator('[data-invite-row]');
    await expect(rows).toHaveCount(3);
    expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-invite-row')))).toEqual(['message', 'rules', 'design']);
    await expect(rows.nth(0).locator('.nm')).toHaveText(/^Message\s*As written$/);
    await expect(rows.nth(1).locator('.nm')).toHaveText(new RegExp(`^Rules\\s*Plus-ones yes · Kids yes · Replies by ${SHORT(READY.rsvpDeadline)}$`));
    await expect(rows.nth(2).locator('.nm')).toHaveText(/^Design\s*Match my event$/);
    // The preview sits above the rows, and the rows above Copy.
    const firstRow = await rows.nth(0).boundingBox();
    expect(firstRow.y).toBeGreaterThan(box.y + box.height);
    const copy = kit(page).locator('[data-copy-invite]');
    expect((await copy.boundingBox()).y).toBeGreaterThan((await rows.nth(2).boundingBox()).y);
    // One lit button on the screen: Send. The seed went out on 11/24 and 3 guests
    // were added since, so the send names them (lib/guestRows lateInvite).
    await expect(lit(page)).toHaveCount(1);
    await expect(lit(page)).toHaveText('Invite 3 new guests');
    await expect(kit(page).locator('[data-open-send]')).toHaveText('Invite 3 new guests');
    // Measured: every row 44px or more, every word 4.5:1 or better.
    const ratios = [];
    for (let i = 0; i < 3; i++) {
      expect((await rows.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(44);
      ratios.push(await reads(rows.nth(i).locator('.nm').first()), await reads(rows.nth(i).locator('.nm small')));
    }
    ratios.push(await reads(kit(page).locator('[data-preview-note]')), await reads(lit(page)));
    test.info().annotations.push({ type: 'contrast', description: `${theme}: lowest ${Math.min(...ratios)}` });
  });
}

test('the rules have one home: the Rules page, one row each, the reply-by date included', async ({ page }) => {
  await open(page, READY);
  // Nothing on Your invite edits a rule.
  await expect(kit(page).getByRole('group', { name: 'Kids' })).toHaveCount(0);
  await kit(page).locator('[data-invite-row="rules"]').click();
  await expect(partTitle(page)).toHaveText('Rules');
  const rules = page.locator('[data-guests-kit="invite-rules"] [data-rule]');
  expect(await rules.evaluateAll((els) => els.map((e) => [e.getAttribute('data-rule'), e.querySelector('.nm').innerText.trim(), e.querySelector('.val').innerText.trim()])))
    .toEqual([['plus', 'Plus-ones', 'Welcome'], ['kids', 'Kids', 'Welcome'], ['addr', 'Mailing addresses', 'Not asked'], ['gift', 'Gifts', 'None'], ['reply', 'Replies by', LONG(READY.rsvpDeadline)]]);
  for (let i = 0; i < 5; i++) {
    expect((await rules.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(44);
    await reads(rules.nth(i).locator('.nm')); await reads(rules.nth(i).locator('.val'));
  }
  await expect(page.locator('[data-guests-kit="invite-rules"] .primary:visible:not([disabled])')).toHaveCount(0);
  // A row opens its picker; a pick saves through the shared edit and closes it.
  await page.locator('[data-rule="kids"]').click();
  const picker = page.getByRole('dialog', { name: 'Kids' });
  await picker.getByRole('radio', { name: 'Adults only' }).click();
  await expect(picker).toHaveCount(0);
  await expect.poll(async () => (await saved(page)).kidsPolicy).toBe('adults_only');
  await expect(page.locator('[data-rule="kids"] .val')).toHaveText('Adults only');
  // The reply-by date is edited here.
  await page.locator('[data-rule="reply"]').click();
  const reply = page.getByRole('dialog', { name: 'Replies by' });
  await reply.getByLabel('Replies by').fill(dateIn(6));
  await expect.poll(async () => (await saved(page)).rsvpDeadline).toBe(dateIn(6));
  // Moved from theInviteDesignDoorOpensTheKit: Take it off clears it, and a date
  // after the party is refused and says why.
  await reply.locator('[data-reply-by-clear]').click();
  await expect.poll(async () => (await saved(page)).rsvpDeadline).toBe(null);
  await reply.getByLabel('Replies by').fill(dateIn(25));
  await expect(reply.locator('[data-reply-by-problem]')).toHaveText('Replies need to be in before the party. Pick an earlier date.');
  expect((await saved(page)).rsvpDeadline).toBe(null);
  await reply.getByLabel('Replies by').fill(dateIn(6));
  await expect.poll(async () => (await saved(page)).rsvpDeadline).toBe(dateIn(6));
  await reply.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('[data-rule="reply"] .val')).toHaveText(LONG(dateIn(6)));
  // Back on Your invite, the row sums the new answers up.
  await page.locator('[data-guests-kit="invite-rules"] .backbtn').click();
  await expect(kit(page).locator('[data-invite-row="rules"] .nm small')).toHaveText(`Plus-ones yes · Adults only · Replies by ${SHORT(dateIn(6))}`);
  // And the design page no longer holds the reply-by date.
  await kit(page).locator('[data-invite-row="design"]').click();
  await expect(partTitle(page)).toHaveText('Design your invite');
  await expect(page.locator('[data-guests-kit="invite-design"] [data-reply-by]')).toHaveCount(0);
});

test('a suggested hour is confirmed in its row with one tap, and Undo puts it back', async ({ page }) => {
  await open(page, { ...READY, startTimeSource: 'derived' });
  const time = kit(page).locator('[data-gap="time"]');
  await expect(time).toContainText('Not confirmed');
  await expect(time.locator('[data-time-suggested]')).toHaveText('We suggested 6:00 PM. Guests won’t see an hour until you say it’s right.');
  await reads(time.locator('[data-time-suggested]'));
  // Send is off, and says why above itself.
  await expect(kit(page).locator('[data-open-send]')).toBeDisabled();
  await expect(kit(page).locator('[data-send-why]')).toHaveText('1 thing above before it can go out.');
  await reads(kit(page).locator('[data-send-why]'));
  // The lit button is the fix.
  await expect(lit(page)).toHaveCount(1);
  await expect(lit(page)).toHaveText('That’s right');
  expect((await lit(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await reads(lit(page));
  // One tap.
  await lit(page).click();
  await expect.poll(async () => (await saved(page)).startTimeSource).toBe('host');
  expect((await saved(page)).startTime).toBe('18:00');
  const line = kit(page).locator('[data-done]');
  await expect(line).toContainText('Time confirmed: 6:00 PM.');
  await reads(line);
  // Nothing is missing now: Send is the lit button.
  await expect(kit(page).locator('[data-invite-check]')).toHaveCount(0);
  await expect(lit(page)).toHaveText('Invite 3 new guests');
  await expect(kit(page).locator('[data-open-send]')).toBeEnabled();
  await line.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await saved(page)).startTimeSource).toBe('derived');
  await expect(kit(page).locator('[data-gap="time"]')).toContainText('Not confirmed');
});

test('the Message row opens the words, and reads "Your own words" once she has edited them', async ({ page }) => {
  await open(page, { ...READY, inviteMessageDraft: { body: 'Come eat with us. [your reply link goes here]', voice: 'as-written', edited: true, line: '', savedAt: '2026-12-04T10:00:00Z' } });
  await expect(kit(page).locator('[data-invite-row="message"] .nm small')).toHaveText('Your own words');
  await kit(page).locator('[data-invite-row="message"]').click();
  await expect(partTitle(page)).toHaveText('Message');
  const msg = page.locator('[data-guests-kit="invite-message"]');
  await expect(msg.locator('[data-message]')).toHaveText('Come eat with us. [your reply link goes here]');
  await expect(msg.locator('[data-own-words]')).toHaveText('Your own words');
});

test('a missing place is typed in its row and saved through the one typed-place rule', async ({ page }) => {
  const noPlace = { ...READY, venueKind: '', venueAddress: '', venueCity: '', venue: '' };
  await open(page, noPlace);
  const row = kit(page).locator('[data-gap="place"]');
  await expect(row).toContainText('Missing');
  await expect(kit(page).locator('[data-open-send]')).toBeDisabled();
  // Nothing is lit until there is something to save.
  await expect(lit(page)).toHaveCount(0);
  await row.getByLabel('Where it is').fill('The Barn at Elm Farm');
  await expect(lit(page)).toHaveCount(1);
  await expect(lit(page)).toHaveText('Save');
  expect((await lit(page).boundingBox()).height).toBeGreaterThanOrEqual(44);
  await reads(lit(page));
  await lit(page).click();
  await expect.poll(async () => (await saved(page)).venue).toBe('The Barn at Elm Farm');
  await expect(kit(page).locator('[data-done]')).toContainText('Venue on the plan');
  await expect(kit(page).locator('[data-invite-check]')).toHaveCount(0);
  await expect(kit(page).locator('[data-open-send]')).toBeEnabled();
});

test('Copy with a fact missing says what is missing, and its one lit button goes back to fix it', async ({ page }) => {
  const noPlace = { ...READY, venueKind: '', venueAddress: '', venueCity: '', venue: '' };
  await open(page, noPlace);
  await kit(page).locator('[data-copy-invite] .link').click();
  const sheet = page.getByRole('dialog', { name: 'Copy the invite' });
  await expect(sheet.locator('[data-invite-check] [data-gap="place"]')).toContainText('Missing');
  const go = sheet.locator('.primary:visible:not([disabled])');
  await expect(go).toHaveCount(1);
  await expect(go).toHaveText('Fix them on Your invite');
  expect((await go.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await reads(go);
  await go.click();
  await expect(sheet).toHaveCount(0);
  await expect(kit(page).locator('[data-gap="place"]').getByLabel('Where it is')).toBeVisible();
});
