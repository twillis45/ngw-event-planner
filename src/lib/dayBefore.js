// ─── DAYBEFORE-DIFM-1 — the day-before plan (derived helper, NOT an engine) ───
// HOST-DIFM-AUDIT-1's real finding: the host side isn't missing helpers, it's
// missing COMPRESSION. The day before the event a host doesn't want fourteen
// smart cards — they want "what still matters, what do I do today, what can I
// stop worrying about." This helper composes FIVE existing canonical sources
// into one honest plan; it derives everything and asserts nothing:
//   open plan steps (event.timeline) · still-to-get (playbookFoodPlan +
//   playbookCapacity) · vendor gaps (explicit vendor fields) · rain readiness
//   (rainPlanStatus) · tomorrow's first cues (effectiveRos).
// Rules: counts of OPEN work only — nothing is ever shown as done that isn't;
// sections with nothing open say so calmly (stop worrying about it); every
// row's route obeys the deep-link doctrine (first-undone anchors); the guest
// final-details message is LINKED, never embedded (host plan ≠ guest copy).
import { notRepliedYet } from './rsvp';
import { playbookFoodPlan, playbookCapacity, effectiveRos, guestCountResolved } from './playbooks';
import { linesLeftToBuy } from './itemCounts';
import { rainPlanStatus, RAIN_PLAN_TARGET, dayWeather, guestTravelMessage } from './weather';
import { deriveHelperResponsibilities, helpersToConfirm, helperAskLine, helperNoun } from './helperResponsibility';
import { isVendorConfirmed, hiredVendors, isReconfirmable } from './workstreams';
import { openSteps, lateAndDueNowWords } from './openSteps';
import { stepIsOwedAfterTheDay } from './taskLead';
import { mayBeOutdoors } from './placeIntelligence';
import { daysUntil } from './dates';
import { coiHoldsStep } from './vendorIntelligence';
import { byGuestMode } from './guestMode';
import { vendorKind } from './vendorKinds';

const daysTo = (dateStr, now = new Date()) => {
  if (!dateStr) return null;
  return daysUntil(dateStr, now);
};

// The plan applies from two days out through the event day itself.
export const DAY_BEFORE_WINDOW = { from: 0, to: 2 };

// THE DAY BEFORE HAS THE WEATHER (owner, 11/26/2026). One name for the day's
// forecast row, read by hostv2's plan.
export const dayWeatherLabel = (daysOut) => (daysOut === 1 ? 'Tomorrow’s weather' : 'The day’s weather');

// `forecast` is the LIVE forecast row for the event day (hostv2's dayWx); the
// sample sky and a missing row add nothing. On the day itself The Day's own
// weather card carries it, so the section runs 1–2 days out only.
export function buildDayBeforePlan(event, now = new Date(), forecast = null) {
  const ev = event || {};
  const daysOut = daysTo(ev.date, now);
  const applicable = daysOut !== null && daysOut >= DAY_BEFORE_WINDOW.from && daysOut <= DAY_BEFORE_WINDOW.to;
  if (!applicable) return { applicable: false, daysOut };

  // 1 · Open plan steps — undone timeline tasks. At T-1 everything still open
  // matters; no urgency re-scoring, no invention.
  // RECON-I2: count on effectiveDone (ticked OR engine-satisfied), the SAME
  // predicate the hero and Coming up score on — raw t.done made this counter
  // disagree with every other checklist number on the screen. Known residual:
  // the V2 shell layers two local extras on top (arrivals-grid, buy/shop
  // resolution) that stay V2-side; this engine reads the shared predicate only.
  // ONE COUNT (owner, 11/26/2026): lib/openSteps — `left` here, `past` the
  // same number the day-of alert and the checklist row print.
  // The plan runs up to the day, so a step owed after it is not counted here (owner 12/30/2026: the Checklist tile said
  // "Needs you" for three steps due after the party).
  const { left, past: pastTasks, late: lateTasks } = openSteps(ev, now);
  const openTasks = left.filter((t) => !stepIsOwedAfterTheDay(t));

  // 2 · Still to get — unbought food lines + unchecked supplies (same single
  // sources the Plan tab checks off against).
  // RECON-I5: the food count matches playbookFoodPlan's own itemCount/boughtCount
  // scope (isFood — the list's Supplies group is a separate $ line there); the
  // list's Supplies lines count with the capacity gear instead. openFood +
  // openSupplies decompose the row so the UI can name each part.
  let unboughtFood = 0; let unboughtListSupplies = 0; let unboughtGear = 0; let firstUnboughtFoodId = null;
  try {
    const plan = playbookFoodPlan(ev);
    if (plan && Array.isArray(plan.list)) {
      const unboughtList = linesLeftToBuy(plan, ev);
      const unboughtFoodList = unboughtList.filter(i => i.group !== 'Supplies');
      unboughtFood = unboughtFoodList.length;
      unboughtListSupplies = unboughtList.length - unboughtFood;
      const firstLine = unboughtFoodList[0] || unboughtList[0] || null;
      firstUnboughtFoodId = firstLine ? firstLine.id : null;
    }
  } catch (e) { /* no playbook — honest zero */ }
  try {
    const cap = playbookCapacity(ev);
    const checked = (ev.capacityChecked && typeof ev.capacityChecked === 'object') ? ev.capacityChecked : {};
    const owned = (ev.capacityOwned && typeof ev.capacityOwned === 'object') ? ev.capacityOwned : {};
    const items = (cap && Array.isArray(cap.groups)) ? cap.groups.flatMap(g => g.items || []) : [];
    unboughtGear = items.filter(i => i && !i.skipped && !checked[i.key] && !owned[i.key] && !i.owned).length;
  } catch (e) { /* honest zero */ }
  // UX_11 rule 12 (cohesion audit #4, 11/24/2026): "N items still to get" is
  // the shopping list's own remainder (linesLeftToBuy, the one reader the
  // spread, the board and the plan hero count) — Renna's day read 37 beside
  // the spread's 31 because the rentals (chairs, tables, linens…) were added
  // in, and they are not on the list or in a store run. The section's `open`
  // is still the whole concern (list + rentals, so the headline stays the
  // sections' sum), split into three named parts: openFood + openSupplies is
  // the list (`listLeft`, what "still to get" prints), openGear the rentals.
  const unboughtSupplies = unboughtListSupplies;
  const stillToGet = unboughtFood + unboughtSupplies;
  const shoppingOpen = stillToGet + unboughtGear;

  // 3 · Vendor gaps — explicit fields only, first-undone ordering.
  // RECON-I5: the "of N" denominator is the rollup's (workstreams.js counts every
  // vendor entry) — the old unnamed-vendor filter made this row's denominator
  // disagree with the vendor readiness rollup on the same screen.
  // ONE VENDOR COUNT (cohesion audit #21, 11/24/2026): the HIRED vendors,
  // the same population as vendorCounts, which the board and the hiring sheet
  // read. A friend helping out has no booking to confirm (Renna audit P0-9),
  // and counting them here made The Day say "of 9" beside the board's "of 7".
  const vendors = hiredVendors(ev).filter(Boolean);
  // SSOT #1: this row's own copy is "N to lock in" / "Everyone you hired is locked
  // in", so its status bar is isVendorConfirmed (fully locked in), NOT isVendorBooked
  // — a Deposit-Paid vendor with its deposit paid, COI clear and arrival time set
  // produced zero gaps here and greened "Everyone's locked in" while a Confirm
  // action was still open. Same predicate as the area dot (phaseProgress) and the
  // vendor hero. The arrival/COI/deposit concerns below stay layered on top.
  const vendorGaps = vendors.filter(v =>
    !isVendorConfirmed(v)
    || (Number(v.depositAmt) > 0 && v.depositPaid !== true)
    || (v.coiStatus === 'required' && coiHoldsStep(v, ev))
    || (vendorKind(v).card !== 'plan' && !String(v.arrivalTime || '').trim())
    // THE RECONFIRM IS PART OF READY (owner screenshot 12/11/2026, "Does this
    // match real status"): the day before sits inside the 72-hour reconfirm
    // window, and the board showed "Reconfirm your vendors · 1 of 2 already
    // answered" under "You’re ready. Nothing left that matters". A booked vendor
    // who hasn't answered the reconfirm is still open, by the same field
    // (reconfirmed72) the sweep card counts.
    || (isReconfirmable(v) && v.reconfirmed72 !== true));
  const unreconfirmed = vendors.filter(v => isReconfirmable(v) && v.reconfirmed72 !== true);
  const firstGapVendor = vendorGaps[0] || null;

  // 4 · Rain readiness — the one shared rain source.
  const rain = rainPlanStatus(ev);

  // 5 · Tomorrow's first cues — the real run of show, first three.
  let cues = [];
  try {
    cues = (effectiveRos(ev) || []).filter(r => r && r.segment).slice(0, 3)
      .map(r => ({ time: r.time || '', segment: r.segment }));
  } catch (e) { /* none */ }

  // 4.5 · The day's weather — the line, what it asks of arrivals (the same
  // safetyChecked keys The Day ticks), and the note to guests.
  let weather = null;
  if (daysOut >= 1) {
    let w = null;
    try { w = dayWeather(forecast); } catch { w = null; }
    if (w) {
      const ticked = (ev.safetyChecked && typeof ev.safetyChecked === 'object') ? ev.safetyChecked : {};
      const checks = w.arrival ? w.arrival.checks.map((c) => ({ key: c.key, label: c.label, checked: !!ticked[c.key] })) : [];
      let note = null;
      if (w.arrival) { try { note = guestTravelMessage(ev, w.arrival); } catch { note = null; } }
      weather = {
        key: 'weather', label: dayWeatherLabel(daysOut), line: w.line, glyph: w.glyph,
        kind: w.arrival ? w.arrival.kind : 'clear', checks, note,
        open: checks.filter((c) => !c.checked).length,
        detail: w.arrival ? `${w.line}. ${w.arrival.advice}` : `${w.line}.`,
        route: null, cta: null,
      };
    }
  }

  // Deep-link doctrine: every row lands on its first-undone element.
  const sections = [
    {
      key: 'tasks', label: 'Open plan steps', open: openTasks.length, past: pastTasks.length, late: lateTasks.length,
      detail: openTasks.length
        ? `${openTasks.length} left${pastTasks.length ? `, ${lateAndDueNowWords(lateTasks.length, pastTasks.length, ', ')}` : ''}. Knock out what matters, let the rest go.`
        : 'Nothing open. Stop worrying about the plan.',
      items: openTasks.slice(0, 4).map(t => t.task),
      route: openTasks.length ? { tab: 'Planning Tasks', taskId: '__compressed__' } : null,
      cta: openTasks.length ? 'See what to do now' : null,
    },
    ...(weather ? [weather] : []),
    // 1.5 · Final guest count — the number every quantity below scales from.
    // Decision-first ("count before quantity", the engine's own rule): pending
    // RSVPs or no count at all stay OPEN ahead of the store run — the day-before
    // plan was showing "Buy the remaining items" while the count that sizes those
    // buys hid in the folded queue (audit 2026-07-22, W4). A resolved count
    // renders nothing — no "stop worrying" filler for a number that's simply set.
    ...((() => {
      let gcnt = null;
      try { gcnt = guestCountResolved(ev); } catch { gcnt = null; }
      if (!gcnt || gcnt.resolved) return [];
      const pending = gcnt.reason === 'pending-rsvps';
      return [{
        key: 'count', label: 'Final guest count', open: pending ? gcnt.pending : 1,
        detail: pending
          // The wording follows her guest mode (owner ruling 4b): by headcount, no chasing.
          ? byGuestMode(ev, {
            list: `${notRepliedYet(gcnt.pending)} — chase the maybes, then buy to the confirmed count.`,
            count: 'Confirm your final count, then buy to it.',
          })
          : 'No count yet — food, drinks, ice, and rentals all scale from headcount.',
        route: { tab: 'Guests', focusField: 'guests-entry' },
        cta: pending ? 'Settle the count' : 'Add who’s coming',
      }];
    })()),
    {
      key: 'shopping', label: 'Still to get', open: shoppingOpen, listLeft: stillToGet,
      // RECON-I5 split: openFood matches playbookFoodPlan's itemCount − boughtCount
      // exactly; openSupplies = the list's Supplies lines; openGear = the unowned
      // capacity gear (rentals). open = all three; listLeft = the first two.
      openFood: unboughtFood, openSupplies: unboughtSupplies, openGear: unboughtGear,
      detail: [
        stillToGet ? `${stillToGet} item${stillToGet === 1 ? '' : 's'} not checked off — one store run covers it.` : null,
        unboughtGear ? `${unboughtGear} rental${unboughtGear === 1 ? '' : 's'} still to sort.` : null,
      ].filter(Boolean).join(' ') || 'Everything’s bought or in hand.',
      // ROW-LEVEL CTA RULE (Todd, 2026-07-07): land on the first unbought food
      // LINE (foodFocus); supplies-only remainder lands on the supplies card.
      route: (stillToGet || unboughtGear)
        ? (firstUnboughtFoodId
          ? { tab: 'Planning', foodFocus: firstUnboughtFoodId }
          : { tab: 'Planning', focusField: `cap-hero-${ev.id}` })
        : null,
      cta: stillToGet ? 'Open the list' : unboughtGear ? 'See the rentals' : null,
    },
    ...(vendors.length ? [{
      key: 'vendors', label: 'People you’re counting on', open: vendorGaps.length,
      detail: vendorGaps.length
        ? (unreconfirmed.length === vendorGaps.length
          ? `${unreconfirmed.length} of ${vendors.length} booked but not reconfirmed for tomorrow.`
          : `${vendorGaps.length} of ${vendors.length} still ${vendorGaps.length === 1 ? 'needs' : 'need'} a confirm, reconfirm, arrival time, or paperwork.`)
        : `All ${vendors.length} locked in.`,
      route: vendorGaps.length ? { tab: 'Vendors', vendorId: firstGapVendor.id } : null,
      cta: vendorGaps.length ? 'Follow up' : null,
    }] : []),
    // Outdoors only (owner, 11/26/2026): an indoor plan has no rain backup to make.
    ...(mayBeOutdoors(ev) ? [{
      key: 'rain', label: 'Weather backup', open: rain.hasPlan ? 0 : 1,
      detail: rain.hasPlan ? 'Rain plan saved — you know the move if the sky turns.' : 'No backup spot written down yet.',
      route: rain.hasPlan ? null : RAIN_PLAN_TARGET,
      cta: rain.hasPlan ? null : 'Add rain backup',
    }] : []),
    ...(cues.length ? [{
      // "How TOMORROW starts" was printed on the day itself. The window runs
      // T-2 through T-0 and only the headline below was ever day-aware, so at
      // T-0 the app told a host how tomorrow starts while they were standing
      // in today. The same bug names the module "your day-before plan" today;
      // both are fixed at their source rather than patched at the render.
      key: 'cues',
      label: daysOut === 0 ? 'How today starts'
        : daysOut === 1 ? 'How tomorrow starts'
          : 'How the day starts',
      open: 0,
      detail: cues.map(c => `${c.time ? c.time + ' — ' : ''}${c.segment}`).join(' · '),
      route: { tab: 'Event Day Schedule', focusField: 'ros-now' },
      cta: 'See the whole day',
    }] : []),
    // HELPER-RESPONSIBILITY-1: people bringing things. Assigned is not
    // handled — the day before is exactly when "Confirm Marcus is still
    // bringing ice" matters. Explicit owner data only; section hidden when
    // nobody is helping.
    ...((() => {
      let resp = [];
      try { resp = deriveHelperResponsibilities(ev).responsibilities; } catch (e) { resp = []; }
      if (!resp.length) return [];
      // PEOPLE, NOT JOBS (owner 12/16/2026; the board 12/23/2026): "and 2 more helpers", one per person.
      const unconfirmed = helpersToConfirm(resp);
      const first = unconfirmed[0];
      const rest = unconfirmed.length - 1;
      return [{
        key: 'helpers', label: 'People bringing things', open: unconfirmed.length,
        detail: first
          ? `${helperAskLine(first)}${rest > 0 ? ` — and ${rest} more ${helperNoun(rest)} to confirm` : ''}.`
          : 'Everyone who’s bringing something has confirmed — mark items brought as they land.',
        // ROW-LEVEL CTA RULE: all-confirmed still lands on the first helper's
        // own row (mark-it-brought lives there), never the food-plan section top.
        route: first ? first.open[0].route : ((resp[0] && resp[0].route) || { tab: 'Planning', focusField: 'food-plan' }),
        cta: first ? `Confirm with ${first.name}` : 'See the list',
      }];
    })()),
    {
      key: 'guests', label: 'Tell your guests', open: 0,
      detail: 'A final-details note is written for you — where, when, what to bring.',
      route: { tab: 'Guests', focusField: `guests-invites-${ev.id}` },
      cta: 'Open the note',
    },
  ];

  const openCount = sections.reduce((n, s) => n + (s.open || 0), 0);
  // MOMENT-PROTECT-1 (annotate-only): the host-NAMED moment rides along so the
  // day-before plan can keep the point of the event visible under the task
  // pressure. Only explicit fields — nothing inferred, nothing invented.
  const mustHave = String(ev.must_have_moment || '').trim();
  const honoree = String(ev.honoree || '').trim();
  const song = String(ev.honoree_song || ev.honoreeSong || '').trim();
  const drink = String(ev.honoree_drink || ev.honoreeDrink || '').trim();
  const touches = [song && `their song: ${song}`, drink && `their drink: ${drink}`].filter(Boolean).join(' · ');
  const moment = mustHave
    ? { text: mustHave, sub: honoree && touches ? `${honoree} — ${touches}` : (touches || null) }
    : honoree
      ? { text: `${honoree}\u2019s moment`, sub: touches || null }
      : null;
  return {
    applicable: true, daysOut, sections, openCount, moment,
    headline: daysOut === 0
      ? 'It’s today. Here’s what still matters.'
      : openCount === 0
        ? 'You’re ready. Nothing left that matters — rest up.'
        : `${openCount} thing${openCount === 1 ? '' : 's'} still matter${openCount === 1 ? 's' : ''} before ${daysOut === 1 ? 'tomorrow' : 'the day'}.`,
  };
}
