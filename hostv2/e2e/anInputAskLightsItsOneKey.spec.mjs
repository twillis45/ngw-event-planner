// ─── AN INPUT ASK LIGHTS ITS ONE KEY (owner rulings 12/24/2026, "Next step can be an input") ───────────────────────────
// The rule (Opus, owner-approved 12/24/2026): "Every Next step has one lit key, and it commits the answer: it names our pick or her entry, waits with its
// reason printed when it has neither, and is never a guess about a fact only she knows." Rulings: (a) Run the day is the one lit key on event day;
// (b) an input ask's one primary counts as the lit key even while disabled until she types, provided the reason is printed; (c) next shows lit on choices;
// (d) the host does not know a fact: the lit key is the safe plan or "Not sure yet", the question kept open.
//
// Every expected word comes from the one source (src/lib/litPick.js, read through loadRootLib), never retyped here. "One lit key" is fixtures.mjs isLitKey, the
// one definition, counted by the kit's litKeys. Pure half: src/lib/__tests__/anInputAskLightsItsOneKey.test.js.
import { test, expect, layoutSettled } from './fixtures.mjs';
import { VP, open, snap, litKeys, saved, COOKOUT, addDays } from './zzHeroHonestyKit.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const LP = await loadRootLib('litPick.js', { bundle: true });
const DR = await loadRootLib('dietRows.js', { bundle: true });
const PB = await loadRootLib('playbooks/index.js', { bundle: true });
// every food line bought, so the buy ask stands down and the allergy question is the hero (Opus review round 3, measured)
const allBought = (ev) => { const got = {}; for (const x of ((PB.playbookFoodPlan(ev) || {}).list || [])) if (x && x.id) got[x.id] = true; return { ...ev, foodGot: got }; };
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
  // only the event type is known (the rule of thumb): the lit key WAITS for her time; her own word ("afternoon") grounds the proposal, which is then the lit key
  'start-time': { ev: Qv('start', { startTime: '', startTimeSource: '' }), ask: /confirm the start time/i, keys: 2, lit: new RegExp('^' + LP.START_TIME_WAITING + '$') },
  'start-time-grounded': { ev: Qv('startg', { startTime: '', startTimeSource: '', timeOfDay: 'afternoon' }), ask: /confirm the start time/i, keys: 1, lit: /^Start at \d{1,2}:\d{2} [AP]M$/ },
  'headcount-by-number': { ev: Qv('count', { guests: [], guestEstimate: 0, guestMode: 'count' }), ask: /who.s coming/i, lit: new RegExp('^' + LP.LOCK_COUNT_WAITING + '$') },
  'headcount-nothing-chosen': { ev: Qv('unknown', { guests: [], guestEstimate: 0, guestMode: undefined }), ask: /who.s coming/i, lit: new RegExp('^' + LP.LOCK_COUNT_WAITING + '$') },
  'final-count-planned': { ev: Qv('final', { date: addDays(TODAY, 3) }), ask: /final guest count/i, keys: 2, lit: /^Set it at 8 — as planned$/ },
  'final-count-yeses': { ev: Qv('finaly', { date: addDays(TODAY, 3), guests: ROSTER(5, 3) }), ask: /final guest count/i, keys: 3, lit: /^Set it at 5 — confirmed yeses$/ },
  'catering-count-yeses': { ev: Qv('cater', { date: addDays(TODAY, 20), catererCount: 30, guests: ROSTER(5, 3), vendors: [CATERER] }), ask: /catering count/i, keys: 2, lit: /^Set it at 5 — confirmed yeses$/ },
  'catering-count-no-yeses': { ev: Qv('cater0', { date: addDays(TODAY, 20), catererCount: 30, guests: ROSTER(0, 8), vendors: [CATERER] }), ask: /catering count/i, keys: 1, lit: /^Set it at 8 — as planned$/ },
  // the planned number is the app's own typical, not hers: the lit key is the safe one
  'final-count-typical': { ev: Qv('finalt', { date: addDays(TODAY, 3), guestCountSource: 'playbook-typical' }), ask: /final guest count/i, keys: 2, lit: /^Check the list first$/ },
  allergies: { ev: Qv('allergy', { dietaryNoted: false, allergiesNoted: false }), ask: /food allergy/i, keys: 2, lit: new RegExp('^' + LP.NOT_SURE_YET + '$') },
  // ROUND 3 (Opus review of 62d9444ba, 12/24/2026). The usual new event: eventFromSentence writes 15:00 'derived' (rule of thumb), and that event's hero is the start-time ask: the guess is NOT lit, the lit key waits, "Yes" is quiet.
  'start-time-derived': { ev: Qv('startd', { startTime: '15:00', startTimeSource: 'derived', startTimeBasis: 'rule-of-thumb' }), ask: /confirm the start time/i, keys: 2, lit: new RegExp('^' + LP.START_TIME_WAITING + '$') },
  'start-time-derived-grounded': { ev: Qv('startdg', { startTime: '15:00', startTimeSource: 'derived', startTimeBasis: 'daylight' }), ask: /confirm the start time/i, keys: 1, lit: /^Yes, 3:00 PM$/ },
  // 8 yeses of 8 planned: the two numbers match, so there is ONE key
  'catering-count-matching': { ev: Qv('caterm', { date: addDays(TODAY, 20), catererCount: 30, guests: ROSTER(8, 0), vendors: [CATERER] }), ask: /catering count/i, keys: 1, lit: /^Set it at 8 — confirmed yeses$/ },
  // the planned number is the app's own typical: the safe key lights, in list mode with no yeses AND in count mode (where the covered number is our own, not "your count")
  'catering-count-typical-list': { ev: Qv('caterl', { date: addDays(TODAY, 20), catererCount: 30, guests: ROSTER(0, 8), guestCountSource: 'playbook-typical', vendors: [CATERER] }), ask: /catering count/i, keys: 2, lit: /^Check the list first$/ },
  'catering-count-typical-count-mode': { ev: Qv('caterc', { date: addDays(TODAY, 20), catererCount: 30, guests: [], guestMode: 'count', guestEstimate: 8, guestCountSource: 'playbook-typical', vendors: [CATERER] }), ask: /catering count/i, keys: 2, lit: /^Check the list first$/ },
  // within a day of the event a hold would hide the ask until the event is over: no "Not sure yet", the lit key waits for her pick
  // R4: a plan whose shopping is bought and roster is in, a day out: the allergy editor is the hero and no hold can come back, so the lit key WAITS and "Nobody has an allergy" is quiet
  'allergies-t1': { ev: allBought(Qv('allergyt1', { date: addDays(TODAY, 1), guests: ROSTER(8, 0), dietaryNoted: false, allergiesNoted: false })), ask: /food allergy/i, keys: 2, lit: new RegExp('^' + LP.NOTE_THE_ALLERGIES + '$') },
  // R4: a time SHE said ("cookout at 5") is hers: "Yes, 5:00 PM" is the lit key, never waiting
  'start-time-said': { ev: Qv('starts', { startTime: '5:00 PM', startTimeSource: 'derived', startTimeBasis: 'said-hour-only' }), ask: /confirm the start time/i, keys: 1, lit: /^Yes, 5:00 PM$/ },
  'kind-of-place-t1': { ev: Qv('kindt1', { date: addDays(TODAY, 1), venue: '', venueAddress: '', venueConfirmed: false, venueKind: undefined }), ask: /where is it|staying/i, lit: new RegExp('^' + LP.SET_THE_PLACE + '$') },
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

test('start-time (type only): the lit key waits with its reason printed; the quiet "Start at" key writes the suggestion', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['start-time'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await expect(es.locator('input[type="time"]')).toHaveCount(1);
    await expect(es.locator('input[type="date"]')).toHaveCount(0);
    const key = es.locator('.cta', { hasText: new RegExp('^' + LP.START_TIME_WAITING + '$') });
    await expect(key).toBeDisabled();
    await expect(es.locator('[data-why-off]')).toHaveText(LP.START_TIME_WHY);
    const quiet = es.locator('button.mini', { hasText: /^Start at / });
    await expect(quiet, 'the suggestion is a quiet key, never lit').toHaveCount(1);
    await quiet.click();
    await page.waitForTimeout(800);
    expect((await saved(page)).startTime, 'the suggested hour is written').toMatch(/^\d{2}:\d{2}$/);
  } finally { await ctx.close(); }
});
test('start-time (her own word grounds it): "Start at" is the one lit key and writes the hour', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['start-time-grounded'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await expect(es.locator('input[type="date"]')).toHaveCount(0);
    await es.locator('.cta', { hasText: /^Start at / }).click();
    await page.waitForTimeout(800);
    expect((await saved(page)).startTime).toMatch(/^\d{2}:\d{2}$/);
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
    await expect(es.locator('.decopt', { hasText: /^Set it at 8 — as planned$/ })).toHaveCount(1);
    await es.locator('.cta', { hasText: /^Set it at 5 — confirmed yeses$/ }).click();
    await page.waitForTimeout(800);
    expect((await saved(page)).catererCount).toBe(5);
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
test('kind of place: "Not sure yet" is the one lit key, the kinds stay quiet keys, and the tap is a dated hold (not a park)', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['kind-of-place'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    expect(await es.locator('[data-vn-key]').count(), 'the Venue page\u2019s own kinds are still there').toBeGreaterThanOrEqual(2);
    expect(await es.locator('[data-vn-key].cta').count(), 'and none is lit').toBe(0);
    await es.locator('.cta', { hasText: new RegExp('^' + LP.NOT_SURE_YET + '$') }).click();
    await page.waitForTimeout(1000);
    const s = await saved(page);
    expect(Object.values(s.decisionBlockerStatus || {}), 'not "you are handling it"').not.toContain('acknowledged');
    expect(s.callHolds && s.callHolds['blocker:venue-selection'], 'a comeback day is written').toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText(LP.HELD_LATER).first(), 'the receipt says it will be asked again').toBeVisible();
    expect(((await snap(page)).next || {}).ask || '', 'the ask moved on').not.toMatch(/where is it|staying/i);
  } finally { await ctx.close(); }
});

// ── the venue's website, read on the hero: "Use these" is the one lit key while its card shows (round 2, Opus P2-2) ──
test('venue website found: "Use these" is the one lit key and the hero\u2019s address Save steps back, then returns when the card is dismissed', async ({ browser }) => {
  const ev = Qv('site', { venue: '', venueAddress: '', venueConfirmed: false, venueKind: 'venue' });
  const { ctx, page } = await open(browser, { vp: VP.D, ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    await page.route('https://e2e-mock.invalid/api/venue/read', (route) => route.fulfill({ status: 200, json: { name: 'Nizuc Resort & Spa', kind: '', street: '', city: '', region: '', postcode: '', country: '', addressText: '', phone: '1-855-696-4982', email: '', sourceHost: 'www.nizuc.com', found: ['name', 'phone'] } }));
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    expect(litKeys((await snap(page)).next).map((k) => k.t), 'before a site is read the address Save is the one lit key').toEqual(['Save']);
    await es.locator('[data-venue-site-open]').click();
    await es.locator('[data-venue-site-input]').fill('nizuc.com');
    await es.locator('[data-venue-site-read]').click();
    await expect(es.locator('[data-venue-site-card]')).toBeVisible();
    await expect.poll(async () => litKeys((await snap(page)).next).map((k) => k.t), { message: 'with the card up, "Use these" alone is lit' }).toEqual(['Use these']);
    await es.locator('[data-venue-site-no]').click();
    await expect.poll(async () => litKeys((await snap(page)).next).map((k) => k.t), { message: 'dismissed, the Save is the one lit key again' }).toEqual(['Save']);
  } finally { await ctx.close(); }
});

// ── round 2: the renders' two layout defects, measured (owner 12/24/2026, one lit key) ──
const box = (loc) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, cx: (r.left + r.right) / 2, t: r.top, b: r.bottom }; });
test('catering count 1440x900: the lit row is as wide as the quiet row under it', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.D, ev: ASKS['catering-count-yeses'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on .decopts');
    const lit = await box(es.locator('.cta').first());
    const quiet = await box(es.locator('.decopt').first());
    expect(Math.abs(lit.w - quiet.w), `lit ${lit.w}px, quiet ${quiet.w}px`).toBeLessThanOrEqual(1);
    expect(Math.abs(lit.cx - quiet.cx), 'and on the same centre line').toBeLessThanOrEqual(1);
  } finally { await ctx.close(); }
});
test('allergies 1440x900: the quiet key sits on the lit key\u2019s centre line, a gap apart', async ({ browser }) => {
  const { ctx, page } = await open(browser, { vp: VP.D, ev: ASKS.allergies.ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    // the ask is still rising (askrise: translateY 22px) when open() returns; lit and quiet are read in two round trips
    await layoutSettled(page);
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    const lit = await box(es.locator('.cta', { hasText: new RegExp('^' + LP.NOT_SURE_YET + '$') }));
    const quiet = await box(es.locator('button', { hasText: DR.NOBODY_ALLERGY_LABEL }));
    expect(Math.abs(lit.cx - quiet.cx), `lit centre ${lit.cx}, quiet centre ${quiet.cx}`).toBeLessThanOrEqual(1);
    expect(quiet.t - lit.b, 'a real gap under the lit key').toBeGreaterThanOrEqual(8);
  } finally { await ctx.close(); }
});

// ── ONE KEY COLUMN, measured (round 2, owner 12/24/2026, UX_12 §1.2): in every ask that stands more than one key, the lit key and the quiet keys are one width, on one centre line, a token gap apart, and a quiet key is at least the tap minimum tall ──
const VP700 = { name: '700x1000 touch', w: 700, h: 1000, touch: true, mobile: true };
for (const name of ['start-time', 'start-time-grounded', 'start-time-derived', 'start-time-derived-grounded', 'final-count-planned', 'final-count-yeses', 'final-count-typical', 'catering-count-yeses', 'catering-count-no-yeses', 'catering-count-matching', 'catering-count-typical-list', 'catering-count-typical-count-mode', 'allergies', 'allergies-t1', 'start-time-said']) for (const vp of [...VPS, ...(['final-count-yeses', 'allergies'].includes(name) ? [VP700] : [])]) {
  test(`key column ${name} ${vp.name}: the keys are one width, centered, a gap apart`, async ({ browser }) => {
    const { ctx, page } = await open(browser, { vp, ev: ASKS[name].ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      const m = await page.evaluate(() => {
        const es = document.querySelector('.board[data-shell-view="next"] .escreen.on');
        const col = es.querySelector('[data-key-column]');
        const keys = col ? [...col.children].filter((e) => e.matches('.cta, .mini, .chip, .decopt')).filter((e) => e.getBoundingClientRect().height > 0) : [];
        const tapMin = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap-min'));
        return { n: keys.length, tapMin, boxes: keys.map((k) => { const r = k.getBoundingClientRect(); return { lit: k.matches('.cta'), w: r.width, h: r.height, cx: (r.left + r.right) / 2, t: r.top, b: r.bottom, text: k.innerText.trim(), tc: getComputedStyle(k).textAlign }; }) };
      });
      expect(m.n, `the ask stands exactly ${ASKS[name].keys} keys in its key column`).toBe(ASKS[name].keys);
      expect(m.boxes.filter((b) => b.lit).length, 'exactly one lit key leads the column').toBe(1);
      expect(m.boxes[0].lit, 'the lit key is first').toBe(true);
      for (const b of m.boxes) {
        expect(Math.abs(b.w - m.boxes[0].w), `"${b.text}" ${b.w}px against the lit key ${m.boxes[0].w}px`).toBeLessThanOrEqual(1);
        expect(Math.abs(b.cx - m.boxes[0].cx), `"${b.text}" centre ${b.cx} against ${m.boxes[0].cx}`).toBeLessThanOrEqual(1);
        expect(b.tc, `"${b.text}" label is centered`).toBe('center');
        if (!b.lit) expect(b.h, `quiet key "${b.text}" is ${b.h}px tall, the tap minimum is ${m.tapMin}px`).toBeGreaterThanOrEqual(m.tapMin - 1);
      }
      for (let i = 1; i < m.boxes.length; i++) expect(m.boxes[i].t - m.boxes[i - 1].b, `a gap under "${m.boxes[i - 1].text}"`).toBeGreaterThanOrEqual(4);
    } finally { await ctx.close(); }
  });
}
test('headcount: the waiting key stands in a column and its reason sits under it, centered', async ({ browser }) => {
  for (const vp of VPS) {
    const { ctx, page } = await open(browser, { vp, ev: ASKS['headcount-by-number'].ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      const m = await page.evaluate(() => {
        const es = document.querySelector('.board[data-shell-view="next"] .escreen.on');
        const key = [...es.querySelectorAll('.cta')].find((k) => k.getBoundingClientRect().height > 0);
        const why = es.querySelector('[data-why-off]');
        const kr = key.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(why); const wr = rg.getBoundingClientRect();
        return { kcx: (kr.left + kr.right) / 2, kb: kr.bottom, wcx: (wr.left + wr.right) / 2, wt: wr.top, ta: getComputedStyle(why).textAlign };
      });
      expect(m.wt, `${vp.name}: the reason is under the key`).toBeGreaterThanOrEqual(m.kb - 1);
      expect(Math.abs(m.wcx - m.kcx), `${vp.name}: reason centre ${m.wcx}, key centre ${m.kcx}`).toBeLessThanOrEqual(2);
    } finally { await ctx.close(); }
  }
});

test('start-time (derived guess): the lit key waits, its reason names the guess, and "Yes" stays a quiet key that survives a short landscape', async ({ browser }) => {
  for (const vp of [VP.P, VP.D, VP.PL]) {
    const { ctx, page } = await open(browser, { vp, ev: ASKS['start-time-derived'].ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      const es = page.locator('.board[data-shell-view="next"] .escreen.on');
      await expect(es.locator('[data-why-off]').first(), vp.name).toHaveText(LP.START_TIME_GUESS_WHY('3:00 PM'));
      const yes = es.locator('button', { hasText: /^Yes, 3:00 PM$/ });
      await expect(yes, `${vp.name}: "Yes" is visible`).toBeVisible();
      expect(await yes.evaluate((e) => e.classList.contains('mini')), `${vp.name}: "Yes" is quiet`).toBe(true);
    } finally { await ctx.close(); }
  }
});

test('allergies a day out: the waiting key prints its reason; "Nobody has an allergy" is the quiet key; a chip tap commits', async ({ browser }) => {
  for (const vp of VPS) {
    const { ctx, page } = await open(browser, { vp, ev: ASKS['allergies-t1'].ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      const es = page.locator('.board[data-shell-view="next"] .escreen.on');
      await expect(es.locator('[data-why-off]').first(), vp.name).toHaveText(LP.NOTE_THE_ALLERGIES_WHY);
      const nobody = es.locator('[data-allergies-nobody]');
      await expect(nobody, `${vp.name}: the guess is there`).toBeVisible();
      expect(await nobody.evaluate((e) => e.classList.contains('mini') && !e.classList.contains('cta')), `${vp.name}: the guess is quiet`).toBe(true);
      expect(await es.getByRole('button', { name: new RegExp('^' + LP.NOT_SURE_YET + '$') }).count(), `${vp.name}: no hold is offered`).toBe(0);
    } finally { await ctx.close(); }
  }
  const { ctx, page } = await open(browser, { vp: VP.P, ev: ASKS['allergies-t1'].ev, today: TODAY, theme: 'dark', skipCalm: true });
  try {
    const es = page.locator('.board[data-shell-view="next"] .escreen.on');
    await es.locator('[data-allergies-nobody]').click();
    await page.waitForTimeout(1200);
    const ev = await saved(page);
    expect(ev.allergiesNoted, 'the tap commits the answer').toBeTruthy();
  } finally { await ctx.close(); }
});

// R5: a time SHE said ("cookout at 5") is shown as hers: the note is the one reader's line (not "We set this one, not you"), and the time field shows 5:00 PM (the stored shape is "5:00 PM")
test('start-time (said): the note says what she said, and the time field shows her time', async ({ browser }) => {
  for (const vp of VPS) {
    const { ctx, page } = await open(browser, { vp, ev: ASKS['start-time-said'].ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      const es = page.locator('.board[data-shell-view="next"] .escreen.on');
      await expect(es, vp.name).toContainText('You said 5 — we read it as PM.');
      await expect(es, `${vp.name}: it is not ours`).not.toContainText('We set this one, not you');
      await expect(es.locator('input[type="time"]').first(), `${vp.name}: the field shows her time`).toHaveValue('17:00');
      if (vp.w >= 1024) await expect(page.locator('body'), `${vp.name}: the rail says PM, not AM`).toContainText('starts 5 PM');
    } finally { await ctx.close(); }
  }
});

// ONE QUESTION, ONE TIME FIELD (release review of f434f49f9, 12/31/2026): the start-time ask also drew "When it ends".
// Every start-time seed at every viewport of the kit; the full Date & time editor keeps its end time.
for (const name of Object.keys(ASKS).filter((k) => k.startsWith('start-time'))) for (const [key, vp] of Object.entries({ ...VP, S: { name: '740x360 touch', w: 740, h: 360, touch: true, mobile: true } })) {
  test(`${name} ${key} ${vp.name}: the question has its one time field and no end time`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await open(browser, { vp, ev: ASKS[name].ev, today: TODAY, theme: 'dark', skipCalm: true });
    try {
      const es = page.locator('.board[data-shell-view="next"] .escreen.on');
      await expect(es.locator('input[type="time"]').first()).toBeAttached();
      expect(await es.locator('input[type="time"]').count(), 'one time field').toBe(1);
      expect(await es.getByText('When it ends').count(), 'no end time').toBe(0);
    } finally { await ctx.close(); }
  });
}
