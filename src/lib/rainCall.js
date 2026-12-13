// The run-of-show moment that makes the rain call (canvas TA3: "The 12:00 PM moment makes the rain call"). Read from the
// day's own rows; null when none says so, because the sheet must not name a moment the day does not have.
import { clock12 } from './clock';

export function rainCallMoment(ros) {
  const row = (Array.isArray(ros) ? ros : []).find((r) => r && /\brain call\b/i.test(String(r.segment || '')) && clock12(r.time));
  return row ? { time: clock12(row.time), segment: String(row.segment) } : null;
}
