// ─── What time does the event start? Propose it, ground it, let the host own it. ──
//
// The run of show used to answer this by inventing: with only "afternoon" it printed
// 3:00 PM, and with nothing at all it anchored the entire day to a bare 15:00 — times that
// were shown as fact, SENT TO VENDORS, and frozen into event.ros on the first edit. That is
// fixed (playbooks/index.js now emits relative labels unless the host set a real time), but
// leaving the host with an empty field is only half an answer, exactly as it was with the
// reply-by date. An event should start with a GROUNDED time.
//
// So: propose, show the work, write nothing until they tap, let them change it. The doctrine
// from lib/replyBy.js, applied to the clock.
//
// ── What actually grounds a start time ────────────────────────────────────────
// Three real constraints, in order of how much they know:
//
//   1. DAYLIGHT (the strong one). weather.js computes a REAL sunset for the event's date and
//      city — its own comment says "real, computed — never fabricated" — and until now NOTHING
//      CONSUMED IT. An outdoor event should finish in the light: nobody wants to be picking
//      crabs, or finding their car, in the dark. Combined with the playbook's authored
//      `meta.typicalDurationHours`, that gives a start time derived entirely from facts:
//
//          start = sunset − duration − a short buffer
//
//      "Sunset is 8:14 PM on August 4. A crab feast runs about 4 hours, so a 3:30 start has
//       you finishing in the light."  ← every number in that sentence is real.
//
//   2. THE HOST'S OWN WORD. If they said "afternoon", the middle of the afternoon is not our
//      guess — it is their statement, made precise. We say so plainly, and it is theirs to
//      move. When BOTH exist, daylight refines the bucket rather than contradicting it: we
//      never move the host outside the window they chose.
//
//   3. A RULE OF THUMB. When neither the sky nor the host's own word is available, we still
//      propose — but we say plainly that it is a common starting point for this KIND of event,
//      not a reading of their plan, and we mark it the weakest basis so nothing treats it as
//      fact. The host asked for the app to never hand them a blank field, and that is right.
//
// A note on why the rule-of-thumb tier is SAFE now, when the bare 15:00 it replaced was a bug:
// the old invention was indistinguishable from a host decision — shown as fact, SENT TO
// VENDORS, frozen into event.ros on the first edit. What makes tier 3 different is not that
// the guess got smarter; it is PROVENANCE. Every proposal carries `startTimeSource: 'derived'`
// and `basis: 'rule-of-thumb'`, the sentence says out loud that it is a starting point, and the
// outward gate (invite, vendor brief, ROS clock) refuses a derived hour until the host confirms
// it. A guess the host can see, is told is a guess, and that never reaches a caterer until they
// accept it is not the 15:00 bug — it is the reply-by date and the budget default, applied to
// the clock. The tiers above still trace to the forecast, the playbook's duration, or the
// host's own words; tier 3 traces to "most events of this kind" and says so.

import { mourningPlan } from './mourningPlans';
import { aOccasion, occasionNoun } from './occasionWords';
import { DAY_WORDS } from './eventName';
import { getPlaybook } from './playbooks';
import { ANCHOR_HOUR } from './eventWhen';
import { OUTDOOR_TYPE } from './placeIntelligence';
import { parseClock } from './clock';

// Types that live outdoors — the same list phaseProgress uses to decide a rain plan matters.

// The rule-of-thumb tier (3): when nothing grounds a time, which part of the day is the
// COMMON starting point for this kind of event. Coarse on purpose — a bucket, not a clock —
// and it becomes a real hour through the same ANCHOR_HOUR the ROS uses, so a rule-of-thumb
// proposal and the run of show never disagree. Not authored data; a stated convention the
// sentence owns as such ("most crab feasts are afternoon gatherings — change it").
const EVENING_TYPE = /dinner|gala|cocktail|reception|formal|wedding|rehearsal|holiday party|new year/i;
const MORNING_TYPE = /brunch|breakfast|morning|sunrise|coffee/i;
function ruleOfThumbBucket(event) {
  const t = String((event || {}).type || '');
  if (MORNING_TYPE.test(t)) return 'morning';
  if (EVENING_TYPE.test(t)) return 'evening';
  return 'afternoon';               // the safe common default for host gatherings; host changes it
}

// Finish this long before the light goes. Not a fudge factor — it is the difference between
// "the last guest leaves as the sun sets" and "everyone is packing coolers in the dark".
const LIGHT_BUFFER_MIN = 30;

// The window each time-of-day word actually covers, so a daylight-derived time can be
// checked against the host's own word instead of silently overriding it.
const BUCKET_WINDOW = {
  morning:   [8 * 60, 11 * 60 + 59],
  afternoon: [12 * 60, 16 * 60 + 59],
  evening:   [17 * 60, 19 * 60 + 59],
  night:     [19 * 60, 22 * 60],
  late:      [20 * 60, 23 * 60],
};

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const pretty = (min) => {
  const h24 = Math.floor(min / 60); const m = min % 60;
  const ap = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${pad(m)} ${ap}`;
};

export { parseClock, clock12 } from './clock';

export function isOutdoorEvent(event) {
  const ev = event || {};
  if (ev.indoorVenue === true) return false;
  // These two ask about the EXPLICIT venueKind the host set, deliberately NOT
  // venueFor's resolved kind: the constitution defaults an unnamed-venue
  // host_event to 'home', which would flip every such event into outdoor
  // start-time logic — a different question than "did the host say home?".
  if (String(ev.venueKind || '') === 'venue' && !OUTDOOR_TYPE.test(String(ev.type || ''))) return false; // venue-exempt: explicit-kind question, not resolved-kind
  return OUTDOOR_TYPE.test(String(ev.type || '')) || String(ev.venueKind || '') === 'home'; // venue-exempt: explicit-kind question, not resolved-kind
}

/** The playbook's own authored run-length. Null when the playbook doesn't say. */
export function typicalDurationHours(event) {
  try {
    const pb = getPlaybook((event || {}).type);
    const h = pb && pb.meta && Number(pb.meta.typicalDurationHours);
    return Number.isFinite(h) && h > 0 ? h : null;
  } catch (_e) { return null; }
}

/**
 * Propose a start time.
 *
 * @param {object} event
 * @param {{sunset?: string}} [weather] the REAL forecast for the event day (weather.js).
 *        Omitted or without a sunset ⇒ the daylight constraint simply isn't available, and
 *        we fall back rather than pretend.
 * @returns {null | {
 *   hhmm: string, minutes: number, label: string,
 *   basis: 'daylight' | 'daylight-in-bucket' | 'bucket' | null,
 *   why: string, grounded: boolean, drivers: string[]
 * }}
 * Null when the host has already set a time (nothing to propose) or when we genuinely know
 * nothing — in which case the surface asks, rather than guessing.
 */
/**
 * DEFAULT the start time — write it, don't just offer it.
 *
 * The host asked for the app to arrive with a grounded time rather than an empty field, and
 * that is right: a day with no clock is a day whose run of show is relative, whose vendors
 * cannot be told an hour, and whose host has to invent one themselves.
 *
 * What makes this safe — and different from the 15:00 we just deleted — is PROVENANCE.
 * The old invention was indistinguishable from a host decision the moment it was written.
 * This one carries `startTimeSource: 'derived'` and the sentence that justifies it, so:
 *
 *   · the app plans on a real clock immediately (the whole point)
 *   · every host-facing surface can say "we set this, and here's why — change it"
 *   · nothing OUTWARD-facing (a guest's invitation, a vendor's brief) may state the hour
 *     until the host has confirmed it. An unconfirmed hour is ours, not theirs, and a
 *     caterer who shows up at the wrong time does not care whose default it was.
 *
 * Returns the patch to merge, or null when we cannot ground one — in which case the event
 * honestly has no time, and the ranked list asks for one.
 */
export function defaultStartTime(event, weather) {
  const p = proposeStartTime(event, weather);
  if (!p) return null;
  return { startTime: p.hhmm, startTimeSource: 'derived', startTimeWhy: p.why, startTimeBasis: p.basis };
}

/** Has the host actually chosen this hour, or is it still our default? */
export function startTimeIsConfirmed(event) {
  const ev = event || {};
  if (!String(ev.startTime || '').trim()) return false;
  return ev.startTimeSource !== 'derived';
}

// "an 8:10", "an 11:30": the hours that open with a vowel sound.
const anHour = (min) => (/^(?:8|11):/.test(pretty(min)) ? 'an' : 'a');

// The one wording for an hour we put forward with nothing of hers behind it.
const ourSuggestion = (min) => `${pretty(min)} is our suggestion. Change it if yours is different.`;

export function proposeStartTime(event, weather) {
  const ev = event || {};
  if (String(ev.startTime || '').trim()) return null;      // the host has already decided

  const tod = String(ev.timeOfDay || '').trim().toLowerCase();
  const bucketMin = ANCHOR_HOUR[tod] != null ? ANCHOR_HOUR[tod] * 60 : null;
  const window = BUCKET_WINDOW[tod] || null;

  const durH = typicalDurationHours(ev);
  const sunsetMin = parseClock(weather && weather.sunset);
  const outdoor = isOutdoorEvent(ev);

  const drivers = [];

  // ── 1. Daylight: the strong, fully-derived constraint ────────────────────────
  if (outdoor && sunsetMin != null && durH != null) {
    const latest = sunsetMin - durH * 60 - LIGHT_BUFFER_MIN;
    drivers.push(`sunset ${pretty(sunsetMin)}`, `${durH}h typical run`);

    // Never move the host outside the window they themselves named. If daylight says start
    // earlier than their word allows, we keep their word and TELL them the tension — their
    // decision, not ours to quietly overrule.
    if (window && latest < window[0]) {
      const start = window[0];
      return {
        hhmm: hhmm(start), minutes: start, label: pretty(start),
        basis: 'daylight-in-bucket', grounded: true, drivers,
        why: `Sunset is ${pretty(sunsetMin)}, and ${aOccasion(ev.type || 'event')} runs about ${durH} hours — so to finish in the light you'd want to start before ${pretty(latest)}. That's earlier than ${tod}, so this is the earliest ${tod} start. Worth knowing you'll run past dark.`,
      };
    }

    const start = window ? Math.min(latest, window[1]) : latest;
    return {
      hhmm: hhmm(start), minutes: start, label: pretty(start),
      basis: window ? 'daylight-in-bucket' : 'daylight', grounded: true, drivers,
      why: `Sunset is ${pretty(sunsetMin)} that day, and ${aOccasion(ev.type || 'event')} runs about ${durH} hours — so ${anHour(start)} ${pretty(start)} start has you finishing in the light.`,
    };
  }

  // ── 2. The host's own word, made precise ─────────────────────────────────────
  // "You said morning" only when she typed it (simulator pass 12/25/2026): "brunch" alone sets the
  // bucket too. With no sentence on the record the bucket is taken as hers, as before.
  const sentence = String(ev.createdFromText || '');
  // "Night" is also the name of a thing ("game night"): it is her time only after a day, "at", "late" and the like.
  const saidAs = tod === 'night' ? `(?:(?:at|in the|on the|this|tomorrow|late|(?:${DAY_WORDS})\\.?)\\s+night|tonight)` : tod;
  const saidIt = !sentence || new RegExp(`\\b${saidAs}\\b`, 'i').test(sentence);
  // Not typed, and not where this kind of event usually sits: the hour her words implied, with no claim.
  if (bucketMin != null && !saidIt && tod !== ruleOfThumbBucket(ev)) {
    return {
      hhmm: hhmm(bucketMin), minutes: bucketMin, label: pretty(bucketMin),
      basis: 'rule-of-thumb', grounded: false, drivers,
      why: ourSuggestion(bucketMin),
    };
  }
  if (bucketMin != null && saidIt) {
    drivers.push(`you said ${tod}`);
    const dur = durH ? ` ${aOccasion(ev.type || 'event').replace(/^a/, 'A')} runs about ${durH} hours.` : '';
    return {
      hhmm: hhmm(bucketMin), minutes: bucketMin, label: pretty(bucketMin),
      basis: 'bucket', grounded: true, drivers,
      why: `You said ${tod} — this is the middle of it, not a guess at your plan.${dur} Change it to whatever is true.`,
    };
  }

  // ── 3. Rule of thumb: a common start for this KIND of event, said as such ─────
  // No sky, no host word — but a blank field is friction the host asked us to end. Propose the
  // middle of the part-of-day most events of this type land in, as the weakest basis, in a
  // sentence that admits it is a starting point and not a reading of their plan. Provenance +
  // the outward gate keep it honest: nobody downstream sees this hour until the host accepts.
  const rotBucket = ruleOfThumbBucket(ev);
  const rotMin = ANCHOR_HOUR[rotBucket] != null ? ANCHOR_HOUR[rotBucket] * 60 : 15 * 60;
  const typeWord = occasionNoun(ev.type || 'event');
  // Plain English plural of the type's last word: parties, brunches, showers.
  const typesWord = typeWord.replace(/([^aeiou])y$/, '$1ie').replace(/(s|x|z|ch|sh)$/, '$1e') + 's';
  // A trip's time is when its travelers arrive (`meta.arrivers`), and a trip is not a gathering:
  // no claim about when most trips start, only the hour set to plan around (trips audit T-003).
  let _arrivers = null;
  try { const _pb = getPlaybook(ev.type); _arrivers = _pb && _pb.meta ? _pb.meta.arrivers : null; } catch (_e) { _arrivers = null; }
  if (_arrivers) {
    return {
      hhmm: hhmm(rotMin), minutes: rotMin, label: pretty(rotMin),
      basis: 'rule-of-thumb', grounded: false, drivers: ['an arrival time to plan around'],
      why: `We set ${pretty(rotMin)} on the first day as the time ${_arrivers === 'you' ? 'you arrive' : 'everyone arrives'}, to plan around — this is a starting point, not your plan. Change it to whatever is true.`,
    };
  }
  // "Thanksgiving hosting" and "pta / booster fundraiser" have no plain plural: the hour, with no claim.
  if (/hosting$|\//i.test(typeWord) || mourningPlan(ev)) {
    return {
      hhmm: hhmm(rotMin), minutes: rotMin, label: pretty(rotMin),
      basis: 'rule-of-thumb', grounded: false, drivers: [],
      why: ourSuggestion(rotMin),
    };
  }
  return {
    hhmm: hhmm(rotMin), minutes: rotMin, label: pretty(rotMin),
    basis: 'rule-of-thumb', grounded: false, drivers: [`most ${typesWord} are ${rotBucket}`],
    why: `Most ${typesWord} are in the ${rotBucket}, so ${ourSuggestion(rotMin)}`,
  };
}
