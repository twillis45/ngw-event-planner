// ─── WAVE 2 GROUP C3: MAKE IT YOURS HAS ITS PAGE ─────────────────────────────
// (Wave 2 spec §5, C3; owner approved the renders 12/2/2026: "Approved, keep
// protocol one tap down".) Behind ?parts=new, Make it yours opens as a part
// page: the headline is who it's for once she's said ("For Wanda Mundy"), and
// before that "What matters most about this one?" (owner, 12/2/2026: host
// speak, not "What are we really protecting?"). One question at a time in one
// card, with Skip for now; the bottom button saves it ("Saved. Your plan keeps
// this front and center."). Start to finish: who, why, the moment, the hashtag,
// each answer on its own line under its label; folded below 1440, its own
// column from 1440. The military protocol, the toast and the hashtag are rows
// one tap down on the old sheet, which keeps all five fields. The old sheet
// says the same headline and save line. Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const BASE = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [], vendors: [], guests: [],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  name: 'Dana’s send-off', type: 'Retirement Party',
};
const PLANS = {
  fresh: { ...BASE, id: 'mi-fresh' },
  partial: { ...BASE, id: 'mi-part', honoree: 'Dana Reyes', meaning_why: 'Twenty-two years teaching fourth grade at Maple Street' },
};
const DOOR = 'Make it yours';
const WHAT = 'What matters most about this one?';
const SAVED = 'Saved. Your plan keeps this front and center.';

const boot = async (page, [w, h, shell], ev, flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (typeof e === 'string') localStorage.setItem('ngw-hostv2-last-event', e);
    else { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  // The flip makes new the default (#417), so "without the flag" names the old path.
  await page.goto((flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old') + (shell ? '&shell=new' : ''));
  await settled(page);
};
const openPage = async (page) => {
  await openSectionByName(page, DOOR, { settle: 900 });
  const kit = page.locator('[data-parts-kit="meaning"]');
  await expect(kit).toBeVisible();
  return kit;
};
const pathOf = async (page, kit) => {
  // From 1440 the path is its own column; below, it folds to one row.
  if (page.viewportSize().width >= 1440) {
    await expect(kit.locator('[data-path-aside]')).toBeVisible();
  } else {
    const fold = kit.locator('[data-path-fold] button');
    if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  }
  await expect(kit.locator('[data-path]')).toBeVisible();
  return kit.locator('[data-path]');
};

for (const vp of [[390, 844], [834, 1194], [1024, 768], [1194, 834], [390, 844, true], [1194, 834, true], [1440, 900], [1920, 1080]]) {
  const at = vp[0] + (vp[2] ? ' new shell' : '');

  test(`${at}: without ?parts=new the old sheet opens, in host speak`, async ({ page }) => {
    await boot(page, vp, PLANS.fresh, false);
    await openSectionByName(page, DOOR, { settle: 600 });
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
    await expect(page.locator('#sheet-title')).toHaveText(DOOR);
    const sheet = page.locator('.sheet[role="dialog"]').last();
    await expect(sheet).toContainText(WHAT);
    await expect(sheet).not.toContainText('really protecting');
    await sheet.locator('#mean-honoree').fill('Dana Reyes');
    await sheet.getByRole('button', { name: 'Save it' }).click();
    await expect(page.getByText(SAVED).first()).toBeVisible();
  });

  test(`${at}: a new plan asks one thing at a time, and Save keeps it`, async ({ page }) => {
    await boot(page, vp, PLANS.fresh);
    const kit = await openPage(page);
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText(WHAT);
    const ask = kit.locator('[data-heart-ask]');
    await expect(ask).toHaveAttribute('data-heart-ask', 'honoree');
    await expect(ask.locator('.gk-q')).toHaveText('Who is it for?');
    // One card: the question, the box and Skip together, at section size.
    await expect(ask).toHaveClass(/grp/);
    await expect(ask.locator('.gk-q')).toHaveCSS('font-size', '20px');
    // Skip moves to the next question; nothing is written.
    await ask.getByRole('button', { name: 'Skip for now' }).click();
    await expect(ask).toHaveAttribute('data-heart-ask', 'meaning_why');
    await expect(ask.locator('.gk-q')).toHaveText('Why does this one matter?');
    await ask.locator('textarea').fill('Thirty years of showing up for everyone else');
    await expect(kit.locator('[data-part-action]')).toHaveText('Save');
    await kit.locator('[data-part-action]').click();
    await expect(page.getByText(SAVED).first()).toBeVisible();
    await expect(ask).toHaveAttribute('data-heart-ask', 'must_have_moment');
    // No protocol (not a military retirement) and no toast yet (nothing to draft from).
    await expect(kit.locator('[data-row="protocol"]')).toHaveCount(0);
    await expect(kit.locator('[data-row="tag"]')).toBeVisible();
  });

  test(`${at}: with a name, the headline is who it's for; each answer sits under its step`, async ({ page }) => {
    await boot(page, vp, PLANS.partial);
    const kit = await openPage(page);
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('For Dana Reyes');
    await expect(kit.locator('[data-heart-ask]')).toHaveAttribute('data-heart-ask', 'must_have_moment');
    const path = await pathOf(page, kit);
    await expect(path.locator('[data-step]')).toHaveCount(4);
    await expect(path.locator('[data-step="who"]')).toHaveAttribute('data-state', 'done');
    await expect(path.locator('[data-step="who"] .nm small')).toHaveText('Dana Reyes');
    await expect(path.locator('[data-step="why"] .nm small')).toHaveText(/^Twenty-two years teaching/);
    await expect(path.locator('[data-step="why"] .val')).toHaveCount(0);
    await expect(path.locator('[data-step="moment"]')).toHaveAttribute('data-state', 'now');
    // An unanswered step says its question (the one the card asks), never a placeholder word (12/16/2026).
    await expect(path.locator('[data-step="moment"] .val')).toHaveCount(0);
    await expect(path.locator('[data-step="moment"] .nm small')).toHaveText('What’s the one moment that has to happen?');
    // A step opens the old sheet, which keeps all five.
    await path.locator('[data-step="why"]').click();
    await expect(page.locator('#sheet-title')).toHaveText(DOOR);
    await expect(page.locator('.sheet[role="dialog"]').last().locator('#mean-feeling_words')).toBeVisible();
  });

  test(`${at}: a military retirement keeps its protocol one tap down`, async ({ page }) => {
    await boot(page, vp, 'ev-x-wanda');
    const kit = await openPage(page);
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText('For Wanda Mundy');
    const protocol = kit.locator('[data-row="protocol"]');
    await expect(protocol).toContainText('U.S. Army retirement protocol');
    await expect(kit.locator('[data-row="toast"]')).toContainText('Draft the toast');
    // The ceremony order is not printed on the page.
    await expect(kit).not.toContainText('Presentation (posting) of the Colors');
    await protocol.click();
    await expect(page.locator('#sheet-title')).toHaveText(DOOR);
    await expect(page.locator('.sheet[role="dialog"]').last()).toContainText('Presentation (posting) of the Colors');
  });

  test(`${at}: More opens all five on one page`, async ({ page }) => {
    await boot(page, vp, PLANS.partial);
    const kit = await openPage(page);
    await kit.getByRole('button', { name: 'More' }).click();
    await page.locator('[data-more] [data-row="all"]').click();
    await expect(page.locator('#sheet-title')).toHaveText(DOOR);
    for (const k of ['honoree', 'honoree_story', 'meaning_why', 'feeling_words', 'must_have_moment']) await expect(page.locator('#mean-' + k)).toBeVisible();
  });
}
