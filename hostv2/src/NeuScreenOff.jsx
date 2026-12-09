// ─── SCREEN OFF (canvas 07 Screensaver; FB3; owner 12/9 2:20 PM "keep installing screens") ──────────────
// Behind ?neu=1: the phone left on the table on the day. Black, the date, the clock large and light, and at the
// foot what is next ("Next up · 3:45 PM", the moment's own words) with a thin line filling toward it and how long
// until it. Nothing else, no keys: tap anywhere (or any key) to wake. It holds the screen awake while it shows
// (Screen Wake Lock, where the browser allows it; nothing breaks where it doesn't). The clock moves once a minute;
// nothing else moves. It reads the same run of show The Day walks, and says nothing it doesn't have: no next
// moment, no "Next up".
import { useEffect, useRef, useState } from 'react';
import './neu.css';

const minsNow = (d) => d.getHours() * 60 + d.getMinutes();
const hhmm = (d) => { const h = d.getHours() % 12 || 12; return h + ':' + String(d.getMinutes()).padStart(2, '0'); };

/** The moment after now, and the one it follows: { next, prevMins } from a run of show with times. */
export function nextMoment(ros, minsOf, nowMins) {
  const timed = (Array.isArray(ros) ? ros : []).filter((r) => r && r.time).map((r) => ({ r, m: minsOf(r.time) })).filter((x) => Number.isFinite(x.m)).sort((a, b) => a.m - b.m);
  const k = timed.findIndex((x) => x.m >= nowMins);
  if (k < 0) return { next: null, prevMins: null, nextMins: null };
  return { next: timed[k].r, nextMins: timed[k].m, prevMins: k > 0 ? timed[k - 1].m : null };
}

export default function NeuScreenOff({ ros, minsOf, fmt12h, onWake, live = true }) {
  const [now, setNow] = useState(() => new Date());
  const lock = useRef(null);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    const wake = (e) => { if (e && e.type === 'keydown' && e.key === 'Tab') return; onWake(); };
    window.addEventListener('keydown', wake);
    (async () => { try { if (navigator.wakeLock) lock.current = await navigator.wakeLock.request('screen'); } catch { /* not here */ } })();
    return () => { clearInterval(t); window.removeEventListener('keydown', wake); try { lock.current && lock.current.release(); } catch { /* fine */ } };
  }, [onWake]);
  const nm = minsNow(now);
  // Before the day, "now" is not on the run of show: it shows the day's first moment, labelled as the day's, with
  // no countdown and no line (a clock time today would point at Saturday's plan and lie about it).
  const { next, nextMins, prevMins } = nextMoment(ros, minsOf, live ? nm : -1);
  const left = live && next ? nextMins - nm : null;
  const span = live && next && prevMins != null ? Math.max(1, nextMins - prevMins) : null;
  const fill = span ? Math.max(0, Math.min(1, (nm - prevMins) / span)) : null;
  const words = next ? String(next.segment || '').trim() : '';
  return (
    <div className="neu-off" data-neu-screen-off role="button" tabIndex={0} aria-label="Screen off. Tap to wake." onClick={onWake}>
      <div className="neu-off-top">
        <p className="neu-off-date">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <p className="neu-off-clock">{hhmm(now)}</p>
      </div>
      <div className="neu-off-foot">
        {next && (<>
          <p className="neu-off-next">{live ? 'Next up' : 'On the day, first'} · <b>{fmt12h(next.time)}</b></p>
          {words && <p className="neu-off-what">{words}</p>}
          {fill != null && <span className="neu-off-line" aria-hidden="true"><i style={{ width: (fill * 100).toFixed(1) + '%' }} /></span>}
        </>)}
        <p className="neu-off-hint">{left != null ? (left === 0 ? 'Now · ' : left + (left === 1 ? ' minute' : ' minutes') + ' · ') : ''}tap anywhere to wake</p>
      </div>
    </div>
  );
}
