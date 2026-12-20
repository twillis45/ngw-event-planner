// ─── THE INVITE WEARS THE HOST'S COLORS (owner-approved palettes, 11/24/2026) ─
//
// Driven in a real browser:
//   · in "Your invite", picking a palette, then an arrangement of it, recolors
//     the live preview: its computed paper, ink and accent change;
//   · after Save, the guest's invite shows the same colors on reload;
//   · "Match my event" resolves by occasion (a Thanksgiving wears Cloud & Clay);
//   · an existing event with a blank inviteStyle still renders today's cream,
//     with the contrast-passing rust.
// Made-up names and places only; every API request is answered here.
import { test, expect, partTitle, withPartsOld, openInviteDesign } from './fixtures.mjs';
import { dateIn, sheetSettled } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

// The tiles in "See them all" are the app's own list of looks (lib/inviteLooks), not a count kept here by hand: 22 with the stocks (12/10/2026),
// 32 once the Deep and bright colors were dealt (NEW_INVITE_COLORS on, owner 12/12/2026).
const { inviteLooks } = await loadRootLib('inviteLooks.js', { bundle: true });

const API = 'https://e2e-mock.invalid';
const CODE = 'invite-colors-code-0000001';
const EVENT = (over = {}) => ({
  id: 'cust-invite-colors', rsvpCode: CODE, name: 'Mom Linda’s Thanksgiving', type: 'Thanksgiving',
  date: dateIn(12), startTime: '18:00', startTimeSource: 'host',
  venueAddress: '42 Elm Ct', venueCity: 'Springfield', venueState: 'VA', venueZip: '22150', hostName: 'Dana Reyes',
  guestEstimate: 12, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [], ...over,
});
const seed = async (page, ev) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.route(`${API}/**`, (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
};
const rgb = (h) => { const x = h.replace('#', ''); return `rgb(${[0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)).join(', ')})`; };

// The sheet's own colors, as the browser computed them.
const colorsIn = (page, scope) => page.evaluate((sel) => {
  const root = sel ? document.querySelector(sel) : document;
  const sheet = root.querySelector('.inv2-sheet');
  const cs = getComputedStyle(sheet);
  return {
    pal: sheet.getAttribute('data-pal'),
    paper: cs.getPropertyValue('--stock-paper').trim().toLowerCase(),
    ink: getComputedStyle(root.querySelector('.inv2-name')).color,
    accent: getComputedStyle(root.querySelector('.inv2-mast')).color,
    background: cs.backgroundImage,
  };
}, scope);

const settledInvite = async (page) => {
  await expect(page.getByRole('radio', { name: /Yes, I.m in/i }).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.inv2 .rv')].every((el) => getComputedStyle(el).opacity === '1')), { timeout: 10_000 }).toBe(true);
};

test('a palette, then an arrangement, recolors the live preview, and the guest sees the same after save', async ({ page }) => {
  await seed(page, EVENT({ inviteStyle: '' }));
  // The old Invite page sheet, kept behind ?parts=old; the same picks on the
  // kit's Design this page (the default) are tested below.
  await page.goto(withPartsOld('?open=invite'));
  await expect(partTitle(page)).toHaveText('Invite page', { timeout: 10_000 });
  await sheetSettled(page);
  const pv = '[data-invite-preview]';
  await expect(page.locator(`${pv} .inv2-sheet`)).toBeVisible();
  const before = await colorsIn(page, pv);
  expect(before.pal).toBe(null);

  const colors = page.getByRole('radiogroup', { name: 'Colors' });
  await expect(colors.getByRole('radio').first()).toHaveAccessibleName(/Match my event/);
  // "Match my event" and eleven palettes (three deep ones added, owner 12/2/2026).
  await expect(colors.getByRole('radio')).toHaveCount(12);
  await colors.getByRole('radio', { name: /Forest & Oxblood/ }).click();
  await expect(page.locator(`${pv} .inv2-sheet`)).toHaveAttribute('data-pal', 'forest-oxblood');
  const forest = await colorsIn(page, pv);
  expect(forest.paper).toBe('#f7f1e3');
  expect(forest.ink).toBe(rgb('#1f3a2c'));
  expect(forest.accent).toBe(rgb('#6e1f26'));
  expect(forest.ink).not.toBe(before.ink);

  const arrange = page.getByRole('radiogroup', { name: 'Arrange' });
  await expect(arrange.getByRole('radio').first()).toHaveAttribute('aria-checked', 'true');
  await arrange.getByRole('radio', { name: 'Arrangement 2' }).click();
  await expect(page.locator(`${pv} .inv2-sheet`)).toHaveAttribute('data-pal', 'forest-oxblood:1');
  const swapped = await colorsIn(page, pv);
  expect(swapped.ink).toBe(rgb('#6e1f26'));      // the oxblood is now the words
  expect(swapped.accent).toBe(rgb('#1f3a2c'));   // and the forest the accent

  await page.getByRole('button', { name: 'Save your invite page' }).click();
  await page.goto('?rsvp=' + CODE);
  await settledInvite(page);
  const guest = await colorsIn(page, null);
  expect(guest).toMatchObject({ pal: 'forest-oxblood:1', paper: '#f7f1e3', ink: swapped.ink, accent: swapped.accent });
  await page.reload();
  await settledInvite(page);
  expect((await colorsIn(page, null)).pal).toBe('forest-oxblood:1');
});

test('"Match my event" dresses a Thanksgiving in Cloud & Clay', async ({ page }) => {
  await seed(page, EVENT({ inviteStyle: 'auto' }));
  await page.goto('?rsvp=' + CODE);
  await settledInvite(page);
  const c = await colorsIn(page, null);
  expect(c.pal).toBe('cloud-clay');
  expect(c.paper).toBe('#fbfaf7');
  expect(c.accent).toBe(rgb('#a3482a'));
});

test('an existing event with a blank inviteStyle still renders today’s cream', async ({ page }) => {
  await seed(page, EVENT({ inviteStyle: '' }));
  await page.goto('?rsvp=' + CODE);
  await settledInvite(page);
  const c = await colorsIn(page, null);
  expect(c.pal).toBe(null);
  expect(c.background).toContain('rgb(249, 244, 234)');   // #f9f4ea, today's paper
  expect(c.accent).toBe(rgb('#9c4426'));                    // the rust that clears 4.5:1
});

// ─── THE SAME PICKS ON THE KIT'S DESIGN THIS PAGE, AS THE LOOKS DECK ────────
// (flip triage, 12/2/2026; owner-approved invite renders, frame r2-1,
// 12/4/2026). The invite door opens the Guests kit's Design this page
// (src/guestsKit/InviteDesignPage.jsx), whose colors are now the Looks deck
// (LooksDeck.jsx): the guest's own page wearing each look, stepped with › (or a
// swipe), and saved with its one lit "Use <look>". Arrange is "Colors ⌄" under
// a palette's card. Red-proofed with the Use write removed.
test('on Design your invite, a look tried on recolors the card, Use saves it, and the guest’s invite wears it', async ({ page }) => {
  await seed(page, EVENT({ inviteStyle: '' }));
  await page.goto('?open=invite');
  await openInviteDesign(page);   // Your invite → Design this page (F-24)
  const frame = page.frameLocator('[data-looks-deck] [data-invite-preview]');
  const framedColors = async () => {
    const h = await frame.locator('.inv2-sheet').elementHandle({ timeout: 10_000 });
    return h.evaluate((sheet) => {
      const cs = getComputedStyle(sheet);
      const doc = sheet.ownerDocument;
      return {
        pal: sheet.getAttribute('data-pal'),
        paper: cs.getPropertyValue('--stock-paper').trim().toLowerCase(),
        ink: getComputedStyle(doc.querySelector('.inv2-name')).color,
        accent: getComputedStyle(doc.querySelector('.inv2-mast')).color,
      };
    });
  };
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].inviteStyle);
  await expect(frame.locator('.inv2-sheet')).toBeVisible({ timeout: 10_000 });
  // An older plan opens on its own look, today's cream, then "Match my event".
  await expect(page.locator('[data-look-name]')).toHaveText('Today’s cream');
  expect((await framedColors()).pal).toBe(null);

  // "See them all": her look, "Match my event", the eleven palettes and
  // (MIGRATED, round 2b 12/4/2026) the three paper cards.
  await page.locator('[data-see-all]').click();
  const grid = page.locator('[data-looks-grid]');
  // MIGRATED (invite stocks, 12/10/2026): and the six stocks, 22.
  await expect(grid.locator('[data-look-tile]')).toHaveCount(inviteLooks(EVENT({ inviteStyle: '' })).length);
  await grid.getByRole('button', { name: 'Forest & Oxblood' }).click();
  await expect(grid).toHaveCount(0);
  await expect(page.locator('[data-look-name]')).toHaveText('Forest & Oxblood');
  await expect(frame.locator('.inv2-sheet')).toHaveAttribute('data-pal', 'forest-oxblood', { timeout: 10_000 });
  const forest = await framedColors();
  expect(forest.paper).toBe('#f7f1e3');
  expect(forest.ink).toBe(rgb('#1f3a2c'));
  expect(forest.accent).toBe(rgb('#6e1f26'));
  expect(await stored(), 'tried on, not saved').toBe('');

  await page.locator('[data-use-look]').click();
  await expect.poll(stored).toBe('forest-oxblood');
  await expect(page.locator('[data-look-in-use]')).toContainText('Forest & Oxblood is on your invite.');

  // Saved as used: the guest's invite wears the same, and keeps it on reload.
  await page.goto('?rsvp=' + CODE);
  await settledInvite(page);
  expect(await colorsIn(page, null)).toMatchObject({ pal: 'forest-oxblood', paper: '#f7f1e3', ink: forest.ink, accent: forest.accent });
  await page.reload();
  await settledInvite(page);
  expect((await colorsIn(page, null)).pal).toBe('forest-oxblood');
});

// ARRANGE STAYS (coordinator, 12/4/2026: "don't drop it"): "Colors ⌄" under a
// palette's card lists its arrangements, named from their order; on her own
// look a pick saves as it is made. Red-proofed with the pick's save removed.
test('on her own palette, "Colors: Option 2" swaps the words and the accent, saved, and the guest sees it', async ({ page }) => {
  await seed(page, EVENT({ inviteStyle: 'forest-oxblood' }));
  await page.goto('?open=invite');
  await openInviteDesign(page);
  const frame = page.frameLocator('[data-looks-deck] [data-invite-preview]');
  await expect(frame.locator('.inv2-sheet')).toHaveAttribute('data-pal', 'forest-oxblood', { timeout: 10_000 });
  const colors = page.locator('[data-colors-menu]');
  await expect(colors).toHaveText(/^Colors: As designed/);
  await colors.click();
  const menu = page.getByRole('menu', { name: 'Colors' });
  await expect(menu.getByRole('menuitemradio', { name: /As designed/ })).toHaveAttribute('aria-checked', 'true');
  await menu.getByRole('menuitemradio', { name: 'Option 2' }).click();
  await expect(colors).toHaveText(/^Colors: Option 2/);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].inviteStyle)).toBe('forest-oxblood:1');
  await expect(frame.locator('.inv2-sheet')).toHaveAttribute('data-pal', 'forest-oxblood:1', { timeout: 10_000 });
  const doc = await frame.locator('.inv2-sheet').elementHandle();
  const swapped = await doc.evaluate((sheet) => ({ ink: getComputedStyle(sheet.ownerDocument.querySelector('.inv2-name')).color, accent: getComputedStyle(sheet.ownerDocument.querySelector('.inv2-mast')).color }));
  expect(swapped.ink).toBe(rgb('#6e1f26'));      // the oxblood is now the words
  expect(swapped.accent).toBe(rgb('#1f3a2c'));   // and the forest the accent
  await page.goto('?rsvp=' + CODE);
  await settledInvite(page);
  expect(await colorsIn(page, null)).toMatchObject({ pal: 'forest-oxblood:1', ink: swapped.ink, accent: swapped.accent });
});

test('a saved arrangement rides on its palette’s card in the deck, and the guest still sees it', async ({ page }) => {
  await seed(page, EVENT({ inviteStyle: 'forest-oxblood:1' }));
  await page.goto('?open=invite');
  await openInviteDesign(page);
  const frame = page.frameLocator('[data-looks-deck] [data-invite-preview]');
  await expect(page.locator('[data-look-name]')).toHaveText('Forest & Oxblood');
  await expect(page.locator('[data-look-in-use]')).toBeVisible();
  await expect(frame.locator('.inv2-sheet')).toHaveAttribute('data-pal', 'forest-oxblood:1', { timeout: 10_000 });
  await expect(page.locator('[data-colors-menu]')).toHaveText(/^Colors: Option 2/);
  await expect(page.locator('.primary:visible:not([disabled])')).toHaveCount(0);
});
