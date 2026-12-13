// ─── YOUR MONEY, "NOT IN THIS TOTAL" (behind ?neu=1; canvas MN9) ───
// What the plan prices but leaves out of the total: the range as the headline, then one plate of four doors
// (the nice-to-haves, food per head, real prices, where prices come from). Every figure is the page's own
// (spend.optionalLow / optionalHigh / optionalLines); nothing is computed here. Null when nothing is left out.
import { formatMoney } from '@app/lib/currency';
import './neu-notin.css';

const ROWS = (n) => [
  ['nice', 'Nice-to-haves', n + (n === 1 ? ' line' : ' lines') + ' — in the plan, not in the total', 'budget'],
  ['head', 'Food per head', 'From the food plan, at the area’s prices', 'food'],
  ['real', 'Real prices', 'Where you typed one, it replaces the estimate', 'food'],
  ['from', 'Where prices come from', 'National averages unless your area has a better source', 'budget'],
];

export default function NeuNotInTotal({ spend, go }) {
  if (!(spend && spend.optionalLines > 0 && spend.optionalHigh > 0)) return null;
  const range = formatMoney(spend.optionalLow) + '–' + formatMoney(spend.optionalHigh);
  return (
    <section className="neu-nit" data-money-notin aria-labelledby="neu-nit-h">
      <p className="neu-nit-lbl" id="neu-nit-h">Not in this total</p>
      <p className="neu-nit-fig" data-notin-range>{range}</p>
      <ul className="neu-nit-plate">
        {ROWS(spend.optionalLines).map(([k, t, sub, to]) => (
          <li key={k}>
            <button type="button" className="neu-nit-row" data-notin-row={k} onClick={go[to] || undefined}>
              <span className="neu-nit-t">{t}<small>{sub}</small></span>
              <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 1.5 7 7l-5.5 5.5" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
