// THE RAIN ALERT'S WORDS, FROM ONE FUNCTION (owner 12/28/2026, "go": handoff GALAXY-ALERT, ALERT-fable). Fact first, then
// the one thing to know. Amber ("needs") only for an outdoor event with no rain plan.
import { weatherAlertWords, weatherImpactByEventPhase, arrivalWeather, rainPlanStatus } from '../weather';

const OUT = { date: '2026-12-30', startTime: '11:00' };
const wx = { kind: 'rain', risk: 'high', conditions: 'Rain', pop: 80, precipitation: 80, date: '2026-12-30', summary: 'Heavy rain likely', rainWindow: { startHour: 14, endHour: 18, label: '2 PM–6 PM' } };
const words = (ev, w) => weatherAlertWords({ impact: weatherImpactByEventPhase(ev, w), wx: w, plan: rainPlanStatus(ev).plan });

describe('weatherAlertWords', () => {
  test('outdoor, no rain plan: the window, and the one action', () => {
    expect(words(OUT, wx)).toEqual({ title: 'Rain on the day, 2 PM–6 PM', sub: 'No rain plan yet', action: 'Make the plan', needs: true });
  });
  test('outdoor, no hourly window: the chance', () => {
    expect(words(OUT, { ...wx, rainWindow: null })).toEqual({ title: 'Rain on the day · 80% chance', sub: 'No rain plan yet', action: 'Make the plan', needs: true });
  });
  // The plan itself, never "Your rain plan is set" with the words two taps down (batch 2, 12/29/2026).
  test('outdoor with a plan: the plan’s own words, no amber', () => {
    expect(words({ ...OUT, rainPlan: '  Move inside  ' }, wx)).toEqual({ title: 'Rain on the day, 2 PM–6 PM', sub: 'Rain plan: Move inside', action: null, needs: false });
  });
  test('a plan of only spaces is no plan', () => {
    expect(words({ ...OUT, rainPlan: '   ' }, wx)).toMatchObject({ sub: 'No rain plan yet', needs: true });
  });
  test('indoor rain: the chance, and the arrivals line', () => {
    const hazard = arrivalWeather({ ...wx, icon: '10d', temp: { min: 40, max: 50 } });
    expect(weatherAlertWords({ hazard })).toEqual({ title: 'Rain on the day · 80% chance', sub: 'Guests may need extra time to get there', action: null, needs: false });
  });
  test.each([
    ['snow', '13d', 'Snow on the day · 60% chance'],
    ['freezing rain', '13d', 'Sleet or freezing rain on the day · 60% chance'],
    ['thunderstorm', '11d', 'Thunderstorms on the day · 60% chance'],
  ])('indoor %s', (conditions, icon, title) => {
    const hazard = arrivalWeather({ date: '2026-12-30', conditions, icon, precipitation: 60, temp: { min: 30, max: 40 } });
    expect(weatherAlertWords({ hazard }).title).toBe(title);
  });
  test('outdoor heat keeps the forecast’s own words and never wears amber', () => {
    const hot = { kind: 'heat', risk: 'medium', conditions: 'Clear', precipitation: 5, pop: 5, date: '2026-12-30', summary: 'Hot on Wednesday (your event day) (97°F) — plan ice, shade, and water' };
    expect(words(OUT, hot)).toEqual({ title: 'Hot on Wednesday (your event day) (97°F)', sub: 'Plan ice, shade, and water', action: null, needs: false });
  });
  test('a sample forecast says so on the collapsed line', () => {
    expect(words(OUT, { ...wx, _sample: true }).title).toBe('Sample forecast · Rain on the day, 2 PM–6 PM');
  });
  test('nothing to say: null', () => { expect(weatherAlertWords({})).toBeNull(); });
});
