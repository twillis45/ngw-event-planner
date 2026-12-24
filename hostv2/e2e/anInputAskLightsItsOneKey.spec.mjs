// ─── AN INPUT ASK LIGHTS ITS ONE KEY (owner rulings 12/24/2026, "Next step can be an input") ───────────────────────────
// The rule (Opus, owner-approved 12/24/2026): "Every Next step has one lit key, and it commits the answer: it names our pick or her entry, waits with its
// reason printed when it has neither, and is never a guess about a fact only she knows." Rulings: (a) Run the day is the one lit key on event day;
// (b) an input ask's one primary counts as the lit key even while disabled until she types, provided the reason is printed; (c) next shows lit on choices;
// (d) the host does not know a fact: the lit key is the safe plan or "Not sure yet", the question kept open.
//
// Every expected word comes from the one source (src/lib/litPick.js, read through loadRootLib), never retyped here. "One lit key" is fixtures.mjs isLitKey, the
// one definition, counted by the kit's litKeys. Pure half: src/lib/__tests__/anInputAskLightsItsOneKey.test.js.
import { test, expect } from './fixtures.mjs';
import { VP, open, snap, litKeys, saved, COOKOUT, addDays } from './zzHeroHonestyKit.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const LP = await loadRootLib('litPick.js', { bundle: true });
const DR = await loadRootLib('dietRows.js', { bundle: true });
const TODAY = '2026-12-14';
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const ROSTER = (yes, maybe) => [...Array(yes)].map((_, i) => g(i + 1, 'Yes')).concat([...Array(maybe)].map((_, i) => g(yes + i + 1, 'Maybe')));
const Q0 = { ...COOKOUT(), id: 'inp-quiet', date: '2027-01-18', totalBudget: 1200, guestEstimate: 8, guests: ROSTER(0, 8),
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
const Qv = (id, o) => ({ ...Q0, id: 'inp-' + id, ...o });
const CATERER = { id: 'v1', name: 'Test Caterer', category: 'Catering', status: 'Booked', email: 'v1@example.com', coiStatus: 'n/a' };
// ask: the headline the seed must draw; lit: the ONE lit key's words (a RegExp), so a seed that drew some other ask fails by name.
const ASKS = {
  'start-time': { ev: Qv('start', { startTime: '', startTimeSource: '' }), ask: /confirm the start time/i, lit: /^use \d{1,2}:\d{2} [AP]M$/ },
  'headcount-by-number': { ev: Qv('count', { guests: [], guestEstimate: 0, guestMode: 'count' }), ask: /who.s coming/i, lit: new RegExp('^' + LP.LOCK_COUNT_WAITING + '$') },
  'headcount-nothing-chosen': { ev: Qv('unknown', { guests: [], guestEstimate: 0, guestMode: undefined }), ask: /who.s coming/i, lit: new RegExp('^' + LP.LOCK_COUNT_WAITING + '$') },
  'final-count-planned': { ev: Qv('final', { date: addDays(TODAY, 3) }), ask: /final guest count/i, lit: /^Set it at 8 — as planned$/ },
  'final-count-yeses': { ev: Qv('finaly', { date: addDays(TODAY, 3), guests: ROSTER(5, 3) }), ask: /final guest count/i, lit: /^Set it at 5 — confirmed yeses$/ },
  'catering-count-yeses': { ev: Qv('cater', { date: addDays(TODAY, 20), catererCount: 30, guests: ROSTER(8, 0), vendors: [CATERER] }), ask: /catering count/i, lit: /^Match confirmed yeses \(8\)$/ },
  'catering-count-no-yeses': { ev: Qv('cater0', { date: addDays(TODAY, 20), catererCount: 30, guests: ROSTER(0, 8), vendors: [CATERER] }), ask: /catering count/i, lit: /^Hold 8 plates anyway$/ },
  allergies: { ev: Qv('allergy', { dietaryNoted: false, allergiesNoted: false }), ask: /food allergy/i, lit: new RegExp('^' + LP.NOT_SURE_YET + '$') },
  'kind-of-place': { ev: Qv('kind', { venue: '', venueAddress: '', venueConfirmed: false, venueKind: undefined }), ask: /where is it|staying/i, lit: new RegExp('^' + LP.NOT_SURE_YET + '$') },
};
const VPS = [VP.P, VP.D];
const ONE = 'exactly one lit key, and it is the declared one';

for (const [name, A] of Object.entries(ASKS)) for (const vp of VPS) {
  test(`${name} ${vp.name}: ${ONE}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page, errors } = await open(browser, { vp, ev: A.ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      await page.waitForTimeout(500);
      const nx = (await snap(page)).next;
      expect(nx && nx.ask, 'the seed draws the ask it names').toMatch(A.ask);
      const keys = litKeys(nx).map((k) => k.t);
      expect(keys, `lit keys on "${nx.ask}": ${JSON.stringify(keys)}`).toHaveLength(1);
      expect(keys[0]).toMatch(A.lit);
      expect(errors, 'no page error').toEqual([]);
    } finally { await ctx.close(); }
  });
}

test('start-time: the hero asks only the hour (no day field), and the proposal is the lit key', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['start-time'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await expect(es.locator('input[type="time"]')).toHaveCount(1);
    await expect(es.locator('input[type="date"]')).toHaveCount(0);
    await es.locator('.cta', { hasText: /^use / }).click();
    await page.waitForTimeout(800);
    const ev = await saved(page);
    expect(ev.startTime, 'the proposed hour is written').toMatch(/^\d{2}:\d{2}$/);
    expect(((await snap(page)).next || {}).ask || '', 'the ask moves on once the hour is the host\u2019s').not.toMatch(/start time/i);
  } finally { await ctx.close(); }
});

for (const mode of ['count', undefined]) test(`headcount (${mode || 'nothing chosen'}): the key waits with its reason printed, and her typed number closes the ask`, async ({ browser }) => {
  const ev = Qv('hc-' + mode, { guests: [], guestEstimate: 0, guestMode: mode });
  const { ctx, page } = await open(browser, { vp: VP.P, ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    const key = es.locator('.cta', { hasText: LP.LOCK_COUNT_WAITING });
    await expect(key).toBeDisabled();
    await expect(es.locator('[data-why-off]')).toHaveText(LP.LOCK_COUNT_WHY);
    expect(await key.getAttribute('aria-describedby'), 'the key points at its printed reason').toBe(await es.locator('[data-why-off]').getAttribute('id'));
    // A typed number commits when she leaves the field (the existing path), so the waiting key never sits enabled over an open ask: the ask closes.
    const n = 30;
    await es.locator('input').first().fill(String(n));
    await es.locator('input').first().blur();
    await page.waitForTimeout(800);
    expect((await saved(page)).guestEstimate, 'the typed number is the answer').toBe(n);
    await expect(page.locator('.board[data-shell-view="next"] .escreen.on .cta', { hasText: LP.LOCK_COUNT_WAITING }), 'the waiting key is gone once she has answered').toHaveCount(0);
  } finally { await ctx.close(); }
});

test('final count: the lit key commits the number it names; the other number stays a quiet chip', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['final-count-yeses'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await expect(es.locator('.chip', { hasText: /^Set it at 8 — as planned$/ })).toHaveCount(1);
    await es.locator('.cta', { hasText: /^Set it at 5 — confirmed yeses$/ }).click();
    await page.waitForTimeout(800);
    const s = await saved(page);
    expect([s.guestMode, s.guestCount]).toEqual(['count', 5]);
  } finally { await ctx.close(); }
});

test('catering count: the lit row commits the confirmed yeses; the other row stays a row', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['catering-count-yeses'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await expect(es.locator('.decopt', { hasText: /^Hold 8 plates anyway$/ })).toHaveCount(1);
    await es.locator('.cta', { hasText: /^Match confirmed yeses \(8\)$/ }).click();
    await page.waitForTimeout(800);
    expect((await saved(page)).catererCount).toBe(8);
  } finally { await ctx.close(); }
});

// ── the allergies: "Not sure yet" is lit and holds; "Nobody has an allergy" is the quiet key, measured against the lit one ──
test('allergies: the guess is a quiet key (not the lit recipe), measured against "Not sure yet"', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS.allergies.ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const m = await page.evaluate(() => {
      const es = document.querySelector('.board[data-shell-view="next"] .escreen.on');
      // the lit recipe's marks: the glow under the key (::after) and the LED (::before), and the weight and height it stands at
      const read = (b) => { const cs = getComputedStyle(b); return { cls: b.className, shadow: cs.boxShadow, glow: getComputedStyle(b, '::after').content, led: getComputedStyle(b, '::before').content, h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width) }; };
      const lit = [...es.querySelectorAll('button')].find((b) => /^Not sure yet$/.test(b.innerText.trim()));
      const nobody = es.querySelector('[data-allergies-nobody]');
      return { lit: lit && read(lit), nobody: nobody && read(nobody), nobodyText: nobody && nobody.innerText.trim() };
    });
    expect(m.nobodyText).toBe(DR.NOBODY_ALLERGY_LABEL);
    expect(m.nobody.cls, 'the guess wears the quiet key class').toMatch(/\bmini\b/);
    expect(m.nobody.cls, 'and not the lit recipe').not.toMatch(/\bcta\b/);
    console.log('@@ quiet-vs-lit ' + JSON.stringify(m));
    expect(m.nobody.shadow, 'no lit edge on the quiet key').not.toBe(m.lit.shadow);
    expect(m.nobody.h, 'smaller than the lit key').toBeLessThan(m.lit.h);
  } finally { await ctx.close(); }
});

test('allergies: a known allergy keeps its one lit key ("Those are all of them") and offers no "Not sure yet"', async ({ browser }) => {
  const ev = Qv('allergy-known', { dietaryNoted: false, allergiesNoted: false, dietCounts: { 'Peanut allergy': 1 } });
  const { ctx, page } = await open(browser, { vp: VP.P, ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const nx = (await snap(page)).next;
    expect(nx.ask).toMatch(/allerg/i);
    const keys = litKeys(nx).map((k) => k.t);
    expect(keys, JSON.stringify(keys)).toHaveLength(1);
    expect(keys[0]).not.toBe(LP.NOT_SURE_YET);
  } finally { await ctx.close(); }
});

test('allergies: "Not sure yet" holds the call (it leaves Next step, is no answer) and it comes back on its comeback day', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS.allergies.ev, today: TODAY, theme: 'dark', skipCalm: true });
  let held;
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await es.locator('.cta', { hasText: new RegExp('^' + LP.NOT_SURE_YET + '$') }).click();
    await page.waitForTimeout(1200);
    held = await saved(page);
    const ids = Object.keys(held.callHolds || {});
    expect(ids, 'one hold, on the call\u2019s own id').toHaveLength(1);
    expect(held.callHolds[ids[0]]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(held.allergiesNoted, 'a hold is not an answer').toBeFalsy();
    expect(((await snap(page)).next || {}).ask || '', 'the ask left Next step').not.toMatch(/food allergy/i);
  } finally { await ctx.close(); }
  // the comeback day, a fresh load of the same saved plan
  const until = held.callHolds[Object.keys(held.callHolds)[0]];
  for (const [day, back] of [[addDays(until, -1), false], [until, true]]) {
    const r = await open(browser, { vp: VP.P, ev: held, today: day, theme: 'dark', skipCalm: true });
    try {
      const ask = ((await snap(r.page)).next || {}).ask || '';
      expect(/food allergy/i.test(ask), `on ${day} (comeback ${until}) the ask is ${back ? 'back' : 'still away'}: "${ask}"`).toBe(back);
    } finally { await r.ctx.close(); }
  }
});

// ── the kind of place ──
test('kind of place: "Not sure yet" is the one lit key, the kinds stay quiet keys, and the tap parks the venue', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['kind-of-place'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    expect(await es.locator('[data-vn-key]').count(), 'the Venue page\u2019s own kinds are still there').toBeGreaterThanOrEqual(2);
    expect(await es.locator('[data-vn-key].cta').count(), 'and none is lit').toBe(0);
    await es.locator('.cta', { hasText: new RegExp('^' + LP.NOT_SURE_YET + '$') }).click();
    await page.waitForTimeout(1000);
    const s = await saved(page);
    expect(Object.values(s.decisionBlockerStatus || {})).toContain('acknowledged');
    expect(((await snap(page)).next || {}).ask || '', 'the ask moved on').not.toMatch(/where is it|staying/i);
  } finally { await ctx.close(); }
});
