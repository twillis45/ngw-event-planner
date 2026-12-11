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
import { useRef, useState } from 'react';
import './neu.css';
import { railBeads, railLayout } from './neuMode.js';
// Haptics follow the one switch in Look & sound, at a strength you can feel (owner 12/11/2026).
import { buzz } from './neuPress.js';
import { VIBE_BANDS } from '@app/lib/feedback';

export default function NeuCalendarRail({ items, today, eventDate, dayName, onOpen }) {
  const beads = railBeads(items, today, eventDate);
  const box = useRef(null);
  const drag = useRef(null);
  const [knob, setKnob] = useState(null);   // { y, k } while a finger rides the track, else null
  if (beads.length < 2) return null;
  const { ys, H } = railLayout(beads);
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
    if (d) { const b = beads[d.k]; if (b && b.date) onOpen(b.date); }
  };
  const focusK = knob ? knob.k : todayK;
  const knobY = knob ? knob.y : ys[todayK];
  const word = (b) => {
    if (b.kind === 'done') return [`${b.count} step${b.count === 1 ? '' : 's'} done`, ''];
    if (b.kind === 'today') return ['Today · ' + dayName(b.date, { weekday: 'short', month: 'short', day: 'numeric' }),
      b.count ? b.first + (b.count > 1 ? ` + ${b.count - 1} more` : '') : (b.late ? '' : 'Nothing due today')];
    if (b.kind === 'day') return [dayName(b.date, { weekday: 'short', month: 'short', day: 'numeric' }), 'The day'];
    return [dayName(b.date, { weekday: 'short', month: 'short', day: 'numeric' }), b.first + (b.count > 1 ? ` + ${b.count - 1} more` : '')];
  };
  return (
    // The rail's height follows what it holds (owner screenshot 12/9 13:10, "does this match the canvas": a fixed
    // 440px left three beads stranded in empty space; canvas CA1 spaces five in about that).
    <div className="neu-rail" data-neu="1" data-neu-rail aria-label="Your plan by date" ref={box} style={{ height: H }}>
      <span className="neu-rail-track" aria-hidden="true" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      <span className={'neu-rail-knob' + (knob ? ' is-held' : '')} aria-hidden="true" style={{ top: knobY }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}><i className="neu-led" /></span>
      {beads.map((b, k) => {
        const [t, sub] = word(b);
        return (
          <button key={b.kind + (b.date || '')} type="button" className={'neu-rail-b is-' + b.kind + (k === focusK ? ' is-focus' : '')}
            style={{ top: ys[k] }} disabled={!b.date}
            onClick={() => b.date && onOpen(b.date)}>
            <span className="neu-rail-dot" aria-hidden="true" />
            <span className="neu-rail-txt">
              <span className="neu-rail-t">{t}</span>
              {sub && <span className="neu-rail-sub">{sub}</span>}
              {b.kind === 'today' && b.late > 0 && <span className="neu-rail-late">{b.late} late</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
