// ─── THE RSVP FOOTER FLOWS BELOW THE PAGE (live check of v2026.12.03.7) ──────
// At 1194 and 1440 the guest page's footer ("Planning something of your
// own?…", "Your host can see when you last opened this invite.", the policy
// line, the wordmark) was position:absolute at the foot of .inv2, so with the
// "Ask your host" card below the sheet it sat over the card's email field, its
// "Email me when Vida replies…" box and the card's right edge. Measured at
// 1194: card [258,849,936,1233], footer [694,1078,1174,1112]. At 390 it was
// static and below the card.
//
// Rule: the footer's box intersects no form control, card or button on the
// page, at 390, 834, 1194 and 1440, light and dark. Measured with
// getBoundingClientRect, not by eye.
//
// Also pinned here (B): the "Ask your host" line said "Only Vida sees it", but
// a claimed co-host and the event's studio read the questions too
// (backend rsvp._assert_event_studio_read, used by every host route in
// guest_messages). It follows the owner-approved contact-line pattern
// (12/3/2026, wording A).
//
// The guest is a stranger; every request is answered here and every write is
// aborted. Made-up names; nothing is sent.
import { test, expect } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'footer-flows-below-0001';
const EVENT = { id: 'ev-footer-flows', name: 'Supper at ours', type: 'Dinner Party', date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: CODE, goingCount: 3 };

const open = async (page, [w, h], theme, ev = { ...EVENT, hostNames: 'Vida Ramos' }) => {
  await page.setViewportSize({ width: w, height: h });
  // GETs this page does not need answer 404; every write is aborted.
  await page.route(`${API}/**`, (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 404, json: { detail: 'not found' } }) : r.abort()));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: ev } }));
  await page.addInitScript((t) => { localStorage.setItem('ngw-theme', t); }, theme);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
  await page.goto('?rsvp=' + CODE);
  await expect(page.locator('[data-guest-ask]')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('[data-guest-ask] [data-email-optin]')).toBeVisible();
  await expect(page.locator('.inv2-foot [data-opened-disclosure]')).toBeAttached();
  await page.waitForTimeout(1500);   // past the staged entrance
};

// Every visible form control, card and button outside the footer whose box
// meets the footer's box, in page coordinates.
const overlaps = (page) => page.evaluate(() => {
  const foot = document.querySelector('.inv2-foot');
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.right + scrollX, r.bottom + scrollY].map(Math.round); };
  const f = box(foot);
  const sel = 'input, textarea, select, button, label, [role="radio"], [role="button"], .card, .cta, .chip, .mini';
  const hits = [];
  for (const e of document.querySelectorAll(sel)) {
    if (foot.contains(e) || e.contains(foot)) continue;
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    if (r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.display === 'none') continue;
    const b = box(e);
    if (b[0] < f[2] && f[0] < b[2] && b[1] < f[3] && f[1] < b[3]) {
      hits.push(`${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''}${e.getAttribute('aria-label') ? ` "${e.getAttribute('aria-label')}"` : ''} [${b}]`);
    }
  }
  return { foot: f, hits };
});

for (const theme of ['light', 'dark']) {
  for (const vp of [[390, 844], [834, 1194], [1194, 834], [1440, 900]]) {
    test(`the footer overlaps no control, card or button — ${theme}, ${vp[0]}x${vp[1]}`, async ({ page }) => {
      await open(page, vp, theme);
      const { foot, hits } = await overlaps(page);
      expect(hits, `footer [${foot}]`).toEqual([]);
      // And it comes after the "Ask your host" card, not beside or over it.
      const card = await page.locator('[data-guest-ask]').evaluate((e) => Math.round(e.getBoundingClientRect().bottom + scrollY));
      expect(foot[1], `footer top ${foot[1]} vs card bottom ${card}`).toBeGreaterThanOrEqual(card);
    });
  }
}

// ── B: who sees a guest's question ──────────────────────────────────────────
const askLine = (page) => page.locator('[data-guest-ask] p.grounding').first();

test('the "Ask your host" line names the host and anyone hosting with them', async ({ page }) => {
  await open(page, [390, 844], 'light');
  await expect(askLine(page)).toHaveText('A question about the day — parking, timing, what to bring. Only Vida and anyone hosting with them can see it.');
});

test('with no host name, the "Ask your host" line says your hosts', async ({ page }) => {
  await open(page, [390, 844], 'light', EVENT);
  await expect(askLine(page)).toHaveText('A question about the day — parking, timing, what to bring. Only your hosts can see it.');
});

// ── Who sees that the invite was opened (owner, 12/4/2026) ──────────────────
// host_invite_opens authorizes like the question routes, so co-hosts see it.
const opened = (page) => page.locator('.inv2-foot [data-opened-disclosure]');

test('the opened line names the host and anyone hosting with them', async ({ page }) => {
  await open(page, [390, 844], 'light');
  await expect(opened(page)).toHaveText('Vida and anyone hosting with them can see when you last opened this invite.');
});

test('with no host name, the opened line says your hosts', async ({ page }) => {
  await open(page, [390, 844], 'light', EVENT);
  await expect(opened(page)).toHaveText('Your hosts can see when you last opened this invite.');
});
