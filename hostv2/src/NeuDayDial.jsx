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
import { dialDots, dialClock, DIAL_PHASE_LABEL } from './neuMode.js';
import './neu-dial.css';
import { Glyph } from './glyphs';
// Haptics follow the one switch in Look & sound, at a strength you can feel (owner 12/11/2026).
import { buzz } from './neuPress.js';
import { VIBE_BANDS } from '@app/lib/feedback';

const initials = (who) => String(who || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// `still` (the live day, canvas TD5): the dial sits on the moment that is on; it does not turn, and the Earlier /
// Later row is not drawn. Done under it is what moves the day.
export default function NeuDayDial({ ros, dayIdx, setDayIdx, done, nowMin, minsOf, live, fmt12h, still = false, startMin = null }) {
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
  // THE CLOCK (owner 12/11): each moment at its time, hour ticks between, the phase tints the inlay.
  const clock = dialClock(list, { minsOf: typeof minsOf === 'function' ? minsOf : () => null, startMin });
  const at = clock.deg;
  const phase = clock.phases[active] || 'program';
  const pos = (deg) => { const r = (deg * Math.PI) / 180; return { x: 50 + 42 * Math.sin(r), y: 50 - 42 * Math.cos(r) }; };
  const angleAt = (e) => {
    const r = dial.current.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  // The moment nearest the top when the ring sits at `deg`.
  const notchOf = (deg) => { let k = 0; let best = Infinity; at.forEach((a, i) => { const d = Math.abs(a + deg); if (d < best) { best = d; k = i; } }); return k; };
  const onDown = (e) => {
    if (still) return;
    if (e.target.closest && e.target.closest('.neu-dial-well')) return;
    drag.current = { a0: angleAt(e), base: -at[active], last: active, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current; if (!d) return;
    let delta = angleAt(e) - d.a0;
    if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
    if (!d.moved && Math.abs(delta) < 6) return;
    if (!d.moved) { d.moved = true; try { dial.current.setPointerCapture(e.pointerId); } catch { /* fine */ } }
    const deg = Math.max(-at[n - 1], Math.min(-at[0], d.base + delta));
    const k = notchOf(deg);
    if (k !== d.last) { d.last = k; buzz(VIBE_BANDS.select); }
    setTurn(deg);
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (d && d.moved) { go(d.last); setTurn(null); }
  };
  const ringDeg = turn != null ? turn : -at[active];
  // THE PHASE BANDS (owner 12/11 2:34, "muddy"): colour lives on the track, one calm arc per run of a phase, and
  // the moments on it are neutral pips. Seventeen tinted dots read as mud; four arcs read as the shape of the day.
  const bands = [];
  at.forEach((a, i) => {
    const ph = clock.phases[i] || 'program'; const last = bands[bands.length - 1];
    if (last && last.ph === ph) last.b = a; else bands.push({ ph, a, b: a });
  });
  // ONE GRADIENT IN THE DIRECTION OF THE DAY (owner screenshot 12/11 02:51): the four hard bands become one track that
  // shades from each phase's hue into the next as the day moves. Each phase anchors its hue at the middle of its run;
  // the ring between is drawn in 3° steps, each step mixed between its two anchors (color-mix over the phase tokens).
  const anchors = bands.map((bd) => ({ a: (bd.a + bd.b) / 2, ph: bd.ph }));
  const hueAt = (deg) => {
    if (deg <= anchors[0].a) return 'var(--neu-phase-' + anchors[0].ph + ')';
    for (let k = 1; k < anchors.length; k += 1) {
      const A = anchors[k - 1]; const B = anchors[k];
      if (deg <= B.a) {
        const f = (deg - A.a) / Math.max(1, B.a - A.a);
        // Morning gold into daylight blue passes through the day's light (the dial's base),
        // not the grey a straight blend of the two makes: gold → bright noon → blue.
        if (A.ph === 'setup' && B.ph === 'doors') {
          return f < 0.5
            ? 'color-mix(in oklab, var(--neu-dial-base) ' + Math.round(f * 160) + '%, var(--neu-phase-setup))'
            : 'color-mix(in oklab, var(--neu-phase-doors) ' + Math.round((f - 0.5) * 200) + '%, color-mix(in oklab, var(--neu-dial-base) 80%, var(--neu-phase-setup)))';
        }
        return 'color-mix(in oklab, var(--neu-phase-' + B.ph + ') ' + Math.round(f * 100) + '%, var(--neu-phase-' + A.ph + '))';
      }
    }
    return 'var(--neu-phase-' + anchors[anchors.length - 1].ph + ')';
  };
  const segs = [];
  if (at.length) {
    const from = at[0] - 5; const to = at[n - 1] + 5; const STEP = 3;
    for (let d = from; d < to; d += STEP) {
      const e = Math.min(to, d + STEP + 0.4);   // a hair of overlap so the steps never show a seam
      const s0 = pos(d); const s1 = pos(e);
      segs.push({ d: 'M' + s0.x + ' ' + s0.y + ' A42 42 0 0 1 ' + s1.x + ' ' + s1.y, c: hueAt(d + STEP / 2) });
    }
  }
  return (
    <div className="neu-dial-wrap" data-neu-dial>
      <div className="neu-dial" role="group" aria-label="The day, moment by moment" ref={dial}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className={'neu-dial-ring' + (turn != null ? ' is-turning' : '')} style={{ transform: 'rotate(' + ringDeg + 'deg)' }}>
        <svg className="neu-dial-track" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="42" className="neu-dial-track-base" />
          {segs.map((sg, k) => <path key={k} d={sg.d} className="neu-dial-band" style={{ stroke: sg.c }} />)}
        </svg>
        {clock.ticks.map((t) => (
          <span key={'t' + t.min} className={'neu-dial-tick' + (t.label ? ' is-major' : '')} style={{ transform: 'rotate(' + t.deg + 'deg)' }} aria-hidden="true">
            {t.label && <b style={{ transform: 'rotate(' + (-(t.deg + ringDeg)) + 'deg)' }}>{t.label}</b>}
          </span>
        ))}
        {dots.map((d) => { const p = pos(at[d.i]); return (
          <button key={d.id} type="button" className={'neu-dial-dot is-' + d.state + ' is-p-' + (clock.phases[d.i] || 'program')}
            style={{ left: p.x + '%', top: p.y + '%' }}
            aria-label={(list[d.i].time ? fmt12h(list[d.i].time) + ' · ' : '') + String(list[d.i].segment || 'Moment ' + (d.i + 1))}
            aria-current={d.state === 'active' ? 'step' : undefined}
            onClick={still ? undefined : () => go(d.i)} tabIndex={still ? -1 : undefined} />
        ); })}
        </div>
        {/* Tap the face to move on (owner 12/11 3:07 "touch or click dial advances"); the last step goes back to the first. */}
        <div className={'neu-dial-well is-p-' + phase} data-dial-phase={phase} role="button" tabIndex={0}
          aria-label={'Next: ' + (list.length > 1 ? 'step ' + ((active + 1) % list.length + 1) + ' of ' + list.length : 'only step')}
          onClick={() => { if (list.length > 1) go((active + 1) % list.length); }}
          onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && list.length > 1) { e.preventDefault(); go((active + 1) % list.length); } }}>
          <span className="neu-dial-phase">{DIAL_PHASE_LABEL[phase]}</span>
          <span className="neu-dial-sub">{when}</span>
          <span className="neu-dial-t">{name}</span>
          <span className="neu-dial-who"><i className="neu-dial-av" aria-hidden="true">{initials(owner)}</i><span className="neu-dial-who-t" title={owner === 'You' ? undefined : owner}>{owner === 'You' ? 'You run this' : String(owner).trim().split(/\s+/)[0] + ' runs this'}</span></span>
        </div>
      </div>
      {!still && <div className="neu-dial-turn">
        <button type="button" className="neu-key" aria-label="Earlier" disabled={active === 0} onClick={() => go(active - 1)}><Glyph name="chevron" back /></button>
        <span className="neu-dial-hint"><b>{active + 1} of {list.length}</b> · turn to walk the day</span>
        <button type="button" className="neu-key" aria-label="Later" disabled={active === list.length - 1} onClick={() => go(active + 1)}><Glyph name="chevron" /></button>
      </div>}
    </div>
  );
}
