/**
 * Weather risk alerts — Sprint 63 (Phase 2)
 *
 * Uses OpenWeather One Call API 3.0 (free tier: 1000 calls/day).
 * Only called when REACT_APP_OPENWEATHER_KEY is set AND the event is
 * within 14 days. Returns structured risk data for the Event Command surface.
 *
 * CTA truthfulness: forecast ≠ guarantee. All weather data labeled as forecast.
 * Outdoor events only — indoor events skip the check.
 */

import { daysUntil, spanEnd } from './dates';
import { isSolemnEvent } from './solemn';
import { guestSafeText } from './guestFacing';
import { venueFor, matchesOutdoorWord } from './venueFor';
import { parseClock } from './clock';

const API_KEY = process.env.REACT_APP_OPENWEATHER_KEY;
const BASE = 'https://api.openweathermap.org/data/3.0/onecall';
// Sprint 52B — prefer the backend weather proxy (key stays server-side). Falls
// back to a direct REACT_APP_OPENWEATHER_KEY call for local dev.
const PROXY = process.env.REACT_APP_API_BASE_URL;

export const isWeatherConfigured = () => Boolean(API_KEY || PROXY);

/** Does the venue name or notes read outdoor? The words and the matching rule live in venueFor.js (OUTDOOR_WORDS, matchesOutdoorWord). */
export function isLikelyOutdoor(venue = '', notes = '') {
  // A chain named for a garden or a yard is a dining room (W6).
  const dining = /\b(olive garden|yard house)\b/gi;
  return matchesOutdoorWord(String(venue || '').replace(dining, '')) || matchesOutdoorWord(String(notes || '').replace(dining, ''));
}

/**
 * Get coordinates for a venue string using OpenWeather Geocoding API.
 * Returns { lat, lon } or null on failure.
 */
export async function geocodeVenue(venue) {
  if (!venue || (!API_KEY && !PROXY)) return null;
  try {
    if (PROXY) {
      // A "City, ST" (or "City, ST, US") query names its state, so the server
      // keeps only a match in that state (limit=1 put Abbeville, LA in Alabama).
      const m = /,\s*([A-Z]{2})\s*(,\s*US)?\s*$/.exec(String(venue));
      // "City,,CC" is outside the US (eventGeoQuery abroadQuery): its two letters are a country, never a state.
      const st = m && !/,,/.test(String(venue)) ? `&state=${m[1]}` : '';
      const res = await fetch(`${PROXY}/api/weather/geocode?q=${encodeURIComponent(venue)}${st}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data?.result || null;
    }
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(venue)}&limit=1&appid=${API_KEY}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.length) return null;
    return { lat: data[0].lat, lon: data[0].lon, name: data[0].name };
  } catch {
    return null;
  }
}

/**
 * Fetch weather forecast for lat/lon, return risk assessment for event date.
 * Returns null if not configured or forecast unavailable.
 *
 * Result shape:
 * {
 *   date: string,           // ISO date string
 *   risk: 'high'|'medium'|'low'|'clear',
 *   summary: string,        // "Rain likely (80%) — have a rain plan ready"
 *   temp: { min, max, unit },
 *   precipitation: number,  // probability 0-100
 *   conditions: string,     // "Light rain", "Thunderstorm", etc.
 *   icon: string,           // OpenWeather icon code
 *   disclaimer: string,     // always shown
 * }
 */
export async function getEventWeatherRisk(lat, lon, eventDateIso) {
  if ((!API_KEY && !PROXY) || !lat || !lon || !eventDateIso) return null;

  // Canonical day count (./dates) — same math the WeatherAlert uses to gate the
  // fetch, so the two never disagree at the 14-day boundary.
  const daysOut = daysUntil(eventDateIso);
  if (daysOut == null || daysOut < 0 || daysOut > 14) return null; // outside forecast window

  const data = await fetchForecast(lat, lon);
  if (!data) return null;
  return assessForecastDay(data, eventDateIso);
}

// One Call fetch, shared by the single-day and span readers so a multi-day
// event still costs ONE API call (free tier: 1000/day).
async function fetchForecast(lat, lon) {
  try {
    const res = PROXY
      ? await fetch(`${PROXY}/api/weather/onecall?lat=${lat}&lon=${lon}`)
      : await fetch(`${BASE}?lat=${lat}&lon=${lon}&exclude=current,minutely,alerts&units=imperial&appid=${API_KEY}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * Classify ONE forecast day out of an already-fetched One Call payload.
 * Pure (no fetch) — this is the exact classifier getEventWeatherRisk has always
 * applied, extracted so the span reader can run it per day on a single payload.
 * Returns the same result shape as getEventWeatherRisk, or null when the daily
 * array doesn't cover the date.
 */
export function assessForecastDay(data, eventDateIso) {
  if (!data || !eventDateIso) return null;
  const daysOut = daysUntil(eventDateIso);
  try {
    // Find the daily forecast matching the event date (proxy + direct both
    // expose a `daily` array).
    const eventDay = data.daily?.find(d => {
      const dayDate = new Date(d.dt * 1000).toISOString().slice(0, 10);
      return dayDate === eventDateIso;
    });

    if (!eventDay) return null;

    const pop = Math.round((eventDay.pop || 0) * 100); // precipitation probability %
    const conditions = eventDay.weather?.[0]?.main || '';
    const description = eventDay.weather?.[0]?.description || '';
    const icon = eventDay.weather?.[0]?.icon || '';
    const tempMin = Math.round(eventDay.temp?.min || 0);
    const tempMax = Math.round(eventDay.temp?.max || 0);

    // Risk classification. Heat is a first-class risk now (board #2): a dry 95°F
    // day used to read as "clear" and drive nothing, even though it dictates ice,
    // shade, and water for an outdoor event.
    const isThunder = conditions.toLowerCase().includes('thunderstorm');
    const isHeavyRain = conditions.toLowerCase().includes('rain') && pop >= 70;
    const isRain = conditions.toLowerCase().includes('rain') && pop >= 40;
    const isSnow = conditions.toLowerCase().includes('snow');
    const isHotExtreme = tempMax >= 100;
    const isColdExtreme = tempMin <= 20;
    const isHot = tempMax >= 95;   // plan ice/shade/water now
    const isWarm = tempMax >= 90;  // worth planning extra

    // EVENT-ANCHORED COPY (2026-07-07): a weather alert must always relate to
    // THE EVENT — its day by name and, when the hourly forecast supports it,
    // the real rain window ("2–6 PM"). Never a generic "rain likely" a host
    // could mistake for today's weather.
    const dayName = (() => {
      try { return new Date(eventDateIso + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' }); } catch { return ''; }
    })();
    const onDay = dayName ? `${dayName} (your event day)` : 'your event day';
    const rainWindow = computeRainWindow(data.hourly, eventDateIso, data.timezone_offset || 0);
    const windowTail = rainWindow && rainWindow.label ? `, ${rainWindow.label}` : '';

    let risk = 'clear';
    let summary = `Clear forecast for ${onDay} — ${tempMin}°–${tempMax}°F, ${pop}% precipitation`;

    if (isThunder || isSnow || isHotExtreme || isColdExtreme) {
      risk = 'high';
      summary = isThunder
        ? `Thunderstorms forecast for ${onDay} (${pop}% chance${windowTail}) — have an indoor backup ready`
        : isSnow
        ? `Snow forecast for ${onDay} — confirm vendor arrival times and guest logistics`
        : isHotExtreme
        ? `Extreme heat on ${onDay} (${tempMax}°F) — ice, shade, and water are not optional`
        : `Extreme cold on ${onDay} (${tempMin}°F) — plan heat and guest comfort`;
    } else if (isHeavyRain) {
      risk = 'high';
      summary = `Heavy rain likely on ${onDay} (${pop}%${windowTail}) — rain plan required`;
    } else if (isHot) {
      risk = 'high';
      summary = `Hot on ${onDay} (${tempMax}°F) — plan ice, shade, and water`;
    } else if (isRain) {
      risk = 'medium';
      summary = `Rain possible on ${onDay} (${pop}%${windowTail}) — monitor and prepare a rain plan`;
    } else if (isWarm) {
      risk = 'medium';
      summary = `Warm on ${onDay} (${tempMax}°F) — plan extra ice and some shade`;
    } else if (pop >= 30) {
      risk = 'low';
      summary = `Light precipitation possible on ${onDay} (${pop}%) — worth monitoring`;
    }

    return {
      date: eventDateIso,
      daysOut,
      risk,
      kind: (isHot || isWarm || isHotExtreme) && !isHeavyRain && !isThunder ? 'heat' : (isHeavyRain || isRain || isThunder ? 'rain' : (isColdExtreme ? 'cold' : (isSnow ? 'snow' : 'mixed'))),
      summary,
      temp: { min: tempMin, max: tempMax, unit: '°F' },
      precipitation: pop,
      conditions: description || conditions,
      icon,
      // Sunset in the EVENT's local time (real, computed — never fabricated). Drives
      // golden-hour / "when it gets dark" / lighting planning for outdoor events.
      sunset: (() => {
        const u = eventDay.sunset, off = data.timezone_offset || 0;
        if (!u) return '';
        const d = new Date((u + off) * 1000);
        let h = d.getUTCHours(); const m = d.getUTCMinutes();
        const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
        return `${h}:${String(m).padStart(2, '0')} ${ap}`;
      })(),
      disclaimer: 'Weather forecast — accuracy decreases beyond 7 days.',
      // Rain WINDOW (real hours, never fabricated): derived from the hourly
      // forecast when the event day is inside the API's 48h hourly horizon.
      // Beyond that, hourly is absent for the date and this stays null — the
      // guest message then simply omits the timing line.
      rainWindow,
    };
  } catch {
    return null;
  }
}

/**
 * getEventWeatherSpan — the whole event, not just its first day (Destination +
 * Multi-Day program, P1 "weather range"). ONE fetch; every span day inside the
 * forecast window classified through assessForecastDay. Span truth comes from
 * spanEnd (./dates): endDate absent ⇒ one day ⇒ primary is byte-identical to
 * getEventWeatherRisk — single-day events cannot change behavior.
 *
 * Day gating is PER DAY: mid-event (day 2 of 3) the passed days drop out and
 * `primary` is today — the first day still ahead of or on the clock. Returns
 * { days: [row], primary: row } or null when no span day is forecastable.
 * Rows carry dayIndex/dayCount ("Day 2 of 3") for honest labeling.
 */
export async function getEventWeatherSpan(lat, lon, event) {
  const startIso = event && event.date ? String(event.date).slice(0, 10) : null;
  if ((!API_KEY && !PROXY) || !lat || !lon || !startIso) return null;
  const endIso = spanEnd(event) || startIso;

  // Enumerate the span's calendar dates via local noon (DST-safe stepping).
  const dates = [];
  const cursor = new Date(startIso + 'T12:00:00');
  const last = new Date(endIso + 'T12:00:00');
  const fmt = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  while (!isNaN(cursor) && !isNaN(last) && cursor <= last && dates.length < 14) {
    dates.push(fmt(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  if (!dates.length) return null;

  const inWindow = dates.filter(d => {
    const n = daysUntil(d);
    return n != null && n >= 0 && n <= 14;
  });
  if (!inWindow.length) return null;

  const data = await fetchForecast(lat, lon);
  if (!data) return null;
  const days = [];
  for (const d of inWindow) {
    const row = assessForecastDay(data, d);
    if (row) days.push({ ...row, dayIndex: dates.indexOf(d) + 1, dayCount: dates.length });
  }
  if (!days.length) return null;
  return { days, primary: days[0] };
}

/**
 * weatherLogistics — board #2: turn a forecast into CONCRETE day-of adjustments,
 * not just an alert banner. Heat bumps the ice math + promotes shade/water; rain
 * promotes the tent/canopy. Grounded in standard outdoor-event rules of thumb
 * (cookout ice ≈ 1.5 lb/guest baseline; ~2–2.5 lb/guest on a hot day for drink
 * coolers + cold-holding). Pure + synchronous so it's testable and the UI can
 * call it the moment a forecast lands. Returns [] when nothing is actionable.
 *
 * @param {object} wx     the getEventWeatherRisk result
 * @param {object} opts   { guests }
 * @returns {Array<{key,icon,text}>}
 */
export function weatherLogistics(wx, opts = {}) {
  if (!wx) return [];
  const guests = Math.max(0, Number(opts.guests) || 0);
  const tmax = wx.temp && Number.isFinite(wx.temp.max) ? wx.temp.max : null;
  const pop = Number(wx.precipitation) || 0;
  const round5 = (n) => Math.max(10, Math.round(n / 5) * 5);
  const out = [];

  // Heat → ice math + shade + water
  if (tmax != null && tmax >= 90) {
    const hot = tmax >= 95;
    const perGuest = hot ? 2.5 : 2;
    out.push({
      key: 'ice', icon: '🧊',
      text: guests > 0
        ? `Bump ice to ~${round5(guests * perGuest)} lbs (≈${perGuest} lb/guest) — ${tmax}° empties drink coolers fast and the food has to stay cold.`
        : `Plan extra ice (~${perGuest} lb/guest) — ${tmax}° empties drink coolers fast and the food has to stay cold.`,
    });
    out.push({ key: 'shade', icon: '⛱️', text: `Set up shade or a canopy — ${tmax}° with no cover is rough on guests and the food table.` });
    out.push({ key: 'water', icon: '💧', text: `Put out extra water — ${tmax}° pushes hydration, especially for elders and kids.` });
  }

  // Rain → cover/tent
  if (pop >= 70) {
    out.push({ key: 'tent', icon: '⛺', text: `Get the tent/canopy up — ${pop}% rain is a cover-the-food-and-guests call, not a maybe.` });
  } else if (pop >= 50) {
    out.push({ key: 'tent', icon: '⛺', text: `Have the canopy ready to raise — ${pop}% rain means you may need cover fast.` });
  }

  return out;
}

// ─── Rain plan readiness (POP-1 continuity slice) ───────────────────────────
// The planner readiness source for "do we have a rain plan?" is event.rainPlan
// ONLY — the free-text field on the Where & when / Event Details venue section.
// event.guestBrief.rainPlan is guest-facing brief copy (lib/doItForMe.js) and
// deliberately NEVER satisfies planner readiness; the two fields are separate
// by design and are not synced.
//
// RAIN_PLAN_TARGET uses the app's existing deep-link convention ({tab,
// focusField} route objects, normalized by App.js handleTabChange; the focus
// effect finds the element by id / data-focus-field). No new routing system.
export const RAIN_PLAN_TARGET = { tab: 'Event Details', focusField: 'rain-plan' };

// THE RAIN OPTIONS FIT THE PLACE (batch 11; audit 2 lane C P1-1). A carport
// or a garage is a home's cover; the 150-guest vineyard wedding was offered
// one. At a place that is not her home it is not offered.
const RAIN_OPTIONS = ['Tent on standby', 'Carport / garage', 'Move it indoors', 'Rain or shine'];
export function rainPlanOptions(event) {
  let vf = null;
  try { vf = venueFor(event || {}); } catch (_e) { vf = null; }
  const homeOrUnnamed = !vf || vf.isHome || !vf.isSet;
  return homeOrUnnamed ? RAIN_OPTIONS.slice() : RAIN_OPTIONS.filter((o) => o !== 'Carport / garage');
}

export function rainPlanStatus(event) {
  const hasPlan = !!String((event && event.rainPlan) || '').trim();
  return {
    hasPlan,
    plan: hasPlan ? String(event.rainPlan).trim() : null,
    target: RAIN_PLAN_TARGET,
    ctaLabel: hasPlan ? 'Review rain plan' : 'Add rain plan',
  };
}

// The "Rain plan missing for an outdoor event" readiness gap — same rule the
// Where & when tab's Missing-logistics card has always used (outdoors + no
// event.rainPlan), extracted here so the gap, its resolution, and its
// deep-link target are one testable source instead of inline-only JSX.
export function rainPlanGap(event, { outdoors } = {}) {
  if (!outdoors) return null;
  const status = rainPlanStatus(event);
  if (status.hasPlan) return null;
  return {
    message: 'Rain plan missing for an outdoor event',
    target: RAIN_PLAN_TARGET,
    ctaLabel: 'Add rain plan',
  };
}

// ── WEATHER-IMPACT-1 — event-PHASE impact intelligence ───────────────────────
// A host doesn't need "rain is likely on Wednesday"; they need "rain overlaps
// guest arrival — update guests and confirm the indoor plan." This classifies
// the real forecast against the phases the event data actually supports:
//   before the event · around arrival/start · during (or after) the event ·
//   event-day-only when hourly timing isn't available.
// HARD RULES: real hourly windows only (computeRainWindow); no invented
// setup/load-out/arrival times (no such fields exist — copy says "before the
// event" / "around your start", never "setup will be wet"); no end time
// exists in the model, so nothing ever claims a bounded event window — copy
// says "during or after". Daily fallback says timing is unknown. Every CTA
// follows the deep-link doctrine.
export function weatherImpactByEventPhase(event, wx) {
  const ev = event || {};
  if (!wx || wx.risk === 'clear') return { hasImpact: false, confidence: wx ? (wx.rainWindow ? 'hourly' : 'daily') : 'unknown', primaryPhase: 'none', affectedPhases: [], headline: null, rainish: false, shouldPromptRainPlan: false, shouldPromptGuestUpdate: false, hourlyWindowUsed: false };
  const dayName = (() => { try { return new Date(String(wx.date || ev.date) + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long' }); } catch { return ''; } })();
  const onDay = dayName ? `${dayName} (your event day)` : 'your event day';
  const win = wx.rainWindow && Number.isFinite(wx.rainWindow.startHour) ? wx.rainWindow : null;
  const isRainish = /rain|thunder|storm|drizzle|snow/i.test(String(wx.conditions || '')) || (wx.pop || 0) >= 30;
  const hasPlan = !!String(ev.rainPlan || '').trim();
  const rainCta = hasPlan
    ? { actionLabel: 'Review rain plan', route: RAIN_PLAN_TARGET }
    : { actionLabel: 'Add rain backup', route: RAIN_PLAN_TARGET };
  const guestCta = { actionLabel: 'Draft guest update', route: { tab: 'Guests', focusField: `guests-invites-${ev.id}` } };
  const parkingCta = { actionLabel: 'Confirm parking/arrival note', route: { tab: 'Event Details', focusField: 'parking-notes' } };

  // Start hour — ONLY from an explicit startTime; never inferred from buckets.
  const startHour = (() => {
    const min = parseClock(ev.startTime);   // "4:00 PM" as well as "16:00"
    return min == null ? null : min / 60;
  })();

  // No usable hourly window (or non-rain risk like heat) → event-day copy.
  if (!win || !isRainish) {
    const base = {
      hasImpact: true, confidence: win ? 'hourly' : 'daily', primaryPhase: 'event_day', hourlyWindowUsed: false, rainish: isRainish,
      shouldPromptRainPlan: isRainish && !hasPlan, shouldPromptGuestUpdate: false,
      affectedPhases: [{ phase: 'event_day', label: 'Event day', windowLabel: null, severity: wx.risk, summary: wx.summary, ...(isRainish ? rainCta : {}) }],
    };
    base.headline = isRainish
      ? `Rain risk ${dayName || 'on your event day'}. Pick your rain plan.`
      : wx.summary;
    return base;
  }

  // Hourly window vs. what we truly know of the day's shape.
  const phases = [];
  let primaryPhase = 'event_day';
  if (startHour == null) {
    primaryPhase = 'event_day';
    phases.push({ phase: 'event_day', label: 'Event day', windowLabel: win.label, severity: wx.risk,
      summary: `Rain is forecast ${win.label} on ${onDay}. Your start time isn’t set, so it can’t be matched to arrival or the event window yet.`,
      ...rainCta });
  } else if (win.endHour + 1 < startHour - 1) {
    primaryPhase = 'prep';
    phases.push({ phase: 'prep', label: 'Before the event', windowLabel: win.label, severity: 'medium',
      summary: `Rain is forecast ${win.label} on ${onDay} — before your ${fmtHour(startHour)} start. Check anything happening outside beforehand and keep the rain plan ready.`,
      ...rainCta });
  } else if (win.startHour <= startHour + 1) {
    // Window touches [start−1, start+1] → arrival/start.
    primaryPhase = 'arrival';
    phases.push({ phase: 'arrival', label: 'Around arrival/start', windowLabel: win.label, severity: wx.risk,
      summary: `Rain may affect guest arrival on ${onDay} — forecast ${win.label}, around your ${fmtHour(startHour)} start. Confirm parking/arrival instructions and the rain plan.`,
      ...rainCta });
    phases.push({ phase: 'arrival', label: 'Parking & arrival', windowLabel: win.label, severity: 'medium',
      summary: 'Wet arrivals go smoother with a clear parking and entrance note.', ...parkingCta });
  } else {
    // Window starts after start+1. No end time exists in the model — say
    // "during or after", never a bounded event window.
    primaryPhase = 'event';
    phases.push({ phase: 'event', label: 'During or after the event', windowLabel: win.label, severity: wx.risk,
      summary: `Rain is forecast ${win.label} on ${onDay} — after your ${fmtHour(startHour)} start, so during or after the event (no end time is set). Confirm the rain plan and consider a guest update.`,
      ...rainCta });
  }
  const shouldPromptGuestUpdate = primaryPhase === 'arrival' || primaryPhase === 'event';
  if (shouldPromptGuestUpdate) {
    phases.push({ phase: primaryPhase, label: 'Tell your guests', windowLabel: win.label, severity: 'medium',
      summary: 'A short weather note saves the day-of texts.', ...guestCta });
  }
  return {
    hasImpact: true, confidence: 'hourly', primaryPhase, affectedPhases: phases,
    headline: phases[0].summary, hourlyWindowUsed: true, rainish: true,
    shouldPromptRainPlan: !hasPlan, shouldPromptGuestUpdate,
  };
}

const fmtHour = (h) => {
  const whole = Math.floor(h); const ampm = whole >= 12 ? 'PM' : 'AM';
  const twelve = whole % 12 === 0 ? 12 : whole % 12;
  return `${twelve} ${ampm}`;
};

// Weather summary copy, made aware of a saved rain plan. The forecast (risk
// level, precipitation) is untouched — only the "rain plan required / prepare
// a rain plan" imperative stops nagging once event.rainPlan has real text.
export function rainAwareSummary(summary, hasPlan) {
  if (!hasPlan || !summary) return summary;
  return String(summary)
    .replace(/— rain plan required/i, '— your rain plan is on file')
    .replace(/— monitor and prepare a rain plan/i, '— monitor; your rain plan is on file')
    .replace(/Pick your rain plan\./, 'Your rain plan is set.');
}

// ─── THE WEATHER ALERT'S WORDS (owner 12/28/2026, "go": one slim row, the fact first) ──────────────────────────
// One function for the alert row, outdoor and indoor: the fact in bold, then the one thing to know. `needs` (the amber
// light and ring) is only an outdoor event with rain-like weather and no rain plan. A saved plan is said in its own words
// (`plan`, from rainPlanStatus), never only that there is one. A forecast that does not bear on
// rain (heat, cold) keeps its own words, split at the dash. Returns null when there is nothing to say.
const SKY_WORD = { snow: 'Snow', sleet: 'Sleet or freezing rain', storm: 'Thunderstorms' };
const HAZARD_SKY = { snow: 'snow', ice: 'sleet', storm: 'storm' };
export function weatherAlertWords({ impact, wx, hazard, plan } = {}) {
  const chance = (what, pop) => (Number.isFinite(pop) && pop > 0 ? `${what} on the day · ${Math.round(pop)}% chance` : `${what} on the day`);
  if (impact && impact.hasImpact) {
    const sample = wx && wx._sample ? 'Sample forecast · ' : '';
    if (!impact.rainish) {
      const [head, ...rest] = String(impact.headline || '').split(' — ');
      const tail = rest.join(' — ');
      return { title: sample + head, sub: tail.charAt(0).toUpperCase() + tail.slice(1), action: null, needs: false };
    }
    const what = SKY_WORD[skyKind(wx)] || 'Rain';
    const win = wx && wx.rainWindow && wx.rainWindow.label;
    const pop = Number(wx && (wx.precipitation != null ? wx.precipitation : wx.pop));
    return {
      title: sample + (win ? `${what} on the day, ${win}` : chance(what, pop)),
      sub: plan ? `Rain plan: ${plan}` : 'No rain plan yet',
      action: plan ? null : 'Make the plan', needs: !plan,
    };
  }
  if (hazard) {
    return { title: chance(SKY_WORD[HAZARD_SKY[hazard.kind]] || 'Rain', Number(hazard.pop)), sub: 'Guests may need extra time to get there', action: null, needs: false };
  }
  return null;
}

// ─── RAIN-2: "Suggest a rain plan" — deterministic starter templates ──────────
// The app detects a missing rain plan and routes the host to the field; this
// closes the last step by DRAFTING one. No AI, no forecast claims — a plain
// starter the host edits. Callers must never overwrite an existing plan
// silently (the UI hides the action once event.rainPlan has text).
export function suggestRainPlan(event) {
  const ev = event || {};
  // venueFor constitution (ratchet shrink 2026-07-27): name + the at-home
  // carve-out come from the one accessor, never raw fields — a host_event
  // with no named venue and no kind said drafts the neutral plan below (12/20/2026: never assumed home).
  const v = venueFor(ev);
  const venue = v.name;
  const atHome = v.isHome;
  if (atHome) {
    return 'If weather turns, move food, seating, and the key moments to your covered or indoor backup spot. Keep power, sound, and setup protected, and send guests an updated entrance and parking note before they arrive.';
  }
  if (venue && !v.isPublic) {
    return `If weather turns, move guests and the key activities indoors at ${venue}. Confirm the venue's indoor backup space and vendor load-in path, and send guests the final arrival instructions before the event.`;
  }
  return 'If weather turns, move guests and the key activities under cover. Confirm your indoor or covered backup, keep vendor setup protected, and send guests the final arrival instructions before the event.';
}

// A PLACE IS NAMED ONLY FOR A BACKUP SHE PICKED OR SAID OUTRIGHT: an option she tapped, or a whole plan that is nothing
// but the move. The app's suggestion, a plan offering two places and any other sentence name none.
const PICKED_BACKUP = { 'move it indoors': 'inside', 'tent on standby': 'cover', 'carport / garage': 'cover' };
function rainBackupNamed(plan) {
  const said = String(plan || '').trim().toLowerCase().replace(/\.$/, '');
  if (PICKED_BACKUP[said]) return PICKED_BACKUP[said];
  if (/^move (it )?(indoors|inside)$/.test(said)) return 'inside';
  return /^move (to|under) (the )?(covered )?(pavilion|tent|canopy|shelter|porch)$/.test(said) ? 'cover' : null;
}

// ─── GUEST-RAIN-2: guest-facing rain message (plain text, SMS-safe) ───────────
// The guest message is NOT the host's rain plan. The host plan carries internal
// logistics (vendors, load-in, power); guests get a calm, structured plain-text
// note with line breaks and light icons — no markdown, no weather certainty,
// no invented details. Parking uses the host-authored guest parking note when
// present (the same field the public invite shows), else a safe fallback.
export function guestRainMessage(event, wx) {
  const ev = event || {};
  const name = String(ev.name || '').trim();
  const v = venueFor(ev);
  const venue = v.name;
  const atHome = v.isHome;
  // Same gate as draftGuestUpdate: this string goes to guests, and the field can
  // hold the app's own bracketed template.
  const parkingNote = guestSafeText(ev.parkingNotes || ev.parking);

  // GUESTS HEAR OF A ROOM OR A COVER ONLY WHEN HER PLAN SAYS ONE (3.9): until then, that a plan is coming.
  const plan = String(ev.rainPlan || '').trim();
  const backup = rainBackupNamed(plan);
  const where = backup === 'inside'
    ? (venue && !atHome && !v.isPublic ? `Head indoors at ${venue}` : 'Head inside when you arrive')
    : backup === 'cover' ? 'Head to the covered area when you arrive' : null;
  const parking = parkingNote
    ? `Parking: ${parkingNote}`
    : 'Parking stays the same unless we send a change';

  // Timing line: ONLY when the forecast genuinely carries hourly data for the
  // event date (computeRainWindow) — times are never invented, and the voice
  // stays hedged ("looks most likely").
  const windowLabel = wx && wx.rainWindow && wx.rainWindow.label ? wx.rainWindow.label : null;

  // GUEST-RAIN-3 formatting: one restrained glyph (☂) carries the subject;
  // arrows carry structure. Reads clean in SMS, WhatsApp, and email alike.
  return [
    `☂ Weather note — ${name || 'our event'}`,
    '',
    "We're still on.",
    '',
    ...(where ? [
      windowLabel
        ? `If rain comes through (looks most likely ${windowLabel}):`
        : 'If rain comes through:',
      `→ ${where}`,
      `→ ${parking}`,
      '→ Follow signs or staff direction',
    ] : ['If rain comes through, I\u2019ll send the plan before you leave.', `→ ${parking}`]),
    '',
    'Another update will follow if anything changes.',
  ].join('\n');
}

// ─── computeRainWindow — real rain hours from the hourly forecast ─────────────
// Pure + exported for tests. Scans the hourly array (OpenWeather One Call) for
// hours ON the event's local date with precipitation probability >= 40%, and
// returns the span as a host-readable label ("2 PM–6 PM", or "around 3 PM" for
// a single hour). Returns null when hourly data doesn't cover the date — the
// caller must NOT invent times.
export function computeRainWindow(hourly, eventDateIso, tzOffsetSec) {
  if (!Array.isArray(hourly) || !hourly.length || !eventDateIso) return null;
  const off = Number(tzOffsetSec) || 0;
  const hrs = [];
  for (const h of hourly) {
    if (!h || !h.dt) continue;
    const local = new Date((h.dt + off) * 1000);
    if (local.toISOString().slice(0, 10) !== eventDateIso) continue;
    if ((Number(h.pop) || 0) >= 0.4) hrs.push(local.getUTCHours());
  }
  if (!hrs.length) return null;
  const fmtH = (h) => `${h % 12 || 12} ${h >= 12 ? 'PM' : 'AM'}`;
  const start = Math.min(...hrs), end = Math.max(...hrs);
  return {
    startHour: start, endHour: end,
    label: start === end ? `around ${fmtH(start)}` : `${fmtH(start)}\u2013${fmtH(end + 1)}`,
  };
}

/**
 * forecastLine — the day's forecast as plain facts, for ANY event (owner,
 * 11/18/2026: "weather should be wherever else in the app it's preferred
 * and/or needed"). assessForecastDay's `summary` is written for an outdoor
 * event ("rain plan required", "ice, shade, and water"); this line says only
 * what the sky is doing, so it fits an indoor dinner as well as a picnic.
 * A sample row gives no line: a forecast shown as the real sky must be real.
 * Returns '' when there is nothing real to say.
 */
export function forecastLine(row) {
  if (!row || row._sample || !row.temp) return '';
  const cond = String(row.conditions || '').trim();
  const parts = [];
  if (cond) parts.push(cond.charAt(0).toUpperCase() + cond.slice(1));
  const lo = Number(row.temp.min); const hi = Number(row.temp.max);
  if (Number.isFinite(lo) && Number.isFinite(hi)) parts.push(lo === hi ? `${hi}°F` : `${lo}°–${hi}°F`);
  const pop = Number(row.precipitation);
  if (Number.isFinite(pop)) parts.push(`${pop}% chance of rain or snow`);
  return parts.join(' · ');
}

/**
 * skyKind — which weather glyph (hostv2/src/weatherGlyphs.jsx) draws this
 * forecast day. OpenWeather's icon code is the sky the provider itself drew
 * (01 clear, 02 a few clouds, 03/04 clouds, 09 showers, 10 rain, 11
 * thunderstorm, 13 snow, 50 mist/fog); the words refine it where the code
 * lumps two skies together (sleet and freezing rain file under 13). With no
 * code (the sample, older rows) the words alone decide. Never null: an
 * unreadable sky draws the plain cloud, which claims nothing.
 */
export function skyKind(row) {
  const words = `${(row && row.conditions) || ''}`.toLowerCase();
  const code = String((row && row.icon) || '').slice(0, 2);
  if (/sleet|freezing|ice pellet/.test(words)) return 'sleet';
  if (/squall|tornado|gale|windy/.test(words)) return 'wind';
  const byCode = { '01': 'clear', '02': 'partly', '03': 'cloudy', '04': 'cloudy', '09': 'drizzle', '10': 'rain', '11': 'storm', '13': 'snow', '50': 'fog' }[code];
  if (byCode === 'drizzle' && !/drizzle|light/.test(words) && /rain|shower/.test(words)) return 'rain';
  if (byCode) return byCode;
  if (/thunder/.test(words)) return 'storm';
  if (/snow/.test(words)) return 'snow';
  if (/drizzle/.test(words)) return 'drizzle';
  if (/rain|shower/.test(words)) return 'rain';
  if (/mist|fog|haze|smoke/.test(words)) return 'fog';
  if (/few clouds|scattered|partly/.test(words)) return 'partly';
  if (/cloud|overcast/.test(words)) return 'cloudy';
  if (/clear|sun/.test(words)) return 'clear';
  return 'cloudy';
}

/**
 * travelHazard — the guest-travel heads-up for an INDOOR event (owner,
 * 11/18/2026: "Yes add the snow and ice heads-up"). Indoors, rain needs no
 * backup plan, but snow, ice and thunderstorms still decide whether guests get
 * there on time and safely. Returns null unless the LIVE forecast for the day
 * shows one of those three at 30% or more — below that the plain forecast line
 * says enough, and an alert on every flurry would teach the host to ignore it.
 * Never from the sample: a heads-up about invented snow would be a lie.
 *
 * @returns {{kind:'snow'|'ice'|'storm', glyph:string, pop:number, headline:string, advice:string}|null}
 */
export function travelHazard(row) {
  if (!row || row._sample) return null;
  const pop = Number(row.precipitation);
  if (!Number.isFinite(pop) || pop < 30) return null;
  const sky = skyKind(row);
  const kind = sky === 'snow' ? 'snow' : sky === 'sleet' ? 'ice' : sky === 'storm' ? 'storm' : null;
  if (!kind) return null;
  const day = (() => { try { return new Date(String(row.date) + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' }); } catch { return ''; } })();
  const onDay = day ? `${day} (your event day)` : 'your event day';
  const what = { snow: 'Snow', ice: 'Sleet or freezing rain', storm: 'Thunderstorms' }[kind];
  return {
    kind, glyph: sky, pop,
    headline: `${what} forecast for ${onDay}, ${pop}% chance — guests may need extra time to get there`,
    advice: {
      snow: 'Roads and walks can be slow. A note to guests now lets them plan the drive, and a cleared, salted path to the door helps at the end of it.',
      ice: 'Roads, steps and the walk to the door can be slick. A note to guests now lets them plan the drive; salt the steps before anyone arrives.',
      storm: 'Storms can slow the drive and soak the walk in. A note to guests now lets them leave a little early; keep a spot by the door for wet coats and umbrellas.',
    }[kind],
  };
}

/** The guest note the heads-up drafts. Names the day and the weather, never an hour (the host may not have set one). */
export function guestTravelMessage(event, hazard) {
  if (!hazard) return '';
  const name = String((event && event.name) || (isSolemnEvent(event) ? 'our gathering' : 'the party')).trim();
  const day = (() => { try { return new Date(String((event && event.date) || '') + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' }); } catch { return ''; } })() || 'the day';
  const sky = { snow: 'snow', ice: 'sleet or freezing rain', storm: 'thunderstorms', rain: 'rain' }[hazard.kind];
  const tip = {
    snow: 'Leave a little extra time to get here and take it slow on the roads.',
    ice: 'Leave a little extra time, and watch your step on the roads and walks.',
    storm: 'Leave a little extra time to get here, and bring an umbrella.',
    rain: 'Leave a little extra time to get here, and bring an umbrella.',
  }[hazard.kind];
  return `Heads-up for ${name} on ${day}: the forecast shows ${sky}. ${tip} If the weather changes our plans, I'll let you know.${isSolemnEvent(event) ? '' : ' See you there!'}`;
}

// ─── THE DAY'S WEATHER, FOR ANY EVENT (owner, 11/26/2026: "Yes build the
// weather line and rain actions"). Thanksgiving morning on live: moderate rain
// at 100% in DC and an indoor plan said nothing anywhere. Rain needs no backup
// plan indoors, but it still changes arrivals: wet coats at the door and a
// slower drive. Live forecast only, like travelHazard.

/** Rain at 30% or more, read the way travelHazard reads snow: the arrival kind. */
function rainArrival(row) {
  if (!row || row._sample) return null;
  const pop = Number(row.precipitation);
  if (!Number.isFinite(pop) || pop < 30) return null;
  const sky = skyKind(row);
  if (sky !== 'rain' && sky !== 'drizzle') return null;
  const day = (() => { try { return new Date(String(row.date) + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' }); } catch { return ''; } })();
  const onDay = day ? `${day} (your event day)` : 'your event day';
  return {
    kind: 'rain', glyph: sky, pop,
    headline: `Rain forecast for ${onDay}, ${pop}% chance — guests may need extra time to get there`,
    advice: 'Rain slows the drive and soaks the walk in. A note to guests now lets them leave a little early; keep a spot by the door for wet coats and umbrellas.',
  };
}

const ARRIVAL_CHECKS = {
  rain: [{ key: 'wx-coats', label: 'A spot by the door for wet coats and umbrellas' }],
  storm: [{ key: 'wx-coats', label: 'A spot by the door for wet coats and umbrellas' }],
  snow: [{ key: 'wx-path', label: 'The path to the door is cleared and salted' }],
  ice: [{ key: 'wx-path', label: 'The path to the door is cleared and salted' }],
};

/** What the weather asks of arrivals: snow, ice and storms (travelHazard), or
 *  rain at 30%+, each with its checks (ticked on event.safetyChecked). null on
 *  a day that asks nothing, and always on the sample. */
export function arrivalWeather(row) {
  const h = travelHazard(row) || rainArrival(row);
  return h ? { ...h, checks: ARRIVAL_CHECKS[h.kind] || [] } : null;
}

/** The day's weather for The Day: the plain line, its glyph, and what it asks
 *  of arrivals. null without a real forecast. */
export function dayWeather(row) {
  const line = forecastLine(row);
  if (!line) return null;
  return { line, glyph: skyKind(row), arrival: arrivalWeather(row) };
}
