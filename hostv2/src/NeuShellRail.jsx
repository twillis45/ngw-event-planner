// ─── THE CALENDAR RAIL BESIDE NEXT STEP (canvas NV1-D, NV1-IL, NV1-IP; owner 12/12/2026, "parity with the design canvas") ──
// On an iPad or a desktop the Next step is not only the one question: the third column is the Calendar, the same carved rail
// the Calendar sheet draws (NeuCalendarRail, P3), so "what is due, and when" sits beside what to do now and costs no click.
// It reads the plan's own dated steps (planCalendar, the one reader the Calendar sheet uses), so the two cannot disagree. A
// bead, the plus, and the heading each open the Calendar. Behind ?neu=1 only; the host decides where it is drawn.
import { useMemo } from 'react';
import './neu.css';
import NeuCalendarRail from './NeuCalendarRail.jsx';
import { Glyph } from './glyphs';
import { calendarItems } from '@app/lib/planCalendar';
import { localISO, getToday } from '@app/lib/dates';

const dayName = (iso, opts) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', opts);
const startWords = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!m) return null; const h = +m[1]; return (h % 12 || 12) + (m[2] !== '00' ? ':' + m[2] : '') + (h < 12 ? ' AM' : ' PM'); };

import { Ref } from './Ref.jsx';
export default function NeuShellRail({ event, onOpen, lateAlso = 0 }) {
  const today = localISO(getToday());
  const items = useMemo(() => calendarItems(event).items, [event]);
  return (
    <aside className="neu-vp-rail" id="neu-vp-rail" data-vp-rail aria-label="Calendar">
      <div className="neu-vp-rail-head">
        <h2 className="neu-vp-rail-t"><Ref to="calendar" block>Calendar</Ref></h2>
        <button type="button" className="neu-vp-rail-add" data-vp-rail-open aria-label="Open the calendar" title="Open the calendar" onClick={onOpen}><Glyph name="plus" /></button>
      </div>
      <NeuCalendarRail items={items} today={today} eventDate={event.date || null} dayName={dayName} startLabel={startWords(event.startTime)} onOpen={onOpen} lateAlso={lateAlso} />
    </aside>
  );
}
