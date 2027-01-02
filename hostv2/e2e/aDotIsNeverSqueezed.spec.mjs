// A DOT IS NEVER SQUEEZED (owner 1/2/2027; the blue dot on a long key was drawn as a thin blue stroke). The dot is a ::before (or an <i>) in a flex
// key, so long words took its width. The shared recipe (src/neu-dot.css) says flex:none on every dot; measured here on the real keys with a long label.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const WORDS = 'Call the rental company about the forty folding chairs and the two long banquet tables for the backyard';
const EV = { id: 'dot', name: 'Backyard supper', type: 'Dinner Party', createdAt: new Date(Date.now() - 60 * 864e5).toISOString(), date: dateIn(8), startTime: '18:00', startTimeSource: 'host', venue: 'Our place', venueKind: 'home', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 12, guestCount: 12, guestCountSource: 'host', totalBudget: 900, guests: [], vendors: [], budget: [], timeline: [] };

for (const theme of ['light', 'dark']) for (const [w, h] of [[360, 740], [390, 844], [1440, 900]]) {
  test(`a key's dot stays round under long words: ${theme}, ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, theme]);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    // words put on the key the host is looking at, then the dot is measured as the browser draws it
    const measure = (key, pseudo) => key.evaluate((el, [words, ps]) => {
      const text = [...el.childNodes].filter((n) => n.nodeType === 3); if (text.length) text[0].textContent = words; else el.append(words);
      const dot = ps ? getComputedStyle(el, ps) : getComputedStyle(el.querySelector('.neu-led'));
      return { w: parseFloat(dot.width), h: parseFloat(dot.height) };
    }, [WORDS, pseudo]);
    const calm = page.locator('[data-neu-calm-go]');
    await expect(calm).toBeVisible({ timeout: 20000 });
    const c = await measure(calm, null);
    expect(c.w, 'the calm key\u2019s dot is as wide as it is tall').toBeCloseTo(c.h, 1);
    await calm.click();
    const key = page.locator('.hero.elegant .card.hero-card .cta:not(.soft):not(:disabled), .shell-cta .cta:first-of-type:not(.soft):not(:disabled)').filter({ visible: true }).first();
    await expect(key).toBeVisible({ timeout: 15000 });
    const m = await measure(key, '::before');
    expect(m.h, 'the dot is drawn').toBeGreaterThan(4);
    expect(m.w, 'the key\u2019s dot is as wide as it is tall').toBeCloseTo(m.h, 1);
  });
}
