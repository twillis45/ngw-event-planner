// ─── A LONG STEP VALUE STAYS IN ITS ROW (live check of .06.9, 12/6/2026) ─────
//
// At 390, Food's Start to finish drew a long value over its label and off the
// right edge: "Cooking or potluck" under "Host cooks the turkey and core
// dishes", and the reopened "Dietary needs" under "New from a reply:
// gluten-free, shellfish · …". The kit's row value never wrapped. Every step
// row, at every width: its value stays inside the row and clear of the label.
//
// Made-up guests, @example.com only. Requests that are not GETs are aborted.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const ALL_SET = {
  hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
  turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone',
  service_style: 'Sit-down — everyone at the table',
  serve_time: 'Late afternoon, around 4 or 5',
  overnight_guests: 'No — everyone is local',
};
const EV = {
  id: 'e2e-long-val', name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000,
  dietaryNoted: true, allergiesNoted: true, dietCounts: { Shellfish: 0 },
  guests: [
    ...Array.from({ length: 10 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes', email: 'guest' + (i + 1) + '@example.com' })),
    { id: 'g10', name: 'Robin Ellis', rsvp: 'Yes', email: 'robin@example.com', allergens: ['Shellfish'] },
    { id: 'g11', name: 'Casey Morgan', rsvp: 'Yes', email: 'casey@example.com', needs: 'Celiac' },
  ],
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(), foodChoices: ALL_SET,
};

for (const vp of [{ w: 390, h: 844 }, { w: 1194, h: 834 }]) {
  test(`${vp.w}: every Food step's value stays inside its row and clear of its label`, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await page.goto('?elegant=1');
    await settled(page);
    if (vp.w >= 1024) await page.locator('[data-side-section="food"]').click();
    else {
      await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
      await page.locator('[data-your-plan] [data-yp-section="food"]').click();
    }
    const food = page.locator('[data-parts-kit]:not([data-under])');
    await expect(food).toBeVisible();
    const fold = food.locator('[data-path-fold] button');
    if (await fold.count()) await fold.click();
    const steps = food.locator('[data-path] .step');
    await expect(steps.first()).toBeVisible();
    // The reopened step is the case that sent this in.
    await expect(food.locator('[data-path] .step', { hasText: 'Dietary needs' })).toContainText('New from a reply');
    const bad = await steps.evaluateAll((rows) => rows.flatMap((r) => {
      const v = r.querySelector('.val'); const n = r.querySelector('.nm');
      if (!v || !n) return [];
      const rb = r.getBoundingClientRect(), vb = v.getBoundingClientRect(), nb = n.getBoundingClientRect();
      const out = [];
      if (vb.right > rb.right + 0.5 || vb.left < rb.left - 0.5) out.push('outside');
      if (v.scrollWidth > v.clientWidth + 1) out.push('clipped');
      const overlap = Math.min(vb.right, nb.right) - Math.max(vb.left, nb.left) > 0.5
        && Math.min(vb.bottom, nb.bottom) - Math.max(vb.top, nb.top) > 0.5;
      if (overlap) out.push('over its label');
      return out.length ? [n.textContent.trim().slice(0, 30) + ': ' + out.join(', ')] : [];
    }));
    expect(bad).toEqual([]);
  });
}
