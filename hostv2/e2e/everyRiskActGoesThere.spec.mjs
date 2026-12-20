// ─── EVERY RISK'S ACT GOES WHERE THE CHANGE IS MADE (owner 12/19/2026: "selecting an option to plan doesn't go to the action to make the change") ───
// One sweep, not one example: for plans of the types that between them reach every landing a risk can name (food, checklist,
// guests, seats, money, hiring, the Day, rain, crabs, space, venue, lodging, split, days, decisions, bringing, After), every risk on
// What could go wrong is taken in turn. A risk that routes ("Plan for this") must leave What could go wrong for the screen it
// names. The phone and iPad column read every risk on the old sheet one tap down; from 1100 the two-pane board's own key does it.
// Made-up plans only (?neu=1).
import { test, expect, quietDateIn, settled, openSectionByName } from './fixtures.mjs';

const TYPES = ['Friendsgiving', 'Get-Together', 'Crab Feast', 'Conference', 'Group Trip', 'Couples Trip', 'Housewarming', 'Repast', 'Anniversary', 'Baby Shower'];
const plan = (type) => ({ id: 'e2e-risks', name: 'Test ' + type, type, date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' });

// Where the host is: the open card or page's title, and the shell's own tab (the Day is a tab, not a sheet).
const where = (page) => page.evaluate(() => {
  const vis = (e) => e.getClientRects().length > 0;
  const layers = [...document.querySelectorAll('.sheet[role=dialog], [data-parts-kit]:not([data-under]), [data-guests-kit]')].filter(vis)
    .map((e) => (e.querySelector('#sheet-title, h1.lt') || e).textContent.trim().slice(0, 40));
  const tab = document.querySelector('[data-shell-tabs] [aria-selected=true], [data-shell-tabs] [aria-current]');
  return { top: layers[layers.length - 1] || '', tab: tab ? tab.textContent.trim() : '' };
});
const onRisks = (w) => /What could go wrong/i.test(w.top);

for (const type of TYPES) {
  test(`every risk of a ${type} plan: its act leaves What could go wrong for where the change is made`, async ({ page }) => {
    test.setTimeout(480_000);
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, plan(type));
    const wide = () => page.locator('[data-bx-risk]').count();
    const open = async () => {
      await page.goto('?elegant=1&parts=new&shell=new&neu=1'); await settled(page);
      await openSectionByName(page, /What could go wrong|Risks/); await page.waitForTimeout(400);
      if (await wide()) return;
      const more = page.locator('[data-parts-kit="risks"]').getByRole('button', { name: 'More' });
      await more.click(); await page.locator('[data-more] [data-row="all"]').click();
      await expect(page.locator('[data-risk-row]').first()).toBeVisible();
    };
    await open();
    const stuck = [];
    let acts = 0;
    if (await wide()) {
      const lines = await page.locator('[data-bx-line]').count();
      for (let i = -1; i < lines; i++) {
        if (i >= 0) await page.locator('[data-bx-line]').nth(i).click();
        const name = (await page.locator('[data-bx-risk] h2').innerText()).trim().slice(0, 60);
        const key = page.locator('[data-bx-plan]').first();
        const routes = /^Plan for this$/.test((await key.innerText()).trim());
        const before = await where(page);
        await key.click(); await page.waitForTimeout(500); acts++;
        const after = await where(page);
        if (routes && onRisks(after) && after.tab === before.tab) stuck.push(`${name}: stayed on ${JSON.stringify(after)}`);
        await open();
      }
    } else {
      const n = await page.locator('[data-risk-row]').count();
      for (let i = 0; i < n; i++) {
        await page.evaluate(() => document.querySelectorAll('details.risk-g').forEach((d) => { d.open = true; }));
        const row = page.locator('[data-risk-row]').nth(i);
        const name = (await row.locator('.f-name').innerText()).split('\n')[0].trim().slice(0, 60);
        const key = row.locator('.actions-row .mini').first();
        const routes = /^Plan for this/.test((await key.innerText()).trim());
        const before = await where(page);
        await key.click(); await page.waitForTimeout(500); acts++;
        const after = await where(page);
        if (routes && onRisks(after) && after.tab === before.tab) stuck.push(`${name}: stayed on ${JSON.stringify(after)}`);
        await open();
      }
    }
    expect(acts, 'the sweep reached no risk').toBeGreaterThan(2);
    expect(stuck, 'risks whose "Plan for this" did not leave What could go wrong').toEqual([]);
  });
}
