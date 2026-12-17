// ─── EVERY PATH ROW HAS A DOOR (should-click audit 12/15/2026, finding #6) ───────────────────────────────────────────────────────────────────────────
// The detail plate on Your plan at 1440 listed each open section's steps as plain text ("0 of 8", "6 left", "1 owed", "12 of 12 replied"): rows that
// count something and would not open it. Now every row is a button that opens the section it counts, through the lit key's own door.
// Also the venue page's own Start to finish (tap={{}}): its where/address/space/booked rows open the places they name. Made-up plan; nothing is sent.
import { test, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const BRUNCH = { id: 'e2e-pathrow-brunch', name: 'Sunday Brunch', type: 'Brunch', createdAt: '2026-10-01', date: dateIn(20), startTime: '11:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host',
  guests: Array.from({ length: 10 }, (_, i) => g(i, i < 6 ? 'Yes' : 'Pending')), vendors: [], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 400, actual: 100 }] };
const BOARD = '.board[data-shell-view="plan"]';
const TILE = BOARD + ' .yp-row[data-yp-section], ' + BOARD + ' .yp-row[data-yp-part]';

test('every step row on the desk plate is a door that opens the section it counts, 1440', async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  test.setTimeout(240_000);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, BRUNCH);
  try {
    await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await page.locator('[data-shell-place="plan"]').click();
    await expect(page.locator(TILE).first()).toBeVisible({ timeout: 15_000 });
    const n = await page.locator(TILE).count();
    let rows = 0; const dead = [];
    for (let i = 0; i < n; i++) {
      const tile = page.locator(TILE).nth(i);
      if (!(await tile.isVisible())) continue;
      await tile.scrollIntoViewIfNeeded(); await tile.click(); await page.waitForTimeout(250);
      const found = await page.locator('[data-dp-plate] .neu-vp-row[data-step]').evaluateAll((els) => els.map((e) => ({ tag: e.tagName, t: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) })));
      const id = await page.locator('[data-dp-plate]').first().getAttribute('data-dp-open');
      rows += found.length;
      for (const r of found) if (r.tag !== 'BUTTON') dead.push(id + ': ' + r.t);
    }
    expect(rows, 'the plates listed step rows to check').toBeGreaterThan(8);
    expect(dead, 'step rows that count something and open nothing').toEqual([]);
    // a tap on a row opens its section's page (the plate's own Open key does the same, so the destination is the page, not another plate)
    await page.locator(BOARD + ' .yp-row[data-yp-section="guests"]').click(); await page.waitForTimeout(300);
    await page.locator('[data-dp-plate] button.neu-vp-row[data-step]').first().click(); await page.waitForTimeout(900);
    await expect(page.locator('[role="dialog"][aria-modal="true"], .sheet, [data-part-surface]').last(), 'the row opened a page').toBeVisible();
  } finally { await ctx.close(); }
});

// A vendor card opened by mouse only (a div with an onClick). Now it is on the Tab ring and Enter opens it, through the same click door.
test('a vendor card opens from the keyboard, 1440', async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'desktop');
  test.setTimeout(120_000);
  const ev = { ...BRUNCH, id: 'e2e-pathrow-vendor', vendors: [{ id: 'v1', name: 'Rosa Catering', category: 'Caterer', cost: 900, status: 'Booked', email: 'rosa@example.com' }] };
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  try {
    await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await page.locator('[data-shell-place="plan"]').click();
    await page.locator(BOARD + ' .yp-row[data-yp-section="vendors"]').click(); await page.waitForTimeout(300);
    await page.locator('[data-dp-key]').click(); await page.waitForTimeout(900);
    const card = page.locator('.vcard[data-vid="v1"]');
    await expect(card, 'the vendor card is on screen').toBeVisible({ timeout: 8000 });
    expect(await card.getAttribute('tabindex'), 'a stop on the Tab ring').toBe('0');
    // a lone vendor may already be open; Enter must flip whichever state it is in, and Space must flip it back
    const isOpen = () => card.evaluate((e) => e.classList.contains('open'));
    const was = await isOpen();
    await card.focus();
    await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    expect(await isOpen(), 'Enter flips the card, as a click does').toBe(!was);
    await card.focus();
    await page.keyboard.press('Space'); await page.waitForTimeout(500);
    expect(await isOpen(), 'Space flips it back').toBe(was);
  } finally { await ctx.close(); }
});
