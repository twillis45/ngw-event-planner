// ─── YOUR MONEY OVER BUDGET, THE WAY BACK (?neu=1; canvas MN11) ─────────────────────────────────────────────
// The part past the budget line is hatched; each way back is a key you pick (aria-pressed) and the tally says what the
// picks save and what is still over (a picked list line is skipped, aPickedWaySkipsTheLine); "Open the list" is a plain key (the dock keeps the one lit signal). Made-up plan.
// Not red-proofed yet.
import { test, expect, settled, quietDateIn, openSectionByName } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const PLAN = { id: 'e2e-mn11', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 150,
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

for (const vp of [{ name: '390x844', width: 390, height: 844 }, { name: '820x1180', width: 820, height: 1180 }]) {
  test('MN11 at ' + vp.name + ': the overflow is hatched past the line, ways are picked keys, the tally says what is still over', async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, PLAN);
    await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
    await openSectionByName(page, 'Your money'); await page.waitForTimeout(800);

    // the hatched part sits on the budget line and rises above it, inside the well
    const g = await page.evaluate(() => {
      const past = document.querySelector('[data-money-past]'); const line = document.querySelector('.neu-wq-line'); const wq = document.querySelector('[data-money-wq]');
      if (!past || !line || !wq) return null;
      const p = past.getBoundingClientRect(), l = line.getBoundingClientRect(), w = wq.getBoundingClientRect();
      return { pastH: p.height, pastBottom: p.bottom, lineY: l.top + l.height / 2, inside: p.top >= w.top - 1 && p.bottom <= w.bottom + 1, bg: getComputedStyle(past).backgroundImage };
    });
    expect(g, 'the hatched overflow, the budget line and the well all exist').not.toBeNull();
    expect(g.pastH).toBeGreaterThan(4);
    expect(Math.abs(g.pastBottom - g.lineY)).toBeLessThan(3);
    expect(g.inside).toBe(true);
    expect(g.bg).toContain('repeating-linear-gradient');

    // ways are keys you pick
    const ways = page.locator('[data-money-ways] .neu-wq-way');
    expect(await ways.count()).toBeGreaterThan(0);
    // a list line is the way that picks (owner 12/29 "skip it with undo"): the others open their own place
    const priced = page.locator('[data-money-ways] .neu-wq-way[aria-pressed]', { hasText: /−\$\d/ }).first();
    await priced.scrollIntoViewIfNeeded();
    await expect(priced).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-money-tally]')).toContainText('Pick what to skip. You’ll see what’s still over.');
    const wayId = await priced.getAttribute('data-way');
    const way = page.locator('[data-money-ways] .neu-wq-way[data-way="' + wayId + '"]');
    await priced.click();
    await expect(way).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-money-tally]')).toHaveText(/^Picked: −\$[\d,]+ · (still \$[\d,]+ over|back under your budget)$/);
    await way.click();
    await expect(way).toHaveAttribute('aria-pressed', 'false');

    // every control is a real target, "Open the list" is not the lit key, and the standards audit is clean
    const small = await page.locator('[data-money-ways]').evaluate((root) => [...root.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return { who: b.textContent.trim().slice(0, 30), h: Math.round(r.height) }; }).filter((x) => x.h < 44));
    expect(small).toEqual([]);
    const open = page.locator('[data-money-openlist]');
    await expect(open).toBeVisible();
    expect(await open.evaluate((el) => getComputedStyle(el).boxShadow)).not.toMatch(/rgba?\(77, ?163, ?255/);
    // below the pinned saved line: a line with Undo stays at the top of the page and what scrolls under it is not a covered control
    await page.locator('[data-money-ways]').evaluate((el) => { const line = document.querySelector('.partpage > [data-done]'); el.style.scrollMarginTop = (line ? line.offsetHeight : 0) + 'px'; el.scrollIntoView({ block: 'start' }); });
    expect(await neuAudit(page, '[data-money-ways]'), 'neumorphism standards on the ways').toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
