// ─── THE INVITE ASKS FOR WHAT IS MISSING FIRST (owner, 11/19/2026) ───────────
// "Before sending invites app should verify if the important info is included."
// An invite needs the day, the hour the HOST set, and the place. With any of them
// missing, "Invite your guest list" opens "Before your invite goes out" instead
// of the draft: nothing to send until each is added there. Then "Write the
// invite" writes it with them.
//
// Runs on the gold07 bundle (port 5255), the build with an RSVP API, which
// writing the invite needs (the link in it is verified first).
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { dateIn, partTitle, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const BASE = previewUrl(5255);
const API = 'https://gold07-mock.invalid';
const CODE = 'e2einvitecheck00001';

// The app proposed 4:00 PM (derived); the host never said where.
const EVENT = {
  id: 'e2e-invite-check', name: 'Vida’s Friendsgiving', type: 'Friendsgiving',
  date: dateIn(12), createdAt: new Date().toISOString(),
  startTime: '16:00', startTimeSource: 'derived', startTimeWhy: 'A late-afternoon meal.',
  rsvpCode: CODE, guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Maya Chen', email: 'maya@example.test' }],
};

test('a missing place and an unconfirmed time are asked for before the invite is written', async ({ page }) => {
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 200, json: [] }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({
    status: 200, json: { ok: true, event: { id: EVENT.id, name: EVENT.name, type: EVENT.type, date: EVENT.date, rsvpCode: CODE, goingCount: 0 } },
  }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  // The old "Before your invite goes out" sheet, kept behind ?parts=old. With
  // the part pages on (the default since 12/1/2026) the door is the Guests
  // kit's Your invite page, whose own check is tested below.
  await page.goto(`${BASE}?elegant=1&parts=old`);
  await page.waitForFunction(() => (document.querySelector('.app')?.innerText || '').trim().length > 120, null, { timeout: 20_000 });
  const tap = (re) => page.evaluate((s) => {
    const el = [...document.querySelectorAll('button,[role="button"],a')].filter((x) => new RegExp(s).test((x.innerText || '').trim())).pop();
    if (el) el.click();
    return !!el;
  }, re.source);
  await tap(/^Menu$/); await page.waitForTimeout(400);
  await tap(/^Jump to a section$/); await page.waitForTimeout(400);
  await tap(/^Guests/); await page.waitForTimeout(900);
  expect(await tap(/^Invite your guest list \(\d+\)$/)).toBe(true);

  const check = page.locator('[data-invite-check]');
  await expect(check).toBeVisible({ timeout: 10_000 });
  await expect(partTitle(page)).toHaveText('Before your invite goes out');
  await expect(check.locator('[data-invite-check-item="date"]')).toHaveAttribute('data-ok', '1');
  await expect(check.locator('[data-invite-check-item="time"]')).toHaveAttribute('data-ok', '0');
  await expect(check.locator('[data-invite-check-item="place"]')).toHaveAttribute('data-ok', '0');
  const go = check.locator('[data-invite-check-go]');
  await expect(go).toBeDisabled();
  await expect(page.getByLabel('Edit the draft')).toHaveCount(0);        // no draft to send yet
  await expect(page.locator('[data-invite-list]')).toHaveCount(0);       // no batch either
  // Only a place will do: parking the venue or writing an inquiry gives guests none.
  await expect(check.getByRole('button', { name: /I’ll sort this|Write my venue inquiry/ })).toHaveCount(0);

  await check.getByRole('button', { name: 'that’s right' }).click();
  await expect(check.locator('[data-invite-check-item="time"]')).toHaveAttribute('data-ok', '1');
  await expect(go).toBeDisabled();                                       // the place is still missing

  await check.locator('input[data-venue-field]').fill('Vida’s place');   // labeled by its visible words since cohesion G
  await check.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(check.locator('[data-invite-check-item="place"]')).toHaveAttribute('data-ok', '1');
  // At her place a guest needs a street (six root causes, cause 6: one outward
  // guard, lib/outwardReady): the check asks for it before the invite.
  await expect(check.locator('[data-invite-check-item="address"]')).toHaveAttribute('data-ok', '0');
  await expect(go).toBeDisabled();
  await check.locator('[data-outward-address] input[data-venue-field]').fill('Vida’s place, 12 Pine Street, Springfield, IL');
  await check.locator('[data-outward-address]').getByRole('button', { name: 'Save', exact: true }).click();
  await expect(go).toBeEnabled();

  await go.click();
  // The send confirm (owner, 11/24/2026: render s2-4): the message folded, the
  // list under it. Unfolded, it carries the hour and the place just given.
  await expect(page.locator('[data-invite-list]')).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-invite-message-fold]').getByRole('button', { name: /Show all/ }).click();
  const t = await page.locator('[data-invite-message-full]').innerText();
  expect(t).toContain('4:00 PM');
  expect(t).toContain('Vida’s place');
});

// ?parts=old (#417 flip, 12/4/2026): this drives the old Guest list's "Invite
// your guest list". On the default path the same is "on the kit’s Your invite,
// a complete invite asks nothing and offers the send" below.
test('?parts=old · a complete invite skips the check', async ({ page }) => {
  const ready = { ...EVENT, id: 'e2e-invite-ready', startTimeSource: 'host', venue: 'Vida’s place' };
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 200, json: [] }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({
    status: 200, json: { ok: true, event: { id: ready.id, name: ready.name, type: ready.type, date: ready.date, rsvpCode: CODE, goingCount: 0 } },
  }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ready);
  await page.goto(`${BASE}?elegant=1&parts=old`);
  await page.waitForFunction(() => (document.querySelector('.app')?.innerText || '').trim().length > 120, null, { timeout: 20_000 });
  const tap = (re) => page.evaluate((s) => {
    const el = [...document.querySelectorAll('button,[role="button"],a')].filter((x) => new RegExp(s).test((x.innerText || '').trim())).pop();
    if (el) el.click();
    return !!el;
  }, re.source);
  await tap(/^Menu$/); await page.waitForTimeout(400);
  await tap(/^Jump to a section$/); await page.waitForTimeout(400);
  await tap(/^Guests/); await page.waitForTimeout(900);
  expect(await tap(/^Invite your guest list \(\d+\)$/)).toBe(true);
  await expect(page.locator('[data-invite-list]')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('[data-invite-check]')).toHaveCount(0);
});

// ─── THE KIT'S YOUR INVITE ASKS THE SAME, AND SENDS NOTHING UNTIL IT HAS THEM
// (flip triage, 12/2/2026) ───────────────────────────────────────────────────
// With the part pages on, "Invite your guest list" opens the Guests kit's Your
// invite (src/guestsKit/InvitePage.jsx). Its "Before it can go out" names the
// same gaps; the fixes are made on Date & time and Venue (its one action leads
// there), not in place; and there is no Send until they are set. Red-proofed
// with the gate removed (the send offered whatever the gaps) in a temporary build.
// Her Guests questions answered (plus-ones, kids, reply-by), so the Guests
// page's one action is the invite, as hers would be by then.
const openKitInvite = async (page, given) => {
  const ev = { ...given, plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(6) };
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 200, json: [] }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({
    status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: CODE, goingCount: 0 } },
  }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(`${BASE}?elegant=1`);
  await page.waitForFunction(() => (document.querySelector('.app')?.innerText || '').trim().length > 120, null, { timeout: 20_000 });
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit="guests"] .action .primary').click();
  await expect(page.locator('[data-guests-kit="invite"]')).toBeVisible({ timeout: 10_000 });
  return page.locator('[data-guests-kit="invite"]');
};

test('on the kit’s Your invite, a missing place and an unconfirmed time hold the send until they are set', async ({ page }) => {
  const inv = await openKitInvite(page, EVENT);
  const check = inv.locator('[data-invite-check]');
  await expect(check.locator('[data-gap="date"]')).toHaveAttribute('data-ok', '1');
  await expect(check.locator('[data-gap="time"]')).toHaveAttribute('data-ok', '0');
  await expect(check.locator('[data-gap="time"]')).toContainText('Not confirmed');
  await expect(check.locator('[data-gap="place"]')).toHaveAttribute('data-ok', '0');
  // Each fact is fixed in its row (renders frame 2, 12/4/2026): Send is off, and
  // the lit button is the hour's own fix, first.
  await expect(inv.locator('[data-open-send]')).toBeDisabled();           // nothing to send yet
  const act = inv.locator('.primary:visible:not([disabled])');
  await expect(act).toHaveCount(1);
  await expect(act).toHaveText('That’s right');                           // the hour first
  await expect(check.locator('[data-gap="place"]').getByLabel('Where it is')).toBeVisible();
  await check.locator('[data-gap="time"] [data-time-change]').click();    // Change: hostv2's own Date & time
  await expect(partTitle(page)).toHaveText(PART_NAME.date, { timeout: 10_000 });
});

test('on the kit’s Your invite, with the hour hers and only the place missing, its action is the place', async ({ page }) => {
  const inv = await openKitInvite(page, { ...EVENT, id: 'e2e-invite-noplace', startTimeSource: 'host' });
  await expect(inv.locator('[data-invite-check] [data-gap="time"]')).toHaveAttribute('data-ok', '1');
  await expect(inv.locator('[data-invite-check] [data-gap="place"]')).toHaveAttribute('data-ok', '0');
  await expect(inv.locator('[data-open-send]')).toBeDisabled();
  // The place is typed in its row; nothing is lit until there is something to save.
  await expect(inv.locator('[data-invite-check] [data-gap="place"]').getByLabel('Where it is')).toBeVisible();
  await expect(inv.locator('.primary:visible:not([disabled])')).toHaveCount(0);
});

test('on the kit’s Your invite, a complete invite asks nothing and offers the send', async ({ page }) => {
  const inv = await openKitInvite(page, { ...EVENT, id: 'e2e-invite-whole', startTimeSource: 'host', venue: 'Vida’s place', venueAddress: '12 Pine Street', venueCity: 'Springfield', venueState: 'IL' });
  await expect(inv.locator('[data-invite-check]')).toHaveCount(0);
  await expect(inv.locator('[data-open-send]')).toBeVisible();
});
