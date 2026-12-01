// RemindersSheet — "Reminders in your calendar" (owner, 11/26/2026: "Yes" to
// calendar reminders, "As rendered is fine"; 11/29/2026: the calendar renders,
// gap 4). The day's timed moments as one calendar file with an alert on each
// (lib/planCalendar dayRemindersIcs), so her phone reminds her with this app
// closed: every timed step on the run, each booked vendor's arrival, and the
// guests' arrival. Nothing is saved to the plan. The same sheet hostv4's The
// Day has; the rule lives once, in lib/planCalendar.
import { useState } from 'react';
import { dayReminders, dayRemindersIcs, dayRemindersSource } from '@app/lib/planCalendar';

const clock12 = (hm) => {
  const [h, m] = String(hm || '').split(':').map(Number);
  if (!Number.isFinite(h)) return '';
  return `${(h % 12) || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** Whether The Day has anything to remind her of. What has passed is left out. */
export const hasDayReminders = (event, now = new Date()) => {
  try { return dayReminders(event, now).length > 0; } catch { return false; }
};

// showSource (?parts=new, Wave 2 group D): say what the count is made of.
export default function RemindersSheet({ event, now = new Date(), showSource = false }) {
  const [lead, setLead] = useState(10);
  let all = [];
  try { all = dayReminders(event, now); } catch { all = []; }
  const add = () => {
    const blob = new Blob([dayRemindersIcs(event, { lead }, now)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (String(event.name || 'the-day').replace(/[’']/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'the-day') + '-reminders.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  return (
    <div data-reminders>
      <p className="grounding" data-remind>Your calendar app reminds you, even with this app closed.</p>
      <div className="cal-toggle remind-lead" role="group" aria-label="When to remind you">
        {[[10, '10 minutes before'], [0, 'At the time']].map(([m, l]) => (
          <button key={m} type="button" className={'mini' + (lead === m ? ' on' : '')} data-remind-lead={m} aria-pressed={lead === m} onClick={() => setLead(m)}>{l}</button>
        ))}
      </div>
      <ul className="cal-items remind-list">
        {all.slice(0, 5).map((r) => (
          <li key={r.id + r.date} className="cal-item" data-remind-row>
            <span className="cal-tag cal-time">{clock12(r.time)}</span>
            <span className="cal-text">{r.label}</span>
          </li>
        ))}
        {all.length > 5 && <li className="cal-item"><span className="cal-text grounding">and {all.length - 5} more</span></li>}
      </ul>
      {showSource && all.length > 0 && <p className="grounding" data-remind-source>{dayRemindersSource(all)}</p>}
      <p className="grounding">If the day moves, add them again so the times match.</p>
      <div className="actions-row">
        <button type="button" className="cta" data-remind-add onClick={add}>Add {all.length} reminder{all.length === 1 ? '' : 's'}</button>
      </div>
    </div>
  );
}
