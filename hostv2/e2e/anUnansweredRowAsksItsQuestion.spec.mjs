// ─── AN UNANSWERED ROW ASKS ITS QUESTION (owner, 12/16/2026, Make it yours at 1440) ────────────────────────
// "Not yet" under all four rows said nothing: not a status, not a question, not an action. On every part page
// (the part list is the app's own: sectionDirectory, read by sectionLabels), at 1440 and 390, dark and light: no row's second line is a
// placeholder word, no two sibling rows share a second line, an unanswered row reads its question, an answered
// row its answer, the lede carries no "· Not yet", every row is 44px tall and a keyboard door.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { sectionLabels } from '../scripts/sectionLabels.mjs';

const PLACEHOLDER = /^(not yet|not set( yet)?|none yet|nothing yet|to do|tbd|pending|unknown|—)$/i;
const FRESH = {
  id: 'rw-fresh', createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [], vendors: [], guests: [],
  name: 'Dana’s send-off', type: 'Retirement Party',
};
const ASKS = ['Who is it for?', 'Why does this one matter?', 'What’s the one moment that has to happen?', 'What should guests tag?'];
const boot = async (page, w, h, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, FRESH);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
};
const rowsOf = async (page, kit) => {
  if (page.viewportSize().width < 1440) {
    const fold = kit.locator('[data-path-fold] button');
    if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  }
  return kit.locator('[data-path] [data-step]');
};
const seconds = (rows) => rows.evaluateAll((els) => els.map((e) => ({
  k: e.getAttribute('data-step'), sub: (e.querySelector('.nm small') || {}).textContent || '', val: (e.querySelector('.val') || {}).textContent || '',
  h: e.getBoundingClientRect().height, tag: e.tagName, tab: e.tabIndex,
})));

for (const [w, h] of [[1440, 900], [390, 844]]) for (const theme of ['dark', 'light']) {
  test(`${w} ${theme}: Make it yours rows each ask their own question`, async ({ page }) => {
    await boot(page, w, h, theme);
    await openSectionByName(page, 'Make it yours', { settle: 900 });
    const kit = page.locator('[data-parts-kit="meaning"]');
    await expect(kit).toBeVisible();
    const rows = await rowsOf(page, kit);
    await expect(rows).toHaveCount(4);
    const got = await seconds(rows);
    expect(got.map((r) => r.sub)).toEqual(ASKS);
    for (const r of got) {
      expect(r.sub + '|' + r.val).not.toMatch(PLACEHOLDER);
      expect(r.val, r.k + ' says nothing beside its question').toBe('');
      expect(r.h, r.k + ' is at least 44px').toBeGreaterThanOrEqual(44);
      expect(r.tag, r.k + ' is a button, a door').toBe('BUTTON');
    }
    expect(new Set(got.map((r) => r.sub)).size).toBe(got.length);
  });
}

test('1440: the lede on Make it yours names the step, with no trailing "· Not yet"', async ({ page }) => {
  await boot(page, 1440, 900, 'dark');
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/Next: [^\n]*· Not yet/);
});

// EVERY PART PAGE, from the app's own list of doors: no placeholder second line, no two siblings alike.
for (const [w, h] of [[1440, 900], [390, 844]]) {
  test(`${w}: every part page's rows say no placeholder word and no two siblings repeat`, async ({ page }) => {
    test.setTimeout(240_000);
    await boot(page, w, h, 'dark');
    const labels = sectionLabels();
    let seen = 0; const bad = [];
    for (const label of labels) {
      try { await openSectionByName(page, label, { settle: 500, timeout: 4000 }); } catch { continue; }
      const kit = page.locator('[data-parts-kit]').first();
      if (!(await kit.count()) || !(await kit.isVisible())) continue;
      const rows = await rowsOf(page, kit);
      const got = await seconds(rows);
      // Gear has no "Start to finish" (owner 12/28): its own rows are read. Two things can both honestly say "Rent · Need 5",
      // so a repeat there is the same name and second line.
      const gear = await kit.locator('[data-gear]').evaluateAll((els) => els.map((e) => { const nm = e.querySelector('.nm'); const small = nm && nm.querySelector('small'); return { name: nm && nm.firstChild ? nm.firstChild.textContent.trim() : '', sub: small ? small.textContent.trim() : '' }; }));
      if (gear.length) {
        seen += 1;
        for (const r of gear) if (!r.sub || PLACEHOLDER.test(r.sub)) bad.push(label + ' / ' + r.name + ': "' + r.sub + '"');
        const both = gear.map((r) => r.name + ' | ' + r.sub);
        if (new Set(both).size !== both.length) bad.push(label + ': rows repeat ' + JSON.stringify(both));
      }
      if (!got.length) continue;
      seen += gear.length ? 0 : 1;
      for (const r of got) if (PLACEHOLDER.test(r.sub.trim())) bad.push(label + ' / ' + r.k + ': "' + r.sub + '"');
      const subs = got.map((r) => r.sub).filter(Boolean);
      if (new Set(subs).size !== subs.length) bad.push(label + ': siblings repeat ' + JSON.stringify(subs));
    }
    expect(seen, 'the loop reached part pages').toBeGreaterThanOrEqual(3);
    expect(bad).toEqual([]);
  });
}
