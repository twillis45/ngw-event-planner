// ─── EMAIL IS OFFERED ONLY AFTER A MINT SUCCEEDED FOR THE HELPER ASKED (review HP2 F3, 12/25/2026) ────────────────
// A helper_id rides with the email. An old backend ignores it and would email the FIRST guest with that name, so the Email key is
// offered only when this draft's mint succeeded for the asked helper (lib/helperJob.helperEmailOffered). A mismatched answer, a 500
// and a 404 each leave Text, Copy and Share and no Email. The success case keeps it. Made-up people, mocked API, nothing sent.
import { test, expect, sheetSettled, openSectionByName, revealChecklistStep } from './fixtures.mjs';
import { boot } from './helperSheetFixture.mjs';

const openDraft = async (page, mint) => {
  const calls = await boot(page, { mint });
  await openSectionByName(page, 'Your checklist');
  await sheetSettled(page);
  await revealChecklistStep(page, 'Bring folding chairs');
  await page.getByRole('button', { name: 'Send Jordan their job', exact: true }).click();
  await expect(page.locator('textarea.draft-body')).toBeVisible();
  return calls;
};
const email = (page) => page.locator('[data-helper-email]');

test('a mint that succeeded for this helper: Email is offered', async ({ page }) => {
  await openDraft(page, 'ok');
  await expect(email(page)).toHaveText('Email Jordan their job');
});

for (const [label, mint] of [['the server answers for another helper (an old backend)', 'mismatch'], ['the mint fails with a 500', 500], ['the helper is not found (404)', 404]]) {
  test(`${label}: no Email key, and the draft still opens`, async ({ page }) => {
    await openDraft(page, mint);
    await expect(page.getByRole('button', { name: /^Email / })).toHaveCount(0);
    await expect(email(page)).toHaveCount(0);
    await expect(page.locator('textarea.draft-body')).toBeVisible();
  });
}
