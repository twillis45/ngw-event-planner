// ─── THE CALENDAR RAIL (P3 = concept C4, owner-approved 12/8/2026) ───────────
// Behind ?neu=1, on top of the Calendar: one carved rail where distance is
// time. Done is one bead; today wears the LED; each coming day holds its first
// step; the day itself is the lit bead. Tap a bead to open that day below
// (the Month view's picked day). It carries its own data-neu so the surface
// tokens apply wherever the sheet is drawn.
//
// IT MOVES (owner screenshot 12/9 13:32: "doesn't move"). A raised knob sits on
// today; drag it down the carved track (or drag anywhere on the track) and it
// rides your finger, the nearest day stands up and ticks (haptic.notch) as you
// pass it, and letting go opens that day below. Rows never overlap: each sits
// at least 64px below the one before, whatever the dates (the 13:10 board had
// "4 steps done" printed over "Today"). Reduced motion: the knob jumps.
import { useLayoutEffect, useRef, useState } from 'react';
import './neu.css';
import { railBeads, railLayout, railMonths } from './neuMode.js';
// Haptics follow the one switch in Look & sound, at a strength you can feel (owner 12/11/2026).
import { buzz } from './neuPress.js';
import { VIBE_BANDS } from '@app/lib/feedback';
import { nextDueWords } from '@app/lib/planCalendar';

// `lateAlso`: late rows the plan's order carries that the calendar does not (a decision, a booking). A quiet today never
// says "Nothing due today" over a late row, so it says how many are late (audit R2, 12/14/2026).
export default function NeuCalendarRail({ items, today, eventDate, dayName, onOpen, onLate = null, startLabel = null, lateAlso = 0, off = false }) {
  // Called off: there is no "The day" to count to and no quiet line about today; the calendar's own "Canceled" row stands.
  const theDay = off ? null : eventDate;
  const beads = railBeads(items, today, theDay);
  // PINCH TO MONTHS (canvas CA3; owner's list 12/9 "pinch to months"): two fingers pinching in fold the rail to weeks
  // under their months; spreading goes back to days. The Months / Days key does the same for one finger and keyboards.
  const [months, setMonths] = useState(false);
  // THE PAGE FLIP (canvas FL2 "pageFlip 320", "dateMoved: calendar page flips 320"): every switch between Days and Months
  // turns the view like a calendar page, around its top edge. CSS only; this counter just flips between two class names
  // so the animation restarts on each switch. Transform never changes layout, so the rail's height stays put.
  const [flips, setFlips] = useState(0);
  const go = (v) => { setMonths(v); setFlips((n) => n + 1); };
  const wrapCls = 'neu-rail-wrap' + (flips ? (flips % 2 ? ' is-flip-a' : ' is-flip-b') : '');
  const pinch = useRef(null);
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const onTouchStart = (e) => { if (e.touches.length === 2) pinch.current = dist(e.touches); };
  const onTouchMove = (e) => {
    if (!pinch.current || e.touches.length !== 2) return;
    const r = dist(e.touches) / pinch.current;
    if (r < 0.8 && !months) { go(true); pinch.current = null; buzz(VIBE_BANDS.select); }
    else if (r > 1.25 && months) { go(false); pinch.current = null; buzz(VIBE_BANDS.select); }
  };
  const onTouchEnd = () => { pinch.current = null; };
  const toggle = <button type="button" className="neu-key neu-rail-zoom" data-neu-rail-zoom aria-pressed={months} onClick={() => go(!months)}>{months ? 'Days' : 'Months'}</button>;
  const box = useRef(null);
  const drag = useRef(null);
  const [knob, setKnob] = useState(null);
  const [at, setAt] = useState(null);   // the day the knob rests on after a drag or a tap; null = today   // { y, k } while a finger rides the track, else null
  // ROWS SIT BY THEIR OWN HEIGHT (owner screenshot 12/10 3:30 AM, "what is this supposed to do?"): placing rows by
  // date alone left an empty half-screen under a quiet today and stacked two long steps on top of each other. Dates
  // still set the order and a nearer day still gets a little more room, but after the first paint each row is
  // measured: it sits at least 12px under the one above and never more than 56px of empty space below it.
  const [fit, setFit] = useState(null);
  // The late count is part of it: today's row grows by the "N late" key when one appears, so the rows are measured again.
  const sig = beads.map((b) => b.kind + (b.date || '') + b.count + (b.first || '') + (b.kind === 'today' ? b.late || lateAlso : '')).join('|');
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const rows = [...el.querySelectorAll('[data-neu-rail-b]')];
    if (rows.length !== beads.length) return;
    const hs = rows.map((r) => r.offsetHeight || 44);
    const H0 = Math.max(3, beads.length) * 84;
    const out = [];
    beads.forEach((b, k) => {
      if (!k) { out.push(hs[0] / 2 + 8); return; }
      const floor = out[k - 1] + hs[k - 1] / 2 + 12 + hs[k] / 2;
      const want = out[k - 1] + (b.t - beads[k - 1].t) * H0;
      out.push(Math.min(floor + 44, Math.max(floor, want)));
    });
    const H = out[out.length - 1] + hs[hs.length - 1] / 2 + 8;
    setFit((f) => (f && f.sig === sig && f.H === H ? f : { sig, ys: out, H }));
  }, [sig, months]);
  if (beads.length < 2) return null;
  const first = railLayout(beads);
  const { ys, H } = (fit && fit.sig === sig) ? fit : first;
  const todayK = Math.max(0, beads.findIndex((b) => b.kind === 'today'));
  const nearest = (y) => ys.reduce((best, v, k) => (Math.abs(v - y) < Math.abs(ys[best] - y) ? k : best), 0);
  const yAt = (e) => { const r = box.current.getBoundingClientRect(); return Math.max(ys[0], Math.min(ys[ys.length - 1], e.clientY - r.top)); };
  const onDown = (e) => {
    const y = yAt(e); const k = nearest(y);
    drag.current = { k };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* fine */ }
    setKnob({ y, k });
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const y = yAt(e); const k = nearest(y);
    if (k !== drag.current.k) { drag.current.k = k; buzz(VIBE_BANDS.select); }
    setKnob({ y, k });
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    setKnob(null);
    if (d) { const b = beads[d.k]; if (b && b.date) { setAt(d.k); onOpen(b.date); } }
  };
  // The knob STAYS on the day she let go on (owner 12/10, mobile): it used to jump back to
  // today while the list below showed the day she picked. A tapped row moves it too.
  const restK = at != null && at < beads.length ? at : todayK;
  const focusK = knob ? knob.k : restK;
  const knobY = knob ? knob.y : ys[restK];
  const nextOpen = beads.find((x) => x.kind === 'open');
  const nothingToday = () => {
    if (off) return '';
    if (!nextOpen) return 'Nothing due today';
    return 'Nothing due today — next is ' + nextDueWords(nextOpen.date, today);
  };
  const word = (b) => {
    if (b.kind === 'done') return [`${b.count} step${b.count === 1 ? '' : 's'} done`, ''];
    // CA1's words (owner 12/9 1:10 PM "does this match the canvas"): a quiet today names when the next thing is; the
    // day says how many steps fall on it and when it starts, only from what the plan holds.
    if (b.kind === 'today') return ['Today · ' + dayName(b.date, { weekday: 'short', month: 'short', day: 'numeric' }),
      b.count ? b.first : (b.late || lateAlso ? '' : nothingToday()), b.count > 1 ? `+ ${b.count - 1} more` : ''];
    if (b.kind === 'day') return [dayName(b.date, { weekday: 'short', month: 'short', day: 'numeric' }), 'The day',
      [b.count ? `${b.count} step${b.count === 1 ? '' : 's'} on the day` : '', startLabel ? 'starts ' + startLabel : ''].filter(Boolean).join(' · ')];
    return [dayName(b.date, { weekday: 'short', month: 'short', day: 'numeric' }), b.first, b.count > 1 ? `+ ${b.count - 1} more` : ''];
  };
  const monthsEl = !months ? null : (() => {
    const groups = railMonths(items, today, theDay);
    const fmt = (d) => dayName(d, { weekday: 'short', month: 'short', day: 'numeric' });
    return (
      <div className={wrapCls} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
        {toggle}
        <p className="neu-rail-hint">Months · a deeper well means more is due</p>
        <div className="neu-months" data-neu-months>
          {groups.map((g) => (
            <div className="neu-month" key={g.month}>
              <p className="neu-month-t">{g.month}</p>
              {g.weeks.map((w) => (
                <button key={w.from + w.to} type="button" className={'neu-week' + (w.isDay ? ' is-day' : '') + (w.isNow ? ' is-now' : '') + (w.done ? ' is-done' : '')}
                  disabled={!w.from} onClick={() => w.from && onOpen(w.isDay ? theDay : w.from)}>
                  <span className="neu-week-well" aria-hidden="true" style={{ '--neu-well': Math.min(5, Math.max(1, w.count)) }} />
                  <span className="neu-rail-txt">
                    <span className="neu-rail-sub">{w.from === w.to ? fmt(w.from) : fmt(w.from) + ' – ' + fmt(w.to)}</span>
                    <span className="neu-rail-t">{w.isDay ? 'The day' + (w.count ? ' · ' + w.count + (w.count === 1 ? ' step' : ' steps') : '')
                      : w.count === 1 ? w.first + (w.done ? ' · done' : '') : w.count + ' steps' + (w.done ? ' · done' : w.isNow ? ' · this week' : '')}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="neu-rail-hint">Spread your fingers to go back to days</p>
      </div>
    );
  })();
  if (monthsEl) return monthsEl;
  return (
    // The rail's height follows what it holds (owner screenshot 12/9 13:10, "does this match the canvas": a fixed
    // 440px left three beads stranded in empty space; canvas CA1 spaces five in about that).
    <div className={wrapCls} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
    {toggle}
    <div className="neu-rail" data-neu="1" data-neu-rail aria-label="Your plan by date" ref={box} style={{ height: H }}>
      <span className="neu-rail-track" aria-hidden="true" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      <span className={'neu-rail-knob' + (knob ? ' is-held' : '')} aria-hidden="true" style={{ top: knobY }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}><i className="neu-led" /></span>
      {beads.map((b, k) => {
        const [t, sub, more] = word(b);
        // A BEAD WITH NO DATE IS A TALLY, NOT A KEY (dead-ends round 2, item 4, 12/15/2026): "4 steps done" has nothing to open, and a disabled
        // key with no reason is a dead end. It is drawn as the same row without the button, so nothing on screen promises a press.
        // "N LATE" IS ITS OWN KEY (owner report 12/29/2026: it opened today, which held nothing). Today's row still opens today; the
        // count opens the late rows. A button cannot sit in a button, so the row is then a plain box holding the two.
        const lateN = b.kind === 'today' && onLate ? b.late || lateAlso : 0;
        const Bead = b.date && !lateN ? 'button' : 'div';
        const open = { type: 'button', onClick: () => { setAt(k); onOpen(b.date); } };
        const body = (
          <>
            <span className="neu-rail-dot" aria-hidden="true" />
            <span className="neu-rail-txt">
              <span className="neu-rail-t">{t}</span>
              {sub && <span className="neu-rail-sub">{sub}</span>}
              {more && <span className="neu-rail-more">{more}</span>}
            </span>
          </>
        );
        return (
          <Bead key={b.kind + (b.date || '')} {...(Bead === 'button' ? open : {})} className={'neu-rail-b is-' + b.kind + (k === focusK ? ' is-focus' : '') + (lateN ? ' has-late' : '')} data-neu-rail-b
            style={{ top: ys[k] }}>
            {lateN ? <>
              <button {...open} className="neu-rail-day">{body}</button>
              <button type="button" className="neu-rail-late" data-neu-rail-late onClick={onLate}>{lateN} late</button>
            </> : body}
          </Bead>
        );
      })}
    </div>
    </div>
  );
}
