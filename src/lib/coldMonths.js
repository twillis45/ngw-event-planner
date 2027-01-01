// COLD BY PLACE AND MONTH (wave 3 batch 6, 4.13). The months whose statewide average temperature is under 40°F, from NOAA NCEI
// Climate at a Glance (source 'noaa-ncei-statewide'): the 1901-2000 monthly mean for the 48 states, the 1991-2020 average for
// Alaska, read 1/1/2027. DC reads Maryland. A state not listed (Florida, Texas, Hawaii, ...) has no such month. The 40°F line is ours.
export const COLD_MONTHS = Object.freeze({
  AK: [1, 2, 3, 4, 10, 11, 12],
  AR: [1],
  CO: [1, 2, 3, 11, 12],
  CT: [1, 2, 3, 12],
  DC: [1, 2, 12],
  DE: [1, 2, 12],
  IA: [1, 2, 3, 11, 12],
  ID: [1, 2, 3, 11, 12],
  IL: [1, 2, 3, 12],
  IN: [1, 2, 3, 12],
  KS: [1, 2, 12],
  KY: [1, 2, 12],
  MA: [1, 2, 3, 11, 12],
  MD: [1, 2, 12],
  ME: [1, 2, 3, 4, 11, 12],
  MI: [1, 2, 3, 11, 12],
  MN: [1, 2, 3, 11, 12],
  MO: [1, 2, 12],
  MT: [1, 2, 3, 11, 12],
  ND: [1, 2, 3, 11, 12],
  NE: [1, 2, 3, 11, 12],
  NH: [1, 2, 3, 11, 12],
  NJ: [1, 2, 3, 12],
  NM: [1, 2, 12],
  NV: [1, 2, 3, 11, 12],
  NY: [1, 2, 3, 11, 12],
  OH: [1, 2, 3, 12],
  OK: [1, 12],
  OR: [1, 2, 3, 11, 12],
  PA: [1, 2, 3, 11, 12],
  RI: [1, 2, 3, 12],
  SD: [1, 2, 3, 11, 12],
  TN: [1, 12],
  UT: [1, 2, 3, 11, 12],
  VA: [1, 2, 12],
  VT: [1, 2, 3, 4, 11, 12],
  WA: [1, 2, 3, 11, 12],
  WI: [1, 2, 3, 11, 12],
  WV: [1, 2, 12],
  WY: [1, 2, 3, 4, 11, 12],
});

/** Is this date, in this state, in a cold month? No state or no date: false (we do not guess). */
export function coldInState(state, dateIso) {
  const m = /^\d{4}-(\d{2})-\d{2}/.exec(String(dateIso || ''));
  const months = COLD_MONTHS[String(state || '').toUpperCase()];
  return !!(m && months && months.includes(Number(m[1])));
}
