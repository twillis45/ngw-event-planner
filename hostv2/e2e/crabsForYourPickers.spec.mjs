// ─── CRABS FOR YOUR PICKERS (owner, 12/5/2026) ───────────────────────────────
//
// The crab sheet said "Under" beside a block titled as if the order already
// covered the headcount, and it sized the need from raw pickers while kids were
// in the party. Now one block, "Crabs for your pickers", holds the status: what
// is needed (adults × 4 + kids × 2), the order, and the gap with its Under / On
// target / Over pill. The host sets "Kids picking" with a stepper, and it is
// saved like the picker count.
//
// The app's own sample crab feast with fake numbers: 30 guests, 5 kids, 18
// pickers, one half bushel of large crabs (36). Every request that is not a GET
// is aborted.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = 'my-crab-feast';
const TITLE = 'Crabs for your pickers';

const boot = async (page) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((id) => {
    if (sessionStorage.getItem('seeded')) return; // a reload keeps what the host changed
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-hostv2-patch-' + id, JSON.stringify({
      guestEstimate: 30, kidsCount: 5,
      crabPlan: { crabEatingHeadcount: 18, lines: [{ id: 'cl-h', size: 'large', unit: 'half_bushel', quantity: 1, estimatedCountPerUnit: 36, pricePerUnit: 199 }] },
    }));
  }, EV);
  await page.goto('');
  await settled(page);
};

const openCrabs = async (page) => {
  await openSectionByName(page, PART_NAME.crabs);
  const sheet = page.getByRole('dialog', { name: PART_NAME.crabs });
  await expect(sheet).toBeVisible();
  return sheet;
};

const block = (sheet) => sheet.getByRole('region', { name: TITLE });
const expectBlock = async (sheet, { needed, gap, pill, fix }) => {
  const b = block(sheet);
  await expect(b).toBeVisible();
  await expect(b.getByRole('heading')).toHaveText(TITLE);
  await expect(b.getByTestId('crab-needed')).toHaveText(needed);
  await expect(b.getByTestId('crab-gap')).toHaveText(gap);
  await expect(b.getByTestId('crab-pill')).toHaveText(pill);
  if (fix) await expect(b.getByTestId('crab-fix')).toHaveText(fix);
  else await expect(b.getByTestId('crab-fix')).toHaveCount(0);
};

test('pickers and kids move the need, the gap and the pill; the title never changes', async ({ page }) => {
  await boot(page);
  let sheet = await openCrabs(page);

  // The kids default to the estimate: round(5 × 18 ÷ 30) = 3.
  await expect(sheet.getByLabel('Kids picking', { exact: true })).toHaveValue('3');
  await expectBlock(sheet, {
    needed: '15 adults × about 4 + 3 kids × about 2 = about 66 crabs',
    gap: 'Short about 30', pill: 'Under', fix: '≈ 1 half bushel of large covers it',
  });
  await expect(block(sheet).getByText('About 2 crabs per picker.')).toBeVisible();
  // The status lives in the block only.
  await expect(sheet.getByText(/This covers about/)).toHaveCount(0);
  await expect(sheet.getByText(/Add more if crabs are the main food/)).toHaveCount(0);
  await expect(sheet.getByText(/kids and light eaters don/)).toHaveCount(0);

  // Three more kids: 12 × 4 + 6 × 2 = 60.
  const more = sheet.getByRole('button', { name: 'One more kid' });
  for (let i = 0; i < 3; i++) await more.click();
  await expect(sheet.getByLabel('Kids picking', { exact: true })).toHaveValue('6');
  await expectBlock(sheet, {
    needed: '12 adults × about 4 + 6 kids × about 2 = about 60 crabs',
    gap: 'Short about 24', pill: 'Under', fix: '≈ 2 dozen of large covers it', // 24 is under ¾ of a half bushel
  });

  // Ten pickers, six of them kids: 4 × 4 + 6 × 2 = 28; 36 is on target.
  await sheet.getByLabel('Pickers', { exact: true }).fill('10');
  await expectBlock(sheet, {
    needed: '4 adults × about 4 + 6 kids × about 2 = about 28 crabs',
    gap: 'About right, 8 extra', pill: 'On target',
  });

  // Eight pickers: 2 × 4 + 6 × 2 = 20; 36 is over.
  await sheet.getByLabel('Pickers', { exact: true }).fill('8');
  await expectBlock(sheet, {
    needed: '2 adults × about 4 + 6 kids × about 2 = about 20 crabs',
    gap: 'About 16 extra', pill: 'Over',
  });

  // Kids can't outnumber pickers: the stepper stops at the picker count.
  await sheet.getByLabel('Pickers', { exact: true }).fill('6');
  await expect(sheet.getByLabel('Kids picking', { exact: true })).toHaveValue('6');
  await expect(more).toBeDisabled();

  // Saved like the picker count.
  await page.reload();
  await settled(page);
  sheet = await openCrabs(page);
  await expect(sheet.getByLabel('Pickers', { exact: true })).toHaveValue('6');
  await expect(sheet.getByLabel('Kids picking', { exact: true })).toHaveValue('6');
  await expect(block(sheet).getByRole('heading')).toHaveText(TITLE);
});
