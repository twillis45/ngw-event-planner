// CalendarSheet — "Calendar" (owner, 11/16/2026: "yes to the calendar view.
// Week and month toggle"; 11/29/2026: the renders approved, Today first).
//
// A VIEW of the plan by date (lib/planCalendar): checklist steps on the day
// their lead puts them, vendors' open promises on their due dates, and the
// event day. Nothing is typed in here, so it cannot disagree with the
// checklist. Today is what's late, what's due today and the rest of this week
// (on the event day, the day's run by time); Week is a day-by-day list (made
// for a phone); Month is a grid whose days open their list below it.
import { isCalledOff } from '@app/lib/offState';
import { tripWord } from '@app/lib/tripCopy';
import { clock12 } from '@app/lib/clock';   // the one clock reader: the local split(':') copy turned "5:30 PM" into 5:00 AM
import { clockShort } from '@app/lib/clock';
import NeuCalendarRail from './NeuCalendarRail.jsx';
import { neuOn } from './neuMode.js';
import { useEffect, useMemo, useState } from 'react';
import Sheet from '@app/guestsKit/Sheet';
import useSiblingNav from './useSiblingNav';
import SiblingNav from './SiblingNav.jsx';
import { CALENDAR_KEY } from './statusLegend.js';
import { calendarItems, calendarToday, monthDayMarks, addOwnDate, removeOwnDate, leadWords, weekDays, monthWeeks, shiftAnchor, rangeLabel, calendarIcs, stepItemId, lateItems, markDetailsSent, DETAILS_SEND_ID, daysToGo } from '@app/lib/planCalendar';
import { localISO, getToday, daysUntil } from '@app/lib/dates';
import { datePollTally, datePollSettled } from '@app/lib/datePoll';
import { Glyph, GLYPH_SIZES, weatherGlyph } from './glyphs';
import { calendarHeadline } from '@app/lib/sectionHeadlines';
import { Eyebrow, BigValue, GuideLine } from './parity/askKit';
import { track as trackEvent, EVENTS as ANALYTICS } from '@app/lib/analytics';
import { calendarFeedUrl, calendarWebcalUrl, newCalendarCode, isCalendarFeedConfigured } from '@app/lib/api/calendarFeed';
import { countOf } from './plural.js';
import { checklistRouteFor } from '@app/lib/taskRoute';
import { focusLanding } from './focusLanding.js';

const VIEW_KEY = 'ngw-calendar-view';
const VIEWS = ['today', 'week', 'month'];
const LATE_SHOWN = 3;   // a late list this short stands open; a longer one folds (Today shows this many, then "Show all")
const readView = () => { try { const v = localStorage.getItem(VIEW_KEY); return VIEWS.includes(v) ? v : 'today'; } catch { return 'today'; } };
const dayName = (iso, opts) => new Date(iso + 'T00:00:00').toLocaleDateString('en-US', opts);

// A step's check circle (calendar gap 2): done, with the shell's Undo. The
// ring is drawn (glyphs.jsx), and done is a ring WITH A TICK in --ok, so done
// reads without its color. The 44px target is the button; the glyph is 24.
function Check({ it, step }) {
  if (!step) return null;
  return <button type="button" className={'cal-check' + (it.done ? ' is-on' : '')} aria-pressed={!!it.done}
    aria-label={(it.done ? 'Not done: ' : 'Done: ') + it.label} data-cal-check onClick={() => step.toggle(it)}>
    <Glyph name={it.done ? 'ringDone' : 'ring'} size={GLYPH_SIZES.bar} tone={it.done ? 'ok' : 'muted'} />
  </button>;
}

// A row that goes somewhere ends in the chevron (UX_11 rule 6), drawn, in the muted tone.
const Route = () => <Glyph name="chevron" tone="muted" />;

// A row's KIND is a mark as well as a hue, so it reads with the color taken away
// (glyph audit W1). Each kind of item planCalendar yields names the family mark
// that already stands for that part of the plan; an unknown kind draws the
// family's neutral dot. Only the event day takes a tone: the rest are structural.
const KIND_MARK = { event: 'calendar', task: 'tasks', vendor: 'vendors', own: 'pencil', replies: 'guests', money: 'budget', send: 'messages', sent: 'messages', call: 'decisions' };
const Kind = ({ kind }) => <Glyph name={KIND_MARK[kind]} tone={kind === 'event' ? 'steel' : 'muted'} className="cal-kind" />;

// `dated`: a row of the Late list, which says the day it was due instead of the word the list's own heading says.
function Item({ it, forecast, step, onRoute, dated = false }) {
  const wx = forecast && it.kind === 'event' && forecast.date === it.date ? forecast : null;
  const own = step && step.of(it) >= 0 ? step : null;
  const tick = step && step.can(it) ? step : null;
  const mine = step && it.kind === 'own';
  // A row that is money, a reply-by or a vendor's promise opens where it is done (planCalendar gives it `route`; the shell's one door opens it).
  const goes = onRoute && it.route ? it.route : null;
  return (
    <li className={'cal-item cal-' + it.kind + (it.done ? ' is-done' : '') + (it.overdue ? ' is-late' : '')} data-kind={it.kind}>
      {tick ? <Check it={it} step={tick} /> : <Kind kind={it.kind} />}
      <span className="cal-text">{own || mine ? <button type="button" className="cal-open" onClick={() => step.open(it)}>{it.label}</button> : goes ? <button type="button" className="cal-open" data-cal-route onClick={() => onRoute(goes)}>{it.label}</button> : it.label}{it.who ? <span className="cal-who"> · {it.who}</span> : null}{wx ? <span className="cal-wx" data-cal-wx>{weatherGlyph(wx.kind, { still: true })}{wx.line}</span> : null}</span>
      {/* The event's hour (owner, 11/18/2026: "Calendar should show on day and
          time of event"). A time the app set is marked as its suggestion. */}
      {it.time ? <span className="cal-tag cal-time" data-cal-time>{it.time}{it.timeSuggested ? ' · suggested' : ''}</span> : null}
      {it.done ? <span className="cal-tag"><Glyph name="tick" tone="ok" />Done</span> : it.overdue ? <span className="cal-tag"><Glyph name="clock" tone="warn" />{dated ? dayName(it.date, { month: 'short', day: 'numeric' }) : 'Late'}</span> : null}
      {goes ? <Route /> : null}
    </li>
  );
}

// ONE DAY'S LIST (owner, iPad, 12/6/2026: "Finished items need to be crossed.
// Sections collapsed."). Open steps first; a day's done steps fold under one
// "N done" row, shut until the host opens it, so a busy day reads as what is
// left. Every day list (Week, and Month's picked day) is this one list.
function ItemList({ items, forecast, step, onRoute }) {
  const [showDone, setShowDone] = useState(false);
  const open = items.filter((it) => !it.done);
  const done = items.filter((it) => it.done);
  return (
    <ul className="cal-items">
      {open.map((it) => <Item key={it.id} it={it} forecast={forecast} step={step} onRoute={onRoute} />)}
      {done.length > 0 && (
        <li className="cal-done-row">
          <button type="button" className="cal-done-fold" data-cal-done-fold aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}>
            {done.length} done<Glyph name="caret" tone="muted" open={showDone} />
          </button>
        </li>
      )}
      {showDone && done.map((it) => <Item key={it.id} it={it} forecast={forecast} step={step} onRoute={onRoute} />)}
    </ul>
  );
}

// TODAY (11/29/2026, gap 1). The groups come from lib/planCalendar calendarToday,
// so Today cannot disagree with Week, Month or the checklist.
function TodayView({ event, forecast, step, program, questionsWaiting = 0, onOpenGuests, onRoute }) {
  const all = calendarToday(event);
  // "Yours only" (gap 15): hide the steps a helper has.
  const [mine, setMine] = useState(false);
  // LATE FOLDS (owner 12/10, "clunky layout"): under the depth look the late list shows its
  // three oldest, then one key for the rest. Thirty-nine rows ahead of Today buried Today.
  const neuT = neuOn(typeof window !== 'undefined' ? window.location.search : '');
  const [lateAll, setLateAll] = useState(false);
  const anyHelper = [...all.late, ...all.today, ...all.week].some((x) => x.who);
  const keep = (xs) => (mine ? xs.filter((x) => !x.who) : xs);
  const t = { ...all, late: keep(all.late), today: keep(all.today), week: keep(all.week) };
  const off = isCalledOff(event);   // no day itself, no quiet line
  const toGo = daysToGo(event, t.date);
  const eventDay = !off && (t.run.length > 0 || (toGo !== null && toGo <= 0 && (!event.endDate ? toGo === 0 : t.date <= event.endDate)));
  const long = (iso) => dayName(iso, { weekday: 'long', month: 'long', day: 'numeric' });
  const short = (iso) => dayName(iso, { weekday: 'long', month: 'short', day: 'numeric' });
  // The line under each name says where it comes from or when (the approved render).
  const SOURCE = { task: 'Your checklist', call: 'Your calls', vendor: 'Your vendor', send: 'Suggested · nothing sends by itself', own: 'Your date' };
  const sub = {
    today: (it) => [it.dueNow ? 'Due now' : null, it.time, it.who || it.detail || SOURCE[it.kind]].filter(Boolean).join(' · '),
    week: (it) => [short(it.date), it.time, it.who || it.detail].filter(Boolean).join(' · '),
    late: (it) => ['Was due ' + long(it.date), it.who].filter(Boolean).join(' · '),
    run: (r) => r.detail || '',
  };
  const group = (key, title, list) => list.length > 0 && ((shown) => (
    <section className="cal-group" data-today-group={key}>
      <h3 className="cal-group-label">{title}</h3>
      <ul className="cal-rows">
        {shown.map((it) => (
          <li key={key + it.id + it.date} className={'cal-item cal-trow cal-' + it.kind} data-kind={it.kind}>
            {key === 'run' ? <span className="cal-trow-time">{clock12(it.time)}</span> : null}
            {step && step.of(it) < 0 && step.can(it) ? <Check it={it} step={step} /> : null}
            {step && step.of(it) >= 0 ? <>
              <Check it={it} step={step} />
              <button type="button" className="cal-trow-nm cal-open" aria-label={it.label} onClick={() => step.open(it, shown.filter((x) => step.of(x) >= 0))}>
                {it.label}{sub[key](it) ? <small>{sub[key](it)}</small> : null}
              </button>
              <Route />
            </> : step && it.kind === 'own' ? <>
              <button type="button" className="cal-trow-nm cal-open" aria-label={it.label} onClick={() => step.open(it)}>
                {it.label}{sub[key](it) ? <small>{sub[key](it)}</small> : null}
              </button>
              <Route />
            </> : onRoute && it.route ? <>
              <button type="button" className="cal-trow-nm cal-open" aria-label={it.label} data-cal-route onClick={() => onRoute(it.route)}>
                {it.label}{sub[key](it) ? <small>{sub[key](it)}</small> : null}
              </button>
              <Route />
            </> : <span className="cal-trow-nm">{it.label}{sub[key](it) ? <small>{sub[key](it)}</small> : null}</span>}
          </li>
        ))}
      </ul>
      {key === 'late' && neuT && list.length > LATE_SHOWN && (
        <button type="button" className="neu-late-more" data-cal-late-more aria-expanded={lateAll} onClick={() => setLateAll((v) => !v)}>
          {lateAll ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </section>
  ))(key === 'late' && neuT && !lateAll ? list.slice(0, LATE_SHOWN) : list);
  const quiet = !t.late.length && !t.today.length && !t.week.length && !t.run.length;
  const wx = forecast && forecast.date === t.date ? forecast : null;
  return (
    <div className="cal-todayview" data-cal-today>
      <div className="cal-today-head" data-today-head>
        {long(t.date)}
        {eventDay ? <span className="cal-today-day">The day</span>
          : toGo > 0 ? <small>{toGo === 1 ? 'Tomorrow is the day' : `${toGo} days to go`}</small> : null}
      </div>
      {/* What came in (gap C3): replies since yesterday, questions waiting. */}
      {(t.repliesSince > 0 || questionsWaiting > 0) && (
        <button type="button" className="cal-notice cal-incoming" data-cal-incoming disabled={!onOpenGuests} onClick={onOpenGuests}>
          <span>{[t.repliesSince > 0 && `${t.repliesSince} ${t.repliesSince === 1 ? 'reply' : 'replies'} since yesterday`,
            questionsWaiting > 0 && `${questionsWaiting} ${questionsWaiting === 1 ? 'question' : 'questions'} waiting`].filter(Boolean).join(' · ')}</span>
          {onOpenGuests && <Route />}
        </button>
      )}
      {anyHelper && (
        <button type="button" className={'mini cal-mine' + (mine ? ' on' : '')} aria-pressed={mine} data-cal-mine onClick={() => setMine(!mine)}>Yours only</button>
      )}
      {eventDay && wx ? <p className="cal-today-wx" data-cal-wx>{weatherGlyph(wx.kind)}{wx.line}</p> : null}
      {group('run', 'The run', t.run)}
      {eventDay && <Program program={program} eventDate={event.date} date={t.date} />}
      {!neuT && group('late', `Late · ${t.late.length}`, t.late)}
      {group('today', 'Today', t.today)}
      {neuT && group('late', `Late · ${t.late.length}`, t.late)}
      {group('week', 'Rest of this week', t.week)}
      {quiet && !off && <p className="cal-empty" data-today-empty>Nothing due this week.</p>}
      {/* Set aside (gap 14): steps she extended wait here, folded, with the day they come back. */}
      {t.setAside.length > 0 && (
        <details className="cal-aside" data-cal-aside>
          <summary>Set aside · {t.setAside.length}</summary>
          <ul className="cal-rows">
            {t.setAside.map((it) => (
              <li key={'aside' + it.id} className="cal-item cal-trow cal-task" data-kind="task">
                {step && step.of(it) >= 0 ? <>
                  <Check it={it} step={step} />
                  <button type="button" className="cal-trow-nm cal-open" aria-label={it.label} onClick={() => step.open(it)}>
                    {it.label}<small>Back {short(it.until)}</small>
                  </button>
                  <Route />
                </> : <span className="cal-trow-nm">{it.label}<small>Back {short(it.until)}</small></span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// ONE STEP'S SHEET (calendar gap 2): Mark done, Change the date, Open in your
// checklist. A new date rewrites the step's lead from the event date, so the
// checklist, Week and Month move with it; nothing new is stored. The sheet is
// the kit's one Sheet (focus in, Tab kept inside, Escape closes it only).
function StepSheet({ it, list, event, eventDate, today, step, onOpenChecklist, onOpenRoute, onClose }) {
  const [moving, setMoving] = useState(false);
  // NEXT-THROUGH (owner 12/15): the step before or after, in the rows it was opened from (the shared recipe, useSiblingNav).
  const ids = list ? list.map((x) => x.id) : [it.id];
  const nav = useSiblingNav({ ids, currentId: it.id, onGo: (id) => { const n = list && list.find((x) => x.id === id); if (n) step.open(n, list); }, noun: 'step', name: it.label, enabled: !!list });
  const [to, setTo] = useState(it.date || today);
  const when = !it.date ? ['No date yet', leadWords(it.lead)].filter(Boolean).join(' · ')
    : it.date === today ? 'Due today' : it.date < today ? 'Was due ' + dayName(it.date, { weekday: 'long', month: 'long', day: 'numeric' })
    : 'Due ' + dayName(it.date, { weekday: 'long', month: 'long', day: 'numeric' });
  const lead = (iso) => daysUntil(iso, new Date(eventDate + 'T00:00:00'));
  // The step's own row in the checklist, and the place its work is done: the step's declared target (checklistRouteFor), the one the
  // checklist and Next step read. A step with no declared target offers only the checklist row, never a guess.
  const stepId = (() => { const i = step.of(it); const t = i >= 0 ? (event.timeline || [])[i] : null; return t && t.id != null ? String(t.id) : null; })();
  const target = (() => { try { const h = stepId ? checklistRouteFor(it.label, { taskId: stepId }, event) : null; return h && h.route ? h : null; } catch { return null; } })();
  return (
    <div className="cal-stepsheet">
      <Sheet label={it.label} onDone={onClose} data-cal-step>
        {/* A sheet shows a grabber and Done (UX_12 §2), as the kit's sheets do. */}
        <div className="cal-grabber" aria-hidden="true" />
        <div className="cal-stepsheet-head">
          <h3 data-sib-heading>{it.label}</h3>
          <SiblingNav nav={nav} />
          <button type="button" className="cal-done" onClick={onClose}>Done</button>
        </div>
        <div {...nav.stageProps}>
        <p className="cal-stepsheet-when">{when}</p>
        <ul className="cal-rows">
          <li className="cal-trow">
            <button type="button" className="cal-trow-nm cal-open" onClick={() => { if (!step.toggle(it)) onClose(); }}>{it.done ? 'Mark not done' : 'Mark done'}</button>
          </li>
          {eventDate && <li className="cal-trow cal-trow-col">
            <button type="button" className="cal-trow-nm cal-open" aria-expanded={moving} onClick={() => setMoving(!moving)}>
              {it.date ? 'Change the date' : 'Give it a date'}<small>Moves it in the checklist too</small>
            </button>
            {moving && (
              <div className="cal-move">
                <label className="cal-move-label">The step’s date
                  <input type="date" value={to} max={eventDate} onChange={(e) => setTo(e.target.value)} />
                </label>
                <button type="button" className="mini" disabled={!to || to === it.date || to > eventDate}
                  onClick={() => { step.move(it, lead(to), to); onClose(); }}>Move it</button>
              </div>
            )}
          </li>}
          {target && onOpenRoute && (
            <li className="cal-trow">
              <button type="button" className="cal-trow-nm cal-open" data-cal-step-target onClick={() => { onClose(); onOpenRoute(target.route); }}>{target.label}</button>
              <Route />
            </li>
          )}
          {onOpenChecklist && (
            <li className="cal-trow">
              <button type="button" className="cal-trow-nm cal-open" onClick={() => { onClose(); onOpenChecklist(stepId); }}>Open in your checklist</button>
              <Route />
            </li>
          )}
        </ul>
        </div>
      </Sheet>
    </div>
  );
}

// HER OWN DATES (gap 17): "+ Add a date" (what, day, optional time and note),
// saved in the plan and shown everywhere, the export and feed included
// (lib/planCalendar addOwnDate). Tapping one opens it, with "Remove this date".
function AddDateSheet({ event, today, onSave, onClose }) {
  const [f, setF] = useState({ title: '', date: today, time: '', note: '', who: '' });
  // Who (optional): you, or anyone on the guest list.
  const people = (Array.isArray(event.guests) ? event.guests : []).map((g) => String((g && g.name) || '').trim()).filter(Boolean);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const patch = addOwnDate(event, f);
  const save = () => {
    if (!patch) return;
    onSave(patch, `Added ${f.title.trim()} on ${dayName(f.date, { weekday: 'long', month: 'long', day: 'numeric' })}.`);
    onClose();
  };
  return (
    <div className="cal-stepsheet">
      <Sheet label="Add a date" onDone={onClose} data-cal-add-sheet>
        <div className="cal-grabber" aria-hidden="true" />
        <div className="cal-stepsheet-head">
          <h3>Add a date</h3>
          <button type="button" className="mini" onClick={onClose}>Cancel</button>
          <button type="button" className="mini" data-cal-add-save disabled={!patch} onClick={save}>Save</button>
        </div>
        <ul className="cal-rows cal-form">
          <li className="cal-trow"><label className="cal-field">What<input type="text" value={f.title} onChange={set('title')} placeholder="Cake tasting at Sweet Crumb" /></label></li>
          <li className="cal-trow"><label className="cal-field">Day<input type="date" value={f.date} onChange={set('date')} /></label></li>
          <li className="cal-trow"><label className="cal-field">Time (optional)<input type="time" value={f.time} onChange={set('time')} /></label></li>
          {people.length > 0 && (
            <li className="cal-trow"><label className="cal-field">Who (optional)
              <select value={f.who} onChange={set('who')}>
                <option value="">You</option>
                {people.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label></li>
          )}
          <li className="cal-trow"><label className="cal-field">Note (optional)<input type="text" value={f.note} onChange={set('note')} /></label></li>
        </ul>
        <p className="cal-stepsheet-when">Saved in your plan. It shows in Today, Week and Month, and goes into your calendar app with the rest.</p>
      </Sheet>
    </div>
  );
}

function OwnSheet({ it, event, onSave, onClose }) {
  const id = it.id.replace(/^own-/, '');
  return (
    <div className="cal-stepsheet">
      <Sheet label={it.label} onDone={onClose} data-cal-own-sheet>
        <div className="cal-grabber" aria-hidden="true" />
        <div className="cal-stepsheet-head">
          <h3>{it.label}</h3>
          <button type="button" className="cal-done" onClick={onClose}>Done</button>
        </div>
        <p className="cal-stepsheet-when">{[dayName(it.date, { weekday: 'long', month: 'long', day: 'numeric' }), it.time].filter(Boolean).join(' · ')}</p>
        {it.detail ? <p className="cal-own-note">{it.detail}</p> : null}
        <ul className="cal-rows">
          <li className="cal-trow">
            <button type="button" className="cal-trow-nm cal-open" onClick={() => { onSave(removeOwnDate(event, id), `Removed ${it.label}.`); onClose(); }}>Remove this date</button>
          </li>
        </ul>
      </Sheet>
    </div>
  );
}

// A TRIP DAY'S PROGRAM (gap 13): what happens that day, by slot ("Saturday
// afternoon"), from the one schedule (lib/itinerary via the shell). Never an
// invented clock; a time shows only where she typed one. A suggested arc says so.
const SLOT_WORD = { morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' };
function Program({ program, eventDate, date }) {
  if (!program || !eventDate || !date) return null;
  const idx = daysUntil(date, new Date(eventDate + 'T00:00:00')) + 1;
  const rows = program.rows.filter((r) => r.day === idx);
  if (!rows.length) return null;
  return (
    <ul className="cal-program" data-cal-program>
      {rows.map((r, k) => (
        <li key={k}><span className="cal-program-when">{r.time || SLOT_WORD[r.slot] || 'All day'}</span>{r.title}</li>
      ))}
      {program.suggested && <li className="cal-program-note">Suggested · edit it in Your days</li>}
    </ul>
  );
}

// "Add to my calendar" (11/16/2026): the dated plan as one .ics file. On a
// phone it opens the calendar app's own "Add all" screen; on a computer it
// downloads, and the calendar app opens it.
function addToCalendar(event) {
  const blob = new Blob([calendarIcs(event)], { type: 'text/calendar;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = (String(event.name || 'plan').replace(/[’']/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'plan') + '-plan.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 4000);
  try { trackEvent(ANALYTICS.CALENDAR_ADDED, { how: 'file' }); } catch (_e) { /* counter only */ }
}

// SUBSCRIBE (owner, 11/16/2026: "need subscription calendar"): one private
// link the host's calendar app re-reads by itself. Needs a saved plan (the
// feed reads it), so a signed-out host is told so, gets no link, and gets the
// "Sign in" that instruction asks for (onSignIn).
function Subscribe({ event, signedIn, onSave, onLine, onSignIn }) {
  const [confirmOff, setConfirmOff] = useState(false);
  const code = String(event.calendarCode || '').trim();
  if (!isCalendarFeedConfigured()) return null;
  const https = calendarFeedUrl(code);
  const copy = async () => {
    try { await navigator.clipboard.writeText(https); onLine('Calendar address copied.'); }
    catch { onLine('Copy didn’t work here — press and hold the address to copy it.'); }
  };
  return (
    <div className="cal-sub" data-cal-subscribe>
      <h3 className="cal-group-label cal-group-label--first">Keep it in your calendar</h3>
      {!signedIn ? (
        <>
          <p className="grounding" data-cal-sub-signed-out style={{ margin: '0 0 var(--sp-2)' }}>Sign in and keep this plan first — your calendar app reads the saved plan.</p>
          {onSignIn && <div className="actions-row"><button className="mini" data-signin-from-sheet onClick={onSignIn}>Sign in</button></div>}
        </>
      ) : !code ? (
        <>
          <p className="grounding" style={{ margin: '0 0 var(--sp-2)' }}>Subscribe once and your calendar app keeps these dates up to date as the plan changes.</p>
          <button className="mini" data-cal-sub-on onClick={() => { onSave({ calendarCode: newCalendarCode() }, 'Calendar subscription is on.'); try { trackEvent(ANALYTICS.CALENDAR_ADDED, { how: 'subscription' }); } catch (_e) { /* counter only */ } }}>Subscribe in my calendar app</button>
        </>
      ) : (
        <>
          <div className="actions-row" style={{ flexWrap: 'wrap', margin: '0 0 var(--sp-2)' }}>
            <a className="mini" data-cal-sub-apple href={calendarWebcalUrl(code)} style={{ textDecoration: 'none' }}>Subscribe on iPhone or Mac</a>
            <button className="mini" data-cal-sub-copy onClick={copy}>Copy the address</button>
          </div>
          <p className="fam-url" data-cal-sub-url>{https}</p>
          <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>
            Google Calendar: Other calendars → From URL, then paste the address. Outlook: Add calendar → Subscribe from web.
            Calendar apps check for changes on their own schedule — Apple every few hours, Google can take up to a day.
            {' '}A subscribed calendar shows the dates; to hear its alerts on an iPhone or Mac, turn off “Remove Alerts” in that calendar’s settings.
          </p>
          {confirmOff ? (
            <div className="actions-row" style={{ marginTop: 'var(--sp-2)' }}>
              <button className="mini danger" data-cal-sub-off onClick={() => { setConfirmOff(false); onSave({ calendarCode: null }, 'Calendar subscription is off — the address won’t work anymore.'); }}>Turn it off</button>
              <button className="mini" onClick={() => setConfirmOff(false)}>Keep it on</button>
            </div>
          ) : (
            <button className="mini" style={{ marginTop: 'var(--sp-2)' }} onClick={() => setConfirmOff(true)}>Turn off the subscription</button>
          )}
        </>
      )}
    </div>
  );
}

// True from 1024px up. Module-level, so a resize never remounts the sheet.
function useWide(q = '(min-width:1024px)') {
  const ok = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const [on, setOn] = useState(() => (ok ? window.matchMedia(q).matches : false));
  useEffect(() => {
    if (!ok) return undefined;
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [q, ok]);
  return on;
}
// THE LATE MARK (owner 12/15/2026: "yellow circles can't be read"): still a ring, so late reads by shape as well as color
// (glyph audit W1), but drawn two circles deep: the amber core, and under it the same circle wider in the status ring
// token (--neu-c-led-warn-ring; in light #B06400, in dark the amber itself), so it holds on the pale well, as every
// needs-you light in the app does. One mark for the grid and the key, so they cannot differ.
function LateMark(props) {
  return (
    <svg className="gl cal-mlate" data-glyph="ring" data-tone="warn" viewBox="0 0 16 16" width={GLYPH_SIZES.dot} height={GLYPH_SIZES.dot} aria-hidden="true" focusable="false" {...props}>
      <circle className="cal-mlate-edge" cx="8" cy="8" r="5.6" /><circle className="cal-mlate-core" cx="8" cy="8" r="5.6" />
    </svg>
  );
}
// THE KEY (owner 12/15/2026: "cal needs a legend"): one row under the grid, one entry for each mark the grid can show. The
// words are statusLegend.js's (the same source as the plan tiles' status words); each swatch is drawn by the grid's own
// class, so a mark and its key cannot drift. It is a group with a name and a tab stop, so a keyboard and a screen reader find it.
const KEY_SWATCH = {
  late: <LateMark data-key-swatch="" />,
  due: <i className="cal-mdot" data-key-swatch="" />,
  today: <i className="cal-key-today" data-key-swatch="" aria-hidden="true" />,
  day: <i className="cal-key-day" data-key-swatch="" aria-hidden="true" />,
};
function MonthKey({ neu }) {
  return (
    <div className={'cal-key' + (neu ? ' neu-cal-key' : '')} role="group" aria-label="What the marks mean" tabIndex={0} data-neu-cal-key>
      <ul>
        {CALENDAR_KEY.map((k) => (
          <li key={k.kind} data-key-kind={k.kind}>
            {k.kind === 'more'
              ? <span className="cal-more" data-key-swatch="" data-key-word="">{k.word}</span>
              : <>{KEY_SWATCH[k.kind]}<span data-key-word="">{k.word}</span></>}
            <span data-key-says=""> {k.kind === 'more' ? '' : '· '}{k.says}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A plate on a big screen (the rail's, the month's); on a phone, or off the flag, it is not there and its children stand as before.
function Cols({ on, children }) { return on ? <div className="neu-cal-cols" data-neu-cal-cols ref={publishMonthNeed}>{children}</div> : <>{children}</>; }
// THE MONTH IS WHOLE BEFORE ANYTHING UNDER IT (owner 12/30/2026, iPad sideways in a browser: "why doesn't it fit"). What the month and the key to its
// marks need is the one thing CSS cannot know (five weeks or six, a key of one line or three), so it is measured here and published on the two plates
// as --neu-month-need; neu-vp-ch.css never gives the plates less. Offsets, not rects: the sheet may still be sliding in. Stable, as publishPinnedHeight is.
function publishMonthNeed(cols) {
  const plate = cols && cols.querySelector('[data-neu-cal-month-plate]');
  const key = plate && plate.querySelector('[data-neu-cal-key]');
  if (!key) return undefined;
  const put = () => {
    const top = key.offsetParent === plate ? key.offsetTop : key.offsetTop - plate.offsetTop;
    cols.style.setProperty('--neu-month-need', Math.ceil(top + key.offsetHeight + (parseFloat(getComputedStyle(plate).paddingBottom) || 0)) + 'px');
  };
  put();
  if (typeof ResizeObserver === 'undefined') return undefined;
  const ro = new ResizeObserver(put);
  for (const el of plate.querySelectorAll('.cal-nav, [data-neu-cal-today], [data-cal-month], [data-neu-cal-key]')) ro.observe(el);
  return () => ro.disconnect();
}
function Plate({ on, cls, children, ...rest }) { return on ? <div className={'neu-cal-plate ' + cls} {...rest}>{children}</div> : <>{children}</>; }

export default function CalendarSheet({ event, forecast = null, onOpenChecklist, signedIn = false, onSave, onLine = () => {}, onSignIn, onToggleStep, onMoveStep, onOpenDate, program: theProgram = null, questionsWaiting = 0, onOpenGuests, onOpenRoute = null, startDate = null, startLate = null, onDone = null }) {
  const today = localISO(getToday());
  const program = isCalledOff(event) ? null : theProgram;   // off: no run of day, in Today, Week or a picked day
  const { items, undatedItems } = useMemo(() => calendarItems(event), [event]);
  const noDate = undatedItems.filter((x) => !x.done);
  const byDate = useMemo(() => {
    const m = {};
    for (const it of items) (m[it.date] = m[it.date] || []).push(it);
    return m;
  }, [items]);
  // `startDate`: the day a rail bead outside the Calendar was pressed on; the Calendar opens on that day's list, in Month.
  const [viewPick, setView] = useState(() => (startDate ? 'month' : readView()));
  // A calendar step is a checklist row: its index in the plan's timeline.
  const [opened, setOpened] = useState(null);
  const [openedList, setOpenedList] = useState(null);
  const [adding, setAdding] = useState(false);
  // The month grid is optional in the depth look (owner 12/10 9:00): the rail leads; a key shows the month.
  const [monthGrid, setMonthGrid] = useState(false);
  // The Late list folds in the depth look when it is long (owner screenshot 12/9 13:09: "collapse"): null is that rule, else her tap.
  const [lateOpen, setLateOpen] = useState(null);
  const neuCal = neuOn(typeof window !== 'undefined' ? window.location.search : '');
  // ON A LAPTOP OR A LANDSCAPE IPAD (canvas CL-D / CL-IL) the month and the rail stand side by side, so there is no "Show the
  // month" key to find and no Today / Week / Month switch: the month is always there. The phone keeps its own switch.
  const wide = useWide();
  const view = neuCal && wide ? 'month' : viewPick;
  const step = onToggleStep ? {
    of: (it) => (it && it.kind === 'task' ? (event.timeline || []).findIndex((t) => t && stepItemId(t) === it.id) : -1),
    // A tick: every step, and the details send ("Marked sent by you", with the shell's Undo).
    can: (it) => step.of(it) >= 0 || (!!onSave && !!it && it.id === DETAILS_SEND_ID),
    toggle: (it) => {
      if (onSave && it.id === DETAILS_SEND_ID) return onSave(markDetailsSent(event, new Date().toISOString()), 'Marked sent by you.');
      const i = step.of(it); return i >= 0 && onToggleStep(i);
    },
    move: (it, lead, iso) => { const i = step.of(it); if (i >= 0 && onMoveStep) onMoveStep(i, lead, iso); },
    // `list`: the rows the host tapped it from, in the order shown (Late, Today, Rest of this week): next-through follows them.
    open: (it, list) => { setOpened(it); setOpenedList(Array.isArray(list) ? list : null); },
  } : null;
  const [anchor, setAnchor] = useState(() => startDate || (event.date && event.date < today ? event.date : today));
  const [picked, setPicked] = useState(anchor);
  const pick = (v) => { setView(v); try { localStorage.setItem(VIEW_KEY, v); } catch { /* a convenience only */ } };
  const move = (n) => { const a = shiftAnchor(anchor, view, n); setAnchor(a); if (view === 'month') setPicked(a); };
  // Coming from Today, Week and Month open on today's week or month (what the
  // old "Today" jump did).
  const choose = (v) => { if (view === 'today' && v !== 'today') { setAnchor(today); setPicked(today); } pick(v); };
  // LATE IS LISTED, NOT ONLY COUNTED (owner, 11/18/2026: 8 late steps counted on past days and no list below). Every late row is
  // here, oldest first, with its date, in Week and Month, drawn as any row is: ticked or opened where it is shown (12/29/2026).
  const late = useMemo(() => lateItems(items, today), [items, today]);
  const lateShown = lateOpen ?? late.length <= LATE_SHOWN;
  // "N LATE" LANDS ON THE OLDEST LATE ROW (owner report 12/29/2026: it opened today, which held nothing). It shows the list, open,
  // and puts the focus on its first row. Not saved as her view.
  const jumpLate = () => { setView('month'); setLateOpen(true); focusLanding(['[data-calendar] [data-cal-late] button.cal-open']); };
  useEffect(() => { if (startLate) jumpLate(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startLate]);

  return (
    <div data-calendar data-month-grid={neuCal && (monthGrid || wide) ? '' : undefined}>
      {/* THE STRONG HEADLINE (owner, 11/29/2026; UX_12 §4): late, else due today,
          else this week, from calendarToday (the Today view's own groups). */}
      {(() => { const h = calendarHeadline(event); return (
        <div className={'cal-headline' + (neuCal ? ' neu-cal-head' : '')} data-section-headline>
          <Eyebrow>{h.label}</Eyebrow>
          <BigValue>{h.figure}</BigValue>
          {h.sub ? <GuideLine>{h.sub}</GuideLine> : null}
        </div>
      ); })()}
      {/* THE CALENDAR RAIL (P3 = concept C4, owner-approved 12/8; ?neu=1): one
          rail, distance is time; a bead opens its day in the Month view. */}
      <Cols on={neuCal && wide}>
      <Plate on={neuCal && wide} cls="is-rail" data-neu-cal-rail-plate>
      {neuCal && wide && (
        <div className="neu-cal-ph">
          <div className="neu-cal-pt"><h2 className="neu-cal-h">Your plan by date</h2><p className="neu-cal-s">Nearer days get more room</p></div>
        </div>
      )}
      {neuOn(typeof window !== 'undefined' ? window.location.search : '') && (
        <NeuCalendarRail off={isCalledOff(event)} items={items} today={today} eventDate={event.date || null} dayName={dayName} onLate={jumpLate}
          startLabel={clockShort(event.startTime) || null}
          onOpen={(d) => { setAnchor(d); setPicked(d); pick('month');
            // On a phone the day's steps sit below the fold: bring them up once the list has the day.
            setTimeout(() => { try { const el = document.querySelector('[data-calendar] [data-cal-picked]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* the list is still there */ } }, 120);
            // And the day's first row that opens something takes the focus, so the bead lands on the item (click audit 12/18/2026).
            focusLanding(['[data-calendar] [data-cal-picked] button.cal-open']); }} />
      )}
      <div className="cal-bar">
        <div className="cal-toggle" role="group" aria-label="Calendar view">
          {[['today', 'Today'], ['week', 'Week'], ['month', 'Month']].map(([v, l]) => (
            <button key={v} className={'mini' + (view === v ? ' on' : '')} aria-pressed={view === v} onClick={() => choose(v)}>{l}</button>
          ))}
        </div>
        {view !== 'today' && anchor !== today && <button className="mini" data-cal-back onClick={() => { setAnchor(today); setPicked(today); }}>This {view}</button>}
        {neuCal && <button type="button" className="mini neu-cal-grid" data-cal-grid aria-pressed={monthGrid} onClick={() => { setMonthGrid((v) => !v); pick('month'); }}>{monthGrid ? 'Hide the month' : 'Show the month'}</button>}
        {onSave && <button className={'mini' + (neuCal ? ' neu-cal-add' : '')} data-cal-add aria-label="Add a date" onClick={() => setAdding(true)}>+ Add a date</button>}
      </div>
      </Plate>
      <Plate on={neuCal && wide} cls="is-month" data-neu-cal-month-plate>
      {/* NO DATE YET (gaps 8 and 11): the steps are named, in order, with their
          lead, and each opens its step. With no event date, she is asked for
          one first: every step's day counts back from it. */}
      {!event.date && (
        <div className="cal-notice" data-cal-pick-date>
          <span><strong>Pick your date first.</strong> Every step’s day counts back from it.</span>
          {onOpenDate && <button type="button" className="mini" onClick={onOpenDate}>Set the date</button>}
        </div>
      )}
      {/* THE DATE POLL (gap 12): while it is open, the ranges she offered guests,
          each with how many said it works (lib/datePoll, the guests' own ticks).
          A tap opens Date & time, where "Use these dates" is. */}
      {(() => {
        if (datePollSettled(event)) return null;
        const poll = datePollTally(event);
        if (!poll.rows.length) return null;
        const top = Math.max(...poll.rows.map((r) => r.count));
        return (
          <section className="cal-group" data-cal-poll>
            <h3 className="cal-group-label">Dates you offered guests</h3>
            <ul className="cal-rows">
              {poll.rows.map((r) => (
                <li key={r.id} className="cal-item cal-trow" data-kind="poll">
                  <button type="button" className="cal-trow-nm cal-open" disabled={!onOpenDate} onClick={onOpenDate}>
                    {r.label}<small>{poll.asked ? `${r.count} of ${poll.asked} said it works` : 'Guests answer on the invite'}</small>
                  </button>
                  {top > 0 && r.count === top && <span className="cal-tag cal-most">Most</span>}
                  {onOpenDate && <Route />}
                </li>
              ))}
            </ul>
          </section>
        );
      })()}
      {noDate.length > 0 && (
        <section className="cal-group" data-cal-undated>
          <h3 className="cal-group-label">{event.date ? `No date yet · ${noDate.length}` : 'Your steps, in order'}</h3>
          <ul className="cal-rows">
            {noDate.map((it) => (
              <li key={it.id} className="cal-item cal-trow cal-task" data-kind="task">
                {step && step.of(it) >= 0 ? <>
                  <Check it={it} step={step} />
                  <button type="button" className="cal-trow-nm cal-open" aria-label={it.label} onClick={() => step.open(it, noDate.filter((x) => step.of(x) >= 0))}>
                    {it.label}{leadWords(it.lead) ? <small>{leadWords(it.lead)}</small> : null}
                  </button>
                  <Route />
                </> : <span className="cal-trow-nm">{it.label}{leadWords(it.lead) ? <small>{leadWords(it.lead)}</small> : null}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {view === 'today' ? <TodayView event={event} forecast={forecast} step={step} program={program} questionsWaiting={questionsWaiting} onOpenGuests={onOpenGuests} onRoute={onOpenRoute} /> : <>
      <div className="cal-nav">
        <button className="mini" aria-label={view === 'month' ? 'Previous month' : 'Previous week'} onClick={() => move(-1)}><Glyph name="chevron" size={GLYPH_SIZES.lead} back /></button>
        <strong className="cal-range" data-cal-range aria-live="polite">{rangeLabel(anchor, view)}</strong>
        <button className="mini" aria-label={view === 'month' ? 'Next month' : 'Next week'} onClick={() => move(1)}><Glyph name="chevron" size={GLYPH_SIZES.lead} /></button>
      </div>
      {neuCal && wide && (
        <p className="neu-cal-s neu-cal-today" data-neu-cal-today>
          Today · {dayName(today, { weekday: 'short', month: 'short', day: 'numeric' })}
          {daysToGo(event, today) > 0 ? ' · ' + countOf(daysToGo(event, today), 'day') : ''}
        </p>
      )}

      {late.length > 0 && (
        <div className="cal-late" data-cal-late>
          {neuCal
            ? <h3 className="cal-group-label"><button type="button" className="neu-late-fold" aria-expanded={lateShown} data-cal-late-fold onClick={() => setLateOpen(!lateShown)}>Late · {late.length}<Glyph name="chevron" size={GLYPH_SIZES.dot} /></button></h3>
            : <h3 className="cal-group-label">Late · {late.length}</h3>}
          {(!neuCal || lateShown) && <ul className="cal-items">
            {late.map((it) => <Item key={'late-' + it.id} it={it} step={step} onRoute={onOpenRoute} dated />)}
          </ul>}
        </div>
      )}

      {view === 'week' ? (
        <ol className="cal-week" data-cal-week>
          {weekDays(anchor).map((d) => (
            <li key={d} className={'cal-day' + (d === today ? ' is-today' : '')} data-date={d}>
              <div className="cal-day-head">
                <span>{dayName(d, { weekday: 'short' })}</span>
                <span className="cal-day-num">{dayName(d, { month: 'short', day: 'numeric' })}</span>
                {d === today && <span className="cal-today">Today</span>}
              </div>
              {(byDate[d] || []).length
                ? <ItemList key={d} items={byDate[d]} forecast={forecast} step={step} onRoute={onOpenRoute} />
                : <p className="cal-empty">Nothing due</p>}
              <Program program={program} eventDate={event.date} date={d} />
            </li>
          ))}
        </ol>
      ) : (
        <>
          <div className="cal-month" role="grid" aria-label={rangeLabel(anchor, 'month')} data-cal-month>
            <div className="cal-row cal-dow" role="row">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => <span key={i} role="columnheader" aria-hidden="true">{w}</span>)}
            </div>
            {monthWeeks(anchor).map((wk, i) => (
              <div className="cal-row" role="row" key={i}>
                {wk.map((c) => {
                  const its = byDate[c.date] || [];
                  const hasEvent = its.some((x) => x.kind === 'event');
                  const m = monthDayMarks(its);
                  const late = lateItems(its, today).length;
                  return (
                    <button key={c.date} role="gridcell" type="button" data-date={c.date}
                      className={'cal-cell' + (c.inMonth ? '' : ' is-out') + (c.date === today ? ' is-today' : '') + (c.date === picked ? ' is-picked' : '') + (hasEvent ? ' has-event' : '')}
                      aria-label={dayName(c.date, { weekday: 'long', month: 'long', day: 'numeric' }) + (c.date === today ? ', today' : '') + (hasEvent ? ', the day' : '') + (its.length ? `, ${its.length} item${its.length === 1 ? '' : 's'}${late ? `, ${late} late` : ''}` : ', nothing due')}
                      aria-pressed={c.date === picked} onClick={() => setPicked(c.date)}>
                      <span className="cal-num">{Number(c.date.slice(8))}</span>
                      {/* One mark per thing due, up to three, then +N. Late is a RING where a normal
                          day has a dot, in amber (owner, 11/29/2026; glyph audit W1): amber and the
                          muted dot measure 1.39:1 in light and 1.17:1 in dark, so color alone never
                          told them apart. The ring is 12px, the dots row's own height. The cell's
                          label says "N late" for a screen reader (the marks are aria-hidden).
                          Dots only at every width, the iPad too: the picked day's items are
                          listed in full under the grid (owner, 12/6/2026, option C). */}
                      {m.count > 0 && (
                        <span className="cal-dots" aria-hidden="true" data-cal-dots={m.count}>
                          <span className="cal-mrow">{m.dots.map((d, k) => (d.late
                            ? <LateMark key={k} />
                            : <i key={k} className="cal-mdot" />))}</span>
                          {m.more > 0 && <span className="cal-more">+{m.more}</span>}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {neuCal && <MonthKey neu />}
          <div className="cal-picked" data-cal-picked>
            <h3 className="cal-group-label">{dayName(picked, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
            {(byDate[picked] || []).length
              ? <ItemList key={picked} items={byDate[picked]} forecast={forecast} step={step} onRoute={onOpenRoute} />
              : <p className="cal-empty">Nothing due that day.</p>}
            <Program program={program} eventDate={event.date} date={picked} />
          </div>
        </>
      )}
      </>}
      </Plate>
      </Cols>

      {/* THE DEPTH LOOK'S FOOT (owner 12/10, "how can we improve workflow"):
          one way out, the one that stays true. Subscribing keeps her calendar
          app in step as the plan moves; the one-time file is a quiet second. */}
      {neuCal ? (
      <div className="cal-foot neu-cal-foot" data-neu-cal-foot>
        {onSave && <Subscribe event={event} signedIn={signedIn} onSave={onSave} onLine={onLine} onSignIn={onSignIn} />}
        {items.length > 0 && (
          (onSave && isCalendarFeedConfigured())
            ? <button type="button" className="neu-cal-once" data-cal-ics onClick={() => addToCalendar(event)}>Or download a one-time copy</button>
            : <button type="button" className="mini" data-cal-ics onClick={() => addToCalendar(event)}>Add to my calendar</button>
        )}
        <p className="grounding neu-cal-source" style={{ margin: 0 }}>{tripWord(event, 'calendarSource', 'Every date here comes from your plan, or one you added. Change it there and it moves here.')}</p>
        {/* THE WAY OUT ON A LANDSCAPE IPAD (dead-ends audit F8, 12/14/2026): from 1024 the sheet's handle and Done are hidden (the
            sidebar is the exit), and a touch screen has no Escape. This Done is drawn only there; below 1024 the sheet's own head has one. */}
        {onDone && <button type="button" className="neu-cal-donekey" data-cal-done onClick={onDone}>Done</button>}
      </div>
      ) : (
      <div className="cal-foot">
        <p className="grounding" style={{ margin: 0 }}>
          {tripWord(event, 'calendarSourceShort', 'From your plan, and dates you added — change it there and it moves here.')}
        </p>
        {items.length > 0 && (
          <>
            <button className="mini" data-cal-ics onClick={() => addToCalendar(event)}>Add to my calendar</button>
            <p className="grounding" style={{ margin: 0 }}>
              Puts the event day and every open step into Apple, Google or Outlook Calendar. It’s a one-time copy — if the plan changes, add it again.
              {' '}Each step rings at 9:00 AM on its day in Apple Calendar; Google Calendar keeps the dates but not the alerts.
            </p>
          </>
        )}
        {onSave && <Subscribe event={event} signedIn={signedIn} onSave={onSave} onLine={onLine} onSignIn={onSignIn} />}
        {onOpenChecklist && <button className="mini" onClick={onOpenChecklist}>Open the checklist</button>}
      </div>
      )}
      {opened && step && opened.kind !== 'own' && (
        <StepSheet key={opened.id} it={opened} list={openedList} event={event} eventDate={event.date} today={today} step={step} onOpenChecklist={onOpenChecklist} onOpenRoute={onOpenRoute} onClose={() => setOpened(null)} />
      )}
      {opened && opened.kind === 'own' && onSave && (
        <OwnSheet key={opened.id} it={opened} event={event} onSave={onSave} onClose={() => setOpened(null)} />
      )}
      {adding && onSave && <AddDateSheet event={event} today={today} onSave={onSave} onClose={() => setAdding(false)} />}
    </div>
  );
}
