// ─── THE HELPERS SCREEN (?neu=1; owner 12/19/2026, Slice 1; approved mocks mock-{390,820,1440}-{light,dark}-*) ───────────────────────────
// Helpers is its own screen under Your plan, a door right after Guests. A list of everyone helping (a guest wears the helping mark; a helper who is not on
// the guest list wears the dashed ring and "Not on your guest list"), one status word each, and for one person: their jobs (each opens its own row), what
// they said, one quiet message line, "Send <name> their job" (opens the composer, sends NOTHING), Text/Call only where a guest card has a number, and
// "Mark <name>'s N jobs confirmed" (a record, nobody contacted). Made-up plan, @example.com, nothing is sent.
// Measured at 390, 820 and 1440, light and dark: the style of the plate, the selected row and the dashed ring is read from the real computed CSS.
import fs from 'node:fs';
import { test, expect, openSectionByName } from './fixtures.mjs';
import { bootSpace, PLAN, stored } from './spaceSheetFixture.mjs';

const SHOTS = new URL('../review-artifacts/helpers-screen/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const EV = PLAN({
  id: 'e2e-helpers-screen', name: 'Winter cookout', type: 'Cookout', hostName: 'Pat Example',
  guests: [
    { id: 'g1', name: 'Renee Carter', rsvp: 'Yes', email: 'renee@example.com', phone: '410-555-0101' },
    { id: 'g2', name: 'Jordan Ellis', rsvp: 'Yes', email: 'jordan@example.com', phone: '410-555-0102' },
    { id: 'g3', name: 'Lee Plain', rsvp: 'Yes', email: 'lee@example.com', phone: '410-555-0103' },
  ],
  timeline: [
    { id: 't1', task: 'Bring the shadow box and flag case', owner: 'Renee Carter', week: 'Day of' },
    { id: 't2', task: 'Stuffing', owner: 'Jordan Ellis', week: 'Day of' },
    { id: 't3', task: 'Set up the tables', owner: 'Jordan Ellis', week: 'Day of' },
    { id: 't4', task: 'Mashed potatoes', owner: 'Jordan Ellis', week: 'Day of' },
    { id: 't5', task: 'Run the grill', owner: 'Sam Okafor', week: 'Day of' },
    { id: 't6', task: 'Coffee urn', owner: 'Pat Alvarez', week: 'Day of' },
  ],
  helperConfirmed: { t2: true },
});
const VPS = [{ name: '390', width: 390, height: 844 }, { name: '820', width: 820, height: 1180 }, { name: '1440', width: 1440, height: 900 }];
const open = async (page, vp, theme = 'dark') => {
  await bootSpace(page, { vp, theme, plan: EV });
  await openSectionByName(page, 'Helpers');
  await page.waitForTimeout(900);
};
const pick = async (page, id) => { await page.locator('[data-hp-person="' + id + '"]').first().click(); await page.waitForTimeout(500); };
const idOf = (page, name) => page.locator('[data-hp-person]').filter({ hasText: name }).first().getAttribute('data-hp-person');

for (const vp of VPS) {
  test.describe('Helpers at ' + vp.name, () => {
    test('the list: every helper once, the mark on a guest, the dashed ring on a helper who is not one, one word each', async ({ page }) => {
      await open(page, vp);
      const rows = page.locator('[data-hp-person]');
      await expect(rows).toHaveCount(4);
      const renee = rows.filter({ hasText: 'Renee Carter' }).first();
      await expect(renee.locator('[data-helping-mark]')).toHaveCount(1);
      await expect(renee).toContainText('On your guest list');
      const sam = rows.filter({ hasText: 'Sam Okafor' }).first();
      await expect(sam.locator('[data-helping-mark]')).toHaveCount(0);
      await expect(sam).toContainText('Not on your guest list');
      await expect(sam.locator('[data-hp-av="helper-only"]')).toHaveCount(1);
      // measured from the real CSS: the ring is dashed and bordered, a guest's token is raised and not dashed
      const m = await page.evaluate(() => {
        const ring = getComputedStyle(document.querySelector('[data-hp-av="helper-only"]'));
        const tok = getComputedStyle(document.querySelector('[data-hp-av="guest"]'));
        const plate = getComputedStyle(document.querySelector('[data-hp-list]'));
        return { ringStyle: ring.borderTopStyle, ringW: parseFloat(ring.borderTopWidth), ringShadow: ring.boxShadow, tokStyle: tok.borderTopStyle, tokShadow: tok.boxShadow, plateShadow: plate.boxShadow, plateRadius: parseFloat(plate.borderTopLeftRadius) };
      });
      expect(m.ringStyle).toBe('dashed'); expect(m.ringW).toBeGreaterThan(0); expect(m.ringShadow).toBe('none');
      expect(m.tokStyle).not.toBe('dashed'); expect(m.tokShadow).not.toBe('none');
      expect(m.plateShadow).not.toBe('none'); expect(m.plateRadius).toBeGreaterThan(0);
      // one status word per person; never "Asked"; no horizontal scroll
      for (const w of await page.locator('[data-hp-word]').allTextContents()) expect(w).not.toMatch(/asked/i);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      // from 1280 the list plate is the one middle-plate width at most (neu-panel-top.css, the --neu-sz-colMain token), never wider
      if (vp.width >= 1280) {
        const w = await page.evaluate(() => ({ plate: document.querySelector('[data-hp-pane="list"]').getBoundingClientRect().width, max: parseFloat(getComputedStyle(document.querySelector('.stagewrap')).getPropertyValue('--neu-mid-plate-max')) }));
        expect(w.max).toBeGreaterThan(0); expect(w.plate).toBeLessThanOrEqual(w.max + 1);
      }
      // every control is at least the tap floor
      const small = await page.evaluate(() => [...document.querySelectorAll('[data-hp-person], [data-helper-add]')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height)).filter((h) => h < 44));
      expect(small).toEqual([]);
    });

    test('one person: their jobs, what they said, one message line, Send opens the composer and sends nothing', async ({ page }) => {
      await open(page, vp);
      const reqs = []; page.on('request', (r) => { if (r.method() === 'POST') reqs.push(r.url()); });
      await pick(page, await idOf(page, 'Jordan Ellis'));
      const d = page.locator('[data-hp-detail]');
      await expect(d.locator('[data-hp-job]')).toHaveCount(3);
      await expect(d).toContainText('hasn’t answered');
      const line = await d.locator('[data-hp-message]').textContent();
      expect(line).not.toMatch(/\bAsked\b/);
      const before = reqs.length;
      await page.locator('[data-hp-send]').click();
      await page.locator('.sheet').last().waitFor({ state: 'visible', timeout: 8000 });
      expect(reqs.slice(before).filter((u) => /send|sms|email|message/i.test(u))).toEqual([]);
    });

    test('Mark confirmed records the word and contacts nobody; a guest has Text and Call, a helper who is not one has "No contact saved"', async ({ page }) => {
      await open(page, vp);
      const reqs = []; page.on('request', (r) => { if (r.method() === 'POST') reqs.push(r.url()); });
      await pick(page, await idOf(page, 'Jordan Ellis'));
      await expect(page.locator('[data-hp-text]')).toHaveCount(1);
      await expect(page.locator('[data-hp-call]')).toHaveCount(1);
      await page.locator('[data-hp-confirm]').click();
      await page.waitForTimeout(700);
      const ev = await stored(page);
      expect(Object.keys(ev.helperConfirmed || {}).sort()).toEqual(['t2', 't3', 't4']);
      expect(reqs.filter((u) => /send|sms|email|message/i.test(u))).toEqual([]);
      if (vp.width <= 600) { await page.locator('[data-part-back]').first().click(); await page.waitForTimeout(500); }
      await pick(page, await idOf(page, 'Sam Okafor'));
      await expect(page.locator('[data-hp-no-contact]')).toContainText('No contact saved');
      await expect(page.locator('[data-hp-text], [data-hp-call]')).toHaveCount(0);
    });

    test('Space & seats has no helper rows any more, and one row that opens Helpers', async ({ page }) => {
      const errs = []; page.on('pageerror', (e) => errs.push(String(e && e.stack || e).slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 900)); });
      await bootSpace(page, { vp, theme: 'dark', plan: EV });
      await openSectionByName(page, 'Space & seats');
      await page.waitForTimeout(900);
      await expect(page.getByText('This screen stopped working')).toHaveCount(0);
      expect(errs, 'no script error on Space & seats').toEqual([]);
      await expect(page.locator('[data-row^="helper-"], [data-bx-person], [data-bx-faces]')).toHaveCount(0);
      await expect(page.locator('[data-row="helpers"], [data-bx-helpers-door]').first()).toBeVisible();
    });

    for (const theme of ['light', 'dark']) {
      test('render ' + theme, async ({ page }) => {
        await open(page, vp, theme);
        if (vp.width > 600) await pick(page, await idOf(page, 'Jordan Ellis'));
        await page.screenshot({ path: SHOTS + 'helpers-' + vp.name + '-' + theme + '-list.png', fullPage: false });
        if (vp.width <= 600) { await pick(page, await idOf(page, 'Jordan Ellis')); await page.screenshot({ path: SHOTS + 'helpers-' + vp.name + '-' + theme + '-person.png', fullPage: false }); }
      });
    }
  });
}
