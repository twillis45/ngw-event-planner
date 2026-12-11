// THE RUNWAY A DAY OUT (owner screenshot 12/11/2026 05:16, a watch party the next day: "What is this asking?").
// "4 this week" between Today and Tomorrow named nothing. When the day is inside the week the line counts steps
// and says they come before the day; further out it reads as before.
import { planRunwayLine } from '../planRunway';

describe('the runway a day out names the day', () => {
  test('tomorrow', () => {
    expect(planRunwayLine({ days: 1, late: 0, soon: 4, later: 0 })).toBe('4 steps before tomorrow');
  });
  test('today, and one step', () => {
    expect(planRunwayLine({ days: 0, late: 0, soon: 1, later: 0 })).toBe('1 step left today');
  });
  test('later this week', () => {
    expect(planRunwayLine({ days: 5, late: 0, soon: 3, later: 0 })).toBe('3 steps before the day');
  });
  test('further out is unchanged', () => {
    expect(planRunwayLine({ days: 30, late: 0, soon: 3, later: 9 })).toBe('3 this week · 9 later');
  });
});
