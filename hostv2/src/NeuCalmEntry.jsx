// ─── THE CALM ENTRY (canvas 06 Quiet entry, QE boards; owner 12/9 1:45 PM: "did you start new pages yet?") ──
// Behind ?neu=1, the first thing a host sees when they open the plan, once per visit: the days left in a carved
// ring (counting down to today's number), the event's name and date, the one thing first, one lit key, and
// "Everything else can wait." Nothing else. It reads the same ask the Next step hero leads with (heroAskText), so
// the two can never say different things. Tap the key (or Escape) and the plan is there. Reduced motion: the
// number just sits.
import { useEffect, useRef } from 'react';
import './neu.css';
import { Glyph } from './glyphs';
import './neu-photo.css';
import { PhotoSwitch } from './NeuHostPhoto.jsx';

export const CALM_SEEN_KEY = 'ngw-neu-calm-seen';

export default function NeuCalmEntry({ name, dateLabel, days, ask, onOpen, onOpenItem = null, lead = null, then = [], parts = null, partsLine = null, photo = null, hold = false }) {
  const num = useRef(null);
  const key = useRef(null);
  useEffect(() => {
    // Ready for Enter, without a keyboard ring on a tap screen (owner 12/10, "is this right?").
    try { key.current && key.current.focus({ preventScroll: true, focusVisible: false }); } catch { /* fine */ }
    const el = num.current;
    if (!el || !(days > 0)) return undefined;
    try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined; } catch { /* fine */ }
    const to = days, from = to + Math.max(9, Math.round(to * 0.4)), d = 900 + Math.min(500, to * 6), t0 = performance.now();
    let raf = 0;
    const f = (t) => { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = String(Math.round(from - (from - to) * e)); if (p < 1) raf = requestAnimationFrame(f); };
    el.textContent = String(from);
    if (hold) return undefined;   // under the splash: the count-down starts as the cover lifts
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [days, hold]);
  const root = useRef(null);
  // IT SAYS IT IS MODAL, SO NOTHING BEHIND IT TAKES THE KEYBOARD (a11y scan 12/30/2026: Tab reached "Mark as paid"
  // under this screen). Everything beside it, up to the shell, is inert while it is up. Re-read on each render, since
  // the shell's bars can arrive after it; only what was set here is taken back.
  useEffect(() => {
    const set = [];
    for (let el = root.current; el && el.parentElement && el !== document.body; el = el.parentElement) {
      for (const beside of el.parentElement.children) {
        if (beside !== el && !beside.inert) { beside.inert = true; set.push(beside); }
      }
    }
    return () => set.forEach((el) => { el.inert = false; });
  });
  useEffect(() => {
    // Enter on a focused button is that button's own click (a row opens its item); only a bare Enter opens the plan.
    const onKey = (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button, a')))) onOpen(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpen]);
  // "Everything else can wait." is not said over an aside that lists a late row (audit R1, owner ruled 12/14/2026): the aside is the
  // three rows it draws, so the same slice decides, and the lead is in the aside too: a late lead drops the line as well
  // (independent score 12/15; the owner's ruling applied literally).
  const lateThen = !!((lead && lead.late) || (then && then.slice(0, 3).some((t) => t && t.late)));
  const ringWord = days === 0 ? 'today' : days === 1 ? 'day' : 'days';
  return (
    <div ref={root} className={'neu-calm' + (photo && photo.url && photo.on ? ' has-photo' : '') + (lateThen ? ' has-late-then' : '')} data-neu-calm role="dialog" aria-modal="true" aria-label={`${name}. ${ask ? 'One thing first: ' + ask : ''}`}>
      {/* FB1: her photo fades into the top; the switch is only there when there is a photo. */}
      {photo && photo.url && photo.on && (<>
        <div className="neu-calm-photo" data-neu-calm-photo style={{ backgroundImage: `url(${photo.url})` }} aria-hidden="true" />
        <div className="neu-calm-photo-fade" aria-hidden="true" />
      </>)}
      {photo && photo.url && <PhotoSwitch className="neu-calm-photosw" on={photo.on} onChange={photo.set} />}
      <div className="neu-calm-main">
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
        {/* WHERE THE PLAN STANDS (canvas QE-D / QE-IL / QE-IP / QE-W): one bead per plan part, the way the ribbon counts them: handled
            is filled, the part that is next is lit, the rest are carved in. The line under them says it in words. Only what the plan holds. */}
        {parts && parts.length > 0 && (
          <div className="neu-calm-parts" data-neu-calm-parts>
            <div className="neu-calm-dots" role="img" aria-label={partsLine || undefined}>
              {parts.map((st, i) => <span key={i} className={'neu-calm-dot is-' + st} aria-hidden="true" />)}
            </div>
            {partsLine && <p className="neu-calm-line">{partsLine}</p>}
          </div>
        )}
        {ask && <p className="neu-calm-ask">One thing first: {ask.replace(/^./, (c) => c.toLowerCase()).replace(/[^.?!]$/, (c) => c + '.')}</p>}
      </div>
      <div className="neu-calm-foot">
        <button type="button" className="neu-calm-go" ref={key} data-neu-calm-go onClick={onOpen}><i className="neu-led" aria-hidden="true" />Open the plan</button>
        {/* The keyboard's way in, said where there is a keyboard (1024 and up; neu.css hides it below). */}
        <p className="neu-calm-enter" aria-hidden="true"><span className="neu-calm-kbd"><Glyph name="enter" /></span>opens it</p>
        <p className="neu-calm-wait">Everything else can wait.</p>
      </div>
      </div>
      {/* WHEN YOU'RE READY (canvas QE-IL / QE-D, big screens only; neu.css hides it below 1024): the engine's lead and
          the next three in its order, as the plan has them. Each is one tap from the plan; the lit key opens it. */}
      {(lead || (then && then.length > 0)) && (
        <aside className="neu-calm-side" data-neu-calm-side aria-label="When you’re ready">
          {lead && (<>
            <p className="neu-calm-sl">When you’re ready</p>
            <button type="button" className="neu-calm-lead" data-calm-item="0" onClick={() => (lead.go && onOpenItem ? onOpenItem(lead) : onOpen())}>
              <span className="neu-calm-lt">{lead.title}</span>{lead.sub && <small>{lead.sub}</small>}
            </button>
          </>)}
          {then && then.length > 0 && (<>
            <p className="neu-calm-sl">Then, in order</p>
            <div className="neu-calm-then">
              {then.slice(0, 3).map((t, i) => (
                <button key={i} type="button" className={'neu-calm-row' + (t.late ? ' is-late' : '')} data-calm-item={i + 1} onClick={() => (t.go && onOpenItem ? onOpenItem(t) : onOpen())}>
                  <span className="neu-calm-rt">{t.title}{t.sub && <small>{t.sub}</small>}</span>
                  <span className="chev" aria-hidden="true"><Glyph name="chevron" /></span>
                </button>
              ))}
            </div>
            <p className="neu-calm-note">Tap a row to go to it. The lit key opens the plan.</p>
          </>)}
        </aside>
      )}
    </div>
  );
}
