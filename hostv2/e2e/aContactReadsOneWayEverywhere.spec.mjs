// ─── A CONTACT READS ONE WAY, EVERYWHERE (owner, 12/2/2026, on a raw 10-digit
// number under Your invite → "How guests reach you": "Format verification
// everywhere.") ────────────────────────────────────────────────────────────────
// Every phone and email a host or guest types goes through lib/contactFormat
// by way of hostv2/src/ContactInput: she types freely; leaving the field
// writes it in its saved form ("(240) 555-0123", an email with its domain
// lowercased); if it isn't right, what she typed stays and one plain line
// under the field says what to fix. One field of each kind, host- and
// guest-facing, at 390 and 1194. Sample numbers (555-01XX) and @example.com.
import { test, expect, settled, sheetSettled, openSectionByName, openVendorCards, dateIn } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const API = 'https://e2e-mock.invalid';
const PLAN = {
  id: 'contact-fmt', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(30),
  startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', guestMode: 'list', rsvpDeadline: dateIn(14),
  budget: [], timeline: [],
  guests: [{ id: 'g1', name: 'Ana Cole', rsvp: 'Yes', group: 'Friends' }],
  vendors: [{ id: 'v1', name: 'Elm Court Catering', category: 'Catering', status: 'Quoted', cost: 900 }],
};

const seed = async (page, [w, h]) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0]);

// Type, leave the field, and read what it shows and says.
const typeAndLeave = async (field, text) => {
  await field.click();
  await field.fill(text);
  await field.blur();
};
const problemFor = (field) => field.locator('xpath=following-sibling::*[@data-contact-problem][1]');

const SHORT = 'That number looks short; it needs 10 digits.';
const NO_ENDING = 'That email needs an ending, like .com.';

for (const vp of [[1194, 834], [390, 844]]) {
  test.describe(`${vp[0]}`, () => {
    test('a guest’s phone and email (host, guest editor)', async ({ page }) => {
      await seed(page, vp);
      await page.goto('?elegant=1&guests=old');
      await settled(page);
      await openSectionByName(page, PART_NAME.guests);
      await settled(page);
      await page.locator('.rrow', { hasText: 'Ana Cole' }).locator('.grow button').first().click();
      const ed = page.locator('[data-guest-editor]');
      const phone = ed.getByRole('textbox', { name: 'Phone', exact: true });
      await typeAndLeave(phone, '240.555.0123');
      await expect(phone).toHaveValue('(240) 555-0123');
      await expect(problemFor(phone)).toHaveCount(0);
      await typeAndLeave(phone, '240 555 01');
      await expect(phone).toHaveValue('240 555 01');
      await expect(problemFor(phone)).toHaveText(SHORT);
      const email = ed.getByRole('textbox', { name: 'Email', exact: true });
      await typeAndLeave(email, '  Ana.Cole@Example.COM ');
      await expect(email).toHaveValue('Ana.Cole@example.com');
      await typeAndLeave(email, 'ana@example');
      await expect(email).toHaveValue('ana@example');
      await expect(problemFor(email)).toHaveText(NO_ENDING);
      // Kept as typed, not dropped.
      const g = (await stored(page)).guests[0];
      expect([g.phone, g.email]).toEqual(['240 555 01', 'ana@example']);
    });

    // THE OLD INVITE PAGE SHEET (?parts=old; #417 flip, 12/4/2026): the sheet
    // this test was written against (InviteDesignSheet). The default path's
    // field is the Guests kit's Design this page: the test below.
    test('?parts=old: “How guests reach you” on the invite (host, phone or email)', async ({ page }) => {
      await seed(page, vp);
      await page.goto('?open=invite&parts=old');   // the old Invite page sheet
      await settled(page);
      const f = page.getByRole('textbox', { name: 'How guests reach you' });
      await typeAndLeave(f, '2405550123');
      await expect(f).toHaveValue('(240) 555-0123');
      await expect(problemFor(f)).toHaveCount(0);
      await typeAndLeave(f, 'rosa@example');
      await expect(f).toHaveValue('rosa@example');
      await expect(problemFor(f)).toHaveText(NO_ENDING);
      await typeAndLeave(f, ' Rosa@Example.com ');
      await expect(f).toHaveValue('Rosa@example.com');
      await expect(problemFor(f)).toHaveCount(0);
    });

    // THE SAME FIELD ON THE DEFAULT PATH (#417 flip, 12/4/2026): Your invite →
    // Design this page in the Guests kit. It had a plain input that saved what
    // was typed; it now reads lib/contactFormat like every other contact field.
    test('“How guests reach you” on Design your invite (the default path)', async ({ page }) => {
      await seed(page, vp);
      await page.goto('?open=invite');   // Your invite, in the Guests kit
      await settled(page);
      await page.locator('[data-guests-kit="invite"]').locator('[data-open-design]').click();
      await expect(page.locator('[data-view="invite-design"]')).toBeVisible();
      const f = page.getByRole('textbox', { name: 'How guests reach you' });
      await typeAndLeave(f, '2405550123');
      await expect(f).toHaveValue('(240) 555-0123');
      await expect(problemFor(f)).toHaveCount(0);
      await typeAndLeave(f, 'rosa@example');
      await expect(f).toHaveValue('rosa@example');
      await expect(problemFor(f)).toHaveText(NO_ENDING);
      await typeAndLeave(f, ' Rosa@Example.com ');
      await expect(f).toHaveValue('Rosa@example.com');
      await expect(problemFor(f)).toHaveCount(0);
      // Saved in its tidied form.
      expect((await stored(page)).hostContact).toBe('Rosa@example.com');
    });

    test('a vendor’s phone and email (host, Reach them)', async ({ page }) => {
      await seed(page, vp);
      await page.goto('?elegant=1');
      await settled(page);
      // The card list is one tap down from the part page (#417 flip).
      await openVendorCards(page, { settle: 600 });
      await sheetSettled(page);
      await page.locator('.sheet .vcard').first().click();
      const reach = page.locator('.vd-group[data-vgroup="reach"]');
      const phone = reach.getByRole('textbox', { name: 'Phone', exact: true });
      await typeAndLeave(phone, '+1 (240) 555-0123');
      await expect(phone).toHaveValue('(240) 555-0123');
      await typeAndLeave(phone, '040 555 0123');
      await expect(problemFor(phone)).toHaveText('A US area code can’t start with 0 or 1.');
      const email = reach.getByRole('textbox', { name: 'Email', exact: true });
      await typeAndLeave(email, 'eventsexample.com');
      await expect(problemFor(email)).toHaveText('That email is missing the @.');
      expect((await stored(page)).vendors[0]).toMatchObject({ phone: '040 555 0123', email: 'eventsexample.com' });
    });

    test('a guest’s own phone and email on the RSVP page (guest-facing)', async ({ page }) => {
      const CODE = 'contact-fmt-0001';
      const EVENT = { id: 'ev-contact-fmt', name: 'Rosa’s 40th', type: 'birthday', date: dateIn(30), startTime: '18:00', venue: 'Elm Court Hall', rsvpCode: CODE, hostNames: 'Rosa Diaz', goingCount: 4 };
      await page.setViewportSize({ width: vp[0], height: vp[1] });
      await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
      await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: EVENT } }));
      await page.goto('?rsvp=' + CODE);
      await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
      const phone = page.getByRole('textbox', { name: 'Your phone — optional' });
      await typeAndLeave(phone, '1 240 555 0123');
      await expect(phone).toHaveValue('(240) 555-0123');
      await typeAndLeave(phone, '240-555-01');
      await expect(phone).toHaveValue('240-555-01');
      await expect(problemFor(phone)).toHaveText(SHORT + ' Your reply sends either way.');
      const email = page.getByRole('textbox', { name: 'Your email — optional' });
      await typeAndLeave(email, 'ana @example.com');
      await expect(problemFor(email)).toHaveText('Emails can’t have spaces. Your reply sends either way.');
    });
  });
}
