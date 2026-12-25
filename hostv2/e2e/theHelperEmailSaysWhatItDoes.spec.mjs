// ─── THE HELPER EMAIL SAYS WHAT IT DOES (owner, 11/20/2026; moved to the one sheet 12/18/2026) ──────────────
//
// "There will be a branded envelope too" (the helper ask). A helper with an email saved on the plan gets
// "Email Jordan their job" on the ONE comms sheet every helper door opens (owner, 12/18/2026: "single source"):
// the host's reviewed words go to the server, which sends them in the invite's frame (backend
// helper_link.email_helper_job) and records them for Messages. The button names the act, shows its wait, and a
// refusal or a failure in place; "Emailed" appears only when the server reports the email service accepted it —
// never "Sent" (UX_07). The words are pinned in jest (src/lib/api/__tests__/helperEmail.test.js); this drives the
// shipped sheet. The API is mocked at the rsvpsync bundle's fake host (a signed-in host). Everything is synthetic.
import { test, expect, sheetSettled, openSectionByName, revealChecklistStep } from './fixtures.mjs';
import { boot } from './helperSheetFixture.mjs';

const open = async (page, answer) => {
  let release;
  const held = new Promise((r) => { release = r; });
  const calls = await boot(page, { email: async () => { await held; return answer; } });
  await openSectionByName(page, 'Your checklist');
  await sheetSettled(page);
  await revealChecklistStep(page, 'Bring folding chairs');
  await page.getByRole('button', { name: 'Send Jordan their job', exact: true }).click();
  await expect(page.locator('textarea.draft-body')).toBeVisible();
  return { calls, release };
};

const button = (page) => page.locator('[data-helper-email]');
const tracked = (page) => page.evaluate(() => (window.__NGW_TRACK__ || []).filter((t) => t.event === 'helper_email_sent'));

test('it says what it does, shows its wait, and says "Emailed" only once the server accepted it', async ({ page }) => {
  const { calls, release } = await open(page, { status: 200, json: { ok: true, status: 'accepted', message_id: '1' } });
  await expect(button(page)).toHaveText('Email Jordan their job');
  await button(page).click();
  // The wait, in place, and one send at a time.
  await expect(button(page)).toHaveText('Emailing Jordan…');
  await expect(button(page)).toBeDisabled();
  await expect(page.locator('.helper-email-line')).toHaveCount(0);
  release();
  const line = page.locator('.helper-email-line');
  await expect(line).toHaveText('Emailed — the email service accepted it. Delivery shows in Messages.');
  await expect(line).toHaveAttribute('role', 'status');
  // The client sent the words the host reviewed under the helper's name; the server finds the address.
  expect(calls.email).toHaveLength(1);
  expect(Object.keys(calls.email[0]).sort()).toEqual(['body', 'helper_id', 'helper_name', 'subject']);
  expect(calls.email[0].helper_name).toBe('Jordan Avery');
  expect(calls.email[0].helper_id).toBe('g-jordan');
  // Counted (11/20/2026): ok only, never who.
  expect(await tracked(page)).toEqual([{ event: 'helper_email_sent', ok: true }]);
  await expect(page.locator('.sheet').last().getByText(/\bSent\b/)).toHaveCount(0);
});

test('a failure shows in place and never says "Emailed" or "Sent"', async ({ page }) => {
  const { release } = await open(page, { status: 200, json: { ok: false, status: 'failed', message_id: '1' } });
  await button(page).click();
  await expect(button(page)).toHaveText('Emailing Jordan…');
  release();
  const line = page.locator('.helper-email-line');
  await expect(line).toHaveText('The email service didn’t take it. The email didn’t go out.');
  await expect(line).toHaveAttribute('role', 'alert');
  await expect(button(page)).toHaveText('Email Jordan their job');
  await expect(page.locator('.sheet').last().getByText(/Emailed —|\bSent\b/)).toHaveCount(0);
  expect(await tracked(page)).toEqual([{ event: 'helper_email_sent', ok: false, reason: 'refused' }]);
});

test('the day’s cap is a refusal said plainly, in place', async ({ page }) => {
  const { release } = await open(page, { status: 429, json: { detail: 'This event has sent its email for today.' } });
  await button(page).click();
  release();
  await expect(page.locator('.helper-email-line'))
    .toHaveText('This event has sent its email for today. Try again tomorrow. The email didn’t go out.');
  expect(await tracked(page)).toEqual([{ event: 'helper_email_sent', ok: false, reason: 'capped' }]);
  await expect(page.locator('.sheet').last().getByText(/Emailed —|\bSent\b/)).toHaveCount(0);
});
