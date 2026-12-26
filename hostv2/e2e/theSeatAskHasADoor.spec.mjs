// ─── THE SEAT ASK HAS A DOOR (owner 12/15/2026, live preview, neu, 1440) ───────────────────────────────
// The Next step hero read "Seat your guests." over "1 confirmed guest still needs a seat" with a headcount
// stepper (- 25 +, "guests") and chips 6 / 12 / 25, and NO control that takes the host to Seats: a dead end
// ("I want no dead ends and the hero has to be honest with the rest of screen").
// Cause: the seating raise is domain 'guests', and heroEditor's DOMAIN_EDITORS gave every domain-'guests' ask the
// headcount editor, which in a roster event has no key at all. The authored ask said "seat", the control said "how many".
// Part 1 (the bug): at four sizes, dark and light, the hero over a confirmed guest with no seat carries one lit key that
// names the act, is at least 44px, opens Seats with the guest listed, and Back returns.
// Part 2 (the sweep): no Next step hero, over every ask kind seeded here, renders with zero actionable controls.
// Made-up plans (@example.com); nothing is sent, bought or deleted.
import fs from 'node:fs';
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const PLANS = JSON.parse(fs.readFileSync(new URL('./heroTruthPlans.json', import.meta.url), 'utf8'));
const TODAY = '2026-12-14';
const VPS = [
  { name: '1440x900', w: 1440, h: 900, touch: false },
  { name: '1180x820', w: 1180, h: 820, touch: true },
  { name: '820x1180', w: 820, h: 1180, touch: true },
  { name: '390x844', w: 390, h: 844, touch: true, mobile: true },
];
const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const guest = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });

// One confirmed guest, nobody seated; everything else a host answers first is answered, so seating is the ask.
const SEAT = { id: 'sd-seat', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2027-01-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', totalBudget: 1200,
  guests: [1, 2, 3].map((n) => guest(n, 'Yes')).concat([4, 5, 6, 7, 8].map((n) => guest(n, 'Maybe'))), vendors: [], budget: [], timeline: [],
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };

async function boot(browser, { vp, ev, today = TODAY, theme = 'dark' }) {
  const { ctx, page } = await newPage(browser, vp);
  const errors = []; page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  await page.clock.setFixedTime(new Date(today + 'T10:00:00'));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1');
  await settled(page);
  return { ctx, page, errors };
}

// The hero's controls, read in the page: every visible, enabled button or link inside the Next step hero.
const readHero = (page) => page.evaluate(() => {
  const hero = document.querySelector('.board[data-shell-view="next"] > .hero');
  if (!hero) return null;
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[inert]'); };
  const label = (e) => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim();
  // upright, the ask's one key is in the pane's bar (owner 12/26/2026, "Approve the quiet iPad version")
  const bar = document.querySelector('[data-shell="pane"] > .shell-panebar .shell-cta');
  const controls = [hero, bar].filter(Boolean).flatMap((r) => [...r.querySelectorAll('button, a[href], [role="button"]')]).filter((e) => vis(e) && !e.disabled && e.getAttribute('aria-disabled') !== 'true')
    .map((e) => { const r = e.getBoundingClientRect(); return { label: label(e), cta: e.classList.contains('cta'), w: Math.round(r.width), h: Math.round(r.height), cls: String(e.className).slice(0, 40) }; });
  // a stepper or a chip is an input to an ask, not a door out of it
  const doors = controls.filter((c) => !/^(Fewer|More) guests$/i.test(c.label) && !/\bchip\b|\bmini\b/.test(c.cls) && !/^[−-]$|^\+$|^\d+$/.test(c.label));
  const ask = hero.querySelector('h2.ask, .ask');
  return { text: (hero.innerText || '').replace(/\s+/g, ' ').trim(), ask: ask ? ask.innerText.replace(/\s+/g, ' ').trim() : '', controls, doors };
});

for (const theme of ['dark', 'light']) for (const vp of VPS) {
  test(`the seat ask has a door at ${vp.name}, ${theme}: a lit key that opens Seats with the guest, and Back returns`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page, errors } = await boot(browser, { vp, ev: SEAT, theme });
    try {
      const h = await readHero(page);
      expect(h, 'Next step has a hero').toBeTruthy();
      // PREMISE: this is the seating ask, said in the screen's own words
      expect(h.text, 'the hero says someone needs a seat: ' + h.text).toMatch(/still needs? seats?/i);
      const key = h.doors.find((c) => /seat/i.test(c.label));
      expect(key, 'a control that names the act (Seat / Open Seats) is in the hero; controls: ' + JSON.stringify(h.controls)).toBeTruthy();
      expect(key.cta, 'it is the lit key (.cta), the one primary; hero controls: ' + JSON.stringify(h.controls)).toBe(true);
      expect(key.h, 'at least 44px tall: ' + JSON.stringify(key)).toBeGreaterThanOrEqual(44);
      expect(h.doors.filter((c) => c.cta).length, 'one lit key, not two').toBe(1);
      await page.locator('.board[data-shell-view="next"] > .hero .cta:not([disabled]), [data-shell="pane"] > .shell-panebar .shell-cta .cta:not([disabled])').first().click({ timeout: 5000 });
      await page.waitForTimeout(900);
      // Seats is open (the part page or the sheet) and lists the unseated guest by name
      const seats = page.locator('[data-parts-kit="seating"], .sheet, [role="dialog"]').filter({ hasText: /Guest Number1/ }).first();
      // Seats is open (the sheet titled "Who sits where") and lists the unseated guest by name
      await expect(page.locator('#sheet-title'), 'Seats opens').toHaveText('Who sits where', { timeout: 10_000 });
      await expect(page.locator('.sheet').getByText('Guest Number1').first(), 'with the unseated guest listed').toBeVisible({ timeout: 10_000 });
      // ONE SOURCE (owner 12/15/2026): the hero's count is the Seats part's unseated list, not a second tally
      const heroN = Number(/(\d+) confirmed guests? still needs?/i.exec(h.text)[1]);
      const sheetText = await page.locator('.sheet').first().innerText();
      const unseated = sheetText.slice(sheetText.search(/Still need a seat/i), sheetText.search(/The tables/i));
      expect((unseated.match(/Guest Number\d+/g) || []).length, 'the hero says ' + heroN + '; Seats lists that many unseated guests').toBe(heroN);
      expect(heroN, 'three confirmed, none seated (the Maybes are not counted)').toBe(3);
      // and Done returns to Next step
      const back = page.locator('.sheet').getByRole('button', { name: /^done$/i }).first();
      await expect(back, 'Done is there').toBeVisible({ timeout: 5000 });
      await back.click({ timeout: 8000 }); await page.waitForTimeout(1200);
      await expect(page.locator('#sheet-title'), 'the sheet is gone').toBeHidden({ timeout: 10_000 });
      await expect(page.locator('.board[data-shell-view="next"] > .hero'), 'Done returns to Next step').toBeVisible({ timeout: 10_000 });
      expect(errors, 'no page errors').toEqual([]);
    } finally { await ctx.close(); }
  });
}

// ── Part 2, THE SWEEP: no ask kind renders a hero with zero actionable controls ──────────────────────────────
// Every ask below is seeded from a shape the other hero specs already use. A "door" is a control that answers or leaves the ask:
// not a stepper (Fewer/More), not a chip, not a bare number. The hero must carry at least one.
const cookout = (over) => ({ ...SEAT, id: 'sd-sw', guests: Array.from({ length: 12 }, (_, i) => guest(i, i < 7 ? 'Yes' : 'Pending')), guestEstimate: 12,
  dietaryNoted: false, rainPlan: '', must_have_moment: '', venueConfirmed: false, foodChoices: {}, totalBudget: undefined, ...over });
const ASKS = {
  'budget (cookout, nothing set)': { ev: cookout({}), today: TODAY },
  'headcount (count mode, no count)': { ev: cookout({ guestMode: 'count', guests: [], guestEstimate: 0, guestCount: undefined }), today: TODAY },
  'venue (retirement party, no place)': { ev: { ...cookout({}), id: 'sd-ven', type: 'Retirement Party', date: addDays(TODAY, 30), vendors: [], venue: '', venueKind: '', venueAddress: '', totalBudget: 2000 }, today: TODAY },
  'a decision (dinner party, food)': { ev: { ...cookout({}), id: 'sd-dec', type: 'Dinner Party', date: addDays(TODAY, 20), totalBudget: 900, dietaryNoted: true, allergiesNoted: true }, today: TODAY },
  'seating (a confirmed guest, no seat)': { ev: SEAT, today: TODAY },
};
for (const k of Object.keys(PLANS)) ASKS['typed plan: ' + k] = { ev: PLANS[k], today: addDays(PLANS[k].date, -4) };

for (const [name, { ev, today }] of Object.entries(ASKS)) for (const vp of [VPS[0], VPS[3]]) {
  test(`SWEEP ${name} at ${vp.name}: the hero is never a dead end`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, { vp, ev, today });
    try {
      const h = await readHero(page);
      expect(h, 'Next step has a hero').toBeTruthy();
      expect(h.ask || h.text, 'the hero says something').toBeTruthy();
      expect(h.doors.length, `"${h.ask}" has at least one control that answers or leaves it; controls: ` + JSON.stringify(h.controls)).toBeGreaterThan(0);
      // the primary is at least 44px (a quiet text link beside it, such as "Start a guest list", is not the door)
      expect(h.doors.some((c) => c.h >= 44), 'one door is at least 44px tall: ' + JSON.stringify(h.doors)).toBe(true);
    } finally { await ctx.close(); }
  });
}
