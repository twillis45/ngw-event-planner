// ─── ROUND 2 (canvas WM4 "Run it again, round 2"; owner YES 12/10/2026) ──
// Behind ?neu=1, the first view of a plan that Run it again just made: its title, last time's real headcount and
// food spend (each line left out when the original never recorded it), what comes with it (only what the copy
// holds), the note the host wrote after the last one, and the one thing to decide, the date, as the one lit key.
// Every figure arrives already worked out (lib/roundTwo) from the original's own recorded data.
import { useEffect, useRef } from 'react';
import './neu.css';

export default function NeuRoundTwo({ title, line, comes, lesson, onDate, onLater }) {
  const key = useRef(null);
  useEffect(() => { try { key.current && key.current.focus({ preventScroll: true }); } catch { /* fine */ } }, []);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onLater(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onLater]);
  return (
    <div className="neu-r2" data-neu-r2 role="dialog" aria-modal="true" aria-label={title}>
      <div className="neu-r2-mid">
        <div className="neu-r2-head">
          <h1 className="neu-r2-title">{title}</h1>
          <p className="neu-r2-line">{line}</p>
        </div>
        {comes.length > 0 && (
          <div className="neu-r2-well" data-neu-r2-comes>
            <span className="neu-r2-cap">Comes with you</span>
            {comes.map((c) => (c.people && c.people.length
              ? <span key={c.id} className="neu-r2-item neu-r2-helpers">Your helpers{c.people.map((x) => <span key={x.name} className="neu-r2-helper"><b>{x.name}</b>{x.job ? <span>{x.job}</span> : null}</span>)}</span>
              : <span key={c.id} className="neu-r2-item">{c.text}</span>))}
          </div>
        )}
        {lesson && (
          <div className="neu-r2-lesson" data-neu-r2-lesson>
            <span className="neu-r2-cap">You wrote after the last one</span>
            <q className="neu-r2-quote">{lesson}</q>
            <span className="neu-r2-where">It’s at the top of Your plan, when you get there.</span>
          </div>
        )}
      </div>
      <div className="neu-r2-foot">
        <p className="neu-r2-ask">One thing to decide: the date.</p>
        <button type="button" className="neu-r2-go" ref={key} data-neu-r2-go onClick={onDate}><i className="neu-led" aria-hidden="true" />Pick the date</button>
        <button type="button" className="neu-r2-later" data-neu-r2-later onClick={onLater}>Look at the plan first</button>
      </div>
    </div>
  );
}

// The same note, quiet and raised, at the top of Your plan (the data records no part for it, so it is not placed in one).
export function NeuRoundTwoNote({ lesson, onPutAway }) {
  return (
    <div className="neu-r2-note" data-neu-r2-note>
      <span className="neu-r2-cap">You wrote after the last one</span>
      <q className="neu-r2-quote">{lesson}</q>
      <button type="button" className="neu-r2-away" onClick={onPutAway}>Got it</button>
    </div>
  );
}
