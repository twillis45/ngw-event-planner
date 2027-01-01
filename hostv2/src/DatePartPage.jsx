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
import { useRef, useState } from 'react';
import PartPage, { EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { DATE_PART } from '@app/lib/partPathsB';
import { startTimeFieldWords } from '@app/lib/eventWhen';
import { startTimeReading } from '@app/lib/startTimeFieldsToPersist';
import { tripWord } from '@app/lib/tripCopy';
import { arrivalWords } from '@app/lib/arrivalWords';
import { daysUntil, localISO } from '@app/lib/dates';
import { PICK_THE_DAY, DATES_OWED } from '@app/lib/eventDates';
import { engineGo } from './partsEngine.js';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { dateDoneCopy } from './partDone.js';
import { focusLanding } from './focusLanding.js';
import { landingSelectors } from './landingTargets.js';
import { rainRow } from '@app/lib/rainDate';
import { NeuDateKick, NeuDateRows, NeuDateAsk, NeuDaySheet, NeuTimeSheet, NeuDatePoll, shortDay, twelve as twelveOf } from './NeuDatePage.jsx';

export const DATE_TITLE = 'Date & time';

// "In 20 days", from the date itself (the countdown's only source).
const countdown = (date) => {
  let n = null; try { n = daysUntil(date); } catch { n = null; }
  if (n == null || !Number.isFinite(n)) return null;
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 1 ? 'In ' + n + ' days' : n === -1 ? 'Yesterday' : -n + ' days ago';
};
const longDate = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); } catch { return String(iso || ''); } };

export default function DatePartPage({ event, engine, a, common, onBack = null }) {
  const neu = neuIsOn();
  const [view, setView] = useState('main');
  // The hero's day key opens the sheet on arrival. Cancelling that first sheet goes back to the hero; a saved day stays here (the page asks the time next).
  const arrival = useRef(!!(a && a.dayFirst));
  const saved = useRef(false);
  const [sheet, setSheet] = useState(a && a.dayFirst ? 'day' : null);   // 'day' | 'range' | 'time' | { poll: option | 'new' }; the no-day hero's key opens it on 'day'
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
  const timeAsk = /^dinner/i.test(words.label) ? 'What time is dinner on the table?' : tripWord(event, 'arriveAsk', 'What time do guests arrive?');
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
  const dDone = neuIsOn() && pathStatus(path) === 'done' ? dateDoneCopy({ dateWords: s.nights > 0 ? s.span : longDate(event.date), timeWords: twelveOf(event.startTime) ? words.label.replace(/:?\s*$/, '') + ' ' + twelveOf(event.startTime) : null, lead: engine && (engine.lead || engine.planNext) }) : null;
  const after = (<>
    <EngineBlock engine={engine} path={path} />
    <h2 className="psh">The day and the time</h2>
    <div className="partcapture" data-date-editor="all">{a.dateEditor(null)}</div>
    {a.datePoll}
  </>);
  if (neu) {
    const back = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    const hasDay = !!String(event.date || '').trim();
    const hasTime = !!String(event.startTime || '').trim();
    const timeWord = /^dinner/i.test(words.label) ? 'Dinner' : arrivalWords(event).time;   // a trip says who arrives, never Doors
    const t12 = twelveOf(event.startTime);
    const committedEnd = (event.endDate && String(event.endDate) > String(event.date || '')) ? String(event.endDate).slice(0, 10) : '';
    // Our reason, its first clause only (the card's head already says "We set this one, not you"), then what the hour gates.
    const reason = String(event.startTimeWhy || '').split(/\s[—–]\s/)[0].trim().replace(/[.:;,]*$/, '');
    // A time SHE said (an hour only, "cookout at 5") is hers: the one reader's line replaces our reason, and the card does not say we set it.
    const saidByHer = (() => { try { return startTimeReading(event); } catch { return null; } })();
    const why = (saidByHer ? saidByHer.line + ' ' : reason ? reason + '. ' : '') + 'Your invite and the details you send vendors won’t name an hour until you say it’s right.';
    const closeSheet = () => setSheet(null);
    // An ask key's sheet opens ON the control the card cues (owner 12/25/2026): the one landing helper, by the route table.
    const askSheet = (k) => { setSheet(k); focusLanding(landingSelectors({ kind: 'date', focus: k + '-sheet' })); };
    const closeDay = () => { const back = arrival.current && !saved.current; arrival.current = false; setSheet(null); if (back && onBack) onBack(); };
    const sheets = (<>
      {(sheet === 'day' || sheet === 'range') && <NeuDaySheet key={sheet} event={event} a={a} isPlan title={hasDay ? 'Move everything' : PICK_THE_DAY} from0={event.date || ''} to0={committedEnd} onCommit={(f, t) => { const ok = a.commitDates(f, t); if (ok) saved.current = true; return ok; }} onClose={closeDay} />}
      {sheet === 'end' && <NeuTimeSheet title="When does it end?" start={event.endTime || ''} proposal="" onSet={(hhmm) => a.setEnd(hhmm)} onRemove={event.endTime ? () => a.setEnd('') : null} removeWords="Remove the end time" onClose={closeSheet} />}
      {sheet === 'time' && <NeuTimeSheet title={timeAsk} why={s.proposal && !hasTime ? s.proposal.why : ''} start={event.startTime || ''} proposal={s.proposal && s.proposal.hhmm} onSet={(hhmm) => a.useTime(hhmm)} onClose={closeSheet} />}
      {sheet && typeof sheet === 'object' && sheet.poll && (() => {
        const o = sheet.poll === 'new' ? null : sheet.poll;
        const { raw, write, nextId, tally } = a.poll;
        return <NeuDaySheet key={o ? o.id : 'new'} event={event} a={a} title={o ? 'Change these dates' : 'Add a range'} from0={o ? o.start || '' : ''} to0={o && o.end && o.end > o.start ? o.end : ''}
          commitLabel={(f, t) => (!f ? 'Pick the first day' : (o ? 'Save these dates' : 'Add this range'))}
          onCommit={(f, t) => { const end = t || f; if (o) write(raw.map((x) => (x && x.id === o.id ? { ...x, start: f, end } : x)), null); else write([...raw, { id: nextId(), start: f, end }], null); return true; }}
          onRemove={o ? () => write(raw.filter((x) => x && x.id !== o.id), 'Range removed from the invite.') : null} onClose={closeSheet} />;
      })()}
    </>);
    const stepsAll = path.steps || [];
    const kick = <NeuDateKick steps={stepsAll} />;
    const anyPoll = s.poll.shown;
    const pollRow = anyPoll ? { key: 'poll', st: s.poll.used ? 'done' : 'open', t: 'Dates to offer', sub: s.poll.asked ? s.poll.answered + ' of ' + s.poll.asked + ' have answered' : s.poll.ranges ? s.poll.ranges + (s.poll.ranges === 1 ? ' range on the invite' : ' ranges on the invite') : 'Let guests pick from up to three ranges', go: () => setView('poll') } : null;
    const calendarRow = { key: 'calendar', t: 'Your calendar', sub: 'Every step, counted back from the day', go: a.calendar };
    const daysRow = a.days ? { key: 'days', t: 'Your days', sub: 'The trip, day by day', go: a.days } : null;
    if (view === 'poll') {
      const asked = s.poll.asked;
      const heroPoll = { label: 'Dates to offer' + (asked ? ' · answered' : ''), figure: asked ? s.poll.answered + ' of ' + asked : s.poll.ranges ? s.poll.ranges + (s.poll.ranges === 1 ? ' range' : ' ranges') : 'Not asked yet' };
      const pollNav = () => (<div className="navbar"><button className="backbtn" data-part-back onClick={() => setView('main')} aria-label="Back to Date & time">{back}Date &amp; time</button></div>);
      return (<>
        <PartPage {...common} nav={pollNav} actionOff pathAside={false} hidePath part="date" sub="" question={null} hero={heroPoll} guide={null} heading="Your date, start to finish" path={path} tap={{}} go={{}} moreTitle={DATE_TITLE} more={[]}
          after={<NeuDatePoll event={event} poll={a.poll} lead={s.poll.lead && s.poll.lead.id} onUse={(id) => a.usePoll(id)} onEdit={(o) => setSheet({ poll: o })} onAdd={() => setSheet({ poll: 'new' })} onClear={() => a.poll.write([], 'The dates are off the invite.')} />} />
        {sheets}
      </>);
    }
    // THE PAGE: the date large (or the ask), then what is still asked, then the keys.
    const todayISO = localISO(new Date());
    const sats = (a.saturdays || []).filter((x) => x >= todayISO).map((x) => ({ iso: x, wd: shortDay(x).slice(0, 3), d: Number(x.slice(8, 10)) }));
    let ask = null;
    if (!hasDay) {
      ask = sats.length
        ? <NeuDateAsk kicker="Ask · the day" q={'Which Saturday in ' + a.monthLabel + '?'} why={'You said ' + a.monthLabel + '. Every countdown, deadline and shopping window counts back from it.'} tiles={sats} onTile={(x) => a.commitDates(x, '')} more="Another day" onMore={() => askSheet('day')} />
        : <NeuDateAsk kicker="Ask · the day" q="Which day is it?" why="Every countdown, deadline and shopping window counts back from it." keyLabel={PICK_THE_DAY} onKey={() => askSheet('day')} />;
    } else if (!s.timeDone) {
      const unsure = hasTime;
      ask = <NeuDateAsk kicker={unsure && !saidByHer ? 'We set this one, not you' : 'Ask · the time'} q={unsure ? (timeWord === 'Dinner' ? 'Is dinner at ' + t12 + ' right?' : 'Is ' + t12 + ' right?') : timeAsk}
        why={unsure ? why : (s.proposal ? s.proposal.why : 'Without it, the day has no clock and no vendor message can name an hour.')}
        keyLabel={unsure ? 'Yes, ' + t12 + ' is right' : s.proposal ? 'Use ' + s.proposal.label : 'Set the time'}
        onKey={unsure ? a.confirmTime : s.proposal ? () => a.useTime(s.proposal.hhmm) : () => askSheet('time')} more="Another time" onMore={() => askSheet('time')} />;
    }
    const doorsRow = hasDay && s.timeDone && hasTime ? { key: 'doors', st: 'done', t: timeWord + ' at ' + t12, sub: (reason ? reason + '. ' : '') + 'You said it’s right.', go: () => setSheet('time') } : null;
    const dayRow = hasDay
      ? { key: 'change-day', t: 'Change the day', sub: event.datesToConfirm ? DATES_OWED : 'Move everything to this date — with Undo', go: () => setSheet('day') }
      : { key: 'more-days', t: 'More than one day?', sub: 'Which dates? From and To — the span line shows the nights', go: () => setSheet('range') };
    // WHEN IT ENDS (5.10): asked for quietly once the day has a time.
    const endRow = hasDay && hasTime ? { key: 'ends', t: twelveOf(event.endTime) ? 'Ends at ' + twelveOf(event.endTime) : 'When it ends', sub: 'Your invite and the details you send vendors name it', go: () => setSheet('end') } : null;
    // THE RAIN DATE (words approved 1/1/2027): outdoor plans only, never asked for.
    const rain = a.rainDate;
    const rainRows = !rain ? [] : rain.day
      ? [{ key: 'rain', t: rainRow(rain.day), sub: 'Nothing moves unless you say so.', go: rain.add },
        { key: 'rain-move', t: 'Move to the rain date', go: rain.move }, { key: 'rain-remove', t: 'Remove the rain date', go: rain.remove }]
      : [{ key: 'rain', t: 'Add a rain date', sub: 'Optional. Your invite and vendor details will name it.', go: rain.add }];
    const rows = hasDay ? [doorsRow, endRow, dayRow, ...rainRows, pollRow, calendarRow, daysRow] : [dayRow, { ...(pollRow || { key: 'poll', st: 'open', t: 'Not sure yet', go: () => setView('poll') }), t: 'Not sure yet', sub: 'Offer guests dates to choose from', go: () => setView('poll') }];
    const neuHero = hasDay ? { label: countdown(event.date), figure: s.span || shortDay(event.date) } : { label: null, figure: 'When is it?' };
    return (<>
      <PartPage {...common} actionOff pathAside={false} hidePath part="date" sub="" question={null} kicker={kick} hero={neuHero}
        guide={dDone ? <DoneCard copy={dDone} part="date" onBack={onBack} /> : hasDay ? (a.forecast ? 'Forecast: ' + a.forecast + '.' : 'Every countdown, deadline and shopping window counts back from it.') : null}
        heading="Your date, start to finish" path={path} tap={{}} go={{}} moreTitle={DATE_TITLE}
        plate plateExtra={ask} after={<NeuDateRows rows={rows} />}
        more={[[
          { key: 'calendar', label: 'Your calendar', sub: 'Every step, counted back from the day', go: a.calendar },
          a.days ? { key: 'days', label: 'Your days', sub: 'The trip, day by day', go: a.days } : null,
          { key: 'everything', label: 'Everything on one page', go: a.dateSheet },
        ]]} />
      {sheets}
    </>);
  }
  return (
    <PartPage {...common} plate part="date" sub="Every countdown, deadline and shopping window counts back from it." question={q} questionEl={questionEl} questionAction={questionAction}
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
