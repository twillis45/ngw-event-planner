// ─── YOUR MONEY, THE HEAD OF THE SHEET (behind ?neu=1; owner 12/11/2026 markup "redesign" on the
// "Room left in your budget" block, parity with the money page's well card, canvas MN7) ───
// One raised card: what is left with its light (green under, amber close or over), the engine's own
// sentence, a carved track on the budget's scale (spent, booked, still estimated, deep to light, the
// budget a line across it), then three carved cells whose sum is the headline: budget, expected,
// left. The word meanings fold under a quiet "What these mean". Every figure is moneyFigures /
// moneyBar, the same model the flat sheet reads; nothing here computes a number of its own.
import { useState } from 'react';
import { moneyText, moneyBar, MONEY_BAR_NOTE, MONEY_LABELS, headroomLabel, expectedLabel, beforeMealText } from '@app/lib/moneyFigures';
import './neu-money-head.css';

const TONE = { spent: 88, booked: 56, notBooked: 38, estimated: 22 };   // % of the muted ink, deep to light, like the well's bands

export default function NeuMoneyHead({ mf, lean, say, estimated, onBudget }) {
  const [open, setOpen] = useState(false);
  const bar = moneyBar(mf, { estimated });
  if (!bar) return null;
  const pct = (x) => Math.max(0, Math.min(100, x));
  const over = bar.over;
  return (
    <section className="neu-mh" data-neu-money-head data-lean={lean}>
      {mf.beforeMeal ? null : (
        <div className="neu-mh-eyebrow">
          <i className="neu-mh-led" aria-hidden="true" />
          {headroomLabel(mf)}{estimated ? ' · est.' : ''}
        </div>
      )}
      <b className="neu-mh-star">{mf.beforeMeal ? beforeMealText(mf) : moneyText(mf, 'headroom')}</b>
      {say ? <p className="neu-mh-say">{say}</p> : null}

      <div className="neu-mh-track" role="img" aria-label={bar.key}>
        <div className="neu-mh-in">
        <div className="neu-mh-fill">
          {bar.segments.filter((g) => g.pct > 0).map((g) => (
            <i key={g.key} data-mh-seg={g.key} style={{ width: pct(g.pct) + '%', '--tone': TONE[g.key] + '%' }} />
          ))}
        </div>
        <span className="neu-mh-line" style={{ left: pct(bar.linePct) + '%' }} aria-hidden="true" />
        </div>
      </div>
      <div className="neu-mh-key">
        {bar.parts.map((p) => (
          <span key={p.key}>{TONE[p.key] ? <i style={{ '--tone': TONE[p.key] + '%' }} data-mh-key={p.key} aria-hidden="true" /> : null}{p.text}</span>
        ))}
      </div>

      <div className="neu-mh-cells">
        {/* The budget is the one figure here she can change, so with a way to open it the cell is a key (NYE-25 #77, #103). */}
        {onBudget
          ? <button type="button" className="neu-mh-cell neu-mh-cell-key" data-mh-budget aria-label="Change the budget" onClick={onBudget}><small><i className="neu-mh-k-line" aria-hidden="true" />Budget</small><b>{moneyText(mf, 'planned')}</b></button>
          : <span className="neu-mh-cell"><small><i className="neu-mh-k-line" aria-hidden="true" />Budget</small><b>{moneyText(mf, 'planned')}</b></span>}
        <span className="neu-mh-cell"><small>{expectedLabel(mf, 'Expected')}</small><b>{moneyText(mf, 'expected')}</b></span>
        <span className="neu-mh-cell"><small>{over ? 'Over by' : mf.headroom == null ? MONEY_LABELS.notPriced : mf.beforeMeal ? 'Left before the meal' : 'Left'}</small><b>{moneyText(mf, 'headroom')}</b></span>
      </div>
      {mf.leftToSpend > 0 && !mf.notPriced ? <p className="neu-mh-topay">{moneyText(mf, 'leftToSpend')} still to pay</p> : null}

      <button type="button" className="neu-mh-what" aria-expanded={open} onClick={() => setOpen((o) => !o)}>What these mean</button>
      {open ? <p className="neu-mh-note" data-money-note>{MONEY_BAR_NOTE}</p> : null}
    </section>
  );
}
