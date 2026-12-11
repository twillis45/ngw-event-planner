// ─── DATE & TIME, AS A PART PAGE (Wave 2 group B; spec frozen 11/30/2026, §4 B1)
// Behind ?parts=new. The day → the arrival time → dates to offer (lib/partPathsB
// DATE_PART), with one button for the lit step. The questions are the editor's
// own asks, one at a time: the day, then the time.
//
// The page holds the sheet's own editor and poll (the shell renders them, the
// way Venue holds its capture box), so every control the sheet has is here:
// the month's Saturdays, From / To with the span line, "Move everything to
// this date" with its stranded-rows note and Undo, the start time with "use
// {proposal}" / "that's right" and "We set this one, not you", and the poll.
// test/partFeatureMap.json maps each of them.
import PartPage, { EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { DATE_PART } from '@app/lib/partPathsB';
import { startTimeFieldWords } from '@app/lib/eventWhen';
import { daysUntil } from '@app/lib/dates';
import { engineGo } from './partsEngine.js';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { dateDoneCopy } from './partDone.js';

export const DATE_TITLE = 'Date & time';

// "In 20 days", from the date itself (the countdown's only source).
const countdown = (date) => {
  let n = null; try { n = daysUntil(date); } catch { n = null; }
  if (n == null || !Number.isFinite(n)) return null;
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 ? 'In ' + n + ' days' : n === -1 ? 'Yesterday' : -n + ' days ago';
};
const longDate = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); } catch { return String(iso || ''); } };

export default function DatePartPage({ event, engine, a, common, onBack = null }) {
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, path } = partPathFor('date', { event, engine, a });
  const q = s.qs[0] || null;
  // The page's own field, focused and in view: the button and the step say
  // "Set the day", and the field they mean is right here.
  const focus = (sel) => () => {
    const el = document.querySelector('[data-parts-kit="date"] ' + sel);
    if (!el) return;
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch { /* old engines */ }
    if (el.focus) el.focus({ preventScroll: true });
  };
  const toDay = focus('input[aria-label="Event date"]');
  const toTime = focus('input[type="time"]');
  const toPoll = focus('[data-date-poll]');
  const words = startTimeFieldWords(event);
  const timeAsk = /^dinner/i.test(words.label) ? 'What time is dinner on the table?' : 'What time do guests arrive?';
  const questionEl = q === 'day' ? (<>
    <h2 className="gk-q">When is it?</h2>
    <div className="partcapture" data-date-editor="day">{a.dateEditor('day')}</div>
    {a.datePoll}
  </>) : q === 'time' ? (<>
    <h2 className="gk-q">{timeAsk}</h2>
    <div className="partcapture" data-date-editor="time">{a.dateEditor('time')}</div>
    {/* The forecast stays while the page asks the time (coordinator ruling,
        12/2/2026): the weather is part of picking the hour. One quiet line,
        not a card; the question is still the one action. */}
    {a.forecast && <p className="fine" data-date-forecast>Forecast: {a.forecast}.</p>}
  </>) : null;
  const questionAction = q === 'time' && s.proposal ? { label: 'Use ' + s.proposal.label, go: () => a.useTime(s.proposal.hhmm) } : null;
  const hero = s.dayDone
    ? { label: countdown(event.date), figure: s.nights > 0 ? s.span : longDate(event.date) }
    : null;
  // DATE HANDS OVER (?neu=1, owner 12/10): finished, the page says so and
  // points at the engine's next step, with one lit key back to it.
  const twelve = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); if (!m) return null; const h = +m[1]; return (h % 12 || 12) + (m[2] !== '00' ? ':' + m[2] : '') + (h < 12 ? ' AM' : ' PM'); };
  const dDone = neuIsOn() && pathStatus(path) === 'done' ? dateDoneCopy({ dateWords: s.nights > 0 ? s.span : longDate(event.date), timeWords: twelve(event.startTime) ? words.label.replace(/:?\s*$/, '') + ' ' + twelve(event.startTime) : null, lead: engine && (engine.lead || engine.planNext) }) : null;
  const after = (<>
    <EngineBlock engine={engine} />
    <h2 className="psh">The day and the time</h2>
    <div className="partcapture" data-date-editor="all">{a.dateEditor(null)}</div>
    {a.datePoll}
  </>);
  return (
    <PartPage {...common} part="date" sub="Every countdown, deadline and shopping window counts back from it." question={q} questionEl={questionEl} questionAction={questionAction}
      hero={hero}
      // The one sentence: the forecast, with the source forecastLine names, or what the date drives.
      guide={dDone ? <DoneCard copy={dDone} part="date" onBack={onBack} /> : a.forecast ? 'Forecast: ' + a.forecast + '.' : 'Every countdown, deadline and shopping window counts back from it.'}
      heading="Your date, start to finish" path={path}
      tap={{ day: toDay, time: toTime, poll: toPoll }}
      go={{ day: toDay, time: toTime, 'use-time': () => s.proposal && a.useTime(s.proposal.hhmm), 'confirm-time': a.confirmTime,
        poll: () => path.action && path.action.id && a.usePoll(path.action.id), ...engineGo(engine) }}
      after={after} moreTitle={DATE_TITLE}
      more={[[
        { key: 'calendar', label: 'Your calendar', sub: 'Every step, counted back from the day', go: a.calendar },
        a.days ? { key: 'days', label: 'Your days', sub: 'The trip, day by day', go: a.days } : null,
        { key: 'everything', label: 'Everything on one page', go: a.dateSheet },
      ]]} />
  );
}
