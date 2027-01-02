// THE ALLERGY STEP IS TWO STEPS (owner, 1/2/2027). Her bug: she answered "Nobody has an allergy — noted" and the step stayed as
// Next step, because it also asked her to tell the cook. Its own viewports, 390x844 and 1440x900.
import { test, expect, dateIn, settled, openSectionByName, openAllPhases } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const pb = await loadRootLib('playbooks/index.js', { bundle: true });
const EV = { id: 'ev-allergy-split', name: 'Dinner at home', type: 'Dinner Party', date: dateIn(12), startTime: '18:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', guestMode: 'count', guestEstimate: 8, guestCount: 8,
  guestCountSource: 'host', totalBudget: 3000, budget: [], vendors: [], guests: [], createdAt: dateIn(-30) };
// Every other call is answered, so the allergy is what is left to ask.
EV.foodChoices = Object.fromEntries(pb.getPlaybook(EV.type).decisions.filter((d) => !/allerg/i.test(d.id) && (d.options || []).length)
  .map((d) => [d.id, String(d.options[0].value || d.options[0].label || d.options[0])]));
EV.foodChoices.menu = 'Short ribs and mushroom risotto';
EV.dietaryNoted = true;
// Every other step is ticked, so the allergy is what is left.
const timeline = pb.playbookChecklist(EV).map((r) => ({ id: r.id, week: r.week || '', leadDays: r.leadDays, task: r.task,
  done: !/-hs-(allergy|tell-cook)$/.test(r.id), owner: '', category: r.category || '' }));

const rows = (page) => page.evaluate((id) => {
  const patch = JSON.parse(localStorage.getItem('ngw-hostv2-patch-' + id) || '{}');
  const own = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
  const e = { ...own, ...patch };
  return { noted: !!e.allergiesNoted, ask: (e.timeline || []).find((r) => /-hs-allergy$/.test(r.id)) || null, tell: (e.timeline || []).find((r) => /-hs-tell-cook$/.test(r.id)) || null };
}, EV.id);

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`${viewport.width}px: “Nobody has an allergy” leaves neither step on Next step`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1');
      localStorage.setItem('ngw-v2-welcomed', '1');
    }, { ...EV, timeline });
    await page.goto('');
    await settled(page);
    const next = page.locator('.board[data-shell-view="next"] .escreen.on');
    await expect(next).toContainText(/food allergy/i);
    // Her way to the key: the step on the checklist, then the allergies it opens.
    await openSectionByName(page, /checklist/i);
    await openAllPhases(page);
    const list = page.getByRole('dialog', { name: 'Your checklist' }).last();
    const open = list.getByRole('button', { name: 'Open the allergies' }).first();
    if (!(await open.isVisible())) await list.getByText('Ask about food allergies', { exact: true }).click();
    await open.click();
    await page.getByRole('button', { name: /^Nobody has an allergy/ }).first().click();
    await expect.poll(async () => (await rows(page)).noted).toBe(true);
    // Her own receipt, and no claim about shopping: "Ask before you shop" is not a shopping step, and she ticked nothing.
    await expect(page.locator('body')).toContainText('Allergies noted');
    await page.waitForTimeout(1500);
    await expect(page.locator('body')).not.toContainText(/shopping steps? completed/);
    expect((await rows(page)).ask.done).toBeFalsy();
    await expect.poll(async () => { const t = (await rows(page)).tell; return !t || t.retired === true; }).toBe(true);
    await page.goto('');
    await settled(page);
    // The plan had the allergy open and every other step ticked: nothing about it is left to ask.
    await expect(next).not.toContainText(/food allerg|Tell whoever is cooking/i);
    expect((await rows(page)).ask.done).toBeFalsy();
    // A guest names an allergy later: the ask is open again.
    await page.evaluate(() => {
      const all = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'));
      all[0] = { ...all[0], guestMode: 'list', guests: [{ id: 'g', name: 'Ada Lee', rsvp: 'Yes', needs: 'peanut allergy' }] };
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(all));
    });
    await page.goto('');
    await settled(page);
    await expect(next).toContainText(/food allerg/i);
  });
}
