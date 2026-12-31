// THE CHOICE SCREEN ON NEXT STEP IS BUILT LIKE ITS SIBLINGS (owner 12/31/2026: "First screenshot is styling. Don't think it's
// consistent"; handoff/2026-12-28/DIAG-cookout-budget.md, styling rows 1-9 and 11). Every number here is measured off the page.
import { test, expect, settled, quietDateIn } from './fixtures.mjs';

const EV = { id: 'e2e-choice-recipe', recordKind: 'host_event', type: 'Cookout', name: 'Test Cookout', date: quietDateIn(23), startTime: '15:00', startTimeSource: 'host',
  guestMode: 'count', guestEstimate: 29, guestCount: 29, guestCountSource: 'host', totalBudget: 435, budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20',
  venue: 'Home', venueKind: 'home', venueCity: 'Anytown', venueState: 'GA', dietaryNoted: true, allergiesNoted: true };

async function open(page, width, height, theme) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(([e, t]) => { sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-theme', t);
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, theme]);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  await expect(page.locator('.decopt[data-told]:visible')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
}

// ONE INSET FOR EVERY ROW (review 12/31/2026): how far each answer's name starts from the first one's.
const nameLefts = () => {
  const x = [...document.querySelectorAll('.decopts .decopt .decopt-name')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().left);
  return x.map((v) => Math.round(Math.abs(v - x[0])));
};

for (const [width, height] of [[390, 844], [834, 1072], [1194, 834]]) {
  test(`${width}x${height}: rows, one axis, "our pick" beside its name, one order, Undo on the line`, async ({ page }) => {
    await open(page, width, height, 'light');
    const m = await page.evaluate(() => {
      const shown = (q) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length);
      const one = (q) => shown(q)[0];
      const mid = (e) => { const r = e.getBoundingClientRect(); return (r.left + r.right) / 2; };
      // the baseline of an element's first text line: a zero-height inline box stands on it
      const base = (e) => { const i = document.createElement('i'); i.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; const t = [...e.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || e.firstChild; e.insertBefore(i, t); const y = i.getBoundingClientRect().bottom; i.remove(); return y; };
      const told = one('.decopt[data-told]'); const name = told.querySelector('.decopt-name'); const badge = told.querySelector('.decopt-badge');
      const text = document.createRange(); text.selectNodeContents(name); const n = text.getBoundingClientRect(); const b = badge.getBoundingClientRect();
      const cs = getComputedStyle(told); const dot = told.querySelector('.optdot'); const link = one('.spread-link'); const ask = one('.ask'); const disc = one('.decopt-disc');
      const range = document.createRange(); range.selectNodeContents(ask); const a = range.getBoundingClientRect();
      const beside = b.top < n.bottom;
      return {
        raised: cs.boxShadow !== 'none', inset: parseFloat(cs.paddingLeft), radio: !!dot && dot.getBoundingClientRect().width > 0,
        radios: shown('.decopts button.decopt').every((x) => x.querySelector('.optdot')),
        gap: Math.round(beside ? b.left - n.right : b.top - n.bottom), sameBaseline: !beside || Math.abs(base(name) - base(badge)) <= 1,
        nameSize: parseFloat(getComputedStyle(name).fontSize),
        linkOnAxis: getComputedStyle(ask).textAlign === 'center' ? Math.abs(mid(link) - (a.left + a.right) / 2) <= 2 : Math.abs(link.getBoundingClientRect().left - told.getBoundingClientRect().left) <= 2,
        others: shown('.decopts button.decopt').length, belowTold: shown('.decopts button.decopt').every((x) => x.getBoundingClientRect().top >= told.getBoundingClientRect().bottom),
        disc: disc ? [getComputedStyle(disc).textAlign, parseFloat(getComputedStyle(disc).fontSize), Math.abs(mid(disc) - mid(told)) <= 2] : null,
      };
    });
    expect({ raised: m.raised, inset: m.inset >= 12, radio: m.radio, radios: m.radios }).toEqual({ raised: true, inset: true, radio: true, radios: true });
    expect(m.gap).toBeLessThanOrEqual(16);
    expect(m.sameBaseline).toBe(true);
    expect(m.nameSize).toBe(17);
    for (const d of await page.evaluate(nameLefts)) expect(d, 'every name starts on one line down the list').toBeLessThanOrEqual(1);
    expect(m.linkOnAxis).toBe(true);
    expect(m.others, 'every other answer is shown, turned either way').toBeGreaterThan(0);
    expect(m.belowTold).toBe(true);
    expect(m.disc).toBeNull();
    await page.screenshot({ path: `test-results/choice-recipe/${width}.png`, animations: 'disabled' });
    await page.locator('[data-pick-go]:visible').first().click();
    await expect(page.locator('.decided-undo')).toBeVisible();
    await page.waitForTimeout(600);
    const off = await page.evaluate(() => {
      const base = (e) => { const i = document.createElement('i'); i.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; e.appendChild(i); const y = i.getBoundingClientRect().bottom; i.remove(); return y; };
      const line = document.querySelector('.decided-line'); const undo = line.querySelector('.decided-undo');
      const word = document.createElement('span'); line.querySelector('.decided-ck').after(word); word.textContent = 'x';
      const d = Math.abs(base(word) - base(undo)); word.remove(); return d;
    });
    expect(off, 'Undo sits on the baseline of "Decided"').toBeLessThanOrEqual(1);
  });
}

// A SIDEWAYS PHONE (review 12/31/2026: the raised row was 17px high, its lip through the name): the told row's words stand
// inside its edges, clear of them by the smallest step, and the names still share one inset.
for (const theme of ['light', 'dark']) {
  for (const [width, height] of [[844, 390], [667, 375]]) {
    test(`${width}x${height}, ${theme}: the told row's words clear its edges, one inset`, async ({ page }) => {
      await open(page, width, height, theme);
      await page.screenshot({ path: `test-results/choice-recipe/${width}-${theme}.png`, animations: 'disabled' });
      const m = await page.evaluate(() => {
        const row = [...document.querySelectorAll('.decopt[data-told]')].find((e) => e.getClientRects().length);
        const r = row.getBoundingClientRect(); const step = parseFloat(getComputedStyle(row).getPropertyValue('--sp-1'));
        const walk = document.createTreeWalker(row, NodeFilter.SHOW_TEXT); const out = [];
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent.trim()) continue;
          const g = document.createRange(); g.selectNodeContents(n);
          for (const t of g.getClientRects()) if (t.top - r.top < step - 0.5 || r.bottom - t.bottom < step - 0.5) out.push(`${n.textContent.trim().slice(0, 30)}: ${Math.round(t.top - r.top)}/${Math.round(r.bottom - t.bottom)} of ${Math.round(r.height)}`);
        }
        return out;
      });
      expect(m).toEqual([]);
      for (const d of await page.evaluate(nameLefts)) expect(d, 'every name starts on one line down the list').toBeLessThanOrEqual(1);
    });
  }
}
