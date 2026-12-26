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
// ROUND 4 (G5) TIGHTENING. A stepper (-, +, a bare number, "Fewer guests", "More guests") and a chip (aria-pressed) are NOT a door. The only
// exception is an ask whose ANSWER is that value, and each such case DECLARES it in `answer`: 'count' (the ask is a number: "Add who's coming.",
// "Confirm final guest count."; the exact-count field, a "Lock N in" key, the stepper and chips answer it), 'option' (the ask is a question over
// option rows or chips: the grill, the allergy question, the budget size, how guests stay), 'field' (a date, a time, an address: a text field or
// a picker answers it). A case with no declared answer fails before it is judged, so the allow-list below is the whole list.
// The expected facts come from the SEED (8 confirmed guests, none seated), never from the screen. Local e2e build only; made-up plans
// (@example.com); a control whose name says send, pay, delete, buy or sign out is NEVER pressed (it is counted as a door by its label and said so).
// RED-PROOF IN THE SPEC: (1) the seat ask is a normal case: on origin/neu-preview it FAILS (that is F-R3-0), on the branch that fixes it it passes;
// (2) the "detector flags a door-less hero" test removes the door from a clean ask in the page and asserts the detector flags it, on any branch.
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { underFloor } from './floorProbes.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
// A cookout with every ordinary question answered, so the hero has nothing else to ask. A case changes one thing.
const quiet = (over = {}) => ({
  id: 'ask-door', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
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
  { k: 'seat', kind: 'goto', lands: /^Who sits where$/, cta: /open seating/i, ask: /^Seat your guests\.$/, ev: () => quiet({ guests: guests(8, 'Yes') }), lead: 60, seatsUnseated: 8, fault: 'F-R3-0', job: SEAT },
  { k: 'seat-one', kind: 'goto', lands: /^Who sits where$/, cta: /open seating/i, ask: /^Seat your guests\.$/, ev: () => quiet({ guests: [...guests(7, 'Yes', { table: 1 }), { ...guests(8, 'Yes')[7] }] }), lead: 60, seatsUnseated: 1, fault: 'F-R3-0', job: SEAT },
  // F-R3-1 (found by this audit's seed matrix): the RSVP nudge ask is drawn with the same headcount stepper.
  { k: 'rsvp-nudge', kind: 'goto', lands: /^Nudge the 8 you can reach$/, cta: /^nudge the 8 who haven/i, ask: /^Nudge the 8 who haven’t replied\.$/, ev: () => quiet({ guests: guests(8, 'Pending', { invitedAt: '2026-12-01T10:00:00Z' }), rsvpDeadline: addDays(TODAY, -2) }), lead: 20, fault: 'F-R3-1', job: /\b(nudge|remind|guests?|invite|repl)/i },
  { k: 'confirm-final-count', answer: 'count', ask: /^Confirm final guest count\.$/, ev: () => quiet({ guests: guests(8, 'Maybe') }), lead: 3 },
  { k: 'budget', answer: 'option', ask: /^How much do you want to spend\?$/, ev: () => quiet({ totalBudget: '' }), lead: 20 },
  { k: 'date', answer: 'field', lands: /^Pick the day$/, cta: /pick the day/i, ask: /^Add the day\.$/, ev: () => quiet({ date: '' }), lead: 0 },
  { k: 'start-time', answer: 'field', ask: /^Confirm the start time\.$/, ev: () => quiet({ startTime: '', startTimeSource: '' }), lead: 60 },
  { k: 'address', answer: 'field', ask: /^Add your address\.$/, ev: () => quiet({ venue: 'Home', venueKind: 'home', venueAddress: '', venueConfirmed: false }), lead: 20 },
  { k: 'guest-count', answer: 'count', ask: /^Add who’s coming\.$/, ev: () => quiet({ guests: [], guestEstimate: 0, guestMode: 'count' }), lead: 20 },
  { k: 'food-call', answer: 'option', ask: /^Who is running the grill\?$/, ev: () => quiet({ foodChoices: {} }), lead: 10 },
  { k: 'allergy', answer: 'option', ask: /^Who has a food allergy\?$/, ev: () => quiet({ dietaryNoted: false, allergiesNoted: false }), lead: 20 },
  { k: 'budget-over', kind: 'goto', ask: /^Bring the plan inside your budget\.$/, ev: () => quiet({ totalBudget: 300, budget: [{ id: 'b1', item: 'Food', amount: 900, paid: false }, { id: 'b2', item: 'Rentals', amount: 400, paid: false }] }), lead: 60 },
  { k: 'vendor-pay', kind: 'goto', lands: /^in place/, cta: /mark as paid/i, ask: /^Pay your caterer\.$/, ev: () => quiet({ vendors: [vend('v1', 'Caterer', 'Booked', { cost: 2000, payDueDate: addDays(TODAY, -3), balancePaid: false })] }), lead: 20 },
  { k: 'vendor-coi', kind: 'goto', ask: /^Get proof Test Venue is insured\.$/, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { coiStatus: 'requested' })] }), lead: 20 },
  { k: 'decisions', kind: 'goto', ask: /^Settle your decisions\.$/, ev: () => quiet({ type: 'Birthday', name: 'Birthday' }), lead: 3 },
  // ROUND 4 (G2): the four asks round 3 could not reach, with seeds that suppress what outranks them (food calls answered, the date moved out of the
  // shopping window or the plan a trip with no shopping list). The engine ranks each of these FIRST; the hero used to drop two of them (F-R4-1).
  { k: 'vendor-conflict', answer: 'option', lands: /^People you’re hiring$/, cta: /open vendors/i, ask: /^Confirm early access or adjust arrival time\.$/, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { name: 'Test Venue', arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { name: 'Test DJ', arrivalTime: '13:00' })] }), lead: 20, fault: 'F-R4-1', job: /vendor|arriv|access/i },
  { k: 'catering-count', answer: 'option', ask: /^Fix the catering count\.$/, ev: () => quiet({ catererCount: 30, vendors: [vend('v1', 'Catering', 'Booked', { name: 'Test Caterer' })] }), lead: 20, fault: 'F-R4-1', job: /cater|count|guest/i },
  // Booked but not confirmed ('Contracted') makes the caterer the ONE vendor gating readiness, so the 2026-07-18 ruling lets the confirm ask lead.
  { k: 'vendor-confirm', answer: 'option', lands: /^in place/, cta: /mark as locked in/i, ask: /^Confirm your caterer\.$/, ev: () => quiet({ vendors: [vend('v1', 'Catering', 'Contracted', { name: 'Test Caterer' })] }), lead: 20 },
  { k: 'vendor-reconfirm', answer: 'option', lands: /^in place/, cta: /mark as locked in/i, ask: /^Reconfirm your caterer\.$/, ev: () => quiet({ vendors: [vend('v1', 'Catering', 'Contracted', { name: 'Test Caterer' })] }), lead: 3 },
  // Flights: a destination plan, every call answered, one guest landing after the event starts.
  { k: 'flights', kind: 'goto', lands: /^Getting here$/, cta: /open travel/i, ask: /lands after the event starts\.$/, ev: () => { const e = quiet({ type: 'Group Trip', name: 'Girls Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, endDate: addDays(TODAY, 24), totalBudget: 3000 }); e.foodChoices = { ...e.foodChoices, dest_lodging: 'Guests book on their own', dest_transport: 'No, guests self-manage', dest_health: 'No', dest_travelmix: 'Most guests are traveling', money_plan: 'Everyone pays a deposit before anything is booked', split_rule: 'Evenly — everyone pays the same share', travel_booking: 'Everyone books their own flight or drive', golf: 'No golf on this trip' }; e.guests = guests(4, 'Yes', { table: 1 }).map((g, i) => ({ ...g, travel: { lodging: { status: 'booked' }, ...(i === 0 ? { air: { arriveDate: addDays(TODAY, 21), departDate: addDays(TODAY, 24) } } : {}) } })); return e; }, lead: 20, job: /travel|flight|air/i },
  { k: 'lodging-call', answer: 'option', ask: /^How are guests staying\?$/, ev: () => quiet({ type: 'Group Trip', name: 'Girls Trip', venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, endDate: addDays(TODAY, 24) }), lead: 20 },
];
const CASES = CASES0.map((c) => ({ kind: 'answer', ...c }));
const VP = { D: { name: '1440x900', w: 1440, h: 900, touch: false }, IL: { name: '1180x820', w: 1180, h: 820, touch: true }, IP: { name: '820x1180', w: 820, h: 1180, touch: true }, P: { name: '390x844', w: 390, h: 844, touch: true, mobile: true } };
const LOOKS = [{ k: 'neu-dark', neu: true, theme: 'dark' }, { k: 'neu-light', neu: true, theme: 'light' }, { k: 'default-dark', neu: false, theme: 'dark' }];
// never pressed: acts that leave the app or cannot be undone
// never a door for a job: the plan-wide parts strip, the header (event switcher, menu), a defer, a headcount stepper or chip
const GENERIC = /^(plan parts\b|menu|rename|l later|later|skip|not now|done|[−+\-]|\d+|fewer guests|more guests)|winter cookout|your plans?$/i;
// ROUND 4 (G5): the header, the parts strip and a defer are never an answer. A stepper is the value-changing pair and a bare number.
const NOT_AN_ANSWER = /^(plan parts\b|menu|rename|l later|later|skip|not now|done)|winter cookout|your plans?$/i;
const STEPPER = /^([−+\-]|\d+|fewer guests|more guests)$/i;
// The documented allow-list: what answers an ask, by the class the CASE declares. A stepper or a chip answers only a 'count' ask; chips answer an
// 'option' ask (they are its option rows); a 'field' ask is answered by a field or a picker button, never by a stepper or a chip.
export const answersAsk = (c, answer) => {
  if (NOT_AN_ANSWER.test(c.name)) return false;
  // "Set it at N — …" is the final and the catering count's own answer (the lit key commits a number; owner 12/24/2026, one lit key), as "Lock N in" is the headcount's.
  if (answer === 'count') return c.field || c.chip || STEPPER.test(c.name) || /^lock \d+ in\b/i.test(c.name) || /^set it at \d+ — /i.test(c.name);
  if (answer === 'option') return !c.field && !STEPPER.test(c.name);
  if (answer === 'field') return c.field || (!c.chip && !STEPPER.test(c.name));
  return false;
};
const UNSAFE = /\b(send|pay|paid|delete|remove|buy|sign out|subscribe|checkout|hold to|share|text|email|call now)\b/i;

async function boot(browser, { vp, ev, lead, look }) {
  const { ctx, page } = await newPage(browser, vp);
  const e = { ...ev }; if (e.date !== '') e.date = addDays(TODAY, lead);
  await ctx.route((u) => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), (r) => r.abort());   // nothing leaves the machine: a bar key named "send" is pressed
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
  return { card, url: location.pathname + location.search, layers: document.querySelectorAll('[role="dialog"],[aria-modal="true"]').length, title: T(document.querySelector('#sheet-title')), dlg: T([...document.querySelectorAll('[role="dialog"],[aria-modal="true"]')].map((d) => d.querySelector('h1,h2,h3')).filter(Boolean).pop()), view: ((document.querySelector('.board') || {}).dataset || {}).shellView || '', ask: T(document.querySelector('h2.ask')), body: T(document.body).length };
});
const moved = (a, b) => a.url !== b.url || a.layers !== b.layers || a.title !== b.title || a.view !== b.view || a.ask !== b.ask || a.card !== b.card;

// THE TOP BAR'S KEY (L3, 12/24/2026). The default look puts the ask's one primary key in the pane bar (.shell-cta), outside the hero card. It used to be found by
// its WORDS (a `cta` regex: /open seating/, /open vendors/, /open travel/); the engine words that key itself ("Seat 8 more", "Send Test Venue the details", the
// ask's own line) and the regex went stale. It is found by where it sits now, and a case's `cta` only says "this ask's key lives in the bar" (its words are not
// matched). EVERY bar key is PRESSED, a "send" or "pay" one too (boot() aborts every request that leaves 127.0.0.1, so nothing real is sent; the keys open a
// sheet), and where it lands must be the place the case names (`lands`, matched on the sheet's title, else the view, else the ask): a key that opens the wrong
// sheet is not a door for this ask.
// Where a pressed key landed: a sheet's TITLE (#sheet-title, else the heading of the dialog it opened), else "in place", which means the ask advanced where it stood and NOTHING else moved: no untitled dialog, no view
// change, no URL change (an untitled dialog or a different view is a landing nobody named, so it is no door). Null when it is neither.
export const landingOf = (before, after) => {
  if (after.title || (after.dlg && after.layers > before.layers)) return after.title || after.dlg;
  if (after.layers !== before.layers || after.view !== before.view || after.url !== before.url) return null;
  return 'in place: ' + (after.ask !== before.ask ? after.ask : 'the card changed');
};
async function barDoor(page, lands = null) {
  const k = page.locator('.shell-cta :is(button.cta, [data-neu-hold])').first();   // money in the depth look is a press and hold, in the bar upright too (owner 12/26/2026)
  if (!(await k.isVisible().catch(() => false)) || !(await k.isEnabled().catch(() => false))) return null;
  const name = ((await k.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  const before = await stateOf(page);
  await k.click({ timeout: 4000, delay: (await k.getAttribute('data-neu-hold')) != null ? 1600 : 0 }).catch(() => {});
  await page.waitForTimeout(650);
  const after = await stateOf(page);
  if (!moved(before, after)) return null;
  const landed = landingOf(before, after);
  if (!landed) return null;
  if (lands && !lands.test(landed)) return null;
  return { name, how: 'primary action in the top bar (pressed)', landed };
}

// DEFINITION 5. Press the candidates in order; the first that goes somewhere or advances the job is the door.
export async function findDoor(page, job = null, kind = 'goto', cta = null, answer = null, lands = null) {
  const h = await readHero(page);
  if (!h.hasHero) return { applicable: false, ask: h.ask };
  const usable = h.cands.filter((c) => !GENERIC.test(c.name) || UNSAFE.test(c.name));
  const doors = kind === 'answer' ? usable : usable.filter((c) => !c.field && !c.chip);
  // Elsewhere on the screen: a visible control OUTSIDE the hero whose name says the job's place (the rail's Seats key). Reported, not asserted:
  // the owner's rule is that the HERO has a door; whether a rail key rescues a door-less hero is an owner call (audit R3, section 6).
  const elsewhere = job ? await page.evaluate((src) => { const re = new RegExp(src, 'i'); const a0 = document.querySelector('h2.ask'); const hero = (a0 && (a0.closest('.escreen') || a0.closest('.hero'))) || document.querySelector('.hero'); return [...document.querySelectorAll('button, a[href], [role="button"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !(hero && hero.contains(e)) && !e.closest('[inert],[aria-hidden="true"]') && re.test((e.innerText || e.getAttribute('aria-label') || '')); }).map((e) => (e.innerText || e.getAttribute('aria-label')).replace(/\s+/g, ' ').trim().slice(0, 40)); }, job.source) : [];
  const result = { applicable: true, ask: h.ask, elsewhere, kind, candidates: h.cands.map((c) => `${c.name} ${c.w}x${c.h}${c.chip ? ' chip' : ''}`), big: doors.filter((c) => c.w >= 44 && c.h >= 44).length, all: doors.length, door: null, pressed: [], unsafe: [] };
  if (kind === 'answer') {
    // ROUND 4 (G5): the case must declare what its answer IS; a stepper or a chip counts only as that answer (answersAsk above).
    if (!answer) { result.error = 'an answer-kind case must declare its answer class (count, option or field)'; return result; }
    const pool = h.cands.filter((c) => answersAsk(c, answer));
    result.big = pool.filter((c) => c.w >= 44 && c.h >= 44).length; result.all = pool.length;
    const a = pool.find((c) => c.w >= 44 && c.h >= 20);
    if (a) result.door = { name: a.name || '(field)', how: 'in-place answer (' + answer + ')', small: a.h < 44 };
    // The default look moves the ask's primary action into the top bar (outside the hero card); a case that names it (cta) gets it counted by label.
    else if (cta) { const bar = await barDoor(page, lands); if (bar) result.door = bar; }
    return result;
  }
  // The default look moves the ask's primary action into the top bar (outside the hero card). A case that names it (cta) gets it counted, by label.
  if (cta && !doors.length) { const bar = await barDoor(page, lands); if (bar) { result.door = bar; return result; } }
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
      const d = await findDoor(page, c.job || null, c.kind, c.cta || null, c.answer || null, c.lands || null);
      expect(d.error || null, 'the case declares what its answer is').toBeNull();
      test.info().annotations.push({ type: 'elsewhere', description: JSON.stringify(d.elsewhere) });
      test.info().annotations.push({ type: 'door', description: JSON.stringify({ door: d.door, pressed: d.pressed, cands: d.candidates }) });
      if (process.env.ASKDOOR_LOG) console.log('ASKDOOR ' + c.k + ' ' + vk + ' ' + look.k + ' ' + JSON.stringify({ door: d.door, pressed: d.pressed, cands: d.candidates, elsewhere: d.elsewhere }));
      expect(d.applicable, 'a hero is on the screen').toBe(true);
      if (d.door && /top bar/.test(d.door.how)) expect(c.lands, `the case must name where its bar key lands (it landed on "${d.door.landed}")`).toBeTruthy();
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
    // F-R4-2 (was OPEN, test.fail until 12/15 hero r4): with a catering count of 30 against 8 confirmed, or a DJ arriving before the venue opens, the strip said "9 of 9". The Vendors part of the
    // ledger now reads the hero's own conflict raiser and drift rule (lib/phaseProgress), so both cases are plain tests.
    const { ctx, page } = await boot(browser, { vp: VP.D, ev: c.ev(), lead: c.lead, look: LOOKS[0] });
    try {
      const h = await readHero(page);
      expect(h.ask).toMatch(c.ask);
      const m = /Plan parts\s*·\s*(\d+) of (\d+)/.exec(h.board) || /All (\d+) (?:set|parts of your plan handled)/.exec(h.board);
      expect(m, 'the plan-parts strip is on the screen').not.toBeNull();
      const all = m.length === 3 ? m[1] === m[2] : true;
      expect(all, `the screen says "${m[0]}" over the ask "${h.ask}": either the job belongs to a part (then the part is not handled) or the strip should not claim everything is`).toBe(false);
    } finally { await ctx.close(); }
  });
}

// DEFINITION 6, calm vs late: a calm hero ("Quiet until Dec 17. All quiet") over a Calendar that says "N late" is the screen disagreeing with itself.
// Seed: a booked venue and DJ (vendors on the plan, nothing else open). The expected fact comes from the page's own late count: calm and N late > 0 is the fault.
test('[def 6] calm hero: "All quiet" does not sit over a Calendar that says N late', async ({ browser }) => {
  test.setTimeout(240_000);
  // ROUND 4 (G6): round 3 skipped this test when the seed stopped reaching the calm hero at 10 days, so it proved nothing. It now reads three leads
  // and FAILS if none of them is calm (the test cannot pass by never seeing the thing it guards). The rule at every lead: calm means zero late.
  let calmSeen = 0;
  for (const lead of [10, 20, 60]) {
    const ev = quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] });
    const { ctx, page } = await boot(browser, { vp: VP.D, ev, lead, look: LOOKS[0] });
    try {
      const t = await page.evaluate(() => { const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); return { hero: T(document.querySelector('.hero')), board: T(document.querySelector('section.board')) }; });
      const calm = /All quiet|Nothing needs you today|Nothing more until/.test(t.hero);
      const late = /(\d+) late/.exec(t.board);
      if (calm) calmSeen++;
      if (calm) expect(late ? +late[1] : 0, `+${lead} days: the hero says "${(/Quiet until[^.]*\.|All quiet[^.]*\./.exec(t.hero) || [''])[0]}" and the same screen says "${late ? late[0] : ''}"`).toBe(0);
    } finally { await ctx.close(); }
  }
  expect(calmSeen, 'at least one lead reaches the calm hero, or this test guards nothing').toBeGreaterThan(0);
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

// L3 RED-PROOF OF "IN PLACE": a key that opened an untitled dialog, changed the view or changed the URL did not advance the ask where it stood.
test('in place means nothing else moved: an untitled dialog, a view change or a URL change is not a landing', () => {
  const b = { title: '', layers: 0, view: 'next', url: '/x', ask: 'Seat your guests.' };
  expect(landingOf(b, { ...b, ask: 'Next ask.' }), 'the ask advanced alone').toMatch(/^in place/);
  expect(landingOf(b, { ...b, layers: 1 }), 'an untitled dialog opened').toBeNull();
  expect(landingOf(b, { ...b, view: 'plan' }), 'the view changed').toBeNull();
  expect(landingOf(b, { ...b, url: '/y' }), 'the URL changed').toBeNull();
  expect(landingOf(b, { ...b, title: 'Who sits where', layers: 1 }), 'a titled sheet is its title').toBe('Who sits where');
  expect(landingOf(b, { ...b, dlg: 'Nudge the 8', layers: 1 }), 'a dialog with a heading is its heading').toBe('Nudge the 8');
});

// L3 RED-PROOF OF THE TOP BAR'S KEY, on any branch: the seat ask's door at the default look is the key in the pane bar. With that key removed from the page
// the detector must say "no door"; with it there it is a door that was pressed and moved the screen.
test('the top bar key is the door of a default-look ask, and with it removed the ask has none', async ({ browser }) => {
  test.setTimeout(120_000);
  const c = CASES.find((x) => x.k === 'seat');
  const a = await boot(browser, { vp: VP.D, ev: c.ev(), lead: c.lead, look: LOOKS[2] });
  try {
    const d = await findDoor(a.page, c.job, c.kind, c.cta, null);
    expect(d.door, 'the bar key is a door').not.toBeNull();
    expect(d.door.how, 'it was pressed, not read by its label').toMatch(/\(pressed\)/);
  } finally { await a.ctx.close(); }
  // the same key, a case that names another landing: it opens "Who sits where", not "Getting here", so it is no door for that ask.
  const w = await boot(browser, { vp: VP.D, ev: c.ev(), lead: c.lead, look: LOOKS[2] });
  try {
    const wrong = await findDoor(w.page, c.job, c.kind, c.cta, null, /^Getting here$/);
    expect(wrong.door, 'a bar key that lands on a different sheet than the case names is not a door').toBeNull();
  } finally { await w.ctx.close(); }
  const b = await boot(browser, { vp: VP.D, ev: c.ev(), lead: c.lead, look: LOOKS[2] });
  try {
    await b.page.evaluate(() => document.querySelectorAll('.shell-cta').forEach((e) => e.remove()));
    const d = await findDoor(b.page, c.job, c.kind, c.cta, null);
    expect(d.applicable).toBe(true);
    expect(d.door, 'with the bar key removed the detector must say "no door"').toBeNull();
  } finally { await b.ctx.close(); }
});

// ROUND 4 (G5), RED-PROOF OF THE TIGHTENING, on any branch. An ask whose answer is a date: remove its controls, leave only a stepper-shaped "+" and a
// chip. Before the tightening that was a door; now it must be "no door". The same two controls ARE the door of a count ask (the count is the answer).
test('a stepper and a chip are not a door, unless the ask is a count', async ({ browser }) => {
  test.setTimeout(120_000);
  const strip = (page) => page.evaluate(() => { const a = document.querySelector('h2.ask'); const sc = (a && a.closest('.escreen')) || document.querySelector('.hero'); sc.querySelectorAll('button, a[href], summary, [role="button"], input, textarea, select').forEach((e) => e.remove()); const p = document.createElement('div'); p.innerHTML = '<button style="width:60px;height:60px" aria-label="More guests">+</button><button aria-pressed="false" style="width:60px;height:60px">20</button>'; a.after(p); });
  const dateAsk = CASES.find((x) => x.k === 'date');
  const a = await boot(browser, { vp: VP.D, ev: dateAsk.ev(), lead: dateAsk.lead, look: LOOKS[0] });
  try {
    await strip(a.page);
    const d = await findDoor(a.page, null, 'answer', null, 'field');
    expect(d.all, 'the stepper and the chip are candidates on the page').toBe(0);
    expect(d.door, 'a stepper and a chip do not answer a date ask').toBeNull();
  } finally { await a.ctx.close(); }
  // The same two controls ARE the answer of a count ask (the count is the value they change): the allow-list is class-sensitive, not blanket.
  const plus = { name: '+', field: false, chip: false }; const chip = { name: 'Lock 8 in', field: false, chip: true };
  expect(answersAsk(plus, 'count') && answersAsk(chip, 'count'), 'a stepper and a chip answer a count ask').toBe(true);
  expect(answersAsk(plus, 'field') || answersAsk(chip, 'field') || answersAsk(plus, 'option'), 'but never a date or an option ask').toBe(false);
});

// ROUND 4 (G5), TAP TARGETS ON THE ASK. At touch sizes every control in the hero is a 44 by 44 target, probed with elementFromPoint (floorProbes.underFloor,
// the walk everyTapIsFortyFourSquare uses: an expander a parent clips computes as 44 and taps as nothing). 820x1180 neu light and 390x844 neu dark.
for (const c of CASES) for (const [vk, look] of [['IP', LOOKS[1]], ['P', LOOKS[0]]]) {
  test(`${c.k} ${VP[vk].name} ${look.k}: every control on the ask is a 44px target`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, { vp: VP[vk], ev: c.ev(), lead: c.lead, look });
    try {
      const h = await readHero(page);
      expect(h.ask, 'the seed reaches the ask this case is about').toMatch(c.ask);
      const bad = await page.evaluate(underFloor, ['.hero', 44, null, true]);
      expect(bad, `controls on "${h.ask}" under the 44px floor: ${JSON.stringify(bad)}`).toEqual([]);
    } finally { await ctx.close(); }
  });
}
