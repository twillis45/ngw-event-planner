// ─── THE DAY, ITS OWN FILE (Wave 3 session 1, commit 1; spec frozen 12/1/2026,
// https://claude.ai/artifact/5MHXNhAFhAFAgD52p8v6Ev, §4e "Size" and §5).
// Moved AS IS out of HostShellV2.jsx: the live branch, the preview branch, and
// the builders only The Day reads (the pencil offer, the alert router, the
// handled whispers, the moment suggestion, the reminders row, the day-of list).
// No behavior change. What the rest of the shell also reads stays there and
// comes in as props (dayState's reads, the run-of-show writers, the day crew,
// the weather card the day-before plan shares).

import NeuDayDial, { momentName } from './NeuDayDial.jsx';
import { STATUS } from './statusLegend.js';
import { REMINDERS_LABEL } from './RemindersSheet.jsx';
import { clock12, clock24 } from '@app/lib/clock';
import { announce } from './neuAnnounce.js';
import NeuScreenOff from './NeuScreenOff.jsx';
import NeuDayMorning from './NeuDayMorning.jsx';
import { NeuBoard, NeuDayList, useMatch } from './NeuVpDay.jsx';
import { neuOn, railBeads, lateCount, TRIP_PHASE_LABEL } from './neuMode.js';
import { calendarItems, leadWords, stepItemId } from '@app/lib/planCalendar';
import { stepOfAction } from '@app/lib/actionReason';
import { localISO, getToday } from '@app/lib/dates';
import { Glyph } from './glyphs';
import { useCallback, useEffect, useMemo, useRef, useState, Fragment } from 'react';
import ContactLink, { contactHref } from './ContactLink.jsx';
import ContactActions from './ContactActions.jsx';
import { vendorMessage } from '@app/lib/vendorMessages';
import { contactOf, vendorPhone } from '@app/lib/contactOf';
import { ASK_COMPACT, CtaRow, Eyebrow, Grounding } from './parity/askKit';
import { DAY_COMPLETE_COPY } from '@app/lib/dayOfCopy';
import { SCHEDULE_WORD, THE_SCHEDULE } from '@app/lib/scheduleWords';
import { addMomentEdit, dayOfGroups, dayOfList, dayOfTickEdit, editWithinRun, vendorArrivalEdit } from '@app/lib/dayOfEdits';
import { coversWithWord } from '@app/lib/confirmedCovers';
import { dayOfHero } from '@app/lib/dayOfHero';
import { draftHelperBrief, draftParkingInstructions } from '@app/lib/doItForMe';
import { expectedHeadroom } from '@app/lib/budgetCopy';
import { hasDayReminders } from './RemindersSheet.jsx';
import { hostRosRows, playbookDuringCues, rosSuggestions, withheldPlaybookBeats } from '@app/lib/playbooks';
import { incidentPlanFor } from '@app/lib/knowledge/incidentContext';
import { rowMin, holdsForClock } from '@app/lib/dayAlerts';
import { parseStartMinutes, startTimeFieldWords } from '@app/lib/eventWhen';
import { arrivalWords } from '@app/lib/arrivalWords';
import { proposeStartTime, startTimeIsConfirmed } from '@app/lib/startTime';
import { startTimeReading } from '@app/lib/startTimeFieldsToPersist';
import { suggestableMoments } from '@app/lib/momentLibrary';
import { partPath } from '@app/lib/partPath';
import { runOfShowSource } from '@app/lib/runOfShowSource';
import NeuIncidentPlan from './NeuIncidentPlan.jsx';
import { DAY_PART, DAY_OF_LIST_LABEL, dayPathState, dayMoments, cueDoneLabel, dayStartQuestion, daySpine } from '@app/lib/partPathsDay';
import { savedTimeOf, timeWordOf } from '@app/lib/vendorKinds';

export default function DayPage(props) {
  const {
    SheetHero, cueMins, cuesAfterNow, dayAlerts, dayAllDone, dayHelpers, dayIdx, dayStarted, dayView,
    dayWeatherCard, dayofDoneOpen, dayofHidden, days, doorsOpen, elegantMode, event, eventIsTheHostsOwn,
    feedback, fmt12h, partsNew, foodPlan, guests, isPast, liveDay, money, moveRosRow, nowActive, nowCue, nowMin,
    nudgeFor, openCues, openDraft, outdoor, patchEvent, profile, ros, rosBasis, rosDragId, rosNudge,
    rosOverId, rosOverlaps, rosRowFromPoint, rosState, rowEnter, setDayIdx, setDayView, setDayofDoneOpen,
    setDayofHidden, setRosDragId, setRosOverId, setSheet, setTimeEditIds, solemn, stage, timeEditIds, toast,
    toggleTask, ttHead, headerMenu, vf, writeRosCue, writeStartTime, wx, shellTabs, goAfter,
    nextAsk, queue, onDate
  } = props;
  // SCREEN OFF (canvas 07 Screensaver; owner 12/9 2:20 PM): behind ?neu=1. A key under the dial turns it on; on the
  // day itself it also comes on after two minutes with no touch, so a phone left on the table shows the clock and
  // what's next. Any touch or key wakes it.
  const neuDay = neuOn(typeof window !== 'undefined' ? window.location.search : '');
  const [screenOff, setScreenOff] = useState(false);
  // The day stood up as a board (NeuVpDay.jsx): it is looked at, not touched, so the two-minute clock never covers it.
  const [board, setBoard] = useState(false);
  const leaveBoard = useCallback(() => setBoard(false), []);
  // From 768px up the whole day is a list beside the dial (NeuDayList): a tap on a moment turns the dial, so the dial's own
  // beads and its Earlier / Later row step aside (the beads were 5px marks, not controls).
  const stageWide = useMatch('(min-width:768px)');
  // THE LIVE DAY IS THE DIAL (canvas TD5; owner 12/9 9:26 PM "Yes … canvas parity in preview"): behind ?neu=1,
  // once the doors are open and a moment is on, the dial leads with the moment inside it, one lit Done key under
  // it and the next two moments; the rest of the day (the full list, the crew, If something goes wrong) folds
  // under "More for today". Same records and the same Done write as the now card: one day, one answer.
  const neuLive = neuDay && !!liveDay && !!doorsOpen && !!nowCue && !dayAllDone;
  const [neuMore, setNeuMore] = useState(false);
  const [neuListAll, setNeuListAll] = useState(false);
  const [guideOpen, setGuideOpen] = useState(-1);
  const [morningOpen, setMorningOpen] = useState(false);
  // MORE FOR TODAY AS A SHEET (canvas TA1): on the live day the key opens a bottom sheet over the day; the inline
  // fold (neuMore) stays for the rest of the page, reached from the sheet's last row.
  const [neuSheet, setNeuSheet] = useState(false);
  // The dial turns on the live day too (owner screenshot 12/9 9:50 PM: "Dial is not moving"): turn it to look at any
  // moment; Done always acts on the moment that is on, and "Back to now" (or the next moment coming on) returns it.
  const [liveIdx, setLiveIdx] = useState(null);
  // A moment's vendor, and Call and Text for them, in both looks (G6-C5).
  const vendorOfCue = (r) => (r && (event.vendors || []).find(x => x && (x.id === r.vendorId || (r.vendorName && x.name === r.vendorName)))) || null;
  const cueKeys = (r) => {
    const v = vendorOfCue(r);
    const who = v && contactOf(event, { kind: 'vendor', id: v.id });
    return who && who.phone ? <ContactActions who={who} kinds={['call', 'text']} data-cue-contact role="group" aria-label={v.name || v.category} /> : null;
  };
  const nowId = nowCue ? nowCue.id : null;
  useEffect(() => { setLiveIdx(null); }, [nowId]);
  // STAND IT UP (canvas BG1/BG2) and the Return key (canvas TD5-D "marks it done"): on a big screen only. The board is the
  // day stood on the counter; Return marks the moment that is on, but never while a key, link or field has the focus
  // (Return already means something there).
  const markDoneRef = useRef(null);
  useEffect(() => {
    if (!neuLive || board) return undefined;
    const key = (e) => {
      if (e.key !== 'Enter' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
      if (e.repeat) return;   // a held Return is one press: it marked a step per repeat, so holding it ran through the day (reviewer 12/12)
      if (typeof window === 'undefined' || window.innerWidth < 1024) return;
      const t = e.target;
      if (t && t.closest && t.closest('button, a, input, textarea, select, summary, [role="button"], [role="dialog"], [contenteditable]')) return;
      if (markDoneRef.current) { e.preventDefault(); markDoneRef.current(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [neuLive, board]);
  // THE MORNING (canvas TD4): before the doors, the page is the handled chips, the weather, Before guests arrive and
  // what's up first. The path, the reminders row, the nudge and the moment suggestion wait under More for today.
  const neuMorning = neuDay && !!liveDay && !doorsOpen && !dayAllDone;
  const neuShut = (neuLive || neuMorning) && !neuMore;
  // THE MORNING AS ITS OWN COMPONENT (canvas TD4; owner 12/16/2026): NeuDayMorning draws the head, the chips, the weather card, the list and the lit key;
  // once a moment is opened (morningOpen) the dial view below takes over, as before.
  const neuMorningPage = neuMorning && !morningOpen;
  // THE OPENED MOMENT IS THE LIVE DAY'S OWN STAGE (owner 12/30/2026, iPad sideways: "It's there but doesn't fit the viewport"): the one-line head, the dial and its
  // Done key lead the page; the chips, the weather and the list follow it instead of standing on top of it.
  const neuOpened = neuMorning && !!nowCue && morningOpen;
  // AS IT RAN (canvas TD11): after the day, the count of moments checked off leads, in plain words, with one lit key
  // to After ("How it landed"). The walk-through and the dial stay below to look back through.
  const neuPast = neuDay && !!isPast && Array.isArray(ros) && ros.filter(Boolean).length > 1;
  // ALL CLEAR (canvas TD7): the dial full, the thank-you, Walk it again and On to After.
  const neuClear = neuDay && !!liveDay && !!dayAllDone && Array.isArray(ros) && ros.length > 1;
  const wake = useCallback(() => setScreenOff(false), []);
  // THE SCREEN, HER CHOICE (owner 12/11 04:38 on the lone "Screen off" key: "Need more of screen off options"): three
  // keys, each one something the phone really does. Clock now (the screen-off face), Clock when idle (the two-minute
  // switch below, on unless she turns it off) and Keep screen on (Screen Wake Lock while The Day is open, where the
  // browser allows it; where it doesn't, the key says so and stays off). Both choices stay on this phone.
  const readPref = (k, d) => { try { const v = window.localStorage.getItem(k); return v == null ? d : v === '1'; } catch { return d; } };
  const [autoClock, setAutoClock] = useState(() => readPref('ngw.day.autoClock', true));
  const [keepAwake, setKeepAwake] = useState(() => readPref('ngw.day.keepAwake', false));
  const canWake = typeof navigator !== 'undefined' && !!navigator.wakeLock;
  const savePref = (k, v) => { try { window.localStorage.setItem(k, v ? '1' : '0'); } catch { /* this phone only */ } };
  useEffect(() => {
    if (!neuDay || !keepAwake || !canWake || screenOff) return undefined;
    let lock = null; let gone = false;
    const take = async () => { try { if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); if (gone && lock) lock.release(); } catch { /* not here */ } };
    take();
    document.addEventListener('visibilitychange', take);
    return () => { gone = true; document.removeEventListener('visibilitychange', take); try { lock && lock.release(); } catch { /* fine */ } };
  }, [neuDay, keepAwake, canWake, screenOff]);
  useEffect(() => {
    if (!neuDay || !liveDay || screenOff || !autoClock || board) return undefined;
    let t = 0;
    const arm = () => { clearTimeout(t); t = setTimeout(() => setScreenOff(true), 120000); };
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, arm, { passive: true, capture: true }));
    arm();
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, arm, { capture: true })); };
  }, [neuDay, liveDay, screenOff, autoClock, board]);
  // THE DAY'S TOP ROW (owner-approved renders 12/4/2026; UX_12 §4): on the
  // phone's new shell The Day opens with its large title, like every section,
  // below the round Search button's own row (HostShellV2, data-phone-search),
  // as on the other three tabs.
  // THE DAY'S HEAD IN THE DEPTH LOOK (canvas TD1/TD2): the date and how far off it is, small, over the large title.
  const neuHeadEl = (shellTabs && neuDay && event.date) ? (
    <div className="day-head neu-day-head" data-day-head>
      <p className="neu-day-eyebrow" data-neu-day-eyebrow>
        {new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        {' · '}{isPast ? 'as it ran' : (days > 0 ? (days === 1 ? 'tomorrow' : days + ' days') : 'preview')}
      </p>
      <h2 className="day-title">The Day</h2>
    </div>
  ) : null;
  const dayHead = shellTabs ? <div className="day-head" data-day-head><h2 className="day-title">The Day</h2></div> : null;
  // The live day's path folds to one row; it opens in place (?parts=new).
  const [pathOpen, setPathOpen] = useState(false);
  // After the doors open the day-of card steps aside; its path step still opens it (?parts=new).
  const [listAfterDoors, setListAfterDoors] = useState(false);
  // WHEN IT'S SETTLED (owner, 12/2/2026: "Do the recommended"): a finished
  // day-of list is one line that a tap reopens (?parts=new).
  const [dayofSettledOpen, setDayofSettledOpen] = useState(false);
  // THE DAY'S PENCIL OFFER, ONCE: an untimed day proposes a start (or asks her to
  // confirm ours). Read by the offer card and by the walk-through's button, which
  // steps down to soft while the offer is up — one lit button on The Day (owner,
  // 11/22/2026, "One lit button on the day"; audit 2 lane F P2-1).
  const dayPencilOffer = (() => {
    if (isPast || ros.some(r => r && r.time)) return null;
    let prop = null; try { prop = proposeStartTime(event, wx); } catch (_e) { prop = null; }
    const derived = String(event.startTimeSource || '') === 'derived' && String(event.startTime || '').trim();
    return (prop || derived) ? { prop, derived } : null;
  })();
  const alertSheet = (a) => {
    const to = String(a.navTo || '');
    const vm = /^(?:ov|confirm|pay)-(.+)$/.exec(String(a.id || ''));
    if (/arrivals|vendors/i.test(to)) { setSheet({ kind: 'vendors', focus: vm ? vm[1] : null }); return; }
    if (/guests/i.test(to)) { setSheet({ kind: 'guests' }); return; }
    if (/task/i.test(to)) { setSheet({ kind: 'tasks', focus: null }); return; }
    if (/communication/i.test(to)) { toast('Approvals live in the app’s messages — not wired here yet.'); return; }
    // ── "See the day plan" WAS A DEAD BUTTON (found by driving it, 2026-07-28) ──
    // This case was a comment and nothing else: "we're already looking at it."
    // The premise was half-true and the behaviour was wrong. On the live day the
    // host IS on the day board — but the schedule is below the fold, and the
    // nudge's own route says `focusField: 'ros-now'`, an anchor that existed
    // NOWHERE in the shell. So a real click did nothing at all, silently, which
    // is exactly the class "Glyph only when it navigates" exists to prevent.
    // The anchor is now on the now-card; take her to it.
    if (typeof document !== 'undefined') {
      const el = document.getElementById('ros-now');
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    }
    toast('The day plan is below.');
  };
  // Handled whispers — ONLY facts the data proves (original Focus semantics).
  const dayWhispers = useMemo(() => {
    if (!liveDay) return [];
    const w = [];
    // "Confirmed" only for replies (lib/confirmedCovers.coversWithWord, cause 3, P1-5).
    const cw = coversWithWord(event);
    if (cw.n > 0 && cw.word === 'confirmed') w.push(cw.n + ' confirmed');
    else if (guests) w.push('planned for ' + guests);
    if (foodPlan && foodPlan.itemCount > 0 && foodPlan.boughtCount >= foodPlan.itemCount) w.push('food shopped');
    { const r = expectedHeadroom(money); if (r != null && r >= 0) w.push('budget on plan'); }
    if (outdoor && String(event.rainPlan || '').trim()) w.push('rain backup set');
    return w.slice(0, 4);
  }, [liveDay, event, foodPlan, money.planned, money.expected, outdoor, guests]);
  // THE DAY-OF LIST, ON THE DAY TOO (owner, 11/26/2026: on Thanksgiving morning the
  // nine checks were gone). It lived only in the before-the-day view, so the list
  // "the host clears the morning of" disappeared on that morning. One renderer,
  // both views.
  // A MOMENT WORTH A SPOT (owner, 11/26/2026: "little moments like when to take
  // pictures"). Offered on the day only until now, when there is no time left to
  // plan it; the before-the-day view offers it too. Every type has its own
  // moments (momentLibrary; theDayCoversEveryType).
  const momentSuggestion = () => {
                let sugg = [];
                try { sugg = suggestableMoments(event.type, ros) || []; } catch { sugg = []; }
                if (!sugg.length) return null;
                const m = sugg[0];
                return (
                  <div className={'later-row' + (neuDay ? ' neu-day-suggest' : '')} data-day-suggest style={neuDay ? undefined : { marginTop: 14, marginBottom: 'var(--sp-2)' }}>
                    <span className="t" style={{ color: 'var(--carbon-muted)', fontWeight: 550, fontSize: 'var(--t-row-sub)' }}>
                      Worth a spot on the schedule: {m.label || m.title || m.name}
                    </span>
                    <button className="mini" onClick={() => {
                      try {
                        // lib/dayOfEdits addMomentEdit (B7, 11/26/2026), the add:
                        // the WHOLE effective run plus the
                        // moment, rosEdited (WAVE-B's ownership rule). It used to
                        // append to today's rows, which on a trip saved over the
                        // other days.
                        const ed = addMomentEdit(event, m);
                        if (ed) patchEvent(ed.patch, ed.msg);
                      } catch { toast('Couldn’t add it.'); }
                    }}>Add it</button>
                  </div>
                );
  };
  // REMINDERS IN HER CALENDAR on The Day (owner, 11/26/2026; the calendar
  // renders, 11/29/2026, gap 4): one row beside the run, only when something on
  // the day has a time. Opens RemindersSheet (lib/planCalendar dayRemindersIcs).
  const dayRemindersRow = () => (hasDayReminders(event) ? (
    <button type="button" className="frow remind-row" data-open-remind onClick={() => setSheet({ kind: 'remind' })}>
      <span className="frow-l"><span className="frow-t">{REMINDERS_LABEL}</span><span className="frow-s">Each step and arrival, with an alert on your phone</span></span>
      <Glyph name="chevron" size={12} />
    </button>
  ) : null);
  // The day-of list, read once (lib/dayOfEdits): the card and the path share it.
  const dayOfRc = (() => { try { return dayOfList(event); } catch { return null; } })();
  // ONE PRESS ON A DAY-OF ROW (the list's card and the morning's rows both call it): the weather row opens the rain plan (the saved plan is its tick,
  // never a second answer), a row derived from a checklist step writes that step, any other row ticks safetyChecked.
  const pressDayOfRow = (p) => {
    const rc = dayOfRc; if (!rc) return;
    const checked = (event.safetyChecked && typeof event.safetyChecked === 'object') ? event.safetyChecked : {};
    const rainHas = rc.items.some((q) => q.via === 'rain' && q.checked);
    if (p.key === 'weather' && (rainHas || !checked[p.key])) { setSheet({ kind: 'rain' }); return; }
    const it = rc.items.find((q) => q.key === p.key);
    if (it && it.via === 'step' && !checked[p.key]) { toggleTask(it.stepIndex); return; }
    const ed = dayOfTickEdit(event, p.key);
    // THE LAST CHECK SAYS THE LIST IS DONE (owner, 12/5/2026, "the section
    // completion should go to the next"): The Day is a place, so she stays
    // on it. Before the day nothing else on it can be done yet, and the line says so.
    const finishes = partsNew && it && !it.checked && rc.done === rc.items.length - 1;
    patchEvent(ed.patch, finishes ? '✓ ' + arrivalWords(event).dayList + ' is done.' + (liveDay ? '' : ' The rest of the day opens on the day.') : ed.msg);
  };
  const dayOfCard = (eyebrow) => {
                // What is checked, and each tick, are lib/dayOfEdits (dayOfList,
                // dayOfTickEdit).
                const rc = dayOfRc;
                if (!rc || !rc.items || !rc.items.length) return null;
                // ONE RAIN PLAN (single-source audit, 11/18/2026): the weather row reads the saved plan (lib/dayOfEdits), and pressDayOfRow opens the rain
                // editor where the answer lives instead of storing a second one.
                // ONE TICK (audit 2 lane A P0-6): a row derived from the checklist's
                // own day-of step IS that step, so it reads and writes the step.
                const isChecked = (p) => p.checked;
                const done = rc.done;
                // 3.7: the heading's count is the jobs due before the start; During and After follow under their own words.
                const groups = dayOfGroups(rc.items);
                const early = rc.items.filter((p) => (p.slot || 'before') === 'before');
                const earlyDone = early.filter(isChecked).length;
                const openFirst = (rows) => [...rows.filter((p) => !isChecked(p)), ...rows.filter(isChecked)];
                if (partsNew && done === rc.items.length && !dayofSettledOpen) return (
                  <div className="card dayof-card">
                    <button type="button" className="frow got" data-dayof-collapsed onClick={() => setDayofSettledOpen(true)}>
                      <span className="fcheck" aria-hidden="true" />
                      <span className="f-main"><span className="f-name">{arrivalWords(event).dayList}</span><span className="f-sub">All {rc.items.length} confirmed{hasMoment ? ' · 1 suggestion' : ''}</span></span>
                      <Glyph name="chevron" size={12} />
                    </button>
                  </div>
                );
                if (neuDay) {
                  // THE LIST AS A CARVED WELL (canvas TD4): the title and its count in one line, then each check as a
                  // row with a light (green done, an empty ring still open). Words stay ink; the check's own detail
                  // rides as the row's title, not as more text on the page.
                  return (
                    <div data-neu-day-list>
                      <div className="neu-day-lh">
                        <h3 className="neu-day-lt">{partsNew ? arrivalWords(event).dayList : eyebrow}</h3>
                        <span className="neu-day-lc">{earlyDone} of {early.length}</span>
                        {/* Opened from its one-line "All 9 confirmed", a finished list folds back the same way (owner
                            12/11 04:38, "Can this minimize?"). */}
                        {partsNew && done === rc.items.length && dayofSettledOpen && (
                          <button type="button" className="neu-day-fold" data-neu-day-fold aria-label={'Fold ' + arrivalWords(event).dayList} onClick={() => setDayofSettledOpen(false)}>
                            <Glyph name="caret" open />
                          </button>
                        )}
                      </div>
                      {rc.isDefault && <p className="neu-day-note">The safety basics every event shares; we have none written for {String(event.type || 'this type').toLowerCase()} yet.</p>}
                      <div className="neu-day-well">
                        {(neuListAll ? groups : [{ slot: 'before', label: null, rows: openFirst(early.length ? early : rc.items).slice(0, 4) }]).map((g) => (
                          <Fragment key={g.slot}>
                            {g.label && <h4 className="neu-day-lt" data-dayof-slot={g.slot}>{g.label}</h4>}
                            {g.rows.map((p) => (
                              <button key={p.key} type="button" className={'neu-day-row' + (isChecked(p) ? ' is-got' : '')} data-dayof-item={p.key} title={p.detail || undefined}
                                aria-pressed={isChecked(p)}
                                onClick={() => pressDayOfRow(p)}>
                                <i className={'neu-light ' + (isChecked(p) ? 'is-done' : 'is-open')} aria-hidden="true" />
                                <span className="neu-day-row-t">{p.label}{p.detail ? <small className="neu-day-row-d">{p.detail}</small> : null}</span>
                              </button>
                            ))}
                          </Fragment>
                        ))}
                        {rc.items.length > 4 && (
                          <button type="button" className="neu-day-row neu-day-more" data-neu-day-list-all aria-expanded={neuListAll} onClick={() => setNeuListAll((v) => !v)}>
                            <span className="neu-day-row-t">{neuListAll ? 'Fewer' : (rc.items.length - 4) + ' more'}</span><span aria-hidden="true">{neuListAll ? '⌃' : '›'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="card dayof-card">
                    <SheetHero
                      eyebrow={partsNew ? arrivalWords(event).dayList : eyebrow}
                      star={`${earlyDone} of ${early.length}`}
                      tone={done === rc.items.length ? 'ok' : undefined}
                      sub={done === rc.items.length
                        ? 'All confirmed.'
                        // The figure counts the early jobs; with those all done, "0 still to confirm" would sit beside it.
                        : earlyDone < early.length ? `${early.length - earlyDone} still to confirm — ${rc.because}.` : null}
                    />
                    {rc.isDefault && (
                      <p className="v-meta borrowed-note">
                        We have no day-of list written for {String(event.type || 'this type').toLowerCase()} yet,
                        so these are the safety basics every event shares. Add anything this one needs.
                      </p>
                    )}
                    <div className="actions-row">
                      <button className="vd-link dayof-fold" data-dayof-fold aria-expanded={!dayofHidden}
                        onClick={() => setDayofHidden(!dayofHidden)}>{dayofHidden ? 'Show the list' : 'Hide the list'}</button>
                    </div>
                    {!dayofHidden && (() => {
                      const row = (p, i) => (
                        <button key={p.key} className={'frow' + (isChecked(p) ? ' got' : '')}
                          style={{ animation: rowEnter(i) }} data-dayof-item={p.key}
                          onClick={() => pressDayOfRow(p)}>
                          <span className="fcheck" aria-hidden="true" />
                          <span className="f-main">
                            <span className="f-name">{p.label}</span>
                            {p.detail ? <span className="f-sub">{p.detail}</span> : null}
                          </span>
                        </button>
                      );
                      // Open rows in full; finished ones fold into one "N done" row.
                      const open = rc.items.filter((p) => !isChecked(p));
                      const fin = rc.items.filter(isChecked);
                      return (<>
                        {dayOfGroups(open).map((g) => (
                          <Fragment key={g.slot}>
                            {g.label && <h4 className="v-meta" data-dayof-slot={g.slot}>{g.label}</h4>}
                            {g.rows.map(row)}
                          </Fragment>
                        ))}
                        {fin.length > 0 && (
                          <button className="vd-link dayof-done" data-dayof-done aria-expanded={dayofDoneOpen}
                            onClick={() => setDayofDoneOpen(!dayofDoneOpen)}>
                            {fin.length} done{dayofDoneOpen ? ' · hide' : ' · show'}
                          </button>
                        )}
                        {dayofDoneOpen && fin.map(row)}
                      </>);
                    })()}
                  </div>
                );
  };
  // ── THE DAY AS A PATH (?parts=new; Wave 3, spec frozen 12/1/2026 §4a) ──
  // lib/partPathsDay over dayState's own reads: the day-of list, then the
  // day's phases with their counts. The lit step is the phase holding the cue
  // the clock is on; before the doors open with the list open, the list is lit
  // and its button is the page's one lit button (the cue's steps down).
  // Preview lights nothing. Without the flag none of this renders.
  const dayPath = partsNew ? (() => {
    try { return partPath(DAY_PART, dayPathState(event, ros, { nowCue, doorsOpen }, { live: liveDay, list: dayOfRc, solemn })); } catch { return null; }
  })() : null;
  const pathLitsTheList = !!(dayPath && dayPath.action && dayPath.action.kind === 'day-of-list');
  // The list is on the page until the doors open (live), and always in preview.
  // Under ?parts=new the step always opens it: unticked prep after the doors is
  // still true (orchestrator, 12/2/2026), so the list opens in place under the path.
  const listOnPage = !liveDay || !doorsOpen || !!partsNew;
  const openDayOfList = () => {
    setDayofHidden(false);
    setDayofSettledOpen(true);
    if (liveDay && doorsOpen) setListAfterDoors(true);
    requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.querySelector('[data-dayof-item]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }));
  };
  // THE LIVE DAY IS UNCLUTTERED (owner, 12/1/2026: "Day of information needs
  // to be extremely uncluttered"). On the live day the path folds to one row,
  // the step that is now and its count, and opens in place; the reminders,
  // the moment suggestion, the crew and the incident plan fold into "More for
  // today". Preview keeps the path open: it is the planning view.
  const foldDay = !!partsNew && liveDay;
  const nowStep = dayPath ? dayPath.steps.find((st) => st.state === 'now') : null;
  // ONE WORDING (owner's standing "go with recommendations", 12/2/2026): the
  // path names the moment the way the now card does: "Next up" until it has
  // started, "Now" once it has. The day-of list, when lit, is now.
  const nowWord = (st) => (liveDay && st && st.k !== 'before' && !nowActive ? 'Next up' : 'Now');
  // With the day-of list settled, optional suggestions fold away with it; the
  // folded line says so and reopens both (?parts=new).
  const listSettled = !!(partsNew && dayOfRc && dayOfRc.items && dayOfRc.items.length && dayOfRc.done === dayOfRc.items.length && !dayofSettledOpen);
  const hasMoment = (() => { try { return (suggestableMoments(event.type, ros) || []).length > 0; } catch { return false; } })();
  const showSteps = !foldDay || pathOpen;
  // THE START-TIME QUESTION (spec §4a, Q2): on the preview day, only while the
  // start time is ours. Date & time owns the fact; this asks with its own
  // button and writes through the same writeStartTime. While it is up it is
  // the one ask: the walk-through's pencil offer (the same ask) steps aside.
  const startQ = partsNew && !liveDay && !isPast ? (() => {
    let prop = null; try { prop = proposeStartTime(event, wx); } catch { prop = null; }
    try { return dayStartQuestion(event, prop); } catch { return null; }
  })() : null;
  const answerStart = () => {
    if (!startQ) return;
    if (startQ.action.kind === 'confirm-time') writeStartTime({ confirm: true }, 'Start time confirmed — the whole day reads from it now.');
    else writeStartTime({ startTime: startQ.hhmm }, 'Start time set — the whole day reads from it now.');
  };
  const dayPathEl = dayPath && dayPath.steps.length > 0 ? (
    <div className="card dayof-card" data-day-path data-folded={foldDay ? (pathOpen ? 'open' : 'closed') : undefined} aria-label="The day, start to finish">
      {foldDay ? (
        <button type="button" className="frow" data-day-path-fold aria-expanded={pathOpen} onClick={() => setPathOpen((o) => !o)}>
          <span className="f-main"><span className="f-name">Start to finish</span>{nowStep ? <span className="f-sub">{nowWord(nowStep)}: {nowStep.label}</span> : null}</span>
          <span className="amt">{nowStep ? (nowStep.k === 'before' ? nowStep.val : '') : dayPath.steps.filter((st) => st.state === 'done').length + ' of ' + dayPath.steps.length + ' done'}</span>
          <span aria-hidden="true">{pathOpen ? '⌄' : '›'}</span>
        </button>
      ) : <p className="eyebrow">Start to finish</p>}
      {startQ && (
        <div data-day-question="start-time">
          <p className="f-name">{startQ.ask}</p>
          {startQ.why ? <p className="grounding">{startQ.why}</p> : null}
          <div className="actions-row">
            <button className="cta" data-day-action={startQ.action.kind} onClick={answerStart}>{startQ.action.label}</button>
          </div>
        </div>
      )}
      {showSteps && dayPath.steps.map((st) => {
        const sub = [st.sub, st.state === 'now' ? nowWord(st) : null].filter(Boolean).join(' · ');
        const inner = (<>
          <span className="fcheck" aria-hidden="true" />
          <span className="f-main"><span className="f-name">{st.label}</span>{sub ? <span className="f-sub">{sub}</span> : null}</span>
          {st.val ? <span className="amt">{st.val}</span> : null}
        </>);
        const a = { className: 'frow' + (st.state === 'done' ? ' got' : ''), 'data-step': st.k, 'data-state': st.state, 'aria-current': st.state === 'now' ? 'step' : undefined };
        return st.k === 'before' && listOnPage
          ? <button key={st.k} type="button" {...a} onClick={openDayOfList}>{inner}</button>
          : <div key={st.k} {...a}>{inner}</div>;
      })}
      {pathLitsTheList && (
        <div className="actions-row">
          <button className="cta" data-day-action="day-of-list" onClick={openDayOfList}>{dayPath.action.label}</button>
        </div>
      )}
    </div>
  ) : null;
  // START TO FINISH IN THE DEPTH LOOK: the five phases are one quiet key; it opens a carved well of them, each with its
  // light from the path's own state (green done, blue now, an empty ring still to come). Words are ink.
  const neuPathEl = dayPath && dayPath.steps.length > 0 ? (
    <div className="neu-day-path" data-neu-day-path>
      <button type="button" className="neu-day-pathkey" aria-expanded={pathOpen} onClick={() => setPathOpen((o) => !o)}>
        <span className="neu-day-pathk-t">Start to finish</span>
        <span className="neu-day-pathk-s">{dayPath.steps.filter((st) => st.state === 'done').length} of {dayPath.steps.length}</span>
        <span aria-hidden="true">{pathOpen ? '⌄' : '›'}</span>
      </button>
      {pathOpen && (
        <div className="neu-day-well" data-day-path>
          {dayPath.steps.map((st) => (
            <div key={st.k} className="neu-day-row" data-step={st.k} data-state={st.state} aria-current={st.state === 'now' ? 'step' : undefined}>
              <i className={'neu-light ' + (st.state === 'done' ? 'is-done' : st.state === 'now' ? 'is-now' : 'is-open')} aria-hidden="true" />
              <span className="neu-day-row-t">{st.label}</span>
              {st.val ? <span className="neu-day-row-v">{st.val}</span> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  ) : null;
  // THE PENCIL PROMPT (canvas TD1 "Is 3 PM right?"): one raised surface, the question large, the why in plain words, one
  // lit key. The same question and the same write as the path's.
  const neuStartQEl = startQ ? (
    <div className="neu-day-ask" data-day-question="start-time">
      <p className="neu-day-ask-e"><i className="neu-light is-now" aria-hidden="true" />Want me to pencil in times?</p>
      <h3 className="neu-day-ask-q">{startQ.ask}</h3>
      {Array.isArray(ros) && ros.length > 1 ? <p className="neu-day-ask-w" data-day-ask-moments>{ros.length} moments from the playbook, worked back from {arrivalWords(event).time === 'Doors' ? 'doors' : 'when ' + arrivalWords(event).time.toLowerCase()}. They stay penciled until you say they’re right.</p> : null}
      {/* canvas TD1: the time's source, said once, with a "sample" chip while it is our proposal and not her answer */}
      {startQ.proposed && startQ.label ? <p className="neu-day-ask-w" data-day-ask-source>{arrivalWords(event).time} at {startQ.label}, from the {String(event.type || 'event').toLowerCase()} playbook <span className="neu-day-sample" data-day-ask-sample>sample</span>. Every line below reads from this start time.</p> : startQ.why ? <p className="neu-day-ask-w">{startQ.why}</p> : null}
      {/* canvas TD1: the lit key says what it does to the day; "Another time" goes to the time field */}
      <button type="button" className="neu-key is-lit is-big" data-day-action={startQ.action.kind} onClick={answerStart}>That’s right — pencil the day from it</button>
      <button type="button" className="neu-key neu-day-another" data-day-ask-another onClick={() => { const f = document.querySelector('[data-day-time-card] input[type="time"]'); if (f) { f.focus(); try { f.showPicker && f.showPicker(); } catch { /* focused */ } } else setTimeEditIds((sx) => { const n = new Set(sx); if (ros[dayIdx]) n.add(ros[dayIdx].id); return n; }); }}>Another time</button>
    </div>
  ) : null;
  // TD5's live block: the dial on the now moment, its Done key (the now card's own write), the next two moments,
  // and More for today. Rendered only when neuLive.
  // SCREEN OFF BEFORE THE DAY ON A TABLET (canvas BG4, the counter view): days to go, the one thing first and the week as
  // beads, from the plan's own dated steps (lib/planCalendar), so it can never disagree with the checklist or the calendar.
  const neuPlanOff = () => {
    if (!neuDay || liveDay || !event.date || !(days > 0) || typeof window === 'undefined' || window.innerWidth < 768) return null;
    const { items } = calendarItems(event);
    const today = localISO(getToday());
    const wk = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' });
    const beads = [];
    const late = lateCount(items, queue, event, today);
    railBeads(items, today, event.date).forEach((b) => {
      if (b.kind === 'today') { if (late > 0) beads.push({ key: 'late', n: late, label: 'late', kind: 'late' }); beads.push({ key: 'today', n: b.count, label: 'today', kind: 'today' }); }
      else if (b.kind === 'open') beads.push({ key: b.date, n: b.count, label: wk(b.date), kind: 'open' });
      else if (b.kind === 'day') beads.push({ key: b.date, n: b.count, label: wk(b.date) + ' · the day', kind: 'day' });
    });
    // "One thing first" is Next step's own ask; its timing words are that job's step, when it is one.
    const step = nextAsk ? stepOfAction(queue[0], event) : null;
    const item = step && items.find((i) => i.id === stepItemId(step));
    return {
      name: event.name || 'Your event', days,
      dateLabel: new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
      first: nextAsk || null, sub: (item && leadWords(item.lead)) || null, beads,
    };
  };
  const neuNowIdx = () => (nowCue ? Math.max(0, ros.findIndex((r) => r && (r === nowCue || (nowCue.id && r.id === nowCue.id)))) : 0);
  // Done acts on the moment that is on: the key, the Return key and the board's key all write this one thing.
  const markNowDone = () => {
    if (nowCue && nowCue.id) {
      patchEvent({ rosDone: { ...(event.rosDone || {}), [nowCue.id]: true } }, null);
      announce('Marked done: ' + (nowCue.segment || 'this step') + '.');
      if (!solemn && openCues.length === 1) feedback('magic');
    }
  };
  markDoneRef.current = neuLive ? markNowDone : null;
  // The board's own Done: the moment it shows as next, which is not always the one the clock is on.
  const markDone = (cue) => {
    if (!cue || !cue.id) return;
    patchEvent({ rosDone: { ...(event.rosDone || {}), [cue.id]: true } }, null);
    announce('Marked done: ' + (cue.segment || 'this step') + '.');
    if (!solemn && openCues.length === 1) feedback('magic');
  };
  // Push the rest of the day: every open, timed moment moves later by the same minutes, a plain edit of the run of show.
  const pushRest = (mins) => {
    const pad = (n) => String(n).padStart(2, '0');
    const next = editWithinRun(event, ros, (r) => {
      if (!r.time || r.done || (r.id && (event.rosDone || {})[r.id])) return r;
      const night = 1440 * (Number(r.dayShift) || 0); // a row past midnight stays on its own date
      const m = cueMins(r.time, r);
      if (m == null || Number.isNaN(m) || holdsForClock(r)) return r;
      const t = Math.min(m + mins, night + 23 * 60 + 55) - night;
      return { ...r, time: pad(Math.floor(t / 60)) + ':' + pad(t % 60), ...('rel' in r ? { rel: null } : {}) };
    });
    patchEvent({ ros: next, rosEdited: true }, 'Pushed the rest of the day ' + mins + ' minutes.');
  };
  const neuLiveEl = () => {
    const nowIdx = neuNowIdx();
    const shown = liveIdx == null ? nowIdx : liveIdx;
    // BEHIND (canvas TD6): open moments whose time has passed, the moment that is on aside; each row says by how much,
    // and a moment coming within the hour says when. From the clock and the run of show, nothing else.
    const minsTo = (c) => { const m = c && c.time ? cueMins(c.time, c) : null; return m == null || Number.isNaN(m) ? null : m - nowMin; };
    const rowSub = (c) => { const d = minsTo(c); if (d == null) return null; if (d < 0) return { late: true, t: 'Behind · ' + (-d >= 60 ? Math.floor(-d / 60) + ' hr ' + (-d % 60) + ' min' : -d + ' min') }; if (d <= 60) return { late: false, t: 'Next · in ' + d + ' min' }; return null; };
    // ONE COUNT (3.8): how many moments are done, over every moment. Each row says for itself how far behind it is.
    const moments = dayMoments(event, ros);
    const ini = (w) => String(w || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
    return (
      <div className="neu-live" data-neu-live-day>
        <p className="neu-live-count" data-neu-live-count>{moments.done} of {moments.total} done</p>
        <NeuDayDial trip={/trip|couple/i.test(String(event.type || ''))} ros={ros} dayIdx={shown} setDayIdx={setLiveIdx} done={event.rosDone || {}}
          nowMin={nowMin} minsOf={cueMins} startMin={parseStartMinutes(event.startTime)} live fmt12h={fmt12h} still={stageWide} />
        {/* on a phone on its side the dial is too small for the name, so it stands beside it; everywhere else the face says it (neu-vp-day.css) */}
        <p className="neu-live-name" data-neu-live-name>{momentName(ros.filter(Boolean)[shown])}</p>
        {cueKeys(ros.filter(Boolean)[shown])}
        {shown !== nowIdx && <button type="button" className="neu-key neu-live-back" data-neu-live-back onClick={() => setLiveIdx(null)}>Back to now</button>}
        <button type="button" className="cta neu-live-done" data-neu-live-done onClick={markNowDone}>{cueDoneLabel({ solemn, last: openCues.length === 1 })}</button>
        {cuesAfterNow.slice(0, 2).map((c, i) => (
          <Fragment key={c.id || i}>
          <div className="neu-live-row" data-neu-live-next>
            <span className="neu-live-at">{c.time ? fmt12h(c.time) : ''}</span>
            <span className="neu-live-what">{c.segment}{(() => { const sub = rowSub(c); return sub ? <small className={'neu-live-sub' + (sub.late ? ' is-late' : '')}>{sub.t}</small> : null; })()}</span>
            {c.owner && !/^(you|host|me)$/i.test(String(c.owner).trim()) && <i className="neu-live-av" aria-label={String(c.owner)}>{ini(c.owner)}</i>}
          </div>
          {cueKeys(c)}
          </Fragment>
        ))}
        <button type="button" className="neu-key neu-live-more" aria-expanded={neuMore || neuSheet} aria-haspopup={neuMore ? undefined : 'dialog'} data-neu-live-more onClick={() => (neuMore ? setNeuMore(false) : setNeuSheet(true))}>
          {neuMore ? 'Less' : 'More for today'}
        </button>
        {neuSheet && neuMoreSheetEl({ minsTo, moments })}
      </div>
    );
  };
  // TA1: the day's open moments as rows, each with its light from the real cue data (blue = on now, amber = behind,
  // none = still to come); done ones are only counted. A row turns the dial to that moment. Reminders opens its own
  // sheet; "The rest of today" opens the fold under the dial.
  const neuMoreSheetEl = ({ minsTo, moments }) => {
    const close = () => setNeuSheet(false);
    const rows = ros.filter(Boolean).map((r, i) => ({ r, i })).filter(({ r }) => !(r.done || (r.id && (event.rosDone || {})[r.id])));
    return (
      <>
        <div className="neu-more-scrim" data-neu-more-scrim onClick={close} />
        <div className="neu-more-sheet" role="dialog" aria-modal="true" aria-label="More for today" data-neu-more-sheet>
          <span className="neu-more-handle" aria-hidden="true" />
          <div className="neu-more-head">
            <h2 className="neu-more-title">More for today</h2>
            <button type="button" className="neu-more-close" data-neu-more-close onClick={close}>Done</button>
          </div>
          <p className="neu-more-count">{moments.done} of {moments.total} done</p>
          <div className="neu-more-list">
            {rows.map(({ r, i }) => {
              const isNow = r === nowCue || (!!nowCue.id && r.id === nowCue.id);
              const d = minsTo(r);
              const behind = !isNow && d != null && d < 0;
              return (
                <button type="button" key={r.id || i} className={'neu-more-row' + (isNow ? ' is-now' : behind ? ' is-late' : '')} data-neu-more-row
                  onClick={() => { setLiveIdx(i); close(); }}>
                  <i className="neu-more-led" aria-hidden="true" />
                  <span className="neu-more-at">{r.time ? fmt12h(r.time) : ''}</span>
                  <span className="neu-more-what">{r.segment}
                    <small className="neu-live-sub">{isNow ? 'On now' : behind ? 'Behind · ' + (-d >= 60 ? Math.floor(-d / 60) + ' hr ' + (-d % 60) + ' min' : -d + ' min') : STATUS.open.word}</small>
                  </span>
                </button>
              );
            })}
          </div>
          {hasDayReminders(event) && (
            <button type="button" className="neu-more-row neu-more-door" data-neu-more-remind onClick={() => { close(); setSheet({ kind: 'remind' }); }}>
              <span className="neu-more-what">{REMINDERS_LABEL}<small className="neu-live-sub">Each step and arrival, with an alert on your phone</small></span>
            </button>
          )}
          <button type="button" className="neu-more-row neu-more-door" data-neu-more-rest onClick={() => { close(); setNeuMore(true); }}>
            <span className="neu-more-what">The rest of today<small className="neu-live-sub">The whole list, the crew, and if something goes wrong</small></span>
          </button>
        </div>
      </>
    );
  };
  const neuPastEl = () => {
    const list = ros.filter(Boolean);
    const n = list.length;
    const ran = list.filter((r) => r.id && (event.rosDone || {})[r.id]).length;
    return (
      <div className="neu-live neu-past" data-neu-as-it-ran>
        <p className="neu-past-fig">{ran} of {n}</p>
        <p className="neu-clear-t">{ran === n ? 'Every moment ran. After is waiting when you are.' : (n - ran) + (n - ran === 1 ? ' moment wasn’t' : ' moments weren’t') + ' checked off. After is waiting when you are.'}</p>
        {(() => {
          // canvas TD11: what runs all through the day, with how often she ticked it; and where the day came from.
          const during = (() => { try { return playbookDuringCues(event) || []; } catch { return []; } })();
          const ticks = event.rosTicks || {};
          const src = (() => { try { return runOfShowSource(event); } catch { return null; } })();
          return (<>
            {during.length > 0 && (
              <div className="neu-ran-block" data-neu-ran-through>
                <p className="neu-ran-h">All through the day</p>
                {during.map((c) => {
                  const n = ticks[c.id] || ((event.rosDone || {})[c.id] ? 1 : 0);
                  return (
                    <div className="neu-ran-row" key={c.id}>
                      <span className="neu-ran-what">{c.segment}</span>
                      <span className="neu-ran-ticks" data-ran-ticks>{n === 0 ? 'not ticked' : n === 1 ? 'ticked once' : 'ticked ' + n + ' times'}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {src && (
              <div className="neu-ran-block" data-neu-ran-source>
                <p className="neu-ran-h">Where {THE_SCHEDULE} came from</p>
                <p className="neu-ran-what">{src.text}</p>
              </div>
            )}
          </>);
        })()}
        {typeof goAfter === 'function' && !solemn && <button type="button" className="cta neu-live-done" data-neu-how-it-landed onClick={goAfter}>How it landed</button>}
        {typeof goAfter === 'function' && solemn && <button type="button" className="cta neu-live-done" data-neu-how-it-landed onClick={goAfter}>Afterward</button>}
      </div>
    );
  };
  const neuClearEl = () => {
    const n = ros.filter(Boolean).length;
    const shown = liveIdx == null ? n - 1 : liveIdx;
    return (
      <div className="neu-live" data-neu-all-clear>
        <p className="neu-live-count" data-neu-live-count>{n} of {n} done</p>
        <NeuDayDial trip={/trip|couple/i.test(String(event.type || ''))} ros={ros} dayIdx={shown} setDayIdx={setLiveIdx} done={event.rosDone || {}}
          nowMin={nowMin} minsOf={cueMins} startMin={parseStartMinutes(event.startTime)} live fmt12h={fmt12h} />
        <p className="neu-clear-t" data-neu-clear-words>{solemn ? 'That’s all of it. Thank you for carrying today.' : DAY_COMPLETE_COPY.headline}</p>
        <div className="neu-clear-keys">
          <button type="button" className="neu-key" data-neu-walk-again onClick={() => setLiveIdx(0)}>Walk it again</button>
          {typeof goAfter === 'function' && <button type="button" className="cta neu-live-done" data-neu-on-to-after onClick={goAfter}>On to After</button>}
        </div>
      </div>
    );
  };
  // The morning carries no old-page class (theMorningIsRebuilt's census), so its keys wear the neu one.
  const dayKey = neuMorning ? 'neu-key' : 'mini';
  return (<>
          {/* ══════════ THE DAY — live command surface on the day itself,
              walkthrough preview any other day ══════════ */}
          {stage === 'day' && liveDay && (
            <section className="day-sec" role="main" data-neu-day-morning={neuMorning ? '' : undefined}>
              {dayHead}
              {/* DAY-OF NAV DEAD-END (host report 2026-09-13, "no way to get back from
                  day of"): elegantMode hides the floating dock (.dock.dock-retired{display:none})
                  and its documented replacement — the .ev-eyebrow "Menu" button that opens
                  setSheet({kind:'nav'}) — was only ever wired into one Plan-tab hero branch
                  (~7439), never here or on After. A host walking the day-of checklist had
                  no way off this screen at all. Same button, same handler, no new surface —
                  restoring the "ONE element every elegant screen keeps" invariant that
                  branch's own comment already claims. */}
              {/* On a tall iPad the bar is the menu (owner, 11/22/2026), and beside
                  the iPad's sidebar the sidebar is (headerMenu, one menu per layout,
                  12/4/2026); the sample still says so, on its own line. */}
              {elegantMode && !headerMenu && !eventIsTheHostsOwn && (
                <div className="tt-r1 tt-r1-solo"><span className="tt-chip" data-sample-event>Sample</span></div>
              )}
              {elegantMode && headerMenu && (
                <button className="ev-eyebrow" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
                  <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
                  {/* A SAMPLE SAYS SO (owner, 11/16/2026). A built-in sample's plan —
                      its caterer bill, its vendors — read as the host's own when she
                      landed on one. Every board layout carries this header, so the
                      label is here once per layout, beside the text the tests read. */}
                  {!eventIsTheHostsOwn && <span className="eb-sample" data-sample-event>Sample</span>}
                  <span className="eb-text">Menu</span>
                </button>
              )}
              {(() => {
                const eyebrowEl = (
                  <div className="eyebrow">
                    {dayAllDone ? 'All clear — that’s a wrap' : nowActive ? 'Today · live' : dayStarted ? 'Today · next up' : 'Today · starts soon'}
                    {' · '}{new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </div>
                );
                /* The REAL wall-clock — ticks every 30s; the day tells the host
                   where it is, the host never hunts for their place. */
                const clockText = (() => { const h = Math.floor(nowMin / 60); const m = nowMin % 60; return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; })();
                const clockEl = <div className="clock">{clockText}</div>;
                if (neuMorningPage) return null;   // the morning draws its own head (NeuDayMorning)
                if (!neuLive && !neuOpened) return (<>{eyebrowEl}{clockEl}</>);
                // TD5-D / -IL / -IP: on a laptop or an iPad the live day is a stage, the head and the dial and the one key on one
                // side, the whole day on the other (the phone shows only the first: the rest is CSS-hidden under 768px).
                const nowIdx = neuNowIdx();
                const shownIdx = liveIdx == null ? nowIdx : liveIdx;
                return (
                  <div className="neu-vp-stage" data-neu-vp-stage>
                    <div className="neu-vp-main">
                      <div className="neu-vp-top" data-neu-vp-top>
                        {eyebrowEl}
                        {neuLive && <button type="button" className="neu-key neu-vp-stand" data-neu-stand-up onClick={() => setBoard(true)}><Glyph name="board" size={15} />Stand it up</button>}
                        {clockEl}
                      </div>
                      {neuLiveEl()}
                      {neuOpened && <button type="button" className="neu-key neu-live-back" data-neu-morning-back onClick={() => { setMorningOpen(false); setLiveIdx(null); }}>Back to the morning</button>}
                      {neuLive && <p className="neu-vp-enter" data-neu-vp-enter aria-hidden="true"><kbd><Glyph name="enter" size={13} /></kbd> marks it done</p>}
                    </div>
                    <NeuDayList ros={ros} done={event.rosDone || {}} shown={shownIdx} nowIdx={neuLive ? nowIdx : -1} nowMin={nowMin} minsOf={cueMins} fmt12h={fmt12h} onPick={(i) => setLiveIdx(i === nowIdx ? null : i)} />
                    {board && <NeuBoard ros={ros} done={event.rosDone || {}} nowMin={nowMin} minsOf={cueMins} fmt12h={fmt12h}
                      eventName={event.name || 'Your event'} dateLabel={new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                      clock={clockText} hostName={(profile && (profile.name || profile.firstName)) || event.honoree || ''} overlaps={rosOverlaps || 0}
                      onDone={markDone} onPush={pushRest} onLeave={leaveBoard} onScreenOff={() => { setBoard(false); setScreenOff(true); }} />}
                  </div>
                );
              })()}
              {neuMorningPage && (
                <NeuDayMorning
                  eyebrow={dayStarted ? 'Today · next up' : 'Today · starts soon'}
                  clock={(() => { const h = Math.floor(nowMin / 60); const m = nowMin % 60; return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; })()}
                  doors={event.startTime && parseStartMinutes(event.startTime) != null ? fmt12h(event.startTime) : ''}
                  ends={parseStartMinutes(event.endTime) != null ? fmt12h(event.endTime) : ''}
                  chips={dayWhispers}
                  weather={dayWeatherCard()}
                  label={partsNew ? arrivalWords(event).dayList : 'Before guests arrive'}
                  rows={dayOfRc && dayOfRc.items ? dayOfRc.items.map((p) => ({ key: p.key, label: p.label, title: p.detail, done: p.checked, slot: p.slot })) : []}
                  onRow={(r) => pressDayOfRow(r)}
                  firstWords={nowCue ? (nowActive ? 'On now' : dayStarted ? 'Next up' : 'Up first') + (nowCue.time ? ' · ' + fmt12h(nowCue.time) : '') : ''}
                  firstSub={nowCue ? nowCue.segment : ''}
                  onFirst={() => {
                    // OPENS THE MOMENT, never marks it done: the live view's dial, turned to this moment, with the moment's own
                    // Done key. The morning is one tap from it and one tap back.
                    const at = ros.findIndex((r) => r && (r === nowCue || (nowCue.id && r.id === nowCue.id)));
                    setLiveIdx(at >= 0 ? at : null);
                    setMorningOpen(true);
                    // From 768px the stage is the first screen, so the page goes to its top; a phone centers the dial. At once, never smooth: the screen
                    // name's own pass (neuScreenName puts each scroller back where it stood) stopped a smooth scroll partway.
                    requestAnimationFrame(() => requestAnimationFrame(() => { const el = document.querySelector('[data-neu-dial]'); const app = el && el.closest('.app'); if (stageWide && app) app.scrollTo(0, 0); else if (el) el.scrollIntoView({ block: 'center' }); }));
                  }}
                  moreOpen={neuMore}
                  onMore={() => setNeuMore((v) => !v)}
                />
              )}
              {neuClear && neuClearEl()}
              {dayWhispers.length > 0 && !(neuLive && !neuMore) && !neuMorningPage && (
                <div className={neuDay ? 'pills neu-day-chips' : 'pills'} style={neuDay ? undefined : { margin: '-14px 0 18px' }}>
                  {dayWhispers.map(w => <span key={w} className={neuDay ? 'neu-day-chip' : 'pill p-ok'} style={{ cursor: 'default' }}>{neuDay && <i className="neu-light is-done" aria-hidden="true" />}{w}</span>)}
                </div>
              )}
              {(!foldDay || pathLitsTheList) && !neuShut && dayPathEl}
              {/* Until the doors open: once the event is under way the timeline leads. */}
              {!neuMorningPage && dayWeatherCard()}
              {!foldDay && !neuShut && dayRemindersRow()}
              {!doorsOpen && !neuMorningPage && dayOfCard('Before guests arrive')}
              {/* Day alerts — the SAME engine the production app reads
                  (lib/dayAlerts): what needs you RIGHT NOW, three calm tiers. */}
              {rosOverlaps > 0 && (
                <div className="later-row" style={{ background: 'var(--warn-tint)', borderRadius: 'var(--r-md)', padding: '10px 14px', marginBottom: 'var(--sp-2)' }}>
                  <span className="t" style={{ color: 'var(--warn)', fontWeight: 650 }}>
                    {rosOverlaps} {rosOverlaps === 1 ? 'moment overlaps' : 'moments overlap'} another on {THE_SCHEDULE} — worth a look before things collide.
                  </span>
                </div>
              )}
              {!foldDay && !neuShut && nudgeFor('program')}
              {!foldDay && !neuShut && momentSuggestion()}
              {/* "Next up at …" names the moment the now card or the next row
                  already shows; on the live day (?parts=new) it is not repeated. */}
              {dayAlerts.filter(a => !(foldDay && a.id === 'heads-next')).map(a => {
                // THEY'RE HERE (owner, 11/26/2026: "Yes add They're here to hostv2").
                // A vendor's late or arrival alert carries the one tap that ends it:
                // lib/dayOfEdits vendorArrivalEdit, the arrivalStatus the alert reads.
                // No screen here wrote it,
                // so "X hasn't arrived" could not be cleared.
                const arrivalOf = /^(?:ov|confirm)-(.+)$/.exec(String(a.id || ''));
                // CALL FROM THE ALERT (GAPS6): the row that names a vendor carries their keys.
                const namedOf = arrivalOf || /^pay-(.+)$/.exec(String(a.id || ''));
                const named = namedOf ? contactOf(event, { kind: 'vendor', id: namedOf[1] }) : null;
                // LATE (GAPS6 row 1): past their time, the text asks where they are, and one tap records that they are late.
                const lateRec = /^ov-/.test(String(a.id || '')) ? (event.vendors || []).find(x => x && x.id === arrivalOf[1]) : null;
                const lateOpen = !!lateRec && lateRec.arrivalStatus !== 'delayed';
                const where = lateOpen ? vendorMessage({ event, vendor: lateRec, profile, moment: 'where' }) : null;
                return (
                <div key={a.id} data-day-alert={a.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', alignItems: 'stretch', marginBottom: 'var(--sp-2)' }}>
                <button onClick={() => alertSheet(a)}
                  style={{
                    display: 'block', flex: 1, minWidth: 0, textAlign: 'left', border: 'none', cursor: 'pointer',
                    borderRadius: 'var(--r-row)', padding: 'var(--sp-3) 14px', font: 'inherit',
                    background: a.tier === 'critical' ? 'var(--danger-tint)' : a.tier === 'warning' ? 'var(--warn-tint)' : 'var(--steel-tint)',
                    color: 'var(--carbon-text)',
                  }}>
                  {/* WAVE-5 (visual): critical vs warning used to differ by HUE alone —
                      identical in grayscale. One mechanism, a tier word chip — the WORD
                      carries the tier, color just agrees with it. The calm info tier
                      stays chipless: no chip is itself the third form.
                      WAVE-6 (e): the critical word was "Now" — the third "Now" on this
                      screen ("Happening now", the walkthrough's "Now" header). Renamed
                      "Can't wait": the same urgency in host words (the app already says
                      "This can't wait" on day-of venue copy), zero collision.
                      WAVE-6 (b): critical text on dark grounds reads --danger-text
                      (theme.js — measured ≥5.5:1 on every day-of ground; --danger and
                      --danger-solid stay fill anchors). */}
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {(a.tier === 'critical' || a.tier === 'warning') && (
                      <span style={{ flexShrink: 0, fontSize: 'var(--t-caption-min)', fontWeight: 800, padding: '2px 7px', borderRadius: 'var(--r-pill)', color: a.tier === 'critical' ? 'var(--danger-text)' : 'var(--warn)', background: 'var(--bg-band)' }}>
                        {a.tier === 'critical' ? 'Can’t wait' : 'Watch'}
                      </span>
                    )}
                    <span style={{ minWidth: 0, fontSize: 'var(--t-body-s)', fontWeight: 750, color: a.tier === 'critical' ? 'var(--danger-text)' : a.tier === 'warning' ? 'var(--warn)' : 'var(--steel-soft)' }}>{liveDay && a.plain ? a.plain : a.headline}</span>
                  </span>
                  {a.move && <span style={{ display: 'block', fontSize: 'var(--t-row-sub)', marginTop: 2, color: 'var(--carbon-muted)' }}>{a.move}</span>}
                </button>
                {/* The two answers to a late vendor sit side by side; calling and texting go under them. */}
                {arrivalOf && (
                  <div className="actions-row" data-late-answers style={{ flexBasis: where ? '100%' : 'auto', alignSelf: 'center' }}>
                    <button className={dayKey} data-vendor-here
                      onClick={() => { const ed = vendorArrivalEdit(event, arrivalOf[1], 'arrived'); if (ed) patchEvent(ed.patch, ed.msg); }}>They’re here</button>
                    {where && <button type="button" className={dayKey} data-vendor-late
                      onClick={() => { const ed = vendorArrivalEdit(event, arrivalOf[1], 'delayed'); if (ed) patchEvent(ed.patch, ed.msg); }}>Running late</button>}
                  </div>
                )}
                {where ? (
                  <div className="actions-row" data-alert-contact style={{ flexBasis: '100%' }}>
                    <ContactLink kind="call" value={named.phone} base={dayKey} />
                    <ContactLink kind="text" value={named.phone} href={contactHref('text', named.phone, { body: where.body })} base={dayKey} />
                  </div>
                ) : <ContactActions who={named} kinds={['call', 'text']} base={dayKey} data-alert-contact style={{ flexBasis: '100%' }} />}
                </div>
                );
              })}
              {(() => {
                const place = contactOf(event, { kind: 'venue' });
                return place ? (
                  <div data-day-venue>
                    <p className="meta">{place.name || place.address}</p>
                    <ContactActions who={place} kinds={['call', 'map']} base={dayKey} />
                  </div>
                ) : null;
              })()}
              {dayAllDone && neuClear ? null : dayAllDone ? (
                // Shared DAY_COMPLETE_COPY (lib/dayOfCopy.js) — same words
                // legacy renders, not a separately-authored version.
                <div className="now-card" style={{ borderColor: 'var(--ok)', marginTop: 6, background: 'var(--ok-tint)', boxShadow: '0 0 28px -8px rgba(79,174,122,.4)' }}>
                  <div className="now-label" style={{ color: 'var(--ok)' }}>{DAY_COMPLETE_COPY.eyebrow}</div>
                  <h2>{DAY_COMPLETE_COPY.headline}</h2>
                  <p className="meta">{DAY_COMPLETE_COPY.body}</p>
                </div>
              ) : neuMorning && nowCue ? (
                null   // the morning's lit key is NeuDayMorning's own (canvas TD4); an opened moment is the stage above
              ) : nowCue && !neuLive && (
                // "Green means live" — ported from legacy's day-of spine (App.js
                // ~34667: live-bordered card, tinted background, glow) so the
                // ONE moment actually happening now reads unmistakably
                // different from "up next"/"up first", which stay neutral.
                <div className="now-card" id="ros-now" style={nowActive
                  ? { marginTop: 6, borderColor: 'var(--ok)', background: 'var(--ok-tint)', boxShadow: '0 0 28px -8px rgba(79,174,122,.4)' }
                  : { marginTop: 6 }}>
                  <div className="now-label" style={nowActive ? { color: 'var(--ok)' } : undefined}>{nowActive ? 'Happening now' : (dayStarted ? 'Next up' : 'Up first') + (nowCue.time ? ' · ' + fmt12h(nowCue.time) : '')}</div>
                  <h2>{nowCue.segment}</h2>
                  <p className="meta">
                    {[nowActive && nowCue.time ? 'started ' + fmt12h(nowCue.time) : null, nowCue.location, nowCue.owner && ('owner: ' + nowCue.owner), nowCue.vendorName].filter(Boolean).join(' · ')}
                  </p>
                  {nowCue.notes && <p className="meta">{nowCue.notes}</p>}
                  {/* Vendor operational line — the cue's vendor with their
                      arrival + ON-SITE contact (day-of cell beats office line)
                      and a real call link. */}
                  {(() => {
                    const v = (event.vendors || []).find(x => x && (x.id === nowCue.vendorId || (nowCue.vendorName && x.name === nowCue.vendorName)));
                    if (!v) return null;
                    const phone = vendorPhone(event, v);
                    const who = v.dayOfContactName || v.contactName || v.name;
                    if (!phone && !savedTimeOf(v)) return null;
                    return (
                      <p className="meta" style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                        {[savedTimeOf(v) ? timeWordOf(v) + ' ' + fmt12h(savedTimeOf(v)) : null, who && who !== v.name ? 'on-site: ' + who : null].filter(Boolean).join(' · ')}
                        <ContactLink kind="call" value={phone} name={who !== v.name ? who : undefined} />
                        <ContactLink kind="text" value={phone} />
                      </p>
                    );
                  })()}
                  <button className={'cta' + ((pathLitsTheList || (partsNew && !nowActive)) ? ' soft' : '')} style={{ marginTop: 6 }} onClick={() => {
                    // Same single-truth write as ever: per-cue rosDone only; the
                    // NOW cue re-derives, so this IS the advance.
                    if (nowCue.id) {
                      patchEvent({ rosDone: { ...(event.rosDone || {}), [nowCue.id]: true } }, null);
                      if (!solemn && openCues.length === 1) feedback('magic');
                    }
                  }}>
                    {cueDoneLabel({ solemn, last: openCues.length === 1 })}
                  </button>
                </div>
              )}
              {foldDay && !pathLitsTheList && dayPathEl}
              {foldDay && doorsOpen && listAfterDoors && dayOfCard(arrivalWords(event).dayList)}
              {cuesAfterNow.length > 0 && !neuShut && (
                <div className="then">
                  {/* Bridges the Happening Now bounding box straight into the
                      spine rail below, so the green reads as one continuous
                      live thread — legacy runs the rail green for the whole
                      day-of, not just behind the NOW box (App.js ~34635). */}
                  <div className="then-spine-link" aria-hidden="true" />
                  <div className="eyebrow" style={{ marginBottom: 'var(--sp-2)' }}>{solemn ? 'The rest, in their time' : <>Then · {cuesAfterNow.length} more moment{cuesAfterNow.length === 1 ? '' : 's'}</>}</div>
                  <div className="then-spine">
                  {/* EVERY MOMENT ON A ROW (host ruling 2026-07-28: "let's make all
                      visible on rows"). This was capped at 7 with a "+N more" stub —
                      fine when a playbook authored 8 day-of cues, wrong now that every
                      type carries a full programme (14 rows on average). A host running
                      the day should see the whole day, not a teaser. */}
                  {cuesAfterNow.map((r, i) => {
                    const m = cueMins(r.time, r);
                    const behind = m !== null && m < nowMin;
                    const cueVendor = vendorOfCue(r);
                    const keys = cueKeys(r);
                    return (
                      // Tappable: a behind-schedule host records finished-late work
                      // right on the row (same single-truth rosDone write) — the
                      // NOW card alone can't reach a cue whose time already passed.
                      <Fragment key={r.id || i}>
                      <button className={'then-row' + (behind ? ' is-behind' : i === 0 ? ' is-next' : '')}
                        style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', borderBottom: keys ? 'none' : '1px solid var(--carbon-line)', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
                        onClick={() => { if (r.id) patchEvent({ rosDone: { ...(event.rosDone || {}), [r.id]: true } }, 'Recorded: ' + String(r.segment || '').slice(0, 44) + '…'); }}>
                        <span className="dot" data-then-coming aria-hidden="true" />
                        <span className="d" style={behind ? { color: 'var(--warn)', fontWeight: 800 } : i === 0 ? { color: 'var(--steel-soft)', fontWeight: 800 } : undefined}>
                          {behind ? 'Behind · ' + fmt12h(r.time || '') : i === 0 ? 'Next · ' + fmt12h(r.time || '') : [STATUS.open.word, fmt12h(r.time)].filter(Boolean).join(' · ')}
                        </span>
                        <span>{r.segment}{r.vendorName ? ' — ' + r.vendorName : ''}{(() => {
                          const v = cueVendor;
                          return savedTimeOf(v) ? <span style={{ color: 'var(--carbon-muted)' }}> · {timeWordOf(v)} {fmt12h(savedTimeOf(v))}</span> : null;
                        })()}</span>
                      </button>
                      {keys && <div style={{ borderBottom: '1px solid var(--carbon-line)', paddingBottom: 'var(--sp-2)' }}>{keys}</div>}
                      </Fragment>
                    );
                  })}

                  </div>
                </div>
              )}
              {ros.some(r => r && r.done) && !dayAllDone && (
                <p className="grounding" style={{ marginTop: 'var(--sp-3)', color: 'var(--carbon-muted)' }}>
                  {ros.filter(r => r && r.done).length} already run — the day has them.
                </p>
              )}
              {(() => {
                const crewAndPlan = (<>
              {dayHelpers.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  {/* UX_11 rule 12: this list is the day crew (the venue, the DJ
                      and the helpers, with their times), not the helper count
                      Space and the board print under "Who's helping". */}
                  <div className="eyebrow" style={{ marginBottom: 10 }}>Your day crew · {dayHelpers.length}</div>
                  {dayHelpers.map((h, i) => (
                    <div className="then-row" key={i} style={{ alignItems: 'center' }}>
                      <span aria-hidden style={{
                        width: 28, height: 28, borderRadius: '50%', flexShrink: 0, display: 'inline-flex',
                        alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800,
                        background: 'var(--steel-tint)', color: 'var(--steel-soft)',
                      }}>{String(h.name).trim().charAt(0).toUpperCase()}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontWeight: 700 }}>{h.name}
                          {h.coi && h.coi.label && !h.coi.quiet ? <span className="tag plan" style={{ marginLeft: 'var(--sp-2)', color: h.coi.level === 'safe' ? 'var(--muted)' : 'var(--warn)', background: h.coi.level === 'safe' ? 'var(--bg-band)' : 'var(--warn-tint)' }}>{h.coi.label}</span> : null}
                        </span>
                        <span style={{ display: 'block', fontSize: 'var(--t-row-sub)', color: 'var(--carbon-muted)' }}>{h.role}</span>
                      </span>
                      <span className="d" style={{ minWidth: 0 }}>{h.time ? fmt12h(h.time) : ''}</span>
                    </div>
                  ))}
                  <div style={{ marginTop: 10 }}>
                    {/* One name for one thing (rules 4 and 8, 11/24/2026): the
                        button said "helper brief", the draft it opens is titled
                        "Everyone’s part today". It now says what it opens. */}
                    <button className="cta soft" style={{ width: '100%' }} onClick={() => { try { openDraft('Everyone’s part today', draftHelperBrief(event, profile, { ros }), null, neuDay ? { neuDraft: 'helpers' } : undefined); } catch { toast('Couldn’t draft it.'); } }}>
                      Draft everyone’s part today
                    </button>
                    <div className="pill-grid" style={{ marginTop: 'var(--gap-chip)' }}>
                      <button className="mini" onClick={() => window.print()}>Print the day sheet</button>
                      {(vf.name || vf.city) && !vf.isPublic && <button className="mini" onClick={() => { try { openDraft('Parking instructions', draftParkingInstructions(event), null, neuDay ? { neuDraft: 'parking', heading: 'Parking note' } : undefined); } catch { toast('Couldn’t draft it.'); } }}>Parking note</button>}
                    </div>
                  </div>
                </div>
              )}
              {/* IF SOMETHING GOES WRONG (host ask 2026-07-28) — the day-of incident
                  plan, PROCEDURAL only per the FTC/FDA boundary: each line quotes a
                  cited authority (NIAAA/NHTSA/AHA/CPI/NDPA…), the 911 line carries
                  the REAL venue address, conditional lines gate on real fields
                  (outdoor → heat, water+kids → watcher). Never diagnostic. */}
              {(() => {
                let ip = null;
                try { ip = incidentPlanFor(event); } catch { ip = null; }
                if (!ip || !ip.lines || !ip.lines.length) return null;
                if (neuDay) return <NeuIncidentPlan plan={ip} />;
                return (
                  <details className="latercard" style={{ marginTop: 'var(--sp-3)' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 650 }}>If something goes wrong</summary>
                    {ip.lines.map((l) => (
                      <p key={l.key} className="grounding" style={{ margin: '8px 0 0' }}>
                        <strong style={{ color: 'var(--ink-soft)' }}>{l.label}</strong> — {l.text}
                      </p>
                    ))}
                    <p className="grounding" style={{ marginTop: 10 }}>
                      Grounded to NIAAA, NHTSA, AHA, CPI, and the NDPA — {ip.boundary} Sources listed under You &amp; settings → Grounding.
                    </p>
                  </details>
                );
              })()}
                </>);
                if (neuShut) return null;
                return foldDay ? (
                  <details className="latercard" data-day-more>
                    <summary>More for today</summary>
                    {nudgeFor('program')}
                    {dayRemindersRow()}
                    {momentSuggestion()}
                    {crewAndPlan}
                  </details>
                ) : crewAndPlan;
              })()}
            </section>
          )}
          {stage === 'day' && !liveDay && (
            <section className="day-sec" role="main" data-neu-day-preview={neuDay ? '' : undefined}>
              {/* the first column's plate is the section's first child: it is absolute, and anything positioned before it would be painted and clicked over (neu-panel-top.css) */}
              {neuDay && <div className="neu-day-plate" />}
              {neuHeadEl || dayHead}
              {/* Same day-of nav dead-end fix as the liveDay branch above — see
                  that comment. This is the branch a same-day event with no ROS
                  times set yet actually renders (host-confirmed dead end). */}
              {/* On a tall iPad the bar is the menu (owner, 11/22/2026), and beside
                  the iPad's sidebar the sidebar is (headerMenu, one menu per layout,
                  12/4/2026); the sample still says so, on its own line. */}
              {elegantMode && !headerMenu && !eventIsTheHostsOwn && (
                <div className="tt-r1 tt-r1-solo"><span className="tt-chip" data-sample-event>Sample</span></div>
              )}
              {elegantMode && headerMenu && (
                <button className="ev-eyebrow" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
                  <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
                  {/* A SAMPLE SAYS SO (owner, 11/16/2026). A built-in sample's plan —
                      its caterer bill, its vendors — read as the host's own when she
                      landed on one. Every board layout carries this header, so the
                      label is here once per layout, beside the text the tests read. */}
                  {!eventIsTheHostsOwn && <span className="eb-sample" data-sample-event>Sample</span>}
                  <span className="eb-text">Menu</span>
                </button>
              )}
              {/* ── BEFORE THE BIG DAY (audit item 3, 2026-08-21) ─────────────
                  `playbookDayOfChecklist` has existed and worked for months and
                  had ZERO imports in hostv2 — the frozen CRA rendered it and
                  the shipping shell never did. So the one list that answers
                  "what has to be true before the doors open" reached nobody.
                  An engine that is correct and unwired is, from the host's
                  chair, identical to one that was never written.

                  Confirm state persists to `event.safetyChecked` keyed on the
                  authored item id — the SAME shape the CRA used, so an event
                  that was ticked off there keeps its ticks here.

                  The default list says it is a default, for the same reason
                  the borrowed playbook does: 32 of 39 playbooks author no
                  day-of list, and a generic safety floor presented as this
                  event's own would be a claim we have not earned. */}
              {neuPast ? neuPastEl() : neuDay ? null : (<>
              {dayPathEl}
              {dayWeatherCard()}
              {dayRemindersRow()}
              {dayOfCard('Before the big day')}
              {!listSettled && momentSuggestion()}
              </>)}
              {!neuDay && <div className="eyebrow">{event.date ? new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : 'No date'} · {isPast ? 'as it ran' : 'preview'}</div>}
              {days === 0 && rosState === 'untimed' && (
                <p className="grounding" style={{ margin: 'var(--sp-2) 0 0', color: 'var(--carbon-muted)' }}>
                  No times are set yet, so there’s no live clock. Walking through by hand still records what’s done.
                </p>
              )}
              {/* ── WHOSE DAY THIS RUN-OF-SHOW IS WRITTEN FOR (host ask 2026-09-23)
                  The agenda is byte-identical for a host cooking in a rented
                  house and a host in a room block with a caterer dropping the
                  food off — measured with `food_style` answered both ways:
                  eleven rows, same text, every one stamped `Host`.

                  This does NOT rewrite or re-own the beats. Audited: schedule
                  entries author four fields and `owner` is not one of them, so
                  the `Host` on each row is an engine literal, not a discarded
                  authored value — there is no signal saying which beats a
                  caterer performs. Deciding that would be authoring a
                  run-of-show nobody researched, and `Order pizza/trays` resolves
                  to the same `usesCaterer` as drop-off catering while plainly
                  leaving the host to put the food out. So the basis is STATED
                  and the beats are left alone. lib/rosBasis owns the rule; the
                  real fix is per-playbook `copyByAnswer` on the food beats,
                  which the engine already supports. */}
              {ros.length > 0 && rosBasis && (
                <p className="grounding" style={{ margin: 'var(--sp-3) 0 0' }}>{rosBasis.text}</p>
              )}
              {ros.length > 0 && (
                <div className="picker" style={{ margin: 'var(--sp-3) 0' }}>
                  <button className="chip" style={{ padding: 'var(--sp-1) 10px', fontSize: 'var(--t-pill)' }} aria-pressed={dayView === 'walk'} onClick={() => setDayView('walk')}>Walk it</button>
                  <button className="chip" style={{ padding: 'var(--sp-1) 10px', fontSize: 'var(--t-pill)' }} aria-pressed={dayView === 'list'} onClick={() => setDayView('list')}>Full agenda</button>
                </div>
              )}
              {ros.length > 0 && dayView === 'list' ? (
                <>
                  {/* ── SAY WHAT THE CONTRACT IS HOLDING BACK (re-run of the day model,
                      2026-07-29) ────────────────────────────────────────────────────
                      effectiveRos refuses to overwrite a run of show the host has
                      touched. That is right, and it was SILENT: driven live on a
                      host-made BBQ, the Full agenda was four rows with nothing during
                      the event, while the playbook held beats it had quietly stood
                      down from. Correct behaviour that reads as a broken day sheet.
                      One line, only when there is genuinely something withheld. It
                      does not offer to overwrite her sheet — the contract is the
                      point — it just stops the silence. */}
                  {(() => {
                    // HERS WINS, BEATS SUGGESTED (owner, 11/22/2026; Renna audit P0-4).
                    // A run of show she brought is shown exactly as written; the
                    // playbook's beats she doesn't have yet are offered here, one
                    // tap each, and an added beat becomes one of her rows.
                    let sugg = [];
                    try { sugg = rosSuggestions(event) || []; } catch (_e) { sugg = []; }
                    if (sugg.length) {
                      const addBeat = (r) => {
                        const row = { id: 'ros-' + Date.now().toString(36), time: r.time || '', segment: r.segment, notes: '' };
                        if (r.day) row.day = r.day;
                        const mine = Array.isArray(event.ros) ? event.ros.slice() : [];
                        const at = r.time ? mine.findIndex((x) => x && parseStartMinutes(x.time) != null && parseStartMinutes(x.time) > parseStartMinutes(r.time)) : -1;
                        if (at < 0) mine.push(row); else mine.splice(at, 0, row);
                        patchEvent({ ros: mine }, 'Added to your night: ' + String(r.segment).slice(0, 48));
                      };
                      return (
                        <div className="ros-sugg" data-ros-suggestions>
                          <p className="grounding ros-sugg-lead">
                            This is your {SCHEDULE_WORD}, so it stays as you wrote it. Add to your night? The {String(event.type || 'event').toLowerCase()} playbook suggests:
                          </p>
                          {sugg.map((r) => (
                            <div key={r.id} className="then-row ros-sugg-row" data-ros-suggestion>
                              <span className="d ros-sugg-when">{r.time ? fmt12h(r.time) : '·'}</span>
                              <span className="ros-sugg-what">{r.segment}{!r.time && r.rel ? <span className="ros-sugg-rel"> · {r.rel}</span> : null}</span>
                              <button type="button" className="mini" onClick={() => addBeat(r)} aria-label={'Add to your night: ' + r.segment}>Add</button>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    let w = null;
                    try { w = withheldPlaybookBeats(event); } catch (_e) { w = null; }
                    if (!w || !w.owned || !w.count) return null;
                    return (
                      <p className="grounding" style={{ margin: '0 0 var(--sp-3)', color: 'var(--muted)' }}>
                        This is your {SCHEDULE_WORD}, so it stays as you wrote it.
                        {' '}The {String(event.type || 'event').toLowerCase()} playbook has {w.count} more {w.count === 1 ? 'moment' : 'moments'} it didn’t add
                        {w.program > 0 ? `, ${w.program} of them during the event itself` : ''}.
                      </p>
                    );
                  })()}
                  {/* Day-Preview agenda-list (task #54 candidate): the whole day as
                      one scannable list — a planner can see gaps, ownership, and
                      collisions at a glance instead of stepping one moment at a time.
                      Same effectiveRos source as the stepper; overlaps flagged inline. */}
                  {rosOverlaps > 0 && (
                    <div className="later-row" style={{ margin: '0 0 var(--sp-3)', background: 'var(--warn-tint)', borderRadius: 'var(--r-md)', padding: 'var(--sp-3) 14px' }}>
                      <span className="t" style={{ color: 'var(--warn)', fontWeight: 700 }}>{rosOverlaps} {rosOverlaps === 1 ? 'moment overlaps' : 'moments overlap'} another — flagged below.</span>
                    </div>
                  )}
                  {/* THE START TIME, PROPOSED AND OWNED (2026-07-14).
                      The schedule used to manufacture clock times out of nothing: with only
                      "afternoon" it printed 3:00 PM, and with nothing at all it anchored the
                      whole day to a bare 15:00 — times that were shown as fact, SENT TO
                      VENDORS in the brief, and frozen into event.ros the moment the host
                      edited any row. The order of the day is real; the hours were invented.

                      Now the rows say what they actually know ("2h before guests arrive"),
                      and the host is offered the one decision that turns all of it into real
                      times. V2 had NO start-time editor at all — the field existed in the
                      model and nothing could write it — so this is both the proposal and the
                      capture. Grounded: the seed is the host's OWN time-of-day bucket, and we
                      say so. Nothing is written until they tap. */}
                  {/* BOTH CAN EDIT (owner 11/22/2026): once the day is on her clock
                      this row used to vanish, leaving Date & time the only place
                      to move the hour. It stays while the playbook's day follows
                      the start time; a run of show she wrote herself keeps its
                      own times, so there it shows only while rows are unclocked. */}
                  {ros.length > 0 && (ros.some(r => !r.time) || !((event.rosEdited || hostRosRows(event).length) && Array.isArray(event.ros) && event.ros.length)) && (() => {
                    // THE START TIME — GROUNDED, PROPOSED, THE HOST'S TO CHANGE (2026-07-14).
                    //
                    // This used to be invented: with only "afternoon" the schedule printed
                    // 3:00 PM, and with nothing at all it anchored the whole day to a bare
                    // 15:00 — times shown as fact, SENT TO A CATERER as their load-in, and
                    // frozen into event.ros on the first edit. The rows now say what they
                    // actually know ("2h before guests arrive"), and this offers the one
                    // decision that turns all of them into real times.
                    //
                    // The proposal is GROUNDED, not guessed (lib/startTime.js). weather.js
                    // has been computing a REAL sunset for the event's date and city this
                    // whole time — "real, computed — never fabricated", its own words — and
                    // NOTHING CONSUMED IT. An outdoor event should finish in the light, and
                    // the playbook authors its own typical run-length, so:
                    //
                    //    "Sunset is 8:14 PM that day, and a crab feast runs about 4 hours —
                    //     so a 3:44 PM start has you finishing in the light."
                    //
                    // Every number in that sentence is real. With no forecast we fall back to
                    // the host's OWN time-of-day word (their statement, made precise — and we
                    // say so). With neither, we propose NOTHING rather than invent.
                    const prop = (() => { try { return proposeStartTime(event, wx); } catch (_e) { return null; } })();
                    // RE-AUDIT (fresh-eyes, 2026-07-14): with a DERIVED default start time the
                    // run of show now honestly shows relative labels — which makes THIS block
                    // reachable in a third state: a time exists, but it is OURS. proposeStartTime
                    // returns null then (a time is set), so the old copy fell through to
                    // "no clock" — wrong. Say what is actually true: we set it, here's why,
                    // one tap makes it yours and puts the whole day on the clock.
                    const derived = String(event.startTimeSource || '') === 'derived' && String(event.startTime || '').trim();
                    const reading = derived ? startTimeReading(event) : null;
                    return (
                      <div className={neuDay ? 'later-row neu-day-ask neu-day-time' : 'later-row'} data-day-time-card={neuDay ? '' : undefined} style={neuDay ? undefined : { margin: '0 0 var(--sp-3)', background: 'var(--card)', borderRadius: 'var(--r-md)', padding: 'var(--sp-3) 14px' }}>
                        <p className="grounding" style={{ margin: 0 }}>
                          {/* "We pencilled it — not you" is true of a time the app
                              built from a bucket, and FALSE of one the host typed
                              the NUMBER of ("cookout at 5"). Saying it there would
                              trade one inaccuracy for another, so a read time gets
                              its own sentence naming what she said and what we made
                              of it — lib/startTimeFieldsToPersist.js#startTimeReading. */}
                          {derived && reading
                            ? <><b>{reading.line}</b> Every line below reads from it.</>
                            : derived
                            ? <><b>We pencilled in {(clock12(event.startTime) || String(event.startTime))} — not you.</b> Confirm it and every line below becomes a real clock time.</>
                            : startTimeIsConfirmed(event)
                            ? <>Every line below reads from this start time.</>
                            : <>These moments are in order but not on a clock — set a start time and every line below becomes a real one.</>}
                        </p>
                        <div className="actions-row" style={{ marginTop: 'var(--sp-2)', alignItems: 'center' }}>
                          <span className="of">{startTimeFieldWords(event).label}</span>
                          <input className="field neu-day-time-in" type="time" style={neuDay ? undefined : { maxWidth: 130, fontSize: 'var(--t-input)', padding: 'var(--field-compact)' }}
                            value={clock24(event.startTime)}
                            onChange={e => writeStartTime({ startTime: e.target.value }, 'Start time set — the whole day reads from it now.')}
                            aria-label={startTimeFieldWords(event).aria} />
                          {derived ? (
                            <button className="mini" onClick={() => writeStartTime({ confirm: true },
                              'Start time confirmed — the whole day reads from it now.')}>
                              that’s right
                            </button>
                          ) : prop && (
                            <button className="mini" onClick={() => writeStartTime({ startTime: prop.hhmm },
                              'Start time set — the whole day reads from it now.')}>
                              use {prop.label}
                            </button>
                          )}
                          {neuDay && (derived || prop) && (
                            <button type="button" className="neu-key neu-day-another" data-day-another-time onClick={(e) => { const i = e.currentTarget.closest('[data-day-time-card]'); const f = i && i.querySelector('input[type="time"]'); if (f) { f.focus(); try { f.showPicker && f.showPicker(); } catch { /* the field is focused */ } } }}>Another time</button>
                          )}
                        </div>
                        {derived && event.startTimeWhy
                          ? <p className="grounding" style={{ margin: '6px 0 0' }}>{event.startTimeWhy}</p>
                          : prop && <p className="grounding" style={{ margin: '6px 0 0' }}>{prop.why}</p>}
                      </div>
                    );
                  })()}
                  <div className={neuDay ? 'agenda neu-day-agenda' : 'agenda'} data-neu-day-agenda={neuDay ? '' : undefined}>
                    {ros.map((r, i) => {
                      const prev = ros[i - 1];
                      // A row past midnight is on the next date (dayShift), so midnight does not clash with 11 PM.
                      const clash = !!(r && r.time && prev && prev.time && rowMin(r) <= rowMin(prev));
                      const dragging = rosDragId && r.id === rosDragId;
                      const over = rosDragId && rosOverId && r.id === rosOverId && !dragging;
                      return (
                        <div className={'then-row' + (r.done ? ' is-done' : '')} key={r.id || i} data-ros-id={r.id || ''}
                          style={{ alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-2)',
                            ...(dragging ? { opacity: .45 } : null),
                            ...(over ? { boxShadow: 'inset 0 2px 0 var(--steel-soft)' } : null) }}>
                          {/* A row without a clock is not an unknown row — it is a row whose
                              ORDER we know and whose HOUR the host has not given us. Show the
                              knowledge we have ("2h before guests arrive"), not an em-dash and
                              not an invented "15:00". */}
                          {/* 12-hour only on agendas (host order 2026-07-28) — stored HH:MM stays 24h, display never. */}
                          {neuDay && <i className={'neu-light ' + ((r.done || (r.id && (event.rosDone || {})[r.id])) ? 'is-done' : 'is-open')} aria-hidden="true" />}
                          <span className="d" style={{ minWidth: 54 }}>{r.time ? fmt12h(r.time) : (r.rel ? '·' : '—')}</span>
                          {/* An owner prints only when it names someone: the engine's
                              literal "Host" on every row said nothing (Renna audit P0-4). */}
                          <span style={{ flex: 1, minWidth: 0 }}>{r.segment}{r.vendorName ? ' — ' + r.vendorName : ''}{r.owner && r.owner !== r.vendorName && !/^(host|you|me)$/i.test(String(r.owner).trim()) ? <span className="neu-day-ag-owner" style={{ color: 'var(--carbon-muted)' }}> · {r.owner}</span> : null}
                            {!r.time && r.rel && <span style={{ color: 'var(--carbon-muted)' }}> · {r.rel}</span>}</span>
                          {/* HIDE MARKED SURPRISES (owner, 11/22/2026): a marked moment is
                              left out of the family link. Her own rows only — the
                              playbook's rows are not stored until she owns them. */}
                          {r.id && !r.generated && (
                            <button type="button" className="mini" data-ros-surprise aria-pressed={!!r.surprise}
                              onClick={() => writeRosCue(r.id, { surprise: !r.surprise }, r.surprise ? 'No longer a surprise — the family link shows it.' : 'Marked as a surprise — the family link leaves it out.')}>
                              {r.surprise ? 'Surprise · hidden from family' : 'Surprise?'}
                            </button>
                          )}
                          {clash && <span className="tag plan neu-day-ag-flag" style={{ color: 'var(--warn)', background: 'var(--warn-tint)' }}>overlaps</span>}
                          {r.done && <span className="tag plan neu-day-ag-done" style={{ color: 'var(--ok)', background: 'var(--ok-tint)' }}>Done</span>}
                          {/* DRAG HANDLE (host ask 2026-07-28) — pointer-drag reorders (touch
                              included; touch-action none keeps scroll from hijacking), arrow
                              keys nudge one slot for keyboard/SR users. Real stroke SVG grip
                              per the no-dingbat rule; rows without ids stay read-only. */}
                          {r.id ? (
                            <button type="button" className="mini" aria-label={'Move ' + String(r.segment || 'this moment')}
                              style={{ touchAction: 'none', cursor: 'grab', padding: '4px 8px', minHeight: 0, lineHeight: 1 }}
                              onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); rosNudge(r.id, -1); } if (e.key === 'ArrowDown') { e.preventDefault(); rosNudge(r.id, 1); } }}
                              onPointerDown={(e) => {
                                e.preventDefault();
                                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is best-effort */ }
                                setRosDragId(r.id); setRosOverId(r.id);
                              }}
                              onPointerMove={(e) => {
                                if (!rosDragId) return;
                                const id = rosRowFromPoint(e.clientX, e.clientY);
                                if (id) setRosOverId(id);
                              }}
                              onPointerUp={() => {
                                if (rosDragId && rosOverId && rosDragId !== rosOverId) moveRosRow(rosDragId, rosOverId);
                                setRosDragId(null); setRosOverId(null);
                              }}
                              onPointerCancel={() => { setRosDragId(null); setRosOverId(null); }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ display: 'block' }} aria-hidden="true">
                                <path d="M4 9h16M4 15h16" />
                              </svg>
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : ros.length === 0 ? (
                <>
                  <h1 className="mega" style={{ fontSize: 'var(--t-display-l)', lineHeight: 1.08 }}>No {SCHEDULE_WORD} yet</h1>
                  <p className="day-empty">Your day schedule fills in as vendors and their arrival times settle — then this screen becomes one thing at a time, in the order the day runs.</p>
                  {/* Per-screen audit: the old empty state told a real host to “Try the
                      Wedding” (a demo) with no real action. The run of show is built from
                      vendor arrival times, so route to the surface that populates it. */}
                  <button className="cta" style={{ marginTop: 18 }} onClick={() => setSheet({ kind: 'vendors' })}>Add vendors &amp; arrival times</button>
                </>
              ) : dayIdx >= ros.length ? (
                <>
                  <div className="clock" style={solemn ? { fontSize: 'clamp(30px,10cqw,40px)', fontFamily: 'var(--serif-read)', fontWeight: 500, letterSpacing: '-.01em' } : { fontSize: 'clamp(34px,11cqw,44px)', fontWeight: 700, letterSpacing: '-.03em' }}>{solemn ? 'That’s all of it. Thank you for carrying today.' : 'That’s the whole day.'}</div>
                  <p className="day-empty">All {ros.length} moments walked through, in order, from {THE_SCHEDULE}.</p>
                  <button className="cta" style={{ marginTop: 18 }} onClick={() => setDayIdx(0)}>Walk it again</button>
                </>
              ) : (
                <>
                  {/* Figma 331:61: NO giant clock — the time rides in the eyebrow ("10:30 · NOW"),
                      the MOMENT NAME is the hero. "Walk it" shows ONE calm moment; the full editable
                      list lives in "Full agenda". */}
                  {/* PROPOSE-DON'T-ASK (the day-of ruling) — the SAME three-state proposal the Full-agenda
                      renderer uses above (6740), surfaced in the Walk-it view so both modes offer it
                      consistently: an untimed day pencils the WHOLE run of show from one grounded start
                      (not nine taps). Accepting writes event.startTime; playbookRunOfShow reflows every
                      moment to a real clock. Handles: OUR derived guess awaiting a yes · a fresh proposal. */}
                  {dayPencilOffer && !startQ && (() => {
                    const { prop, derived } = dayPencilOffer;
                    const reading = derived ? startTimeReading(event) : null;
                    // Composed from the parity kit at COMPACT density — same propose atoms as
                    // budget B1, tighter card rhythm. The eyebrow/why/accept shape is the
                    // shared Propose-Don't-Ask primitive (day-of 331:61 + budget 344:61).
                    return (
                      <div className="now-card" data-day-offer style={{ marginBottom: 'var(--sp-3)', borderColor: 'var(--steel-muted)' }}>
                        {/* Same distinction as the run-of-show row above: a time
                            the host gave the number for was not pencilled by us. */}
                        <Eyebrow tone="steel">{derived ? (reading ? 'We read the half of the day' : 'We pencilled the times — not you') : 'Want me to pencil in times?'}</Eyebrow>
                        <Grounding gap={ASK_COMPACT.eyebrowToValue}>
                          {derived && reading
                            ? <>{reading.line} Every moment then reads from it.</>
                            : derived
                            ? <>Confirm and every moment becomes a real clock. {event.startTimeWhy || ''}</>
                            : <>I’ll work back from a {prop.label} start so the whole day has a clock — nothing’s locked, nudge anything. {prop.why}</>}
                        </Grounding>
                        <CtaRow gap={ASK_COMPACT.whyToCta}>
                          <button className="cta"
                            onClick={() => derived
                              ? writeStartTime({ confirm: true }, 'Start time confirmed — the whole day reads from it now.')
                              : writeStartTime({ startTime: prop.hhmm }, 'Penciled the day from your ' + prop.label + ' start — nudge any time you like.')}>
                            {derived ? (reading ? 'That’s right — pencil the day from it' : 'That’s right — pencil them in') : 'Yes, pencil them in'}
                          </button>
                        </CtaRow>
                      </div>
                    );
                  })()}
                  {/* THE DAY DIAL (P2, owner-approved 12/8; ?neu=1): the walk-through's
                      own moments and index around a ring. Off the flag, nothing here. */}
                  {neuOn(typeof window !== 'undefined' ? window.location.search : '') && (
                    <NeuDayDial trip={/trip|couple/i.test(String(event.type || ''))} ros={ros} dayIdx={dayIdx} setDayIdx={setDayIdx} done={event.rosDone || {}}
                      nowMin={nowMin} minsOf={cueMins} startMin={parseStartMinutes(event.startTime)} live={!!liveDay} fmt12h={fmt12h} />
                  )}
                  {neuDay && neuStartQEl}
                  {(() => {
                    const cur = ros[dayIdx];
                    // Split the one long ROS segment into a short NAME + a guide sentence, the way
                    // Figma 331:61 does ("Final plating." + "Fill the chafing dishes…"). Runtime
                    // moments carry a single string; the first clause before a colon/semicolon is
                    // the name, the rest is the guide. No delimiter → the whole thing is the name.
                    const seg = String(cur.segment || 'This moment').trim();
                    const sm = seg.match(/^(.{3,42}?)\s*[:;]\s+(.+)$/);
                    let name = sm ? sm[1].trim() : seg;
                    if (!/[.!?]$/.test(name)) name += '.';           // Figma names close with a period
                    const guide = (sm ? sm[2] : (cur.notes || '')).replace(/\s*;\s*/g, ', ').trim();
                    const timeSet = !!cur.time;
                    const editing = cur.id && timeEditIds.has(cur.id);
                    const ownerNamed = cur.owner && !/^(you|host|me)$/i.test(String(cur.owner).trim());
                    const ownerPhrase = solemn ? 'You lead this' : (ownerNamed ? cur.owner + ' runs this' : 'You run this');
                    return (
                      <div style={{ marginTop: 'var(--sp-2)' }}>
                        {/* Eyebrow: time-set promotes to a live "10:30 · NOW" (state 2); otherwise the calm sequence label (state 1). */}
                        {!neuDay && <div className="now-label" style={timeSet ? { color: 'var(--warn)' } : undefined}>
                          {/* "NOW" ONLY MEANS NOW (UX_11 rule 13, 11/24/2026). This
                              walkthrough runs any day, and every timed step wore
                              "· NOW ·" the day before and two days after. It says
                              now only for the cue the clock is on (lib/dayOfHero,
                              the reader the board's hero uses). */}
                          {timeSet
                            ? fmt12h(cur.time) + ((() => { try { const h = dayOfHero(event, new Date()); return !!(h && h.state === 'now' && h.cue && (h.cue === cur || (h.cue.id && h.cue.id === cur.id))); } catch (_e) { return false; } })() ? ' · now · you run this' : ' · you run this')
                            : (dayIdx === 0 ? (isPast ? 'How it started' : 'Today · you run it') : 'Then')}
                        </div>}
                        {!neuDay && dayIdx === 0 && !timeSet && !solemn && <div className="of" style={{ marginTop: 6, color: 'var(--muted)' }}>First thing</div>}
                        {/* The moment NAME is the hero (Figma). Solemn → the calm serif leads. */}
                        {neuDay && guide && (
                          <button type="button" className={'neu-day-guide' + (guideOpen === dayIdx ? ' is-open' : '')} data-neu-day-guide aria-expanded={guideOpen === dayIdx}
                            onClick={() => setGuideOpen(guideOpen === dayIdx ? -1 : dayIdx)}>{guide}</button>
                        )}
                        {!neuDay && (<>
                        <h2 style={solemn
                          ? { fontFamily: 'var(--serif-read)', fontWeight: 500, fontSize: 'var(--t-display-l)', letterSpacing: '-.01em', lineHeight: 1.12, margin: 'var(--sp-3) 0 0' }
                          : { fontFamily: 'var(--sans)', fontWeight: 750, fontSize: 'var(--t-display-l)', letterSpacing: '-.02em', lineHeight: 1.1, margin: 'var(--sp-3) 0 0' }}>{name}</h2>
                        {/* The guide sentence — the host GUIDE VOICE (Newsreader italic). */}
                        {guide && <p style={{ fontFamily: 'var(--serif-read)', fontStyle: 'normal', color: 'var(--ink-soft)', fontSize: 'var(--t-input)', lineHeight: 1.45, margin: 'var(--sp-2) 0 0' }}>{guide}</p>}
                        </>)}
                        {/* ONE honest line — owner · time. Set → the clock; unset → "Set a time ›" (no fake clock).
                            The full time+owner editor lives in Full agenda; Walk it stays calm. */}
                        <p className="meta" style={{ margin: 'var(--sp-4) 0 0', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span aria-hidden="true" className="meta-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: timeSet ? 'var(--warn)' : 'var(--steel-soft)', display: 'inline-block', flexShrink: 0 }} />
                          <span className="neu-day-owner">{ownerPhrase}</span>
                          {/* The bare clock read as nothing (owner 12/11 04:38: "Does host know what this is?"): it
                              says what it is, the time this step starts, and that tapping it moves the step. */}
                          {neuDay && !isPast && cur.id && (timeSet || editing) && <label htmlFor="ros-cue-time" className="neu-day-time-lbl">This step starts</label>}
                          {!isPast && cur.id ? ((timeSet || editing) ? (
                            <input id="ros-cue-time" className="field" type="time" style={{ maxWidth: 130, fontSize: 'var(--t-input)', padding: 'var(--field-compact)' }}
                              value={clock24(cur.time)} autoFocus={!cur.time}
                              onChange={e => { writeRosCue(cur.id, { time: e.target.value }, e.target.value ? (cur.segment || 'This moment') + ' — ' + e.target.value + ' on the schedule.' : (cur.segment || 'This moment') + ' — time cleared.'); }}
                              aria-label={'Time for ' + (cur.segment || 'this moment')} />
                          ) : (<>
                            <span aria-hidden="true" style={{ color: 'var(--faint)' }}>·</span>
                            {cur.rel && <span style={{ color: 'var(--steel-soft)' }}>~{cur.rel}</span>}
                            <button className="tap-44" onClick={() => setTimeEditIds(s => { const n = new Set(s); n.add(cur.id); return n; })}
                              style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'var(--steel-soft)', fontWeight: 600, cursor: 'pointer' }}>Set a time ›</button>
                          </>)) : null}
                        </p>
                        {/* Off the day it only steps the rehearsal, so it says so,
                            quietly: "Next moment ›", never lit; "Done — next" is for the
                            day itself (owner, 12/2/2026, "Go with Recommended"; for
                            everyone, flag or not: "Unflag both for everyone too"). */}
                        {(!neuDay || days === 0) && <button className={days !== 0 ? 'mini' : 'cta' + ((dayPencilOffer || startQ) ? ' soft' : '')} style={{ marginTop: 'var(--sp-4)' }} onClick={() => {
                          const cue = cur;
                          // DAY-OF ONLY: write the per-cue done flag (event.rosDone; effectiveRos overlays it).
                          if (days === 0 && cue && cue.id) {
                            patchEvent({ rosDone: { ...(event.rosDone || {}), [cue.id]: true } }, null);
                            if (!solemn && dayIdx === ros.length - 1) feedback('magic');
                          } else {
                            feedback(!solemn && dayIdx === ros.length - 1 ? 'magic' : 'act');
                          }
                          setDayIdx(i => i + 1);
                        }}>
                          {days !== 0 ? 'Next moment ›' : cueDoneLabel({ solemn, last: dayIdx === ros.length - 1, walk: true })}
                        </button>}
                      </div>
                    );
                  })()}
                  {/* UP NEXT — the next TWO moments, so three beats are visible at once
                      (host ruling 2026-07-28: "six plus but three visible"). Now that every
                      playbook authors 6-9 programme beats, one-at-a-time was too narrow a
                      window to run a day from — but dumping the list is the thing the
                      call-sheet ruling rejected. So: HIERARCHY, not a flat list. The next
                      moment keeps its weight; the one after it is a quieter line beneath.
                      The whole editable agenda still lives in "Full agenda". */}
                  {!neuDay && dayIdx < ros.length - 1 && (() => {
                    const clean = (r) => String((r && r.segment) || '').replace(/\s*[:;]\s*/g, ' · ').replace(/,\s+/g, ' · ');
                    const nx = ros[dayIdx + 1];
                    const after = dayIdx + 2 < ros.length ? ros[dayIdx + 2] : null;
                    return (
                      <div className="then" style={{ marginTop: 'var(--sp-5)' }}>
                        <div className="eyebrow">{(solemn ? 'Then' : 'Up next') + (nx.time ? ' · ' + fmt12h(nx.time) : '')}</div>
                        <p style={{ margin: 'var(--sp-2) 0 0', color: 'var(--steel-soft)', fontSize: 'var(--t-input)', lineHeight: 1.4 }}>{clean(nx)}{nx.vendorName ? ' · ' + nx.vendorName : ''}</p>
                        {after && (
                          <p style={{ margin: 'var(--sp-2) 0 0', color: 'var(--carbon-muted)', fontSize: 'var(--t-note)', lineHeight: 1.4 }}>
                            {(after.time ? fmt12h(after.time) + ' · ' : 'then · ') + clean(after)}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  {/* ── ALL THROUGH THE DAY (host directive 2026-07-28) ──────────────
                      The playbooks author these as `when: 'during'`; rosWhenOffset
                      returns null for them (a continuous duty is not a point in
                      time) and the builder skipped them, so 30 authored rows — one
                      per event type, several of them SAFETY rows ("keep the fryer
                      attended at all times") — never reached a host. They cannot
                      join the timed spine, so they stand beside it and tick off the
                      same way, on the same rosDone ledger. */}
                  {(() => {
                    const during = (() => { try { return playbookDuringCues(event) || []; } catch { return []; } })();
                    if (!during.length) return null;
                    const done = event.rosDone || {};
                    const doneN = during.filter(c => done[c.id]).length;
                    return (
                      <div className="then" style={{ marginTop: 'var(--sp-5)' }}>
                        <div className="eyebrow">All through the day{doneN ? ` · ${doneN} of ${during.length}` : ''}</div>
                        {during.map(c => (
                          <button key={c.id} className={'then-row' + (done[c.id] ? ' is-done' : '')}
                            style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', borderBottom: '1px solid var(--carbon-line)', color: 'inherit', font: 'inherit', cursor: 'pointer' }}
                            aria-pressed={!!done[c.id]}
                            onClick={() => patchEvent({ rosDone: { ...done, [c.id]: !done[c.id] }, ...(done[c.id] ? {} : { rosTicks: { ...(event.rosTicks || {}), [c.id]: ((event.rosTicks || {})[c.id] || 0) + 1 } }) },
                              done[c.id] ? null : 'Handled: ' + String(c.segment || '').slice(0, 46) + '…')}>
                            <span className="dot" aria-hidden="true" />
                            <span className="d" style={{ minWidth: 54, color: 'var(--carbon-muted)' }}>ongoing</span>
                            <span>{c.segment}</span>
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                  {/* ── THE PHASE SPINE (Figma 110:60 / 524:60) ────────────────────
                      Deliberately the LAST thing built. Until every playbook authored
                      its programme, three of the five phases in those frames had no
                      data behind them — five labelled segments over a day that
                      supported two. Now it is a real projection: phases derive from
                      each row's kind and offset, counts come from the same rosDone
                      ledger the rows tick, and a phase with no rows simply does not
                      render rather than being drawn empty. */}
                  {(() => {
                    // ONE DERIVATION (orchestrator, 12/2/2026): lib/partPathsDay daySpine,
                    // the path's own reader. The rows carry a time, not _min, so the
                    // spine used to bucket by kind alone and the host's own rows all
                    // landed in "The event"; minutes now come from each row's time,
                    // anchored on her start time (dayState's doors rule).
                    // For everyone, flag or not (owner, 12/2/2026: "Approve the spine
                    // for everyone").
                    if (neuDay) return null;   // the depth look walks the day on the dial; the phases are Start to finish below
                    const { phases: rawPhases, programme } = (() => { try { return daySpine(event, ros); } catch { return { phases: [], programme: [] }; } })();
                    // A trip has no doors: its phases read "You arrive", "Your day" (the dial's own words), never "Doors done".
                    const phases = arrivalWords(event).time === 'Doors' ? rawPhases : rawPhases.map(p => ({ ...p, label: TRIP_PHASE_LABEL[p.id] || p.label }));
                    const manyDays = programme.length > 1;
                    if (!manyDays && phases.length < 2) return null;   // one phase is not a spine
                    if (manyDays) {
                      return (
                        <div data-day-spine="days" style={{ marginTop: 34, display: 'grid', gap: 14 }}>
                          {programme.map(d => (
                            <div key={d.day}>
                              <div style={{ display: 'flex', justifyContent: 'space-between',
                                alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
                                {/* The day names itself. Without this the host cannot tell
                                    which spine is which, and a stack of identical bars is
                                    worse than one bar. */}
                                <span style={{ fontSize: 'var(--t-caption)', fontWeight: 650,
                                  color: d.state === 'now' ? 'var(--progress)'
                                    : d.state === 'done' ? 'var(--ok)' : 'var(--carbon-muted)' }}>
                                  {d.label}
                                </span>
                                <span style={{ fontSize: 'var(--t-caption)', color: 'var(--carbon-muted)' }}>
                                  {d.done} of {d.total}
                                </span>
                              </div>
                              <div style={{ display: 'flex', gap: 6 }}>
                                {d.phases.map(ph => (
                                  <div key={ph.id} data-phase={ph.id} style={{ flex: 1, height: 3, borderRadius: 2,
                                    overflow: 'hidden', background: 'var(--carbon-line)' }}>
                                    <div style={{ height: '100%',
                                      width: `${ph.total ? Math.round((ph.done / ph.total) * 100) : 0}%`,
                                      background: ph.state === 'done' ? 'var(--ok)'
                                        : ph.state === 'now' ? 'var(--progress)' : 'var(--steel-soft)',
                                      transition: 'width 260ms var(--ease-out)' }} />
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    return (
                      <div data-day-spine style={{ marginTop: 34 }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {phases.map(ph => (
                            <div key={ph.id} data-phase={ph.id} style={{ flex: 1, height: 3, borderRadius: 2, overflow: 'hidden',
                              background: 'var(--carbon-line)' }}>
                              <div style={{ height: '100%', width: `${ph.total ? Math.round((ph.done / ph.total) * 100) : 0}%`,
                                /* 'now' is IN PROGRESS, not a warning. --warn means "needs
                                   attention / approaching / incomplete" (UX_02), so painting
                                   the phase the host is currently standing in amber tells them
                                   something is wrong at the exact moment they are simply doing
                                   the thing. --progress exists for precisely this tier — its
                                   own comment in theme.js says it carries ONLY in-progress,
                                   added so steel could stop doing triple duty. It had never
                                   been used from the shell. Same trap the competitive read
                                   flagged in Blink, which tints its current row amber. */
                                background: ph.state === 'done' ? 'var(--ok)' : ph.state === 'now' ? 'var(--progress)' : 'var(--steel-soft)',
                                transition: 'width 260ms var(--ease-out)' }} />
                            </div>
                          ))}
                        </div>
                        {/* ── NOT A LEGEND (host 2026-07-28: "doesn't look like the latest
                            innovative designs we did in Figma") ─────────────────────────
                            Figma 39:60 "15 · ELEGANT — T-0 day-of" labels the spine ONCE:
                            the phase just finished on the left, in green, and the work
                            remaining on the right. I had put a caption under every segment,
                            which turns a glanceable bar into a chart legend and spends the
                            void the frame deliberately keeps. One line, two facts. */}
                        {(() => {
                          const lastDone = [...phases].reverse().find(p => p.state === 'done');
                          const now = phases.find(p => p.state === 'now');
                          const left = lastDone ? `${lastDone.label} done` : (now ? now.label : '');
                          const beats = phases.reduce((n, p) => n + Math.max(0, (p.total || 0) - (p.done || 0)), 0);
                          // Before the day nothing could have been done yet, so the
                          // caption is neutral, not amber (owner, 12/2/2026; for everyone:
                          // "Unflag both for everyone too").
                          const captionTone = lastDone ? 'var(--ok)' : days > 0 ? 'var(--carbon-muted)' : 'var(--warn)';
                          return (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
                              gap: 12, marginTop: 8 }}>
                              <span style={{ fontSize: 'var(--t-caption)', fontWeight: 650,
                                color: captionTone }} data-spine-caption>{left}</span>
                              <span style={{ fontSize: 'var(--t-caption)', color: 'var(--carbon-muted)' }}>
                                {beats} {beats === 1 ? 'beat' : 'beats'} to go
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })()}
                  {/* Quiet count + print (Figma: "4 of 9 done · Print the day sheet"). */}
                  <div className="actions-row" style={{ marginTop: 'var(--sp-5)', alignItems: 'center', gap: 'var(--sp-3)' }}>
                    {!neuDay && <span className="of">{ros.filter(r => r && r.done).length} of {ros.length} done</span>}
                    <button className="mini" onClick={() => window.print()}>Print the day sheet</button>
                    {(vf.name || vf.city) && !vf.isPublic && <button className="mini" onClick={() => { try { openDraft('Parking instructions', draftParkingInstructions(event), null, neuDay ? { neuDraft: 'parking', heading: 'Parking note' } : undefined); } catch { toast('Couldn’t draft it.'); } }}>Parking note</button>}
                  </div>
                  {neuDay && (
                    <div className="neu-day-screen" data-neu-screen-keys role="group" aria-label="The screen">
                      <p className="neu-day-screen-h">The screen</p>
                      <button type="button" className="neu-day-scr" data-neu-screen-off-key onClick={() => setScreenOff(true)}>
                        <span className="t">Clock now</span><span className="s">Tap to wake</span>
                      </button>
                      <button type="button" className="neu-day-scr" data-neu-auto-clock aria-pressed={autoClock}
                        onClick={() => { const v = !autoClock; setAutoClock(v); savePref('ngw.day.autoClock', v); }}>
                        <span className="t">Clock when idle</span><span className="s">{autoClock ? 'On · 2 min' : 'Off'}</span>
                      </button>
                      <button type="button" className="neu-day-scr" data-neu-keep-awake aria-pressed={canWake && keepAwake} disabled={!canWake}
                        onClick={() => { const v = !keepAwake; setKeepAwake(v); savePref('ngw.day.keepAwake', v); }}>
                        <span className="t">Keep screen on</span><span className="s">{!canWake ? 'This browser can’t' : keepAwake ? 'On' : 'Off'}</span>
                      </button>
                    </div>
                  )}
                </>
              )}
              {neuDay && !neuPast && (
                <div className="neu-day-tail" data-neu-day-tail>
                  {dayWeatherCard()}
                  {dayRemindersRow()}
                  {dayOfCard('Before the big day')}
                  {!listSettled && momentSuggestion()}
                  {neuPathEl}
                </div>
              )}
            </section>
          )}
          {/* THE IDLE FACE IS DRAWN ONCE, outside the live, morning and planning pages, so a face left up stays up when the day changes under it. */}
          {neuDay && stage === 'day' && screenOff && <NeuScreenOff ros={ros} done={event.rosDone || {}} minsOf={cueMins} fmt12h={fmt12h} onWake={wake} live={!!liveDay} plan={neuPlanOff()} onDate={onDate} />}
  </>);
}
