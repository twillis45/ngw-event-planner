// ─── THE CALENDAR RAIL (P3 = concept C4, owner-approved 12/8/2026) ───────────
// Behind ?neu=1, on top of the Calendar: one carved rail where distance is
// time. Done is one bead; today wears the LED; each coming day holds its first
// step; the day itself is the lit bead. Tap a bead to open that day below
// (the Month view's picked day). It carries its own data-neu so the surface
// tokens apply wherever the sheet is drawn.
import './neu.css';
import { railBeads } from './neuMode.js';

export default function NeuCalendarRail({ items, today, eventDate, dayName, onOpen }) {
  const beads = railBeads(items, today, eventDate);
  if (beads.length < 2) return null;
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
    <div className="neu-rail" data-neu="1" data-neu-rail aria-label="Your plan by date" style={{ height: Math.max(3, beads.length) * 84 }}>
      <span className="neu-rail-track" aria-hidden="true" />
      {beads.map((b) => {
        const [t, sub] = word(b);
        return (
          <button key={b.kind + (b.date || '')} type="button" className={'neu-rail-b is-' + b.kind}
            style={{ top: (b.t * 100).toFixed(1) + '%' }} disabled={!b.date}
            onClick={() => b.date && onOpen(b.date)}>
            <span className="neu-rail-dot" aria-hidden="true">{b.kind === 'today' && <i className="neu-led" />}</span>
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
