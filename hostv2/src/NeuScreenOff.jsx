// ─── SCREEN OFF (canvas 07 Screensaver; FB3; owner 12/9 2:20 PM "keep installing screens") ──────────────
// Behind ?neu=1: the phone left on the table on the day. Black, the date, the clock large and light, and at the
// foot what is next ("Next up · 3:45 PM", the moment's own words) with a thin line filling toward it and how long
// until it. Nothing else, no keys: tap anywhere (or any key) to wake. It holds the screen awake while it shows
// (Screen Wake Lock, where the browser allows it; nothing breaks where it doesn't). The clock moves once a minute;
// nothing else moves. It reads the same run of show The Day walks, and says nothing it doesn't have: no next
// moment, no "Next up".
//
// ON A TABLET (canvas BG3 the day, BG3W the same on white; BG4 and BG4W before the day, the counter view; 12/12/2026):
// the same face at 768px and up, larger, in the theme's own colors, with the whole day on one line under what is next
// (BG3), or, before the day, how many days are left, the one thing first and the week as beads (BG4). Every wide-only
// element carries .neu-off-wide, which the stylesheet shows from 768px; the phone's own lines carry .neu-off-narrow.
import { useEffect, useRef, useState } from 'react';
import './neu.css';
import { nextMoment } from './neuMode.js';
import { localISO, getToday } from '@app/lib/dates';
import { DayLine, dayModel } from './NeuVpDay.jsx';

const minsNow = (d) => d.getHours() * 60 + d.getMinutes();
const hhmm = (d) => { const h = d.getHours() % 12 || 12; return h + ':' + String(d.getMinutes()).padStart(2, '0'); };
const firstName = (o) => (!o || /^(you|host|me)$/i.test(String(o).trim()) ? 'You' : String(o).trim().split(/\s+/)[0]);

// BEFORE THE DAY, THE COUNTER VIEW (BG4): `plan` = { name, dateLabel, days, first, sub, beads: [{ key, n, label, kind }] }.
function PlanFace({ plan, now, onWake }) {
  return (
    <div className="neu-off is-plan" data-neu-screen-off data-neu-plan-off role="button" tabIndex={0} aria-label="Screen off. Tap to wake." onClick={onWake}>
      <div className="neu-off-top">
        <p className="neu-off-date">{plan.name} · {plan.dateLabel}</p>
        <p className="neu-off-clock neu-off-count"><span data-neu-plan-days>{plan.days}</span><small>{plan.days === 1 ? 'day' : 'days'}</small></p>
      </div>
      <div className="neu-off-foot">
        {plan.first && (<>
          <p className="neu-off-lead"><i className="neu-light is-now" aria-hidden="true" />One thing first</p>
          <p className="neu-off-what">{plan.first}</p>
          {plan.sub && <p className="neu-off-sub">{plan.sub}</p>}
        </>)}
        <ul className="neu-off-week" data-neu-plan-week>
          {plan.beads.map((b) => (
            <li key={b.key} className={'neu-off-wk is-' + b.kind}>
              <b>{b.n}</b>
              <i className={'neu-off-bead' + (b.kind === 'late' ? ' is-late' : b.kind === 'today' ? ' is-today' : '')} aria-hidden="true" />
              <span>{b.label}</span>
            </li>
          ))}
        </ul>
        <p className="neu-off-hint">Tap anywhere to wake · {hhmm(now)}</p>
      </div>
    </div>
  );
}

export default function NeuScreenOff({ ros, done = {}, minsOf, fmt12h, onWake, live = true, plan = null, onDate }) {
  const [now, setNow] = useState(() => new Date());
  const [held, setHeld] = useState(false);
  const lock = useRef(null);
  useEffect(() => {
    const t = setInterval(() => { setNow(new Date()); if (onDate) onDate(localISO(getToday())); }, 15000);
    const wake = (e) => { if (e && e.type === 'keydown' && e.key === 'Tab') return; onWake(); };
    window.addEventListener('keydown', wake);
    (async () => { try { if (navigator.wakeLock) { lock.current = await navigator.wakeLock.request('screen'); setHeld(true); } } catch { /* not here */ } })();
    return () => { clearInterval(t); window.removeEventListener('keydown', wake); try { lock.current && lock.current.release(); } catch { /* fine */ } };
  }, [onWake, onDate]);
  if (plan) return <PlanFace plan={plan} now={now} onWake={onWake} />;
  const nm = minsNow(now);
  // Before the day, "now" is not on the run of show: it shows the day's first moment, labelled as the day's, with
  // no countdown and no line (a clock time today would point at Saturday's plan and lie about it).
  const { next, nextMins, prevMins } = nextMoment(ros, minsOf, live ? nm : -1);
  const left = live && next ? nextMins - nm : null;
  const span = live && next && prevMins != null ? Math.max(1, nextMins - prevMins) : null;
  const fill = span ? Math.max(0, Math.min(1, (nm - prevMins) / span)) : null;
  const words = next ? String(next.segment || '').trim() : '';
  const model = live ? dayModel(ros, { done, nowMin: nm, minsOf }) : null;
  const lead = !next ? null : !live ? 'On the day, first · ' + fmt12h(next.time)
    : (left === 0 ? 'Now' : 'In ' + left + (left === 1 ? ' minute' : ' minutes')) + ' · ' + firstName(next.owner);
  return (
    <div className="neu-off" data-neu-screen-off role="button" tabIndex={0} aria-label="Screen off. Tap to wake." onClick={onWake}>
      <div className="neu-off-top">
        <p className="neu-off-date">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}{model && model.total > 0 && <span className="neu-off-wide"> · {model.doneN} of {model.total} done</span>}</p>
        <p className="neu-off-clock">{hhmm(now)}</p>
      </div>
      <div className="neu-off-foot">
        {next && (<>
          <p className="neu-off-next neu-off-narrow">{live ? 'Next up' : 'On the day, first'} · <b>{fmt12h(next.time)}</b></p>
          <p className="neu-off-lead neu-off-wide"><i className="neu-light is-now" aria-hidden="true" />{lead}</p>
          {words && <p className="neu-off-what">{words}</p>}
          {fill != null && <span className="neu-off-line neu-off-narrow" aria-hidden="true"><i style={{ width: (fill * 100).toFixed(1) + '%' }} /></span>}
        </>)}
        {model && <div className="neu-off-wide neu-off-daywrap"><DayLine model={model} nowMin={nm} fmt12h={fmt12h} dim /></div>}
        <p className="neu-off-hint"><span className="neu-off-narrow">{left != null ? (left === 0 ? 'Now · ' : left + (left === 1 ? ' minute' : ' minutes') + ' · ') : ''}tap anywhere to wake</span>
          <span className="neu-off-wide">Tap anywhere to wake{held ? ' · the screen stays on while the day runs' : ''}</span></p>
      </div>
    </div>
  );
}
