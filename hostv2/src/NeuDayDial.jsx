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
import { useEffect, useRef, useState } from 'react';
import './neu.css';
import { dialDots, dialClock, DIAL_PHASE_LABEL, TRIP_PHASE_LABEL } from './neuMode.js';
import './neu-dial.css';
import { Glyph } from './glyphs';
// Haptics follow the one switch in Look & sound, at a strength you can feel (owner 12/11/2026).
import { buzz } from './neuPress.js';
import { VIBE_BANDS } from '@app/lib/feedback';
import TOK from './neuTokens.json';
import { whyOff } from './whyOff.jsx';

const HALF = TOK.size.tap / 2;

const initials = (who) => String(who || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// `still` (the live day from 768px): the dial sits on the moment that is on; it does not turn, and the Earlier / Later row is
// not drawn. Done and "The whole day" are what move the day. `below` (the live day, owner 12/26/2026): the moment's name
// is under the face, in full, not inside it, and `children` (the key) follow it.
export default function NeuDayDial({ ros, dayIdx, setDayIdx, done, nowMin, minsOf, live, fmt12h, still = false, below = false, startMin = null, trip = false, children = null }) {
  const list = (Array.isArray(ros) ? ros : []).filter(Boolean);
  const dial = useRef(null);
  const drag = useRef(null);
  const [turn, setTurn] = useState(null);   // degrees while a finger is turning the ring, else null
  const [foc, setFoc] = useState(null);     // the dot that has the keyboard (the dial's one tab stop follows it), else null
  const [width, setWidth] = useState(0);    // the dial's own width, so a dot's touch area can be cut to the room its neighbours leave it
  const [wellR, setWellR] = useState(0);    // the face's radius: a dot's touch area never runs in under it (the face is above the ring), it slides outward instead
  const sizes = useRef({});
  const [edge, setEdge] = useState(null);   // what the hour numbers have to fit in: the gap from the rim to the plate's edge on each side, and each number's own size
  useEffect(() => {
    const el = dial.current; if (!el) return undefined;
    // the plate: beside the sidebar its own box behind the column, else the scroller that clips the dial
    const plate = () => {
      const own = el.closest('[data-neu-day-preview]')?.querySelector(':scope > .neu-day-plate');
      if (own && own.getClientRects().length) return own;
      let p = el.parentElement; while (p && getComputedStyle(p).overflowX === 'visible') p = p.parentElement;
      return p || document.documentElement;
    };
    const read = () => {
      setWidth(el.getBoundingClientRect().width); const w = el.querySelector('.neu-dial-well'); setWellR(w ? w.getBoundingClientRect().width / 2 : 0);
      // each number's width as set and as drawn in (a hair tight), measured only while it is not drawn in
      el.querySelectorAll('.neu-dial-tick > b > span').forEach((s) => {
        const b = s.parentElement, t = s.textContent; if (b.style.letterSpacing) return;
        sizes.current[t] = { w: s.offsetWidth, tight: s.offsetWidth - ((parseFloat(getComputedStyle(b).letterSpacing) || 0) - TOK.size.dialTickTight) * t.length, h: b.offsetHeight };
      });
      const d = el.getBoundingClientRect(), pb = plate().getBoundingClientRect();
      setEdge({ left: d.left - Math.max(0, pb.left), right: Math.min(window.innerWidth, pb.right) - d.right, size: { ...sizes.current } });
    };
    read();
    document.fonts?.ready.then(read);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(read); ro.observe(el); ro.observe(plate());
    return () => ro.disconnect();
  }, [list.length < 2, startMin, list.map((r) => r.time).join()]);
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
  // AN HOUR NUMBER STAYS ON THE PLATE (owner 12/27/2026, "12p" cut at the left at 195). It stands dialTickOut past the rim; sideways of the
  // ring that can pass the plate's edge, so there it is drawn in along its own radius just far enough, wherever the turn has put it. NEVER ONTO
  // THE DIAL: where its box cannot clear both the edge and the rim (no room, or the dial hanging out of its column) it stays where it was.
  const tickPull = (t) => {
    const s = edge && edge.size[t.label]; if (!s) return null;
    const a = (t.deg + ringDeg) * Math.PI / 180, side = Math.abs(Math.sin(a)), out = TOK.size.dialTickOut, R = width / 2, r0 = R + out - s.h / 2;
    const lim = R + (Math.sin(a) < 0 ? edge.left : edge.right);
    if (r0 * side + s.w / 2 <= lim) return null;   // it fits where it stands
    const r = Math.min(r0, (lim - s.tight / 2) / side);
    const clear = Math.hypot(Math.max(r * side - s.tight / 2, 0), Math.max(r * Math.abs(Math.cos(a)) - s.h / 2, 0)) - R;
    if (!(clear >= 0)) return null;
    return { top: r0 - r - out, letterSpacing: 'var(--neu-sz-dialTickTight)' };
  };
  // THE DOTS' TOUCH AREAS (reviewer 12/12: 37px, two at 5px, 17 tab stops). Each dot answers a touch in a box the size of the tap token,
  // turned to lie along the dial's radius, and cut to the wedge of the ring that is nearest it: the wedge's edges run through the
  // dial's centre halfway between this moment and each neighbour, so crowded moments share the room and never overlap. A moment with
  // room (the ring has 352 degrees for the whole day) gets the whole box.
  const R = width * 0.42;
  const hit = (i) => {
    if (!(R > HALF)) return {};
    const gapTo = (j) => { const g = j < 0 || j >= n ? at[0] + 360 - at[n - 1] : Math.abs(at[i] - at[j]); return g > 0 ? g : 360; };
    const sh = Math.max(0, wellR + TOK.space.gapTight - (R - HALF));   // how far the area slides outward so its inner edge stays off the face
    const tl = Math.tan(Math.min(80, gapTo(i - 1) / 2) * Math.PI / 180), tr = Math.tan(Math.min(80, gapTo(i + 1) / 2) * Math.PI / 180);
    // along the ring the area is at most one tap token wide; a moment whose neighbour is close gives the other side what it leaves
    const T = TOK.size.tap, wl = R * tl, wr = R * tr;
    const free = wl + wr <= T;   // the wedge itself is narrower than a token: its edges (shared with the neighbours') are the limit
    const lcap = free ? 1e3 : wl < T / 2 ? wl : wr < T / 2 ? T - wr : T / 2;
    const rcap = free ? 1e3 : wl < T / 2 ? T - wl : wr < T / 2 ? wr : T / 2;
    const c = (v) => Math.max(-lcap, Math.min(rcap, v));
    const pt = (x, y) => (T + x).toFixed(1) + 'px ' + (T + y - sh).toFixed(1) + 'px';
    return { '--ax-rot': at[i] + 'deg', '--ax-hit': 'polygon(' + [pt(c(-(R + HALF + sh) * tl), -HALF), pt(c((R + HALF + sh) * tr), -HALF), pt(c((R - HALF + sh) * tr), HALF), pt(c(-(R - HALF + sh) * tl), HALF)].join(', ') + ')' };
  };
  // ONE TAB STOP (roving): the dial's dots are one place to Tab to, the dot that has the keyboard, else the moment that is on;
  // the arrows move along the ring, Enter and Space mark the moment as a tap does.
  const stop = foc != null ? foc : active;
  const onDotKey = (e, i) => {
    const to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (to == null) return;
    e.preventDefault();
    const k = Math.max(0, Math.min(n - 1, to));
    const el = dial.current && dial.current.querySelectorAll('.neu-dial-dot')[k];
    if (el) el.focus();
  };
  // THE PHASE BANDS (owner 12/11 2:34, "muddy"): colour lives on the track, one calm arc per run of a phase, and
  // the moments on it are neutral pips. Seventeen tinted dots read as mud; four arcs read as the shape of the day.
  const bands = [];
  at.forEach((a, i) => {
    const ph = clock.phases[i] || 'program'; const last = bands[bands.length - 1];
    if (last && last.ph === ph) last.b = a; else bands.push({ ph, a, b: a });
  });
  // ONE ACCENT (owner 12/11 3:24 "not minimalist enough nor expensive"): the ring is a single fine neutral line;
  // only the run of the phase you're in is lit, as one unbroken arc in that phase's hue.
  let lit = null;
  if (at.length) {
    const here = at[active];
    const bd = bands.find((b) => here >= b.a - 0.01 && here <= b.b + 0.01) || bands.find((b) => b.ph === phase);
    if (bd) {
      const a0 = Math.max(at[0] - 5, bd.a - 3); const a1 = Math.min(at[n - 1] + 5, bd.b + 3);
      const s0 = pos(a0); const s1 = pos(Math.max(a1, a0 + 0.5));
      lit = { d: 'M' + s0.x + ' ' + s0.y + ' A42 42 0 ' + ((a1 - a0) > 180 ? 1 : 0) + ' 1 ' + s1.x + ' ' + s1.y, ph: bd.ph };
    }
  }
  return (
    <div className="neu-dial-wrap" data-neu-dial>
      <div className="neu-dial" role="group" aria-label="The day, moment by moment" ref={dial}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className={'neu-dial-ring' + (turn != null ? ' is-turning' : '')} style={{ transform: 'rotate(' + ringDeg + 'deg)' }}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFoc(null); }}>
        <svg className="neu-dial-track" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="42" className="neu-dial-track-base" />
          {lit && <path d={lit.d} className={'neu-dial-lit is-p-' + lit.ph} />}
        </svg>
        {clock.ticks.map((t) => (
          <span key={'t' + t.min} className={'neu-dial-tick' + (t.label ? ' is-major' : '')} style={{ transform: 'rotate(' + t.deg + 'deg)' }} aria-hidden="true">
            {t.label && <b style={{ transform: 'rotate(' + (-(t.deg + ringDeg)) + 'deg)', ...tickPull(t) }}><span>{t.label}</span></b>}
          </span>
        ))}
        {dots.map((d) => { const p = pos(at[d.i]); return (
          <button key={d.id} type="button" className={'neu-dial-dot is-' + d.state + ' is-p-' + (clock.phases[d.i] || 'program')}
            style={{ left: p.x + '%', top: p.y + '%', ...hit(d.i) }}
            aria-label={(list[d.i].time ? fmt12h(list[d.i].time) + ' · ' : '') + String(list[d.i].segment || 'Moment ' + (d.i + 1))}
            aria-current={d.state === 'active' ? 'step' : undefined}
            onClick={still ? undefined : () => go(d.i)} tabIndex={still || d.i !== stop ? -1 : 0}
            onFocus={() => setFoc(d.i)} onKeyDown={(e) => onDotKey(e, d.i)} />
        ); })}
        </div>
        {/* Tap the face to move on (owner 12/11 3:07 "touch or click dial advances"); the last step goes back to the first. */}
        <div className={'neu-dial-well is-p-' + phase} data-dial-phase={phase} role="button" tabIndex={0}
          aria-label={'Next: ' + (list.length > 1 ? 'step ' + ((active + 1) % list.length + 1) + ' of ' + list.length : 'only step')}
          onClick={() => { if (list.length > 1) go((active + 1) % list.length); }}
          onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && list.length > 1) { e.preventDefault(); go((active + 1) % list.length); } }}>
          <span className="neu-dial-phase">{(trip ? TRIP_PHASE_LABEL : DIAL_PHASE_LABEL)[phase]}</span>
          <span className="neu-dial-sub">{when}</span>
          {!below && <span className="neu-dial-t">{name}</span>}
          <span className="neu-dial-who"><i className="neu-dial-av" aria-hidden="true">{initials(owner)}</i><span className="neu-dial-who-t" title={owner === 'You' ? undefined : owner}>{owner === 'You' ? 'You run this' : String(owner).trim().split(/\s+/)[0] + ' runs this'}</span></span>
        </div>
      </div>
      {/* THE NAME, IN FULL, under the face (owner 12/26/2026): the live screen never clips the moment. Its first part is
          the heading; what follows the dash is the line under it (first letter raised by CSS; the words are hers). */}
      {below && <p className="neu-dial-name" data-neu-dial-name>
        <span className="neu-dial-t">{String(name).split(' — ')[0]}</span>
        {String(name).includes(' — ') && <span className="neu-dial-t-sub">{String(name).split(' — ').slice(1).join(' — ')}</span>}
      </p>}
      {children}
      {!still && <div className="neu-dial-turn">
        {/* THE REASON IS THE HINT LINE (dead-ends round 2, item 4): at either end the line between the keys says why one is off, in view, and the
            key points at it (whyOff), so no second line is added to a crowded row. */}
        <button type="button" className="neu-key" aria-label="Earlier" {...whyOff('why-dial-hint', active === 0, 'This is the first moment of the day.')} onClick={() => go(active - 1)}><Glyph name="chevron" back /></button>
        <span className="neu-dial-hint" id={active === 0 || active === list.length - 1 ? 'why-dial-hint' : undefined} role={active === 0 || active === list.length - 1 ? 'note' : undefined}><b>{active + 1} of {list.length}</b> · {active === 0 ? 'the first moment of the day' : active === list.length - 1 ? 'the last moment of the day' : 'turn to walk the day'}</span>
        <button type="button" className="neu-key" aria-label="Later" {...whyOff('why-dial-hint', active === list.length - 1, 'This is the last moment of the day.')} onClick={() => go(active + 1)}><Glyph name="chevron" /></button>
      </div>}
    </div>
  );
}
