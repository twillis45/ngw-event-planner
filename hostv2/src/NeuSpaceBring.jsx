// ─── WHAT TO BRING IN THE DEPTH LOOK (?neu=1; canvas SS2 the list, SS4 one item) ─────────────────────────────────────
// Two views of the Space part page, not new surfaces. The list is the rows bringRows already works out (need, what she has,
// what is left, our price range); an item is one of them with the four ways to cover it. Nothing here is new data. "You have it"
// is the sheet's own write (capacityHave / capacityQty / capacityOwned, as its setHave does); the other three open the places
// that already own them (the helpers, the retail links, the shopping list).
import { Fragment, useEffect, useRef, useState } from 'react';
import BringerPicker from './BringerPicker';
import { whoProps } from './WhoPicker.jsx';

const chev = <svg className="neu-hr-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const cap = (t) => { const x = String(t || ''); return x ? x[0].toUpperCase() + x.slice(1) : x; };
const range = (r) => (r.costLow || r.costHigh) ? '$' + Math.round(r.costLow) + (r.costHigh && r.costHigh !== r.costLow ? '–' + Math.round(r.costHigh) : '') + ' est.' : '';

/** SS1's one row into the list: "What to bring · N still needed". */
export function BringDoor({ left, onOpen }) {
  return (
    <button type="button" className="neu-hr-role neu-hr-extra" data-sp-bring-door onClick={onOpen}>
      <span className={'neu-hr-light' + (left ? '' : ' is-ok')} aria-hidden="true" />
      <span className="neu-hr-rolename"><span className="neu-hr-t">What to bring</span><small>{left ? left + ' still needed' : 'All covered'}</small></span>
      {chev}
    </button>
  );
}

/** SS2: the items, the covered ones first. */
export function BringList({ rows, guests, type, onItem }) {
  const ordered = [...rows.filter((r) => r.remaining === 0), ...rows.filter((r) => r.remaining > 0)];
  return (<>
    <div className="neu-hr-roles" data-sp-bring-list>
      {ordered.map((r) => {
        const covered = r.remaining === 0;
        const sub = covered ? 'covered' + (r.helper ? ' · ' + r.helper + ' brings it' : '') : 'still need ' + r.remaining + (r.verb ? ' · ' + String(r.verb).toLowerCase() : '');
        const val = covered ? '' : range(r) || (r.remaining === 1 ? 'you have one?' : 'you have any?');
        return (
          <button key={r.key} type="button" className={'neu-hr-role neu-hr-extra' + (covered ? ' is-booked' : '')} data-sp-bring-row={r.key} onClick={() => onItem(r.key)}>
            <span className={'neu-hr-light' + (covered ? ' is-ok' : '')} aria-hidden="true" />
            <span className="neu-hr-rolename"><span className="neu-hr-t">{cap(r.label)}</span><small>{sub}</small></span>
            {val ? <span className="neu-sp-val">{val}</span> : chev}
          </button>
        );
      })}
    </div>
    <p className="neu-hr-foot" data-sp-bring-foot>Counts from {guests ? guests + ' guests' : 'your guest count'}; prices are our estimate. Rows are the app’s own for this {String(type || 'event').toLowerCase()}.</p>
  </>);
}

/** SS4: one item and the four ways to cover it. */
export function BringItem({ r, onHave, who, onWho, onRentals, onList }) {
  // "A helper brings it" opens the people drop down right there (WHO-GOT-IT.md item 3); a picked or typed name saves at once.
  const [picking, setPicking] = useState(() => !!r.helper);
  const [name, setName] = useState(r.helper || '');
  const verb = cap(r.verb || 'Get');
  const line = (r.costLow || r.costHigh)
    ? verb + ' · about $' + Math.round(r.costLow) + (r.costHigh && r.costHigh !== r.costLow ? '–$' + Math.round(r.costHigh) : '') + ' · our estimate, sized from your guest count.'
    : verb + ' · no price: the app doesn’t guess one.';
  const keys = [['have', 'You have it', 'counts it covered', onHave], ['helper', 'A helper brings it', r.helper || 'pick who', () => setPicking((v) => !v)], ['rentals', 'Find rentals nearby', 'and buy links', onRentals], onList ? ['list', 'On your shopping list', 'decor, cleanup and rentals', onList] : null].filter(Boolean);
  return (<>
    <p className="neu-hr-fine" data-sp-bring-line>{line}</p>
    <div className="neu-dt-rows" data-sp-bring-keys>
      {keys.map(([k, t, sub, go]) => (
        <Fragment key={k}>
        <button type="button" className="neu-dt-row" data-sp-bring-key={k} aria-expanded={k === 'helper' ? picking : undefined} onClick={go}>
          <span className="neu-dt-row-w"><span className="neu-dt-row-t">{t}</span><small>{sub}</small></span>
          {chev}
        </button>
        {k === 'helper' && picking ? (
          <div data-sp-who><label className="neu-hr-fine" htmlFor="sp-who">Who’s got it</label>
            <BringerPicker id="sp-who" {...whoProps(who, name)} onChange={setName} label="Who’s got it" textLabel="Who’s got it: name" noneLabel="Nobody yet"
              onCommit={(v) => { const n = String(v || '').trim(); if (n !== r.helper) onWho(n); }} /></div>
        ) : null}
        </Fragment>
      ))}
    </div>
  </>);
}

/** The shell's own Back reads "Space & gear" while a view is up. */
export function useBringBack(setInnerBack, view, title, back) {
  // The newest step back, not the one from when the views opened: registered once per open, it kept the list's "close" and an
  // item's Back skipped the list (12/25/2026).
  const goRef = useRef(back);
  goRef.current = back;
  useEffect(() => {
    if (!setInnerBack) return undefined;
    setInnerBack(view ? { label: title, go: () => goRef.current() } : null);
    return () => setInnerBack(null);
  }, [!!view]); // eslint-disable-line react-hooks/exhaustive-deps
}
