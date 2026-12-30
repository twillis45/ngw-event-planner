// ─── THE BOUGHT BAR (canvas W9, ?neu=1, phone) ──────────────────────────────────
// How far the shop has got, drawn as a green fill in a carved track with the money under it, as on the board:
// what was paid and about what is still estimated, then how many prices to add (owner 12/16 and 12/26). With no price on any line it says the counts instead.
import { paidEstimatedText, unpricedText } from '@app/lib/shoppingSpent';

const fmt = (n) => '$' + (Math.round(n * 100) % 100 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));

export default function NeuBoughtBar({ bought, total, money }) {
  if (!(total > 0)) return null;
  const pct = Math.max(0, Math.min(100, Math.round((bought / total) * 100)));
  return (
    <div className="nbb" data-bought-bar>
      <div className="nbb-track" role="progressbar" aria-label="Bought so far" aria-valuemin={0} aria-valuemax={total} aria-valuenow={bought}><i className="nbb-fill" style={{ width: pct + '%' }} /></div>
      {money && (money.paid > 0 || money.planned > 0 || money.unpriced > 0)
        ? <p className="nbb-cap" data-bought-money><span>{paidEstimatedText(money.paid, money.planned, fmt)}</span>{money.unpriced > 0 ? <span>{unpricedText(money.unpriced)}</span> : null}</p>
        : <p className="nbb-cap"><span>{bought} of {total} bought</span><span>{total - bought} left</span></p>}
    </div>
  );
}
