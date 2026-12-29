// ─── THE DAY ON AN IPAD OR A DESKTOP (canvas TD5-D / TD5-IL / TD5-IP, BG1, BG2; owner 12/12/2026: "parity is not name
// only ... they need to be improved and redesigned") ─────────────────────────────────────────────────────────────
// Behind ?neu=1 only. Two pieces, both reading the run of show The Day already walks, so there is one day and never two answers:
//
//   NeuDayList  The whole day, in the sheet the live screen's "The whole day" row opens (owner 12/26/2026). A row is a
//               moment: done ones carved with a tick, the one the dial is on bold, a moment that has slipped carries an amber
//               light. TAP A ROW AND THE DIAL TURNS TO IT: one tap where the phone needed Earlier/Later, Earlier/Later, ...
//   NeuBoard    "Stand it up": the device on the counter. The clock large, the moment that is next with its one lit Done key,
//               each person's own lane (who has what left, who is behind), and the whole day on one line with now drawn on it.
//
// Nothing here is invented. A lane is a person who owns a moment in the run of show; "behind" is an open moment whose time has
// passed; the overlap line appears only when lib/rosOverlap counts one; Push the rest writes the run of show like any edit.
import { useEffect, useRef, useState } from 'react';
import { Glyph } from './glyphs';
import { doneOf } from '@app/lib/cueDone';
import { STATUS } from './statusLegend';

const initials = (who) => String(who || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const isHost = (o) => !o || /^(you|host|me)$/i.test(String(o).trim());
export const minsText = (m) => (m >= 60 ? Math.floor(m / 60) + ' hr ' + (m % 60 ? (m % 60) + ' min' : '').trim() : m + ' min').trim();

/** True while a media query matches ('(min-width:768px)'). Module-level, so a resize never remounts what uses it. */
export function useMatch(q) {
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

/** What the board and the list both say, from the run of show and the clock alone. */
export function dayModel(ros, { done = {}, nowMin = 0, minsOf = () => null, hostName = '' } = {}) {
  const rows = (Array.isArray(ros) ? ros : []).filter(Boolean);
  const at = (r) => { const m = r.time ? minsOf(r.time) : null; return Number.isFinite(m) ? m : null; };
  const open = rows.filter((r) => !doneOf(r, done));
  const behindOf = (r) => { const m = at(r); return m != null && m < nowMin ? nowMin - m : 0; };
  // The hero: the first open moment still to come, else the earliest open one (a day that has slipped has no "next").
  const hero = open.find((r) => { const m = at(r); return m != null && m >= nowMin; }) || open[0] || null;
  const behind = open.filter((r) => r !== hero && behindOf(r) > 0);
  const laneOf = (r) => (isHost(r.owner) ? 'You' : String(r.owner).trim());
  const names = [];
  rows.forEach((r) => { const n = laneOf(r); if (!names.includes(n)) names.push(n); });
  const lanes = names.map((name) => {
    const mine = open.filter((r) => laneOf(r) === name);
    const first = mine.find((r) => behindOf(r) > 0) || mine[0] || null;
    return { name, ini: name === 'You' ? (initials(hostName) || 'YOU') : initials(name), left: mine.length, first, behind: first ? behindOf(first) : 0, next: first && first !== hero ? first : (mine[1] || first) };
  }).sort((a, b) => (b.behind > 0) - (a.behind > 0) || b.left - a.left);
  const timed = rows.map(at).filter((m) => m != null);
  return { rows, open, hero, behind, lanes, doneN: rows.length - open.length, total: rows.length, behindN: open.filter((r) => behindOf(r) > 0).length, from: timed.length ? Math.min(...timed) : null, to: timed.length ? Math.max(...timed) : null, at, behindOf };
}

// THE WHOLE DAY (TD5: "The whole day · 7 of 17 done"), and on the day it can be changed (owner 12/26/2026): each row is a
// tick, its time (tap to change it), the moment (tap to turn the dial to it) and a grip to drag or arrow it elsewhere.
// Moments before the one that is on fold under "Earlier". The writes are the caller's; nothing here keeps a second copy.
export function NeuDayList({ ros, done, shown, nowIdx, nowMin, minsOf, fmt12h, clock24, onPick, onTick, onTime, gripProps, dragId, overId }) {
  const box = useRef(null);
  const m = dayModel(ros, { done, nowMin, minsOf });
  const list = m.rows;
  const [earlier, setEarlier] = useState(() => shown < nowIdx);
  const [edit, setEdit] = useState(null);
  const stillOpen = list.slice(0, nowIdx).filter((r) => !doneOf(r, done)).length;
  useEffect(() => {
    // Keep the moment the dial is on in view inside the column (never scrolling the page behind it).
    const c = box.current; if (!c) return;
    const el = c.querySelector('[aria-current="step"]'); if (!el || !c.clientHeight) return;
    const top = el.offsetTop - c.offsetTop;
    if (top < c.scrollTop || top + el.offsetHeight > c.scrollTop + c.clientHeight) c.scrollTop = Math.max(0, top - c.clientHeight / 2);
  }, [shown, list.length]);
  const row = (r, i) => {
    const isDone = doneOf(r, done);
    const late = !isDone && i !== shown && m.behindOf(r) > 0;
    const state = (isDone ? ' is-done' : '') + (i === shown ? ' is-here' : '') + (late ? ' is-behind' : '') + (dragId && r.id === dragId ? ' is-dragged' : '') + (dragId && r.id === overId && r.id !== dragId ? ' is-over' : '');
    const name = r.segment || 'this moment';
    // what is on now starts its own group, apart from the earlier ones above it (owner 12/29/2026)
    const starts = i === nowIdx && nowIdx > 0 ? ' is-from-now' : '';
    return (
      <li key={r.id || i} className={'neu-vp-item neu-vpd-line' + state + starts} data-ros-id={r.id || ''}>
        <button type="button" className="neu-vpd-tick" data-neu-vpd-tick={r.id || i} aria-label={(isDone ? 'Done: ' : 'Not done yet: ') + name} disabled={!r.id} onClick={() => onTick(r, isDone)}>
          {/* the shopping list's tick: one round socket, the row's dot in it (neu.css; owner 12/29/2026). Not aria-pressed: a done mark is not a chosen key. */}
          <span className={'neu-vpd-mark' + (isDone ? ' is-done' : '')} aria-hidden="true"><i className={'neu-light ' + (isDone ? 'is-done' : late ? 'is-late' : i === nowIdx ? 'is-now' : 'is-open')} /></span>
        </button>
        {edit === r.id && r.id ? (
          <input type="time" className="field neu-vpd-edit" data-neu-vpd-edit={r.id} autoFocus aria-label={'Time for ' + name} value={clock24(r.time)}
            onChange={(e) => onTime(r, e.target.value)} onBlur={() => setEdit(null)} />
        ) : (
          <button type="button" className="neu-vpd-row-at" data-neu-vpd-time={r.id || i} disabled={!r.id} onClick={() => setEdit(r.id)}>
            <span>{r.time ? fmt12h(r.time) : 'Set a time'}</span><span className="neu-vpd-now">{isDone ? STATUS.done.word : late ? 'Late' : i === nowIdx ? 'On now' : STATUS.open.word}</span>
          </button>
        )}
        <button type="button" className={'neu-vpd-row' + state} data-neu-vpd-row={r.id || i} aria-current={i === shown ? 'step' : undefined} onClick={() => onPick(i)}>
          <span className="neu-vpd-row-t">{r.segment}</span>
        </button>
        {r.id ? (
          <button type="button" className="neu-vpd-grip" data-neu-vpd-grip={r.id} aria-label={'Move ' + name} {...gripProps(r.id)}>
            <Glyph name="grip" size={14} />
          </button>
        ) : <span />}
      </li>
    );
  };
  return (
    <aside className="neu-vp-day" data-neu-vp-day aria-label="The whole day">
      <p className="neu-vp-day-h" data-neu-vp-day-h>The whole day · {m.doneN} of {m.total} done</p>
      <p className="neu-vpd-hint">Tap a time to change it, or drag to move.</p>
      <div className="neu-vp-day-scroll" ref={box}>
        {nowIdx > 0 && (
          <button type="button" className="neu-vpd-earlier" data-neu-vpd-earlier aria-expanded={earlier} onClick={() => setEarlier((v) => !v)}>
            <span>Earlier</span><span className="neu-vpd-earlier-n">{stillOpen ? stillOpen + ' still open' : nowIdx + ' done'}</span><Glyph name="caret" open={earlier} size={13} />
          </button>
        )}
        <ul className="neu-vp-day-list">
          {list.map((r, i) => (i < nowIdx && !earlier ? null : row(r, i)))}
        </ul>
      </div>
    </aside>
  );
}

// ONE PERSON'S LANE (BG1/BG2): their count of moments left, the one that is theirs next, and when it has slipped, how far.
function Lane({ lane, fmt12h, onDone }) {
  const f = lane.first;
  const late = lane.behind > 0;
  return (
    <article className={'neu-bo-lane' + (late ? ' is-behind' : '')} data-neu-lane={lane.name}>
      <div className="neu-bo-lane-top">
        <span className="neu-bo-av" aria-hidden="true">{lane.ini}</span>
        <span className="neu-bo-lane-who"><b>{lane.name}</b><small>{lane.left} {lane.left === 1 ? 'moment' : 'moments'} left</small></span>
        {late && f && f.id && <button type="button" className="neu-key neu-bo-lane-done" data-neu-lane-done aria-label={'Mark done: ' + f.segment} onClick={() => onDone(f)}><Glyph name="tick" size={13} />Done</button>}
        <span className="neu-bo-lane-n" title="moments left">{lane.left}</span>
      </div>
      {f ? (<>
        <p className="neu-bo-lane-st">{late ? <><i className="neu-light is-late" aria-hidden="true" />Behind · {minsText(lane.behind)}</> : 'Up next · ' + (f.time ? fmt12h(f.time) : 'penciled')}</p>
        <p className="neu-bo-lane-t">{f.segment}</p>
      </>) : <p className="neu-bo-lane-st">All done</p>}
    </article>
  );
}

const hourLabel = (h) => (h % 12 || 12) + (h >= 12 && h < 24 ? 'p' : 'a');

// THE WHOLE DAY ON ONE LINE: every moment a bead at its time, hours under it, now drawn through it.
export function DayLine({ model, nowMin, fmt12h, dim = false, dots = true }) {
  const { from, to } = model;
  if (from == null || to == null || to <= from) return null;
  const pos = (mm) => Math.max(0, Math.min(100, ((mm - from) / (to - from)) * 100));
  const hours = [];
  for (let h = Math.ceil(from / 60); h * 60 <= to; h += 2) hours.push(h);
  const nowAt = pos(nowMin);
  return (
    <div className={'neu-bo-line' + (dim ? ' is-dim' : '')} data-neu-day-line>
      <div className="neu-bo-track">
        <span className="neu-bo-rail" aria-hidden="true" />
        {dots && model.rows.map((r, i) => {
          const mm = model.at(r); if (mm == null) return null;
          const isDone = !model.open.includes(r);
          const state = isDone ? 'done' : r === model.hero ? 'next' : mm < nowMin ? 'behind' : 'open';
          return <i key={r.id || i} className={'neu-bo-bead is-' + state} style={{ left: pos(mm) + '%' }} title={fmt12h(r.time)} />;
        })}
        {nowMin >= from - 30 && nowMin <= to + 30 && (<>
          <span className="neu-bo-now" style={{ left: nowAt + '%' }} aria-hidden="true" />
          <b className="neu-bo-now-l" style={{ left: nowAt + '%' }}>{fmt12h(String(Math.floor(nowMin / 60)).padStart(2, '0') + ':' + String(nowMin % 60).padStart(2, '0'))}</b>
        </>)}
      </div>
      <div className="neu-bo-hours" aria-hidden="true">
        {hours.map((h) => <span key={h} style={{ left: pos(h * 60) + '%' }}>{hourLabel(h)}</span>)}
      </div>
    </div>
  );
}

// STAND IT UP (BG1 on time, BG2 running behind).
export function NeuBoard({ ros, done, nowMin, minsOf, fmt12h, eventName, dateLabel, clock, hostName, overlaps = 0, onDone, onPush, onLeave, onScreenOff }) {
  const leave = useRef(null);
  const [kept, setKept] = useState(false);
  const m = dayModel(ros, { done, nowMin, minsOf, hostName });
  useEffect(() => {
    if (leave.current) leave.current.focus();
    const key = (e) => { if (e.key === 'Escape') onLeave(); };
    window.addEventListener('keydown', key);
    let lock = null;
    (async () => { try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch { /* not here */ } })();
    return () => { window.removeEventListener('keydown', key); try { lock && lock.release(); } catch { /* fine */ } };
  }, [onLeave]);
  const hero = m.hero;
  const heroAt = hero ? m.at(hero) : null;
  const toGo = heroAt != null ? heroAt - nowMin : null;
  const heroOwner = hero ? (isHost(hero.owner) ? 'You run this' : String(hero.owner).trim().split(/\s+/)[0] + ' runs this') : '';
  const heroName = hero ? (isHost(hero.owner) ? (initials(hostName) || 'YOU') : initials(hero.owner)) : '';
  const then = hero ? m.open.find((r) => r !== hero && (m.at(r) == null || heroAt == null || m.at(r) >= heroAt)) : null;
  const crew = m.lanes.length;
  return (
    <div className="neu-bo" data-neu-board role="dialog" aria-modal="true" aria-label="The day, stood up">
      <header className="neu-bo-head">
        <div className="neu-bo-when">
          <p className="neu-bo-date">{eventName} · {dateLabel}</p>
          <p className="neu-bo-clock" data-neu-board-clock>{clock}</p>
        </div>
        <div className="neu-bo-tools">
          <span className="neu-bo-pill" data-neu-board-pill>
            <i className={'neu-light ' + (m.behindN > 0 ? 'is-late' : 'is-done')} aria-hidden="true" />
            {m.behindN > 0 ? m.behindN + ' behind' : 'Nothing behind'} · {crew} on the crew
          </span>
          {onScreenOff && <button type="button" className="neu-key neu-bo-off" data-neu-board-off onClick={onScreenOff}>Screen off</button>}
          <button type="button" className="neu-key neu-bo-leave" data-neu-board-leave ref={leave} onClick={onLeave}>Leave the board</button>
        </div>
      </header>
      <div className="neu-bo-cols">
        <section className="neu-bo-hero" data-neu-board-hero>
          {hero ? (<>
            <p className="neu-bo-hero-k"><i className="neu-light is-now" aria-hidden="true" />{toGo != null && toGo <= 0 ? 'On now' : 'Up next'}{hero.time ? ' · ' + fmt12h(hero.time) : ''}</p>
            <h2 className="neu-bo-hero-t">{hero.segment}</h2>
            <p className="neu-bo-hero-who"><span className="neu-bo-av" aria-hidden="true">{heroName}</span>{heroOwner}{toGo != null ? (toGo > 0 ? ' · in ' + minsText(toGo) : toGo === 0 ? ' · now' : ' · ' + minsText(-toGo) + ' ago') : ''}</p>
            <p className="neu-bo-hero-then">{then ? 'Then · ' + (then.time ? fmt12h(then.time) + ' · ' : '') + then.segment + (then.owner ? ' · ' + (isHost(then.owner) ? 'You' : then.owner) : '') : 'Nothing after this'}</p>
            <button type="button" className="cta neu-live-done neu-bo-done" data-neu-board-done onClick={() => onDone(hero)}>{then ? 'Done — next moment' : 'Done — that’s the day'}</button>
          </>) : (
            <p className="neu-bo-hero-t" data-neu-board-clear>That’s every moment of the day.</p>
          )}
        </section>
        <div className="neu-bo-lanes">
          {m.lanes.map((l) => <Lane key={l.name} lane={l} fmt12h={fmt12h} onDone={onDone} />)}
        </div>
      </div>
      {overlaps > 0 && !kept && (
        <div className="neu-bo-warn" data-neu-board-overlap role="group" aria-label="Moments overlap">
          <i className="neu-light is-needs" aria-hidden="true" />
          <p className="neu-bo-warn-t">{overlaps} {overlaps === 1 ? 'moment overlaps' : 'moments overlap'} another on the day’s schedule.</p>
          <button type="button" className="neu-key" data-neu-board-push onClick={() => { onPush(30); setKept(true); }}>Push the rest 30 min</button>
          <button type="button" className="neu-bo-leaveit" data-neu-board-keep onClick={() => setKept(true)}>Leave it</button>
        </div>
      )}
      <footer className="neu-bo-foot">
        <p className="neu-bo-foot-h">The whole day · {m.doneN} of {m.total} done{m.behindN > 0 ? ' · ' + m.behindN + ' behind' : ''}</p>
        <DayLine model={m} nowMin={nowMin} fmt12h={fmt12h} />
      </footer>
    </div>
  );
}
