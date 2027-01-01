// ─── THE CALENDAR RAIL BESIDE NEXT STEP (canvas NV1-D, NV1-IL, NV1-IP; owner 12/12/2026, "parity with the design canvas") ──
// On an iPad or a desktop the Next step is not only the one question: the third column is the Calendar, the same carved rail
// the Calendar sheet draws (NeuCalendarRail, P3), so "what is due, and when" sits beside what to do now and costs no click.
// It reads the plan's own dated steps (planCalendar, the one reader the Calendar sheet uses), so the two cannot disagree. A
// bead, the plus, and the heading each open the Calendar. Behind ?neu=1 only; the host decides where it is drawn.
import { isCalledOff } from '@app/lib/offState';
import { useMemo } from 'react';
import './neu.css';
import NeuCalendarRail from './NeuCalendarRail.jsx';
import { Glyph } from './glyphs';
import { calendarItems } from '@app/lib/planCalendar';
import { localISO, getToday } from '@app/lib/dates';

const dayName = (iso, opts) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', opts);
const startWords = (t) => clockShort(t) || null;

import { clockShort } from '@app/lib/clock';
import { Ref } from './Ref.jsx';
// A SHORT NAMED LIST OF ROWS, each opening its own thing: the day's run in the middle column, and on the event day the right column's
// "Late" and "Then, today" (owner 12/30/2026, "Add to right column"). One markup for both, so they cannot look or read apart.
export function DayRows({ label, rows, ...rest }) {
  return (
    <div className="shell-pane-run" {...rest}>
      <div className="ef-sect">{label}</div>
      {rows.map((r) => (
        <button key={r.key} type="button" className="ef-row" onClick={r.open}>
          <span className={r.long ? 't is-long' : 't'}>{r.title}</span>
          <span className="ef-r">{r.meta ? <span className="ef-why">{r.meta}</span> : null}<Glyph name="chevron" size={12} className="ef-g" /></span>
        </button>
      ))}
    </div>
  );
}

// `day`: on the event day the column holds the day, not the dates: { next, late } rows, built by the host from the readers it already uses.
export default function NeuShellRail({ event, onOpen, onLate, lateAlso = 0, day = null }) {
  const today = localISO(getToday());
  const items = useMemo(() => calendarItems(event).items, [event]);
  return (
    <aside className="neu-vp-rail" id="neu-vp-rail" data-vp-rail aria-label="Calendar">
      <div className="neu-vp-rail-head">
        <h2 className="neu-vp-rail-t"><Ref to="calendar" block>Calendar</Ref></h2>
        <button type="button" className="neu-vp-rail-add" data-vp-rail-open aria-label="Open the calendar" title="Open the calendar" onClick={onOpen}><Glyph name="plus" /></button>
      </div>
      {day ? (<>
        {/* The clock first: a long late list scrolls under it and never pushes the next thing off the column. */}
        {day.next.length > 0 && <DayRows label="Then, today" rows={day.next} data-shell-run />}
        {day.late.length > 0 && <DayRows label="Late" rows={day.late} data-rail-late-list />}
        {!day.late.length && !day.next.length && <p className="shell-pane-empty" data-shell-empty>Nothing else on today’s schedule.</p>}
      </>) : <NeuCalendarRail items={items} today={today} eventDate={event.date || null} dayName={dayName} startLabel={startWords(event.startTime)} onOpen={onOpen} onLate={onLate} lateAlso={lateAlso} off={isCalledOff(event)} />}
    </aside>
  );
}
