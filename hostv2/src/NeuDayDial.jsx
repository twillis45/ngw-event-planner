// ─── THE DAY DIAL (P2, owner-approved 12/8/2026) ─────────────────────────────
// Behind ?neu=1 on The Day: the day's moments around a raised ring, the one the
// walk-through is on lit; the middle is a carved well that says which moment,
// when, and whose. Tap a dot, or Earlier / Later, to turn the day. It reads the
// same run of show and the same index (dayIdx) the walk-through already uses —
// one day, two views of it, never two answers.
//
// IT TURNS (owner screenshot 12/9 12:49: "not spinning"). The ring of moments
// rotates so the moment you are on always sits at the top, under the light;
// Earlier / Later and a tap turn it one notch at a time (motion.settle, 240ms),
// and a drag around the dial turns it with your finger, a light tick per notch
// (haptic.notch), settling on the nearest moment when you let go. Reduced
// motion: it jumps, nothing glides.
import { useRef, useState } from 'react';
import './neu.css';
import { dialDots } from './neuMode.js';
import { Glyph } from './glyphs';

const initials = (who) => String(who || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// `still` (the live day, canvas TD5): the dial sits on the moment that is on; it does not turn, and the Earlier /
// Later row is not drawn. Done under it is what moves the day.
export default function NeuDayDial({ ros, dayIdx, setDayIdx, done, nowMin, minsOf, live, fmt12h, still = false }) {
  const list = (Array.isArray(ros) ? ros : []).filter(Boolean);
  const dial = useRef(null);
  const drag = useRef(null);
  const [turn, setTurn] = useState(null);   // degrees while a finger is turning the ring, else null
  if (list.length < 2) return null;
  const active = Math.max(0, Math.min(list.length - 1, dayIdx || 0));
  const dots = dialDots(list, { active, done: done || {}, nowMin, minsOf, live });
  const cur = list[active];
  const seg = String(cur.segment || 'This moment').trim();
  const name = (seg.match(/^(.{3,42}?)\s*[:;]\s+/) || [null, seg])[1];
  const owner = cur.owner && !/^(you|host|me)$/i.test(String(cur.owner).trim()) ? String(cur.owner) : 'You';
  const when = cur.time ? fmt12h(cur.time) : 'Penciled';
  const go = (i) => setDayIdx(Math.max(0, Math.min(list.length - 1, i)));
  const n = list.length;
  const step = 360 / n;
  const angleAt = (e) => {
    const r = dial.current.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  const notchOf = (deg) => Math.max(0, Math.min(n - 1, Math.round(-deg / step)));
  const onDown = (e) => {
    if (still) return;
    if (e.target.closest && e.target.closest('.neu-dial-well')) return;
    drag.current = { a0: angleAt(e), base: -active * step, last: active, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current; if (!d) return;
    let delta = angleAt(e) - d.a0;
    if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
    if (!d.moved && Math.abs(delta) < 6) return;
    if (!d.moved) { d.moved = true; try { dial.current.setPointerCapture(e.pointerId); } catch { /* fine */ } }
    const deg = Math.max(-(n - 1) * step, Math.min(0, d.base + delta));
    const k = notchOf(deg);
    if (k !== d.last) { d.last = k; try { if (navigator.vibrate) navigator.vibrate(5); } catch { /* no haptics here */ } }
    setTurn(deg);
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (d && d.moved) { go(d.last); setTurn(null); }
  };
  const ringDeg = turn != null ? turn : -active * step;
  return (
    <div className="neu-dial-wrap" data-neu-dial>
      <div className="neu-dial" role="group" aria-label="The day, moment by moment" ref={dial}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className={'neu-dial-ring' + (turn != null ? ' is-turning' : '')} style={{ transform: 'rotate(' + ringDeg + 'deg)' }}>
        {dots.map((d) => (
          <button key={d.id} type="button" className={'neu-dial-dot is-' + d.state}
            style={{ left: d.x + '%', top: d.y + '%' }}
            aria-label={(list[d.i].time ? fmt12h(list[d.i].time) + ' · ' : '') + String(list[d.i].segment || 'Moment ' + (d.i + 1))}
            aria-current={d.state === 'active' ? 'step' : undefined}
            onClick={still ? undefined : () => go(d.i)} tabIndex={still ? -1 : undefined} />
        ))}
        </div>
        <div className="neu-dial-well">
          <span className="neu-dial-sub">{when} · {active + 1} of {list.length}</span>
          <span className="neu-dial-t">{name}</span>
          <span className="neu-dial-who"><i className="neu-dial-av" aria-hidden="true">{initials(owner)}</i>{owner === 'You' ? 'You run this' : owner + ' runs this'}</span>
        </div>
      </div>
      {!still && <div className="neu-dial-turn">
        <button type="button" className="neu-key" aria-label="Earlier" disabled={active === 0} onClick={() => go(active - 1)}><Glyph name="chevron" back /></button>
        <span className="neu-dial-hint">Turn to walk the day</span>
        <button type="button" className="neu-key" aria-label="Later" disabled={active === list.length - 1} onClick={() => go(active + 1)}><Glyph name="chevron" /></button>
      </div>}
    </div>
  );
}
