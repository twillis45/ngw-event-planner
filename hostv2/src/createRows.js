// ─── WHAT I HEARD, AS ROWS (owner, 12/1/2026: Create on the Wave 1 frame) ──────
//
// The Create page's chip row became one row per fact: a label and a value, in
// Next step's row style. This decides what each row SAYS; CreatePage.jsx draws
// it. Every value is read off what the parser heard and her corrections
// (lib/eventFromSentence effectiveAnswers) — nothing here infers a fact. A fact
// nobody said reads "Add": asked, never guessed (skill 06).
//
// The tri-state rows (travel, staying over, getting there) keep the chip row's
// exact words, which carry the "heard means she said it" rulings of 2026-08-06
// and 2026-09-17: "· heard" only for her own words, "· from your dates" for a
// span, nothing for a guess.
import { twoEventsIn, OWN_GATHERINGS } from '@app/lib/smartParseEvent';
import { passedOnly } from '@app/lib/griefWords.mjs';
import { aOccasion } from '@app/lib/occasionWords';
import { griefGatheringFor } from '@app/lib/eventTaxonomyAdapter';
import { readPlace } from '@app/lib/readPlace';
import { weekdayName } from '@app/lib/weekdayClash';
import { honoreeApplies } from '@app/lib/eventIdentity';
import { asksIfAnyoneTravels, TRAVEL_QUESTION } from '@app/lib/destinationAsk';

const day = (iso, opts) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', opts);

// ── WHICH DAY (owner, 12/25/2026) ──────────────────────────────────────────
// The weekday she said is not the typed date's (lib/weekdayClash). An answer to the question belongs to the typed date
// and weekday it was asked about: her sentence, typed or dictated, changing either one drops it.
export const dayAnswerKey = (parsed) => (parsed && parsed.weekdayClash ? parsed.weekdayClash.said + ' ' + parsed.weekdayClash.date : '');
export const dayAnswerFor = (answer, parsed) => (answer && answer.key === dayAnswerKey(parsed) ? answer.date : '');

export function dayQuestion(clash, now = new Date()) {
  const year = [clash.date, clash.other].some((x) => x.slice(0, 4) !== String(now.getFullYear())) ? { year: 'numeric' } : {};
  const label = (iso) => day(iso, { weekday: 'long', month: 'short', day: 'numeric', ...year });
  return {
    heading: 'Which day is it?',
    reason: `You said ${clash.said}, but ${day(clash.date, { month: 'short', day: 'numeric', ...year })} is a ${weekdayName(clash.date)}.`,
    days: [clash.date, clash.other].map((iso) => ({ iso, label: label(iso) })),
  };
}

// A guest's share (owner, 12/29/2026: ask, never guess). Each answer says the budget it sets; `guests` is a count
// she gave, never the typical one.
export function moneyQuestion(ask, guests) {
  if (!ask) return null;
  const answers = [{ label: 'The whole budget', budget: ask.amount }];
  const total = guests ? ask.amount * guests : null;
  answers.push({ label: total ? `Each person’s share, $${total.toLocaleString('en-US')} in all` : 'Each person’s share', budget: total, each: true });
  return { heading: `Is $${ask.amount.toLocaleString('en-US')} the whole budget, or each person’s share?`, answers };
}

// WHEN HER WORDS DO NOT SAY, SHE IS ASKED (owner, 12/30/2026): one tap each, the share question's pattern.
export function planQuestions(text) {
  const out = [];
  const events = twoEventsIn(text);
  if (events) {
    const the = events.map((e) => 'the ' + e);
    const list = the.length > 2 ? `${the.slice(0, -1).join(', ')}, or ${the[the.length - 1]}` : the.join(' or ');
    out.push({ key: 'plan', heading: `Which are you planning: ${list}?`, answers: events.map((e) => ({ label: 'The ' + e, value: e })) });
  }
  // Only where "Yes" changes the plan: a birthday that mentions a death stays a birthday either way.
  if (passedOnly(text) && griefGatheringFor(text, true)) out.push({ key: 'memorial', heading: 'Is this a memorial?', answers: [{ label: 'Yes', value: true }, { label: 'No', value: false }] });
  return out;
}

// What the Create page calls the occasion. The plan's type is unchanged: after "Yes" a Repast reads "Memorial"
// unless she said "repast", and the after or welcome party she chose reads as that.
export function occasionShown(type, text, answers = {}) {
  if (type === 'Repast' && answers.memorial === true && !/\brepast/i.test(text)) return 'Memorial';
  if (type === 'Get-Together' && OWN_GATHERINGS[answers.plan]) return OWN_GATHERINGS[answers.plan].shown;
  return type;
}
const theUsual = (type) => `the usual for ${aOccasion(type)}`;

// "Planning around 30, the usual for a cookout" (owner, 12/30/2026).
export function planLine(type, guests, typical) {
  return `Planning around ${guests}${typical ? `, ${theUsual(type)}` : ''}`;
}

export function heardRows(a) {
  const {
    parsed = {}, effType, effGuests, fGuests, effDate, effEndDate, effName, effCityText, effBudget, fBudget,
    effIsDestination, fIsDestination, effOvernight, fOvernight, saidOvernight, effTravelMode, fTravelMode, dateBlocking, dayAsked,
  } = a;
  const p = parsed || {};
  const rows = [];
  const add = (key, label, value, extra = {}) => rows.push({ key, label, value, unset: false, bad: false, readOnly: false, edit: key, ...extra });

  // Occasion — the type's own name (11/20/2026), never shortened.
  add('type', 'Occasion', a.shown || effType || 'Pick one', { unset: !effType });

  // Guests — whose number it is (2026-09-18): the playbook's typical says so.
  if (effGuests) {
    const typical = fGuests == null && p.guests == null;
    add('count', 'Guests', 'About ' + effGuests + (typical && effType ? ' · ' + theUsual(a.shown || effType) : ''));
  } else add('count', 'Guests', 'Add', { unset: true });

  // Date — a day read off a bare weekday shows its weekday (11/22/2026); a past
  // day carries its year, so "Mar 3" is not read as next March.
  if (dayAsked) {
    add('date', 'Date', day(effDate, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · which day?', { unset: true });
  } else if (effDate) {
    // A day she was asked about shows its weekday too, answered or skipped (12/25/2026).
    const wk = p.weekdayClash || (p.dateBasis === 'resolved-weekday' && effDate === p.date) ? { weekday: 'short' } : {};
    const first = day(effDate, { ...wk, month: 'short', day: 'numeric', ...(dateBlocking ? { year: 'numeric' } : {}) });
    const value = first + (effEndDate ? ' – ' + day(effEndDate, { month: 'short', day: 'numeric' }) : '');
    add('date', effEndDate ? 'Dates' : 'Date', value, { bad: !!dateBlocking });
  } else if (p.monthYear) {
    add('date', 'Date', p.monthYear.label + ' · pick a day', { unset: true });
  } else add('date', 'Date', 'Add', { unset: true });

  // Who it's for — not asked where the occasion honors nobody; a name she typed stays.
  if (effName || honoreeApplies(effType)) add('name', 'Who it’s for', effName || 'Add', { unset: !effName });

  // Town — read by the sentence's own reader (lib/readPlace): a town that cannot
  // be saved asks only for what is missing (run 2, R2-4).
  const town = String(effCityText || '').trim();
  if (!town) add('city', 'Town', 'Add', { unset: true });
  else {
    const place = readPlace(town);
    const savable = !place || place.located;
    add('city', 'Town', savable ? town : town + (place.missing === 'state' ? ' — which state?' : ' — which town?'), { unset: !savable });
  }

  // Budget — "· heard" only when her sentence named it.
  if (p.moneyAsk && fBudget == null) add('budget', 'Budget', '$' + p.moneyAsk.amount.toLocaleString('en-US') + (a.shareEach ? ' each' : ' · in all, or each?'), { unset: true });
  else add('budget', 'Budget', effBudget ? '$' + Number(effBudget).toLocaleString('en-US') + (fBudget == null && p.budget != null ? ' · heard' : '') : 'Add', { unset: !effBudget });

  // Travel — a tap cycles it, as the chip did.
  const heardTravel = p.destinationBasis === 'travel-language' || p.destinationBasis === 'stay-language';
  add('travel', 'Travel', effIsDestination === true
    ? 'Destination event' + (fIsDestination != null ? '' : heardTravel ? ' · heard' : p.destinationBasis === 'place-differs-from-your-area' ? ' · not your area' : (p.destinationBasis === 'place-named' && asksIfAnyoneTravels(effType)) ? ' · from your town' : '')
    : effIsDestination === false ? 'Local event' : (asksIfAnyoneTravels(effType) ? TRAVEL_QUESTION : 'Local, or folks traveling in?'),
  { unset: effIsDestination == null, edit: null, cycle: 'travel' });

  // Staying over — its own axis: a destination, a span, or a word she said.
  if (effIsDestination || effOvernight !== null || !!effEndDate) {
    add('overnight', 'Staying over', effOvernight === true
      ? 'Staying overnight' + (fOvernight != null ? '' : saidOvernight ? ' · heard' : effEndDate ? ' · from your dates' : '')
      : effOvernight === false ? 'Same day, no stay' : 'Staying over?',
    { unset: effOvernight == null, edit: null, cycle: 'overnight' });
  }

  // Getting there — only when people travel in.
  if (effIsDestination) {
    const h = fTravelMode == null ? ' · heard' : '';
    add('mode', 'Getting there', effTravelMode === 'drive' ? 'Driving in' + h
      : effTravelMode === 'fly' ? 'Flying in' + h
        : effTravelMode === 'mixed' ? 'Some drive, some fly' + h : 'Driving or flying?',
    { unset: !effTravelMode, edit: null, cycle: 'mode' });
  }

  // Read-outs: nothing to tap. A place or street shows only when it says
  // something the town row does not (sim drive 2026-08-04, host 2026-09-18).
  if (p.kidsPolicy) add('kids', 'Kids', p.kidsPolicy === 'adults_only' ? 'No kids · heard' : 'Kids welcome · heard', { readOnly: true, edit: null });
  const v = String(p.venue || '').trim();
  if (v) {
    const t = town.toLowerCase(); const lv = v.toLowerCase();
    if (!(t && (t === lv || t.startsWith(lv + ',') || t.startsWith(lv + ' ') || lv.startsWith(t)))) add('venue', 'Place', v, { readOnly: true, edit: null });
  }
  if (p.secondPlace) add('second-place', p.secondPlace.label, p.secondPlace.name, { readOnly: true, edit: null });
  const addr = String(p.venueAddress || '').trim();
  if (addr && !(v && v.toLowerCase().includes(addr.toLowerCase()))) add('address', 'Address', addr, { readOnly: true, edit: null });

  return rows;
}
