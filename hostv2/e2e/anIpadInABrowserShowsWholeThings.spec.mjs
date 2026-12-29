// ─── AN IPAD IN A BROWSER WINDOW SHOWS WHOLE THINGS (owner's iPad, 12/29/2026) ──────────────────────────────────────────────
// Held sideways with the browser's tab bar above the page, the window is about 690 to 700 tall. Two faults from one screenshot: the sidebar's
// second row of plan keys (Food, Money, Hiring) sat under the pinned Search with its words hidden, and Next step's parts line cut the open
// part's name to "Expected costs ar...". Own viewports. Made-up plan only (@example.com).
import { test, expect, settled, dateIn } from './fixtures.mjs';

const g = (n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' });
const EV = { id: 'e2e-ipad-window', name: 'Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(30), startTime: '15:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  venueConfirmed: true, guestMode: 'list', totalBudget: 100, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map(g), dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', vendors: [], timeline: [],
  budget: [{ id: 'b1', category: 'Food', label: 'Food', estimated: 900, actual: 900, amount: 900, paid: true }],
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };

const open = async (browser, baseURL, w, h, theme) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, baseURL });
  const page = await ctx.newPage();
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, t]) => {
    sessionStorage.setItem('ngw-neu-calm-seen', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', t);
  }, [EV, theme]);
  await page.goto(`./?neu=1&noanalytics=1&theme=${theme}`); await settled(page);
  await page.locator('.srail .srail-g:has(.srail-prog) > .srail-row').first().waitFor();
  await page.waitForTimeout(900);
  return { ctx, page };
};

// The owner's window (1210x696), the 11-inch with a tab bar, the smallest sideways iPad with one, and a short desktop window.
for (const [w, h] of [[1210, 696], [1180, 690], [1024, 690], [1280, 720]]) for (const theme of ['light', 'dark']) {
  test(`${w}x${h} ${theme}: the first two rows of plan keys are whole above Search, and the parts line cuts no word`, async ({ browser }, ti) => {
    const { ctx, page } = await open(browser, ti.project.use.baseURL, w, h, theme);
    await page.screenshot({ path: new URL(`../review-shots/ipad-window/${w}x${h}-${theme}.png`, import.meta.url).pathname });
    const m = await page.evaluate(() => {
      const rail = document.querySelector('.srail');
      const find = rail.querySelector('.srail-find');
      // the fade the pinned Search lays on whatever is above it (neu-panel-top.css); nothing to read may sit under it
      const limit = find.getBoundingClientRect().top - (parseFloat(getComputedStyle(find, '::before').height) || 0);
      const keys = [...rail.querySelectorAll('.srail-g:has(.srail-prog) > .srail-row')].filter((e) => e.getClientRects().length).slice(0, 6);
      const covered = [];
      for (const k of keys) {
        const r = k.getBoundingClientRect(); const word = k.querySelector('.neu-yp-key'); const wr = word.getBoundingClientRect();
        const hit = document.elementFromPoint(wr.left + wr.width / 2, wr.top + wr.height / 2);
        if (r.bottom > limit + 0.5 || !hit || !k.contains(hit)) covered.push(`${word.textContent} ends at ${Math.round(r.bottom)}, Search's fade starts at ${Math.round(limit)}`);
      }
      const places = [...rail.querySelectorAll('[data-shell-place]')].map((e) => ({ t: e.textContent.trim(), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, cut: [...e.querySelectorAll('.srail-l')].some((l) => l.scrollWidth > l.clientWidth + 1) }));
      const line = document.querySelector('[data-dn-prog-line]');
      const name = line.querySelector('[data-dn-open]');
      const cut = [...line.querySelectorAll('*'), line].filter((e) => e.getClientRects().length && getComputedStyle(e).overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim());
      const col = line.closest('[data-dn-prog]').getBoundingClientRect();
      const past = [...line.children].filter((e) => e.getClientRects().length).filter((e) => { const r = e.getBoundingClientRect(); return r.right > col.right + 1 || r.left < col.left - 1; }).map((e) => e.textContent.trim());
      // the card under the line starts below it: a line that took a second or third row pushes the question down, never prints over it
      const lb = line.getBoundingClientRect().bottom;
      const under = [...document.querySelectorAll('.board[data-shell-view="next"] > .hero .escreen.on :is([data-dn-kicker], .ask)')].filter((e) => e.getClientRects().length);
      const top = Math.min(...under.map((e) => e.getBoundingClientRect().top));
      // a name left out is one that could not be said whole: put back, it does not fit
      let fits = false;
      if (name && !name.getClientRects().length) { name.removeAttribute('data-cut'); fits = name.scrollWidth <= name.clientWidth; name.setAttribute('data-cut', ''); }
      return { fits, n: keys.length, covered, places, name: name && name.textContent, cut, past, over: Math.round(lb - top), under: under.length };
    });
    expect(m.n, 'premise: the six basics keys are in the sidebar').toBe(6);
    expect(m.covered, 'a plan key sits under Search at rest').toEqual([]);
    expect(m.places.map((p) => p.t)).toEqual(['Next step', 'Your plan', 'The Day', 'After']);
    expect(m.places.filter((p) => p.cut || p.w < 44 || p.h < 44), 'each place is whole and at least 44px each way').toEqual([]);
    expect(m.name, 'premise: the parts line names one open part').toBeTruthy();
    expect(m.cut, 'no word of the parts line is cut').toEqual([]);
    expect(m.fits, 'the name is left out although it fits whole').toBe(false);
    expect(m.past, 'the parts line stays inside its column').toEqual([]);
    expect(m.under, 'premise: the card under the line has words').toBeGreaterThan(0);
    expect(m.over, 'the parts line prints over the card under it (px)').toBeLessThanOrEqual(0);
    await ctx.close();
  });
}
