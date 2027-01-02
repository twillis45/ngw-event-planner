// ─── SET YOUR BUDGET AS A DIAL (canvas "Your money · Set your budget", owner 12/10/2026: "parity") ───
// Behind ?neu=1. A carved ring whose blue light shows the budget's share of the dial's range, a knob on the
// light's end, and a raised centre that says the amount. Turn it with a finger or the arrow keys; tap the
// middle to type an exact number. Under / On target / Over are read from the amount against what the plan
// should cost (the money page's expected total, moneyFigures), never chosen for her; a tap sets Lean, typical, All-out. All of
// it is the editor's own data: this component only holds the draft amount until "Save it" hands it to setB.
import { useEffect, useMemo, useRef, useState } from 'react';
import './neu.css';
import { whyOff, WhyOff } from './whyOff.jsx';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';
import { MONEY_LABELS } from '@app/lib/moneyFigures';

const SWEEP = 270;          // the ring runs 270 degrees, open at the bottom
const START = 135;          // from the lower left, clockwise over the top (degrees from 3 o'clock)
const R = 108;              // ring radius in the 240 box
const CIRC = 2 * Math.PI * R;
const stepFor = (n) => (n < 2000 ? 50 : 100);
const snap = (n) => { const s = stepFor(n); return Math.max(0, Math.round(n / s) * s); };
/** The top of the dial: twice what it should cost (or twice the current budget if larger), on a round figure. */
export const dialMax = (typical, current) => {
  const raw = 2 * Math.max(Number(typical) || 0, Number(current) || 0);
  if (!(raw > 0)) return 0;
  const unit = raw < 4000 ? 500 : raw < 40000 ? 1000 : 5000;
  return Math.ceil(raw / unit) * unit;
};
/** Under / on target / over, from the amount against what it should cost (within 10% is on target). */
export const budgetLean = (amount, typical) => {
  if (!(typical > 0)) return null;
  if (amount < typical * 0.9) return 'under';
  if (amount > typical * 1.1) return 'over';
  return 'on';
};

/** What a tap on Under or Over sets: that size's amount when it reads that way against the cost, else the first dial step that does
 * (a plan costing more than every size made "Over" set an amount still short, 12/25/2026). */
export const dialFor = (lean, size, typical) => {
  if (!(typical > 0) || budgetLean(size, typical) === lean) return size;
  let n = snap(typical);
  while (n > 0 && budgetLean(n, typical) !== lean) n += (lean === 'over' ? 1 : -1) * stepFor(n);
  return Math.max(0, n);
};

export default function NeuBudgetDial({ mealToPrice, part, cost, costLabel = 'What it should cost', tiers, current, fmt, onSave, takeFocus, sizedFor, choices, how, onCancel }) {
  const t = Number(cost) > 0 ? Math.round(Number(cost)) : 0;   // what it should cost: the plan's expected total
  const start = Number(current) > 0 ? Number(current) : t;
  const [amount, setAmount] = useState(snap(start));
  const [typing, setTyping] = useState(null);       // the text in the carved input, else null
  const base = useMemo(() => dialMax(t, start) || 10000, [t, start]);   // nothing known yet: a plain 10,000 scale, not a figure
  const max = Math.max(base, dialMax(amount / 2, 0));
  const frac = max > 0 ? Math.min(1, amount / max) : 0;
  const ring = useRef(null);
  const root = useRef(null);
  // landing on it: the change view opens with the dial in view, no scrolling (instant, so reduced motion is respected)
  useEffect(() => { try { root.current && root.current.scrollIntoView({ block: 'start' }); } catch { /* fine */ } }, []);
  // the control that opened this view has gone (a different amount was picked): the keyboard goes to the dial, not the page
  useEffect(() => {
    if (!takeFocus || !takeFocus.current) return;
    takeFocus.current = false;
    try { const g = root.current && root.current.querySelector('.neu-bd-grip'); if (g) g.focus({ preventScroll: true }); } catch { /* fine */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const drag = useRef(null);
  const amounts = (Array.isArray(tiers) ? tiers : []).map((x) => (x && typeof x === 'object' ? Number(x.amount) : Number(x))).filter((n) => n > 0);
  const lean = budgetLean(amount, t);
  const goTo = { under: amounts.length > 1 ? dialFor('under', amounts[0], t) : 0, on: t, over: amounts.length > 1 ? dialFor('over', amounts[amounts.length - 1], t) : 0 };
  const fracAt = (e, prev) => {
    const r = ring.current.getBoundingClientRect();
    const deg = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    const rel = (((deg - START) % 360) + 360) % 360;
    if (rel <= SWEEP) return rel / SWEEP;
    return prev > 0.5 ? 1 : 0;                      // in the open gap: stay on the nearer end
  };
  const setFrac = (f) => setAmount(snap(f * max));
  const onDown = (e) => {
    if (e.target.closest && e.target.closest('.neu-bd-mid')) return;
    drag.current = true;
    try { ring.current.setPointerCapture(e.pointerId); } catch { /* fine */ }
    setFrac(fracAt(e, frac));
  };
  const onMove = (e) => { if (drag.current) setFrac(fracAt(e, frac)); };
  const onUp = () => { drag.current = null; };
  const onKey = (e) => {
    const k = e.key; const s = stepFor(amount);
    let n = null;
    if (k === 'ArrowRight' || k === 'ArrowUp') n = amount + s;
    else if (k === 'ArrowLeft' || k === 'ArrowDown') n = amount - s;
    else if (k === 'Home') n = 0;
    else if (k === 'End') n = max;
    if (n == null) return;
    e.preventDefault(); setAmount(Math.max(0, Math.min(max, n)));
  };
  const commit = () => {
    const n = typedMoney(typing);
    if (n === null) return;   // not clear: the box stays open with the words under it
    if (n > 0) setAmount(Math.round(n));
    setTyping(null);
  };
  // the knob sits on the light's end; the ring is drawn from START, clockwise
  const a = (START + frac * SWEEP) * Math.PI / 180;
  const kx = 120 + R * Math.cos(a); const ky = 120 + R * Math.sin(a);
  const diff = amount - t;
  // THE TARGET MARK (owner 12/11, "should dial change w/ different conditions"): a notch on the track at what the
  // plan should cost, so the gap between the light's end and the mark is the shortfall (or the room to spare).
  const tf = t > 0 && max > 0 ? Math.min(1, t / max) : null;
  const ta = tf == null ? 0 : (START + tf * SWEEP) * Math.PI / 180;
  return (
    <div className="neu-bd" data-neu-budget-dial data-lean={lean || undefined} ref={root}>
      <h2 className="neu-bd-h">Set your budget</h2>
      <div className="neu-bd-ring" ref={ring}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <svg className="neu-bd-svg" viewBox="0 0 240 240" aria-hidden="true">
          <g transform={'rotate(' + START + ' 120 120)'}>
            <circle className="neu-bd-track" cx="120" cy="120" r={R} strokeDasharray={(CIRC * SWEEP / 360) + ' ' + CIRC} />
            <circle className="neu-bd-lit" cx="120" cy="120" r={R} strokeDasharray={(CIRC * SWEEP / 360 * frac) + ' ' + CIRC} />
          </g>
        </svg>
        {tf != null && <span className="neu-bd-mark" data-bd-mark aria-hidden="true"
          style={{ left: ((120 + (R + 14) * Math.cos(ta)) / 240 * 100) + '%', top: ((120 + (R + 14) * Math.sin(ta)) / 240 * 100) + '%', transform: 'translate(-50%, -50%) rotate(' + ((START + tf * SWEEP) + 90) + 'deg)' }} />}
        <span className="neu-bd-knob" aria-hidden="true" style={{ left: (kx / 240 * 100) + '%', top: (ky / 240 * 100) + '%' }} />
        <div className="neu-bd-grip" role="slider" tabIndex={0} aria-label="Your budget"
          aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(max, amount)} aria-valuetext={fmt(amount)}
          onKeyDown={onKey} />
        <div className="neu-bd-disc">
          {typing == null ? (
            <button type="button" className="neu-bd-mid" aria-label={'Budget ' + fmt(amount) + ', tap to type an exact number'}
              onClick={() => setTyping(String(amount))}>
              <span className="neu-bd-amt">{fmt(amount)}</span>
              <span className="neu-bd-sub">your budget</span>
              {lean && (lean === 'under' || !part) && <span className="neu-bd-state" data-bd-state>{lean === 'under' ? fmt(-diff) + ' short' : lean === 'over' ? fmt(diff) + (mealToPrice ? ' ' + MONEY_LABELS.leftBeforeMeal : ' to spare') : 'on target'}</span>}
            </button>
          ) : (
            <span className="neu-bd-mid">
              <input className="neu-bd-in" autoFocus type="text" inputMode="numeric" aria-label="Budget amount in dollars"
                value={typing} onChange={(e) => setTyping(e.target.value)} onBlur={commit}
                onKeyDown={(e) => { if (e.key === 'Enter') commit(); else if (e.key === 'Escape') setTyping(null); }} />
              <span className="neu-bd-sub" role={typedMoney(typing) === null ? 'alert' : undefined}>{typedMoney(typing) === null ? MONEY_HINT : 'your budget'}</span>
            </span>
          )}
        </div>
      </div>
      {t > 0 && (
        <div className="neu-bd-seg" role="group" aria-label="Against what it should cost">
          {[['under', 'Under'], ['on', 'On target'], ['over', 'Over']].map(([k, label]) => (
            <button key={k} type="button" className="neu-bd-segb" aria-current={lean === k ? 'true' : undefined}
              {...whyOff('why-bd-range', !(goTo[k] > 0), 'We have one estimate, so there is no Under or Over to jump to.')} onClick={() => setAmount(goTo[k])}>{label}</button>
          ))}
        </div>
      )}
      <WhyOff id="why-bd-range" off={t > 0 && !(goTo.under > 0 && goTo.over > 0)}>We have one estimate, so there is no Under or Over to jump to.</WhyOff>
      {t > 0 && (
        <div className="neu-bd-line"><span>{costLabel}</span>
          <span className="neu-bd-fig">{fmt(t)}</span></div>
      )}
      {/* canvas MN8: who it is sized for, the sizes as keys (each sets the dial), how we got them, then the one lit act */}
      {sizedFor ? <p className="neu-bd-sized" data-bd-sized>Sized for {sizedFor}.</p> : null}
      {Array.isArray(choices) && choices.length > 0 && (
        <div className="neu-bd-sizes" role="group" aria-label="Sizes" data-bd-sizes>
          {choices.map((c) => (
            <button key={c.key} type="button" className="neu-key neu-bd-size" aria-pressed={snap(amount) === snap(c.amount)} onClick={() => setAmount(snap(c.amount))}>
              <span>{c.label}</span><span className="neu-bd-size-n">{fmt(c.amount)}</span>
            </button>
          ))}
        </div>
      )}
      {how ? <details className="neu-bd-how" data-bd-how><summary>How we got these</summary><p>{how}</p></details> : null}
      <button type="button" className="cta big neu-bd-save" {...whyOff('why-bd-save', !(amount > 0), 'Turn the dial or type a number first.')} onClick={() => onSave(amount)}>{sizedFor || choices ? 'Plan with ' + fmt(amount) : 'Save it'}</button>
      <WhyOff id="why-bd-save" off={!(amount > 0)}>Turn the dial or type a number first.</WhyOff>
      {onCancel ? <button type="button" className="neu-key neu-bd-cancel" onClick={onCancel}>Cancel</button> : null}
    </div>
  );
}
