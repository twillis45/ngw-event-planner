// ─── THE SIDEBAR AGREES WITH THE RIBBON, AND RANKS (owner, 12/6/2026) ────────
// The owner's upright iPad (v2026.12.06.1, dark, a cookout) read "Guests &
// invite · Open" under a ribbon that said "✓ Guests" ("Doesn't match"), and
// "Your plan · 4 of 13 handled" over the ribbon's "N of 7". With every open row
// saying "Open", nothing told her what came first ("Host should know what is
// priority for them"). Option B, chosen 12/6/2026:
//   1. a row that holds plan parts says what those parts say on the ribbon:
//      Done exactly when every one is ✓; a row that holds none says nothing;
//   2. the line over the list is the ribbon's own count ("5 of 7 handled");
//   3. exactly one row says Next, the one holding the part Next step asks
//      about (the ribbon's NOW); at most two say Needs you; the rest say
//      Later; no row says "Open".
// Checked where the list is: the sideways-tall iPad's sidebar (1032x1376), the
// upright iPad's ☰ menu (834x1194), and the phone's Your plan (390).
// Made-up plans only; every request that is not a GET is aborted.
import { test, expect, settled, openShellMenu } from './fixtures.mjs';

const dayIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
// The screenshot's plan, made up: date, place and count set, the food calls
// made, a rain plan, the budget far under the plan's cost, nobody hired yet.
const SAM = {
  id: 'agree-sam', name: 'Sam’s Winter Cookout', type: 'The Cookout', createdAt: dayIn(-16), date: dayIn(34), startTime: '14:00', startTimeSource: 'host',
  guestMode: 'headcount', guestCount: 30, guestCountSource: 'host', venueKind: 'home', venue: 'Home', venueAddress: '12 Elm St', venueCity: 'Springfield', venueState: 'VA',
  rainPlan: 'Move under the carport', totalBudget: 200, guests: [], vendors: [], timeline: [],
  budget: [{ id: 'b1', category: 'Food', item: 'Meat and sides', amount: 450, status: 'planned' }],
  foodChoices: { grill_master: 'Hire a pitmaster / caterer', cooking_model: 'Host does meat + key sides, family brings the rest',
    drinks: 'Red drink + soda + water (family-friendly)', game_day: 'No — cookout only', fire_type: 'Charcoal grill' },
};
// A plan with nothing in it yet: every part open, the date asked first.
const FRESH = { id: 'agree-fresh', name: 'Sam’s Winter Cookout', type: 'The Cookout', createdAt: dayIn(0), guests: [], vendors: [], budget: [], timeline: [] };

// The test's own map from a ledger part to the row that holds it (Date & time
// is its own row). Written out here, not imported, so the check does not lean
// on the code it checks.
const ROW_OF = { location: 'venue', venueaddress: 'venue', headcount: 'guests', thankyous: 'guests', food: 'food', shopping: 'food',
  budget: 'budget', vendors: 'vendors', payments: 'vendors', lodging: 'lodging', rain: 'rain', crabs: 'crabs' };
const rowOf = (id) => ROW_OF[id] || 'part:' + id;

const SIZES = [
  { k: '1032x1376', w: 1032, h: 1376, theme: 'dark' },
  { k: '834x1194', w: 834, h: 1194, theme: 'dark' },
  { k: '390', w: 390, h: 844, theme: 'light' },
];

const boot = async (page, size, ev) => {
  await page.setViewportSize({ width: size.w, height: size.h });
  await page.emulateMedia({ colorScheme: size.theme });
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', th);
  }, [ev, size.theme]);
  await page.goto('?elegant=1');
  await settled(page);
  await page.waitForTimeout(400);
};

// The ledger as Next step shows it: the upright iPad's ribbon, else the
// reasons list (on the phone it opens with "What's counted ▾").
const ledger = async (page) => {
  const rib = page.locator('[data-tt-ribbon] [data-part]');
  if (await rib.count()) {
    return rib.evaluateAll((els) => els.map((el) => ({ id: el.getAttribute('data-part'), done: el.getAttribute('data-state') === 'done', now: el.getAttribute('data-state') === 'now' })));
  }
  if (!(await page.locator('[data-reason-part]:visible').count())) await page.locator('[data-pp-prog] .pp-prog-b').click();
  await expect(page.locator('[data-reason-part]:visible').first()).toBeVisible();
  return page.locator('[data-reason-part]:visible').evaluateAll((els) => els.map((el) => ({
    id: el.getAttribute('data-reason-part'), done: el.getAttribute('data-state') === 'done', now: el.classList.contains('is-now') })));
};
const countLine = (parts) => {
  const done = parts.filter((p) => p.done).length;
  return done >= parts.length ? `All ${parts.length} handled` : `${done} of ${parts.length} handled`;
};

// The list: the sidebar where there is one (behind ☰ when upright), else Your plan.
const toList = async (page, size) => {
  if (size.w < 600) {
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await page.locator('[data-your-plan]').waitFor();
    return { rows: '[data-your-plan] .yp-row', head: '[data-yp-prog]' };
  }
  await openShellMenu(page);
  return { rows: '[data-shell-side] [data-shell-row]', head: '[data-side-prog]' };
};
const listRows = (page, sel) => page.locator(sel).evaluateAll((els) => els.map((el) => {
  const k = el.getAttribute('data-side-section') || el.getAttribute('data-yp-section') || (el.getAttribute('data-yp-part') ? 'part:' + el.getAttribute('data-yp-part') : null);
  const t = el.querySelector('[data-yp-state]');
  return { k, state: t ? t.getAttribute('data-yp-state') : null, word: t ? t.textContent.trim() : null };
})).then((rs) => rs.filter((r) => r.k));

for (const ev of [SAM, FRESH]) {
  for (const size of SIZES) {
    test(`${ev.id} at ${size.k}: every row says what its parts say on the ribbon, ranked, under the ribbon's count`, async ({ page }) => {
      await boot(page, size, ev);
      const parts = await ledger(page);
      // PREMISE: the ledger has open and (for Sam) handled parts, and Next step asks about one.
      expect(parts.length).toBeGreaterThan(3);
      expect(parts.some((p) => !p.done)).toBe(true);
      if (ev === SAM) expect(parts.filter((p) => p.done).map((p) => p.id)).toEqual(expect.arrayContaining(['headcount', 'food', 'rain']));
      const nowPart = parts.find((p) => p.now);
      expect(nowPart, 'Next step asks about a part').toBeTruthy();

      const { rows: rowSel, head } = await toList(page, size);
      // 2. One count: the ribbon's.
      await expect(page.locator(head).first()).toContainText(countLine(parts));
      const rows = await listRows(page, rowSel);
      const byRow = {};
      for (const p of parts) (byRow[rowOf(p.id)] = byRow[rowOf(p.id)] || []).push(p);
      // PREMISE: every counted part's row is on the list.
      for (const k of Object.keys(byRow)) expect(rows.map((r) => r.k), `the row for ${k}`).toContain(k);
      for (const r of rows) {
        const held = byRow[r.k] || [];
        // 1. A row with no part says nothing; a row with parts is Done exactly when all are ✓.
        if (!held.length) { expect([r.k, r.state]).toEqual([r.k, null]); continue; }
        expect([r.k, r.state === 'done']).toEqual([r.k, held.every((p) => p.done)]);
        // 3. An open row says how soon; never a bare "Open".
        if (r.state !== 'done') expect([r.k, ['next', 'now', 'later'].includes(r.state)]).toEqual([r.k, true]);
      }
      expect(rows.filter((r) => r.word === 'Open')).toEqual([]);
      // 3. Exactly one Next, on the row holding the part Next step asks about.
      expect(rows.filter((r) => r.state === 'next').map((r) => r.k)).toEqual([rowOf(nowPart.id)]);
      expect(rows.filter((r) => r.state === 'now').length).toBeLessThanOrEqual(2);
      // The words are the states'.
      const WORD = { done: 'Done', next: 'Next', now: 'Needs you', later: 'Later' };
      for (const r of rows.filter((x) => x.state)) expect([r.k, r.word]).toEqual([r.k, WORD[r.state]]);
    });
  }
}

// ─── ONE SYSTEM FOR THE STATUS WORDS, SPOKEN ON THE RIBBON TOO (owner, 12/6) ──
// The owner's markup of the option-B renders: "Color / weight" (Next was bold
// steel, the rest regular in three other colors, so the four did not read as a
// set) and "Consistent speak" (the sidebar said "Needs you" where the ribbon
// said only "Guests"). So:
//   4. every open part on the ribbon (or the reasons list where there is no
//      ribbon) says its row's word, and a ✓ part says no word;
//   5. every status word, wherever it is, has one weight; each state has one
//      color everywhere; and each word reads at 4.5:1 on what is behind it.
const wordsOf = (loc) => loc.evaluateAll((els) => els.map((el) => {
  const t = el.querySelector('[data-yp-state]');
  return { id: el.getAttribute('data-part') || el.getAttribute('data-reason-part'), state: t ? t.getAttribute('data-yp-state') : null, word: t ? t.textContent.trim() : null };
}));
// Every status word on the page, with its weight, its color and the color
// behind it (the first ancestor with a fill; the page color if none has one).
const looks = (page) => page.evaluate(() => {
  const rgb = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const behind = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
  const lum = ({ r, g, b }) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  return [...document.querySelectorAll('[data-yp-state]')].filter((el) => el.getBoundingClientRect().height > 0).map((el) => {
    const cs = getComputedStyle(el); const fg = rgb(cs.color); const bg = behind(el);
    const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
    return { state: el.getAttribute('data-yp-state'), w: Number(cs.fontWeight), color: cs.color, ratio: Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 };
  });
});

for (const ev of [SAM, FRESH]) {
  for (const size of SIZES) {
    test(`${ev.id} at ${size.k}: the ribbon says each row’s word, and the four words are one system`, async ({ page }) => {
      await boot(page, size, ev);
      const parts = await ledger(page);
      expect(parts.some((p) => !p.done)).toBe(true);
      const chipSel = (await page.locator('[data-tt-ribbon] [data-part]').count()) ? '[data-tt-ribbon] [data-part]' : '[data-reason-part]:visible';
      const chips = await wordsOf(page.locator(chipSel));
      const seen = await looks(page);
      const { rows: rowSel } = await toList(page, size);
      const rows = await listRows(page, rowSel);
      const wordOfRow = Object.fromEntries(rows.map((r) => [r.k, r.word]));
      // 4. Same words: an open part says its row's word; a ✓ part says none.
      for (const c of chips) {
        const p = parts.find((x) => x.id === c.id);
        expect([c.id, c.word]).toEqual([c.id, p.done ? null : wordOfRow[rowOf(c.id)]]);
      }
      // PREMISE: Next is said on the ribbon side too.
      expect(chips.filter((c) => c.state === 'next').length).toBeGreaterThan(0);
      // 5. One weight; one color per state; 4.5:1.
      const all = [...seen, ...(await looks(page))];
      expect(new Set(all.map((x) => x.state)).size, 'premise: more than one state on screen').toBeGreaterThan(1);
      expect([...new Set(all.map((x) => x.w))]).toEqual([600]);
      for (const s of new Set(all.map((x) => x.state))) expect([s, new Set(all.filter((x) => x.state === s).map((x) => x.color)).size]).toEqual([s, 1]);
      for (const x of all) expect([x.state, x.ratio >= 4.5], `${x.state} at ${x.ratio}:1`).toEqual([x.state, true]);
    });
  }
}
