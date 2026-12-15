// ─── EVERY ASK HAS A DOOR (owner 12/15/2026: "I want no dead ends and the hero has to be honest with the rest of screen") ───
// Rounds 1 and 2 of the dead-ends audit counted dead controls, wrong landings, traps and empty ends. They did not count a HERO THAT NAMES A
// JOB AND OFFERS NO WAY TO GO DO IT. The live case (F-R3-0): the Next step ask "Seat your guests." ("1 confirmed guest still needs a seat")
// carried a headcount stepper and chips, no control that opens Seats, and the aside said "Nothing else is waiting."
// noHeroDeadEnds.spec.mjs could not see it: it counts ANY visible button in the card, and a stepper is a button.
//
// DEFINITION 5, "no door forward": a hero/ask that names a job and offers no control that (a) goes somewhere (the URL, the layer count, the
//   shell view or the sheet title changes) or (b) advances the job (the ask text changes), and nothing else on the screen does either.
//   A stepper, chips that only change a number, a text field and "Done" alone do not count: the press is measured, not the label read.
//   A door under 44px in either direction is reported (annotation "small door"), not failed: that is the tap-target rule, a different defect.
// DEFINITION 6, "the hero lies about the screen": the hero's counts disagree with what the rest of the screen says (seats, replies).
//
// The expected facts come from the SEED (8 confirmed guests, none seated), never from the screen. Local e2e build only; made-up plans
// (@example.com); a control whose name says send, pay, delete, buy or sign out is NEVER pressed (it is counted as a door by its label and said so).
// RED-PROOF IN THE SPEC: (1) the seat ask is a normal case: on origin/neu-preview it FAILS (that is F-R3-0), on the branch that fixes it it passes;
// (2) the "detector flags a door-less hero" test removes the door from a clean ask in the page and asserts the detector flags it, on any branch.
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
// A cookout with every ordinary question answered, so the hero has nothing else to ask. A case changes one thing.
const quiet = (over = {}) => ({
  id: 'ask-door', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  ...over,
});
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });

// name, ask (what the hero must say, so a case cannot pass by asking something else), seed, lead days, facts the seed makes true
const SEAT = /\bseats?\b|\btables?\b/i;
// kind 'goto': the ask names a job done ELSEWHERE (Seats, the nudge, the vendor, the list): a control must go there. kind 'answer': the ask is a question the
// card itself answers (a date field, option buttons, a stepper for the count): a visible, enabled, non-generic answer control in the card is the door.
const CASES0 = [
  // F-R3-0: the owner's live case. 8 confirmed guests, none seated.
  { k: 'seat', kind: 'goto', cta: /open seating/i, ask: /^Seat your guests\.$/, ev: () => quiet({ guests: guests(8, 'Yes') }), lead: 60, seatsUnseated: 8, fault: 'F-R3-0', job: SEAT },
  { k: 'seat-one', kind: 'goto', cta: /open seating/i, ask: /^Seat your guests\.$/, ev: () => quiet({ guests: [...guests(7, 'Yes', { table: 1 }), { ...guests(8, 'Yes')[7] }] }), lead: 60, seatsUnseated: 1, fault: 'F-R3-0', job: SEAT },
  // F-R3-1 (found by this audit's seed matrix): the RSVP nudge ask is drawn with the same headcount stepper.
  { k: 'rsvp-nudge', kind: 'goto', cta: /open the nudge/i, ask: /^Nudge the 8 who haven’t replied\.$/, ev: () => quiet({ guests: guests(8, 'Pending', { invitedAt: '2026-12-01T10:00:00Z' }), rsvpDeadline: addDays(TODAY, -2) }), lead: 20, fault: 'F-R3-1', job: /\b(nudge|remind|guests?|invite|repl)/i },
  { k: 'confirm-final-count', ask: /^Confirm final guest count\.$/, ev: () => quiet({ guests: guests(8, 'Maybe') }), lead: 3 },
  { k: 'budget', ask: /^How much do you want to spend\?$/, ev: () => quiet({ totalBudget: '' }), lead: 20 },
  { k: 'date', ask: /^Add the day\.$/, ev: () => quiet({ date: '' }), lead: 0 },
  { k: 'start-time', ask: /^Confirm the start time\.$/, ev: () => quiet({ startTime: '', startTimeSource: '' }), lead: 60 },
  { k: 'address', ask: /^Add your address\.$/, ev: () => quiet({ venue: 'Home', venueKind: 'home', venueAddress: '', venueConfirmed: false }), lead: 20 },
  { k: 'guest-count', ask: /^Add who’s coming\.$/, ev: () => quiet({ guests: [], guestEstimate: 0, guestMode: 'count' }), lead: 20 },
  { k: 'food-call', ask: /^Who is running the grill\?$/, ev: () => quiet({ foodChoices: {} }), lead: 10 },
  { k: 'allergy', ask: /^Who has a food allergy\?$/, ev: () => quiet({ dietaryNoted: false }), lead: 20 },
  { k: 'budget-over', kind: 'goto', ask: /^Bring the plan inside your budget\.$/, ev: () => quiet({ totalBudget: 300, budget: [{ id: 'b1', item: 'Food', amount: 900, paid: false }, { id: 'b2', item: 'Rentals', amount: 400, paid: false }] }), lead: 60 },
  { k: 'vendor-pay', kind: 'goto', cta: /mark as paid/i, ask: /^Pay your caterer\.$/, ev: () => quiet({ vendors: [vend('v1', 'Caterer', 'Booked', { cost: 2000, payDueDate: addDays(TODAY, -3), balancePaid: false })] }), lead: 20 },
  { k: 'vendor-coi', kind: 'goto', ask: /^Get proof Test Venue is insured\.$/, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { coiStatus: 'requested' })] }), lead: 20 },
  { k: 'decisions', kind: 'goto', ask: /^Settle your decisions\.$/, ev: () => quiet({ type: 'Birthday', name: 'Birthday' }), lead: 3 },
  { k: 'lodging-call', ask: /^How are guests staying\?$/, ev: () => quiet({ type: 'Group Trip', name: 'Girls Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, endDate: addDays(TODAY, 24) }), lead: 20 },
];
const CASES = CASES0.map((c) => ({ kind: 'answer', ...c }));
const VP = { D: { name: '1440x900', w: 1440, h: 900, touch: false }, IL: { name: '1180x820', w: 1180, h: 820, touch: true }, IP: { name: '820x1180', w: 820, h: 1180, touch: true }, P: { name: '390x844', w: 390, h: 844, touch: true, mobile: true } };
const LOOKS = [{ k: 'neu-dark', neu: true, theme: 'dark' }, { k: 'neu-light', neu: true, theme: 'light' }, { k: 'default-dark', neu: false, theme: 'dark' }];
// never pressed: acts that leave the app or cannot be undone
// never a door for a job: the plan-wide parts strip, the header (event switcher, menu), a defer, a headcount stepper or chip
const GENERIC = /^(plan parts\b|menu|rename|l later|later|skip|not now|done|[−+\-]|\d+|fewer guests|more guests)|winter cookout|your plans?$/i;
const UNSAFE = /\b(send|pay|paid|delete|remove|buy|sign out|subscribe|checkout|hold to|share|text|email|call now)\b/i;

async function boot(browser, { vp, ev, lead, look }) {
  const { ctx, page } = await newPage(browser, vp);
  const e = { ...ev }; if (e.date !== '') e.date = addDays(TODAY, lead);
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript(([event, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([event])); localStorage.setItem('ngw-hostv2-last-event', event.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [e, look.theme]);
  await page.goto('?elegant=1' + (look.neu ? '&neu=1' : '') + '&theme=' + look.theme + '&noanalytics=1');
  await settled(page); await page.waitForTimeout(700);
  return { ctx, page };
}

// In the page. The hero's ask, its candidate doors (visible, enabled, >= 44 x 44, not a text field) and the facts the whole screen states.
const readHero = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && !e.closest('[inert],[aria-hidden="true"]'); };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
  const ask = document.querySelector('h2.ask'); const hero = (ask && (ask.closest('.escreen') || ask.closest('.hzone') || ask.closest('.hero'))) || document.querySelector('.hero');
  const sel = 'button, a[href], [role="button"], summary, input:not([type=hidden]), textarea, select';
  const cands = hero ? [...hero.querySelectorAll(sel)].filter((e) => vis(e) && !e.closest('header, nav, [role="banner"], [role="navigation"]') && !e.disabled && e.getAttribute('aria-disabled') !== 'true').map((e, i) => {
    const r = e.getBoundingClientRect(); e.setAttribute('data-ask-door-i', String(i));
    return { i, name: (T(e) || e.getAttribute('aria-label') || '').slice(0, 60), w: Math.round(r.width), h: Math.round(r.height), chip: e.hasAttribute('aria-pressed'), field: /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) };
  }) : [];
  const state = () => ({ url: location.pathname + location.search, layers: document.querySelectorAll('[role="dialog"],[aria-modal="true"]').length, title: T(document.querySelector('#sheet-title')), view: (document.querySelector('.board') || {}).dataset ? (document.querySelector('.board').dataset.shellView || '') : '', ask: T(document.querySelector('h2.ask')) });
  return { ask: T(ask), cands, board: T(document.querySelector('section.board')), full: T(document.body), hasHero: !!hero && !!ask, state: state() };
});
const stateOf = (page) => page.evaluate(() => {
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
  const a0 = document.querySelector('h2.ask'); const card = T((a0 && (a0.closest('.escreen') || a0.closest('.hzone') || a0.closest('.hero'))) || null);
  return { card, url: location.pathname + location.search, layers: document.querySelectorAll('[role="dialog"],[aria-modal="true"]').length, title: T(document.querySelector('#sheet-title')), view: ((document.querySelector('.board') || {}).dataset || {}).shellView || '', ask: T(document.querySelector('h2.ask')), body: T(document.body).length };
});
const moved = (a, b) => a.url !== b.url || a.layers !== b.layers || a.title !== b.title || a.view !== b.view || a.ask !== b.ask || a.card !== b.card;

// DEFINITION 5. Press the candidates in order; the first that goes somewhere or advances the job is the door.
export async function findDoor(page, job = null, kind = 'goto', cta = null) {
  const h = await readHero(page);
  if (!h.hasHero) return { applicable: false, ask: h.ask };
  const usable = h.cands.filter((c) => !GENERIC.test(c.name) || UNSAFE.test(c.name));
  const doors = kind === 'answer' ? usable : usable.filter((c) => !c.field && !c.chip);
  // Elsewhere on the screen: a visible control OUTSIDE the hero whose name says the job's place (the rail's Seats key). Reported, not asserted:
  // the owner's rule is that the HERO has a door; whether a rail key rescues a door-less hero is an owner call (audit R3, section 6).
  const elsewhere = job ? await page.evaluate((src) => { const re = new RegExp(src, 'i'); const a0 = document.querySelector('h2.ask'); const hero = (a0 && (a0.closest('.escreen') || a0.closest('.hero'))) || document.querySelector('.hero'); return [...document.querySelectorAll('button, a[href], [role="button"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !(hero && hero.contains(e)) && !e.closest('[inert],[aria-hidden="true"]') && re.test((e.innerText || e.getAttribute('aria-label') || '')); }).map((e) => (e.innerText || e.getAttribute('aria-label')).replace(/\s+/g, ' ').trim().slice(0, 40)); }, job.source) : [];
  const result = { applicable: true, ask: h.ask, elsewhere, kind, candidates: h.cands.map((c) => `${c.name} ${c.w}x${c.h}${c.chip ? ' chip' : ''}`), big: doors.filter((c) => c.w >= 44 && c.h >= 44).length, all: doors.length, door: null, pressed: [], unsafe: [] };
  if (kind === 'answer') { const a = doors.find((c) => c.w >= 44 && c.h >= 20); if (a) result.door = { name: a.name || '(field)', how: 'in-place answer', small: a.h < 44 }; return result; }
  // The default look moves the ask's primary action into the top bar (outside the hero card). A case that names it (cta) gets it counted, by label.
  if (cta && !doors.length && await page.getByRole('button', { name: cta }).first().isVisible().catch(() => false)) { result.door = { name: String(cta), how: 'primary action in the top bar (label, not pressed)' }; return result; }
  for (const c of doors.slice(0, 12)) {
    if (UNSAFE.test(c.name)) { result.unsafe.push(c.name); if (!result.door) result.door = { name: c.name, how: 'label (not pressed)' }; continue; }
    const before = await stateOf(page);
    await page.locator(`[data-ask-door-i="${c.i}"]`).first().click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(650);
    const after = await stateOf(page);
    result.pressed.push({ name: c.name, moved: moved(before, after), landed: after.title || after.view || after.url });
    if (moved(before, after)) { result.door = { name: c.name, how: 'pressed', landed: after.title || after.view || after.ask, small: c.w < 44 || c.h < 44 }; break; }
  }
  return result;
}
// DEFINITION 6 (seats and replies): every place the screen states how many guests need a seat agrees with the seed.
export const seatCounts = (text) => {
  const found = [];
  for (const m of text.matchAll(/(\d+) confirmed guests? (?:still )?needs? seats?/gi)) found.push({ kind: 'unseated', n: +m[1], text: m[0] });
  for (const m of text.matchAll(/(\d+) of (\d+) confirmed guests are seated/gi)) found.push({ kind: 'unseated', n: +m[2] - +m[1], text: m[0] });
  return found;
};

for (const c of CASES) for (const [vk, look] of [['D', LOOKS[0]], ['IP', LOOKS[1]], ['P', LOOKS[0]], ['D', LOOKS[2]]]) {
  test(`${c.k} ${VP[vk].name} ${look.k}${c.fault ? ' [' + c.fault + ']' : ''}: the ask has a door forward`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, { vp: VP[vk], ev: c.ev(), lead: c.lead, look });
    try {
      const h = await readHero(page);
      if (process.env.ASKDOOR_SHOTS) await page.screenshot({ path: `${process.env.ASKDOOR_SHOTS}/${c.k}-${vk}-${look.k}.png` });
      expect(h.ask, 'the seed reaches the ask this case is about').toMatch(c.ask);
      // def 6: counts the screen states agree with the seed
      if (c.seatsUnseated != null) for (const f of seatCounts(h.full)) expect(f.n, `"${f.text}" disagrees with the seed (${c.seatsUnseated} unseated)`).toBe(c.seatsUnseated);
      const d = await findDoor(page, c.job || null, c.kind, c.cta || null);
      test.info().annotations.push({ type: 'elsewhere', description: JSON.stringify(d.elsewhere) });
      test.info().annotations.push({ type: 'door', description: JSON.stringify({ door: d.door, pressed: d.pressed, cands: d.candidates }) });
      if (process.env.ASKDOOR_LOG) console.log('ASKDOOR ' + c.k + ' ' + vk + ' ' + look.k + ' ' + JSON.stringify({ door: d.door, pressed: d.pressed, cands: d.candidates, elsewhere: d.elsewhere }));
      expect(d.applicable, 'a hero is on the screen').toBe(true);
      if (d.door && d.door.small) test.info().annotations.push({ type: 'small door', description: d.door.name });
      expect(d.door, `DEFINITION 5: "${d.ask}" names a job and no control >= 44px goes anywhere or advances it. candidates: ${JSON.stringify(d.candidates)}; elsewhere on the screen: ${JSON.stringify(d.elsewhere)}; pressed: ${JSON.stringify(d.pressed)}`).not.toBeNull();
    } finally { await ctx.close(); }
  });
}

// DEFINITION 6, the plan-parts strip: "Plan parts · N of N" (every bar lit) is the screen saying nothing is open. A hero asking for seats or
// replies over it is the screen disagreeing with itself. Run on the asks whose job is not itself a plan part (seats, replies).
// The strip's own words are read from the page; the expectation (an ask is open) is read from the seed.
for (const c of CASES.filter((x) => x.fault)) {
  test(`[def 6] ${c.k}: the plan-parts strip does not say everything is handled over this open ask`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, { vp: VP.D, ev: c.ev(), lead: c.lead, look: LOOKS[0] });
    try {
      const h = await readHero(page);
      expect(h.ask).toMatch(c.ask);
      const m = /Plan parts\s*·\s*(\d+) of (\d+)/.exec(h.board) || /All (\d+) parts of your plan handled/.exec(h.board);
      expect(m, 'the plan-parts strip is on the screen').not.toBeNull();
      const all = m.length === 3 ? m[1] === m[2] : true;
      expect(all, `the screen says "${m[0]}" over the ask "${h.ask}": either the job belongs to a part (then the part is not handled) or the strip should not claim everything is`).toBe(false);
    } finally { await ctx.close(); }
  });
}

// DEFINITION 6, calm vs late: a calm hero ("Quiet until Dec 17. All quiet") over a Calendar that says "N late" is the screen disagreeing with itself.
// Seed: a booked venue and DJ (vendors on the plan, nothing else open). The expected fact comes from the page's own late count: calm and N late > 0 is the fault.
test('[def 6] calm hero: "All quiet" does not sit over a Calendar that says N late', async ({ browser }) => {
  test.setTimeout(120_000);
  const ev = quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })] });
  const { ctx, page } = await boot(browser, { vp: VP.D, ev, lead: 10, look: LOOKS[0] });
  try {
    const t = await page.evaluate(() => { const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); return { hero: T(document.querySelector('.hero')), board: T(document.querySelector('section.board')) }; });
    const calm = /All quiet|Nothing needs you today|Nothing more until/.test(t.hero);
    const late = /(\d+) late/.exec(t.board);
    test.skip(!calm, 'the seed no longer reaches the calm hero');
    expect(late ? +late[1] : 0, `the hero says "${(/Quiet until[^.]*\.|All quiet[^.]*\./.exec(t.hero) || [''])[0]}" and the same screen says "${late ? late[0] : ''}"`).toBe(0);
  } finally { await ctx.close(); }
});

// RED-PROOF OF THE DETECTOR, on any branch: take a clean ask, remove every control from its hero in the page, and the detector must flag it.
// Then reintroduce one control that does nothing (a stepper-shaped button): still flagged.
test('the detector flags a hero whose doors were removed, and one that only offers a button that does nothing', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, { vp: VP.D, ev: quiet({ vendors: [vend('v1', 'Venue', 'Booked', { coiStatus: 'requested' })] }), lead: 20, look: LOOKS[0] });
  try {
    const clean = await findDoor(page);
    expect(clean.ask).toMatch(/^Get proof Test Venue is insured\.$/);
    expect(clean.door, 'a clean ask has a door').not.toBeNull();
  } finally { await ctx.close(); }
  const b = await boot(browser, { vp: VP.D, ev: quiet({ vendors: [vend('v1', 'Venue', 'Booked', { coiStatus: 'requested' })] }), lead: 20, look: LOOKS[0] });
  try {
    await b.page.evaluate(() => { const a = document.querySelector('h2.ask'); const sc = (a && a.closest('.escreen')) || document.querySelector('.hero'); sc.querySelectorAll('button, a[href], summary, [role="button"], input, textarea, select').forEach((e) => e.remove()); });
    const faulty = await findDoor(b.page);
    expect(faulty.applicable).toBe(true);
    expect(faulty.door, 'with every control removed the detector must say "no door"').toBeNull();
    await b.page.evaluate(() => { const hz = document.querySelector('h2.ask'); const x = document.createElement('button'); x.textContent = 'More'; x.style.cssText = 'width:60px;height:60px'; hz.after(x); });
    const dead = await findDoor(b.page);
    expect(dead.all, 'the inert button is a candidate').toBeGreaterThan(0);
    expect(dead.door, 'a button that does nothing is not a door').toBeNull();
  } finally { await b.ctx.close(); }
});
