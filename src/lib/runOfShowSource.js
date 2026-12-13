// ─── WHERE THE RUN OF SHOW CAME FROM (canvas TD11) ───────────────────────────
// One sentence for the host: which playbook the day was timed from, back from what, at what start time, and how many
// of its moments she has moved since. Read from the plan alone; null when there is no playbook or no start time to say.
// "Moved" = a stored playbook row whose clock no longer matches the row the playbook derives for the same text.
import { playbookRunOfShow } from './playbooks';
import { arrivalWords } from './arrivalWords';
import { clock12 } from './clock';

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const norm = (s) => String(s || '').trim().toLowerCase();

export function runOfShowSource(event) {
  const ev = event || {};
  const start = clock12(ev.startTime);
  if (!start || !String(ev.type || '').trim()) return null;
  let derived = null;
  try { derived = playbookRunOfShow(ev); } catch { derived = null; }
  if (!derived || !derived.length) return null;
  const time = arrivalWords(ev).time;
  const anchor = time === 'Doors' ? 'doors' : 'when ' + time.toLowerCase();
  const byText = new Map(derived.map((r) => [norm(r.segment), r]));
  const stored = Array.isArray(ev.ros) ? ev.ros : [];
  const moved = stored.filter((r) => {
    if (!r || !(r.generated === true || r.source === 'playbook' || /^pb-ros-/.test(String(r.id || '')))) return false;
    const d = byText.get(norm(r.segment));
    return d && d.time && r.time && clock12(d.time) !== clock12(r.time);
  }).length;
  const text = `The ${String(ev.type).toLowerCase()} playbook, timed back from ${anchor} at ${start}` + (moved ? `; you moved ${WORDS[moved] || moved}` : '');
  return { text, moved, type: String(ev.type), anchor };
}
