// demo/src/lib/knowledge/weatherContext.js
//
// Wave-2n COVERAGE — a structured weather-contingency axis (per decision).
//
// The Coverage re-score (soft-6) named weather-per-decision-as-a-field as a remaining
// hard-zero: weather was covered only by a global runtime engine (playbookContingencyForWeather),
// invisible to the per-decision layer, even though several outdoor decisions literally say
// "and the weather call." This grounds a per-decision weather axis on the outdoor / rain-plan /
// shade / tent decisions, cited to NOAA / National Weather Service outdoor-event guidance.
//
// Same discipline: a RESOLVER by category, real dated source, rigorous predicate, no invention.

export const WEATHER_SOURCES = {
  'noaa-outdoor-events': {
    org: 'NOAA / National Weather Service Denver/Boulder — Event Ready for Special Events',
    url: 'https://www.weather.gov/bou/eventready',
    fetched: '2026-12-30',
    claim: 'For an outdoor event, have a plan before the day: decide what weather will stop or move the event, pick shelter areas, know the wind limit of your canopies and tents, name one person as weather watcher, and decide how you will alert people and how long moving them takes. Ways to get warnings include NOAA Weather Radio, forecast and radar pages, and the FEMA app. Strong wind can blow tents around.',
  },
  'nws-outdoor-event-checklist': {
    org: 'NOAA / National Weather Service Indianapolis — Weather Considerations for Outdoor Events (checklist; undated)',
    url: 'https://www.weather.gov/media/ind/wxwatcher/Weather%20Considerations%20for%20Outdoor%20Events.pdf',
    fetched: '2026-12-30',
    sourceClass: 'independent',
    claim: '"No one is safe outside of a solid enclosed structure during any thunderstorm; tents are not suitable shelters." Set the weather thresholds that trigger sheltering, name a weather watcher, and start watching the forecast at least three days before the event.',
  },
};

const WEATHER_CATEGORIES = [
  {
    category: 'weather',
    // Outdoor exposure / rain-plan / shade / tent decisions — the ones a planner attaches a
    // weather backup to. Excludes cooking-placement ("roast indoors or outdoors") via antiPattern.
    pattern: /\bweather\b|rain ?(plan|backup|date)|\bshade\b|\btent\b|canopy|inclement|heat plan|weather backup|if it rains|indoor or outdoor|outdoor|backyard|\bpatio\b|\bpavilion\b|open.?air|al fresco|beach|park (shelter|pavilion|space)|heat .*plan|sun\b/i,
    antiPattern: /buy|steam|roast|\bcook\b|cooklocation|fryer|\bgrill\b|smoke|\bbean\b|where to buy|host home\b(?!.*outdoor)/i,
    factor: 'Weather contingency (outdoor exposure)',
    guideline: 'For anything outdoors, watch the forecast from at least three days ahead and have a backup. A tent helps with rain and shade, within its wind limit, but it is not a safe shelter in a thunderstorm: that takes a solid, enclosed building. Decide ahead what weather moves everyone inside, name one person to watch the sky, plan for heat or cold, and have more than one way to get National Weather Service warnings.',
    tier: 'noaa-standard',
    sources: ['noaa-outdoor-events', 'nws-outdoor-event-checklist'],
  },
];

export function detectWeatherCategory(decision) {
  if (!decision) return null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of WEATHER_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) return cat;
  }
  return null;
}

export function resolveWeather(decision) {
  const cat = detectWeatherCategory(decision);
  if (!cat) return null;
  return {
    factor: cat.factor,
    guideline: cat.guideline,
    category: cat.category,
    tier: cat.tier,
    sources: cat.sources.slice(),
    verificationStatus: 'researched',
    resolvedBy: 'weather-contingency-resolver',
  };
}

export function isGroundedWeather(ctx) {
  return !!(ctx && typeof ctx === 'object'
    && typeof ctx.factor === 'string' && ctx.factor.trim().length > 0
    && typeof ctx.guideline === 'string' && ctx.guideline.trim().length > 0
    && ctx.tier === 'noaa-standard'
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!WEATHER_SOURCES[s]));
}

export function weatherSourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => WEATHER_SOURCES[s]).filter(Boolean);
}

export function effectiveWeather(decision) {
  if (decision && isGroundedWeather(decision.weatherContext)) return decision.weatherContext;
  return resolveWeather(decision);
}
