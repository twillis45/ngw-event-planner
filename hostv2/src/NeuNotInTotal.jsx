// ─── YOUR MONEY, "NOT IN THIS TOTAL" (behind ?neu=1; canvas MN9) ───
// What the plan prices but leaves out of the total: the range as the headline, then one plate of four doors
// (the nice-to-haves, food per head, real prices, where prices come from). Every figure is the page's own
// (spend.optionalLow / optionalHigh / optionalLines); nothing is computed here. Null when nothing is left out.
import { formatMoney } from '@app/lib/currency';
import { notPricedText, listedRolesNote } from '@app/lib/moneyFigures';
import { openTipsLine, TIP_PLAN } from '@app/lib/tips';
import './neu-notin.css';

const ROWS = (n) => [
  ['nice', 'Nice-to-haves', n + (n === 1 ? ' line' : ' lines') + ' — in the plan, not in the total', 'budget'],
  ['head', 'Food per head', 'From the food plan, at the area’s prices', 'food'],
  ['real', 'Real prices', 'Where you typed one, it replaces the estimate', 'food'],
  ['from', 'Where prices come from', 'National averages unless your area has a better source', 'budget'],
];

const CHEVRON = <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 1.5 7 7l-5.5 5.5" /></svg>;

export default function NeuNotInTotal({ spend, event = null, go }) {
  const unpriced = (spend && spend.leftOut) || [];
  const extras = !!(spend && spend.optionalLines > 0 && spend.optionalHigh > 0);
  const tips = openTipsLine(event);
  if (!extras && !unpriced.length && !tips) return null;
  const tipRow = tips ? (
    <li>
      <button type="button" className="neu-nit-row" data-notin-row="tips" onClick={go.hiring || undefined}>
        <span className="neu-nit-t">{tips}<small>{TIP_PLAN}</small></span>
        {CHEVRON}
      </button>
    </li>
  ) : null;
  const range = formatMoney(spend.optionalLow) + '–' + formatMoney(spend.optionalHigh);
  const out = unpriced.length > 0;
  const note = listedRolesNote(unpriced);
  const rowsFor = () => ROWS(spend.optionalLines).map(([k, t, sub, to]) => (
    <li key={k}>
      <button type="button" className="neu-nit-row" data-notin-row={k} onClick={go.section ? () => go.section(k) : go[to] || undefined}>
        <span className="neu-nit-t">{t}<small>{out && k === 'nice' ? spend.optionalLines + (spend.optionalLines === 1 ? ' extra' : ' extras') + ' you can skip' : sub}</small></span>
        {out && k === 'nice' ? <span className="neu-row-end"><span className="neu-cr-v" data-notin-range>{range}</span>{CHEVRON}</span> : CHEVRON}
      </button>
    </li>
  ));
  return (<>
    {/* Directly under the total, where "above" is next to what it means (review 12/30/2026). */}
    {note ? <p className="neu-nit-note" data-notin-note>{note}</p> : null}
    <section className="neu-nit" data-money-notin aria-labelledby="neu-nit-h">
      <p className="neu-nit-lbl" id="neu-nit-h">Not in this total</p>
      {out ? (
        // Bookings out: one plate, no headline figures, each amount beside its name. The page headline says the count.
        <ul className="neu-nit-plate">
          <li>
            <button type="button" className="neu-nit-row" data-notin-row="bookings" onClick={go.hiring || undefined}>
              <span className="neu-nit-t"><b data-notin-bookings>{notPricedText(unpriced.length)}</b><small>{unpriced.join(', ')}. Add each price in Hiring.</small></span>
              {CHEVRON}
            </button>
          </li>
          {tipRow}
          {extras ? rowsFor() : null}
        </ul>
      ) : (<>
        {extras ? <p className="neu-nit-fig" data-notin-range>{range}</p> : null}
        <ul className="neu-nit-plate">{tipRow}{extras ? rowsFor() : null}</ul>
      </>)}
    </section>
  </>);
}
