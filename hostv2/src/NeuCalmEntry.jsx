// ─── THE CALM ENTRY (canvas 06 Quiet entry, QE boards; owner 12/9 1:45 PM: "did you start new pages yet?") ──
// Behind ?neu=1, the first thing a host sees when they open the plan, once per visit: the days left in a carved
// ring (counting down to today's number), the event's name and date, the one thing first, one lit key, and
// "Everything else can wait." Nothing else. It reads the same ask the Next step hero leads with (heroAskText), so
// the two can never say different things. Tap the key (or Escape) and the plan is there. Reduced motion: the
// number just sits.
import { useEffect, useRef } from 'react';
import './neu.css';

export const CALM_SEEN_KEY = 'ngw-neu-calm-seen';

export default function NeuCalmEntry({ name, dateLabel, days, ask, onOpen }) {
  const num = useRef(null);
  const key = useRef(null);
  useEffect(() => {
    try { key.current && key.current.focus({ preventScroll: true, focusVisible: false }); // the key is ready for Enter, without a keyboard ring on a tap screen (owner 12/10, "is this right?") } catch { /* fine */ }
    const el = num.current;
    if (!el || !(days > 0)) return undefined;
    try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined; } catch { /* fine */ }
    const to = days, from = to + Math.max(9, Math.round(to * 0.4)), d = 900 + Math.min(500, to * 6), t0 = performance.now();
    let raf = 0;
    const f = (t) => { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = String(Math.round(from - (from - to) * e)); if (p < 1) raf = requestAnimationFrame(f); };
    el.textContent = String(from); raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [days]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter') onOpen(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpen]);
  const ringWord = days === 0 ? 'today' : days === 1 ? 'day' : 'days';
  return (
    <div className="neu-calm" data-neu-calm role="dialog" aria-modal="true" aria-label={`${name}. ${ask ? 'One thing first: ' + ask : ''}`}>
      <div className="neu-calm-mid">
        {days != null && days >= 0 && (
          <div className="neu-calm-ring" role="img" aria-label={days === 0 ? 'It’s today' : `${days} ${ringWord} to go`}>
            <div className="neu-calm-well">
              {days > 0 && <span className="neu-calm-n" ref={num} aria-hidden="true">{days}</span>}
              <span className="neu-calm-w" aria-hidden="true">{ringWord}</span>
            </div>
          </div>
        )}
        <h1 className="neu-calm-name">{name}</h1>
        {dateLabel && <p className="neu-calm-date">{dateLabel}</p>}
        {ask && <p className="neu-calm-ask">One thing first: {ask.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}.</p>}
      </div>
      <div className="neu-calm-foot">
        <button type="button" className="neu-calm-go" ref={key} data-neu-calm-go onClick={onOpen}><i className="neu-led" aria-hidden="true" />Open the plan</button>
        <p className="neu-calm-wait">Everything else can wait.</p>
      </div>
    </div>
  );
}
