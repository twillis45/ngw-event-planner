// ─── OUR WORDS MATCH THE PAGE WE CITE (re-read of December 30, 2026) ─────────
//
// Fifteen sources were found to say something other than what we quoted them for.
// Each test here pins the page's own figure or term, so the old one cannot return.
import { CHILDCARE_SOURCES, resolveChildcare } from './childcareContext';
import { INCIDENT_SOURCES, incidentPlanFor, resolveIncidentSource } from './incidentContext';
import { FIRE_SAFETY_SOURCES } from './fireSafetyContext';
import { VENUE_SOURCES, resolveVenue } from './venueContext';
import { WEATHER_SOURCES, resolveWeather } from './weatherContext';
import { LEGAL_SOURCES, resolveLegal } from './legalContext';
import { ACCESSIBILITY_SOURCES, resolveAccessibility } from './accessibilityContext';
import { DIETARY_SOURCES, resolveDietary } from './dietaryContext';

test('kids: the supervision numbers are the Childcare.gov table, never the looser old ones', () => {
  const g = resolveChildcare({ id: 'kids', label: 'Kids activity / zone' }).guideline;
  for (const t of [g, CHILDCARE_SOURCES['childcaregov-ratios'].claim]) {
    for (const row of ['3 infants under 12 months', '4 at 13 to 35 months', '7 at age 3', '8 at ages 4 and 5', '10 at ages 6 to 8', '12 at ages 9 to 12']) expect(t).toContain(row);
    expect(t).not.toMatch(/1:10|1:20|two adults/i);
  }
});

test('stroke: B.E. F.A.S.T., with balance and eyes', () => {
  expect(INCIDENT_SOURCES['stroke-fast'].claim).toMatch(/B\.E\. F\.A\.S\.T\..*balance.*eye/i);
});

test('grease fire: the words credited to NFPA are on the NFPA page the card cites', () => {
  const line = incidentPlanFor({ type: 'Backyard BBQ' }).lines.find((l) => l.key === 'fire');
  expect(line.text).toMatch(/never throw water on the fire \(NFPA’s own words\)/);
  const src = resolveIncidentSource(line.sources[0]);
  expect(src.url).toBe('https://www.nfpa.org/education-and-research/home-fire-safety/cooking');
  expect(src.claim).toContain('"Never throw water on the fire."');
});

test('grill fires: the uncleaned-grill figure sits with the release that states it', () => {
  expect(FIRE_SAFETY_SOURCES['nfpa-grilling-tips'].claim).not.toMatch(/leading/);
  expect(FIRE_SAFETY_SOURCES['nfpa-grilling-fires-2026'].claim).toMatch(/20 percent/);
});

test('missing child: "no waiting period" is credited to the law, not to NCMEC', () => {
  expect(INCIDENT_SOURCES['ncmec-missing-child'].claim).not.toMatch(/waiting period/);
  expect(INCIDENT_SOURCES['usc-missing-child-reports'].claim).toMatch(/waiting period/);
});

test('generator: 20 feet from the house (CPSC), never the old 5', () => {
  const v = resolveVenue({ id: 'tent', label: 'Tent and generator' });
  expect(v.sources).toContain('cpsc-generator-co');
  expect(v.guideline).toMatch(/at least 20 feet from the house/);
  for (const t of [v.guideline, VENUE_SOURCES['unitedrentals-power'].claim]) expect(t).not.toMatch(/5\+ ft|7,500|3,000W/);
});

test('weather: a tent is never offered as shelter from a thunderstorm', () => {
  const w = resolveWeather({ id: 'shade', label: 'Shade + rain plan' });
  expect(w.guideline).toMatch(/tent.*not.*shelter in a thunderstorm/);
  for (const t of [w.guideline, WEATHER_SOURCES['noaa-outdoor-events'].claim]) expect(t).not.toMatch(/50°F/);
});

test('permits, insurance, access, seating, capacity, noise and allergies: the retired figures stay out', () => {
  const vendor = resolveLegal({ id: 'v', label: 'Book the caterer' });
  const permit = resolveLegal({ id: 'p', label: 'Public park permit' });
  expect(vendor.guideline).toMatch(/Tampa.*New York City/);
  expect(permit.guideline).toMatch(/New York City Parks/);
  for (const t of [vendor.guideline, permit.guideline, LEGAL_SOURCES['nyc-special-events-coi'].claim]) expect(t).not.toMatch(/60|\$1–2M/);
  expect(LEGAL_SOURCES['cornell-dramshop'].claim).toMatch(/businesses.*some states/i);
  expect(resolveAccessibility({ id: 'venue', label: 'Venue' }).guideline).not.toMatch(/per 25/);
  expect(ACCESSIBILITY_SOURCES['ada-events'].claim).toMatch(/30 by 48 inches/);
  expect(ACCESSIBILITY_SOURCES['mpi-ada-mobility'].claim).not.toMatch(/48/);
  expect(resolveAccessibility({ id: 'seating', label: 'Seating' }).guideline).not.toMatch(/armrest|weight capacity/);
  expect(resolveVenue({ id: 'venue', label: 'Venue' }).guideline).not.toMatch(/60–75%/);
  expect(INCIDENT_SOURCES['nyc311-noise'].claim).not.toMatch(/10 PM|Everett|must witness/);
  expect(resolveDietary({ id: 'd', label: 'Allergies' }).sources).toEqual(['fda-allergens', 'fare-teal-thanksgiving', 'eatright-allergy-party-2024']);
  expect(DIETARY_SOURCES['fda-allergens'].claim).not.toMatch(/kosher|menu/i);
});

// Second read, December 30, 2026: a rule is shown with who it applies to.
test('kids: the host line says center rules, home rules, and not party rules', () => {
  const g = resolveChildcare({ id: 'kids', label: 'Kids activity / zone' }).guideline;
  expect(g).toContain('For child care centers, experts recommend');
  expect(g).toContain('2 under age 2, and 3 at age 2');
  expect(g).toContain('not party rules');
});

test('vendor insurance: Tampa is its parks department, at the events it permits', () => {
  for (const t of [resolveLegal({ id: 'v', label: 'Book the caterer' }).guideline, LEGAL_SOURCES['tampa-special-events-coi-2026'].claim]) {
    expect(t).toMatch(/Tampa.s parks department/);
    expect(t).toMatch(/events it permits/);
  }
});

test('generator: the tent distance is ours, the house distance is the federal agency\u2019s', () => {
  const g = resolveVenue({ id: 'tent', label: 'Tent and generator' }).guideline;
  expect(g).toMatch(/Consumer Product Safety Commission says.*20 feet from the house/);
  expect(g).toMatch(/Our own advice: keep it that far from a tent with guests, too\./);
});
