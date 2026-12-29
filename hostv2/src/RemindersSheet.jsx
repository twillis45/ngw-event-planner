// RemindersSheet — the calendar reminders (owner, 11/26/2026: "Yes" to
// calendar reminders, "As rendered is fine"; 11/29/2026: the calendar renders,
// gap 4). The day's timed moments as one calendar file with an alert on each
// (lib/planCalendar dayRemindersIcs), so her phone reminds her with this app
// closed: every timed step on the run, each booked vendor's arrival, and the
// guests' arrival. Nothing is saved to the plan. The rule lives once, in lib/planCalendar.
import { useState } from 'react';
import { dayReminders, dayRemindersIcs, dayRemindersSource, REMIND_LEAD_MIN } from '@app/lib/planCalendar';
import { isCalendarFeedConfigured } from '@app/lib/api/calendarFeed';
import { clock12 } from '@app/lib/clock';   // the one clock reader: the local split(':') copy turned "5:30 PM" into 5:00 AM


/** Whether The Day has anything to remind her of. What has passed is left out. */
export const hasDayReminders = (event, now = new Date()) => {
  try { return dayReminders(event, now).length > 0; } catch { return false; }
};

// showSource (?parts=new, Wave 2 group D): say what the count is made of.
// The one name for this sheet and every row that opens it (owner 12/26/2026: it was cut on a phone as the longer name).
export const REMINDERS_LABEL = 'Calendar reminders';

export default function RemindersSheet({ event, now = new Date(), showSource = false }) {
  const [lead, setLead] = useState(REMIND_LEAD_MIN);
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
        {[[REMIND_LEAD_MIN, `${REMIND_LEAD_MIN} minutes before`], [0, 'At the time']].map(([m, l]) => (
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
      {event.calendarCode && isCalendarFeedConfigured()
        ? <p className="grounding" data-remind-subscribed>If you subscribed to this plan’s calendar, these are in it with an alert 10 minutes before. A change can take up to a day to show there. To hear them on an iPhone or Mac, turn off “Remove Alerts” for that calendar. Adding them here too gives you two.</p>
        : <p className="grounding">If the day moves, add them again so the times match.</p>}
      <div className="actions-row">
        <button type="button" className="cta" data-remind-add onClick={add}>Add {all.length} reminder{all.length === 1 ? '' : 's'}</button>
      </div>
    </div>
  );
}
