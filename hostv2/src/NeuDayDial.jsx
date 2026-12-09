// ─── THE DAY DIAL (P2, owner-approved 12/8/2026) ─────────────────────────────
// Behind ?neu=1 on The Day: the day's moments around a raised ring, the one the
// walk-through is on lit; the middle is a carved well that says which moment,
// when, and whose. Tap a dot, or Earlier / Later, to turn the day. It reads the
// same run of show and the same index (dayIdx) the walk-through already uses —
// one day, two views of it, never two answers.
import './neu.css';
import { dialDots } from './neuMode.js';
import { Glyph } from './glyphs';

const initials = (who) => String(who || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export default function NeuDayDial({ ros, dayIdx, setDayIdx, done, nowMin, minsOf, live, fmt12h }) {
  const list = (Array.isArray(ros) ? ros : []).filter(Boolean);
  if (list.length < 2) return null;
  const active = Math.max(0, Math.min(list.length - 1, dayIdx || 0));
  const dots = dialDots(list, { active, done: done || {}, nowMin, minsOf, live });
  const cur = list[active];
  const seg = String(cur.segment || 'This moment').trim();
  const name = (seg.match(/^(.{3,42}?)\s*[:;]\s+/) || [null, seg])[1];
  const owner = cur.owner && !/^(you|host|me)$/i.test(String(cur.owner).trim()) ? String(cur.owner) : 'You';
  const when = cur.time ? fmt12h(cur.time) : 'Penciled';
  const go = (i) => setDayIdx(Math.max(0, Math.min(list.length - 1, i)));
  return (
    <div className="neu-dial-wrap" data-neu-dial>
      <div className="neu-dial" role="group" aria-label="The day, moment by moment">
        {dots.map((d) => (
          <button key={d.id} type="button" className={'neu-dial-dot is-' + d.state}
            style={{ left: d.x + '%', top: d.y + '%' }}
            aria-label={(list[d.i].time ? fmt12h(list[d.i].time) + ' · ' : '') + String(list[d.i].segment || 'Moment ' + (d.i + 1))}
            aria-current={d.state === 'active' ? 'step' : undefined}
            onClick={() => go(d.i)} />
        ))}
        <div className="neu-dial-well">
          <span className="neu-dial-sub">{when} · {active + 1} of {list.length}</span>
          <span className="neu-dial-t">{name}</span>
          <span className="neu-dial-who"><i className="neu-dial-av" aria-hidden="true">{initials(owner)}</i>{owner === 'You' ? 'You run this' : owner + ' runs this'}</span>
        </div>
      </div>
      <div className="neu-dial-turn">
        <button type="button" className="neu-key" aria-label="Earlier" disabled={active === 0} onClick={() => go(active - 1)}><Glyph name="chevron" back /></button>
        <span className="neu-dial-hint">Turn to walk the day</span>
        <button type="button" className="neu-key" aria-label="Later" disabled={active === list.length - 1} onClick={() => go(active + 1)}><Glyph name="chevron" /></button>
      </div>
    </div>
  );
}
