// TripFlights — what the flights cost, host-entered (owner 12/11/2026: "use the
// group trip infrastructure"). On a group trip everyone books their own flight;
// the host keeps the total here and it becomes the 'Flights' line in Your money,
// the same row the stay writes (lib/tripBudget). No fare is looked up or
// estimated: an empty field stays empty, and nothing is sent anywhere.
import { useState } from 'react';
import { withTripRow, tripPrepaid, tripMoney } from '@app/lib/tripBudget';
import { tripInsuranceRange } from '@app/lib/budgetEstimator';
import { moneyDisclosure } from '@app/lib/budgetEstimator/moneyProvenance';
import { formatCurrency } from '@app/lib/currency';
import { flightSearchLink } from '@app/lib/flightSearch';

export default function TripFlights({ event, patch }) {
  const f = (event.flights && typeof event.flights === 'object') ? event.flights : {};
  const [total, setTotal] = useState(f.totalCost ? String(f.totalCost) : '');
  const AIRLINES = ['American', 'Delta', 'United', 'Southwest', 'JetBlue', 'Spirit', 'Frontier', 'Alaska'];
  const [airline, setAirline] = useState(f.airline || '');
  const [code, setCode] = useState(f.confirmation || '');
  const [note, setNote] = useState(f.note || '');
  const [from, setFrom] = useState(f.from || '');
  const [opts, setOpts] = useState(Array.isArray(f.options) ? f.options.filter((o) => o && tripMoney(o.total) != null) : []);
  const [newAir, setNewAir] = useState('');
  const [newTot, setNewTot] = useState('');
  const door = flightSearchLink({ ...event, flights: { ...f, from } });
  const n = tripMoney(total);
  const [otherAir, setOtherAir] = useState(!!f.airline && !AIRLINES.includes(f.airline));
  const empty = n == null && !from.trim() && !code.trim() && !note.trim() && !airline.trim();
  const tripish = /trip|couple/i.test(String((event && event.type) || '')) || !!String((event && event.venueCountry) || '').trim();
  const insure = tripish ? tripInsuranceRange(tripPrepaid(event, 'flights', total)) : null;
  const mark = insure ? (moneyDisclosure(insure.provenanceKeys).marker || 'est.') : '';
  const addOpt = () => {
    const t = tripMoney(newTot);
    if (t == null) return;
    const next = [...opts, { airline: newAir || 'Another airline', total: t }];
    setOpts(next); setNewAir(''); setNewTot('');
    patch({ flights: { ...f, options: next } });
  };
  const dropOpt = (i) => { const next = opts.filter((_, j) => j !== i); setOpts(next); patch({ flights: { ...f, options: next } }); };
  const useOpt = (o) => { setTotal(String(o.total)); setOtherAir(!AIRLINES.includes(o.airline) && o.airline !== 'Another airline'); setAirline(o.airline === 'Another airline' ? '' : o.airline); };
  const lowest = opts.length > 1 ? Math.min(...opts.map((o) => tripMoney(o.total))) : null;
  const save = () => patch({
    ...withTripRow(event, 'flights', total),
    flights: { ...f, ...(n != null ? { totalCost: n } : null), from: from.trim(), airline: airline.trim(), confirmation: code.trim(), note: note.trim() },
  }, n != null ? 'Flights saved — they are a line in Your money now.' : 'Flights saved.');
  return (
    <div data-trip-flights style={{ margin: '0 0 var(--sp-4)' }}>
      <div className="shelf-label" style={{ margin: '0 0 var(--sp-2)' }}>What the flights cost</div>
      <p className="grounding" style={{ margin: '0 0 var(--sp-2)' }}>{/couple/i.test(String((event && event.type) || '')) ? 'You book your own flights. Keep what was paid in total and the confirmation.' : 'Everyone books their own flight. Keep what was paid in total and the confirmation.'}{' '}It stays on this plan; nothing here is sent anywhere.</p>
      <div className="lodge-form">
        <label className="lodge-f full"><span className="of">Flying from</span>
          <input className="field" placeholder="Your airport or city, like IAD" value={from}
            onChange={(e) => setFrom(e.target.value)} aria-label="Airport or city you fly from" /></label>
      </div>
      {door && <div data-flight-door style={{ margin: 'var(--sp-2) 0 var(--sp-3)' }}>
        <a className="mini" href={door.href} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block' }}>Search flights on Google</a>
        <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>Opens with {door.said.join(', ')} already in it. Fares are Google’s, not ours; add the ones you find below.</p>
      </div>}
      <div className="lodge-form" data-flight-options>
        <span className="of" style={{ gridColumn: '1 / -1' }}>Fares you are comparing</span>
        {opts.map((o, i) => (
          <div key={i} className="optrow" style={{ gridColumn: '1 / -1', display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
            <span style={{ flex: 1 }}>{o.airline} · {formatCurrency(tripMoney(o.total))}{lowest != null && tripMoney(o.total) === lowest ? ' · lowest' : ''}</span>
            <button type="button" className="mini" onClick={() => useOpt(o)}>Use this one</button>
            <button type="button" className="mini" aria-label={'Remove ' + o.airline} onClick={() => dropOpt(i)}>Remove</button>
          </div>))}
        <select className="field" value={newAir} aria-label="Airline for this fare" onChange={(e) => setNewAir(e.target.value)}>
          <option value="">Airline</option>
          {AIRLINES.map((a) => <option key={a} value={a}>{a}</option>)}
          <option value="Another airline">Another airline</option>
        </select>
        <input className="field" inputMode="decimal" placeholder="Total in dollars" value={newTot} onChange={(e) => setNewTot(e.target.value)} aria-label="Total for this fare" />
        <button type="button" className="mini" disabled={tripMoney(newTot) == null} onClick={addOpt}>Add this fare</button>
      </div>
      <div className="lodge-form">
        <label className="lodge-f full"><span className="of">Total for the flights</span>
          <input className="field" inputMode="decimal" placeholder="Amount in dollars" value={total}
            onChange={(e) => setTotal(e.target.value)} aria-label="Total cost of the flights" /></label>
        {insure && <p className="grounding" role="note" style={{ gridColumn: '1 / -1', margin: 0 }}>Travel insurance, if you want it, usually runs 4–10% of what is prepaid: {formatCurrency(insure.low)}–{formatCurrency(insure.high)} ({mark}). Source: Squaremouth, 2026.</p>}
        <label className="lodge-f full"><span className="of">Airline</span>
          <select className="field" value={otherAir ? '__other' : airline} aria-label="Airline"
            onChange={(e) => { const v = e.target.value; if (v === '__other') { setOtherAir(true); if (AIRLINES.includes(airline)) setAirline(''); } else { setOtherAir(false); setAirline(v); } }}>
            <option value="">Choose one</option>
            {AIRLINES.map((a) => <option key={a} value={a}>{a}</option>)}
            <option value="__other">Another airline</option>
          </select>
          {otherAir && <input className="field" placeholder="Airline name" value={airline} onChange={(e) => setAirline(e.target.value)} aria-label="Airline name" />}</label>
        <label className="lodge-f full"><span className="of">Confirmation number</span>
          <input className="field" placeholder="Confirmation number" value={code}
            onChange={(e) => setCode(e.target.value)} aria-label="Flight confirmation number" /></label>
        <label className="lodge-f full"><span className="of">Note</span>
          <input className="field" placeholder="Who is on which booking" value={note}
            onChange={(e) => setNote(e.target.value)} aria-label="Flight booking note" /></label>
      </div>
      <div className="actions-row" style={{ marginTop: 'var(--sp-2)' }}>
        <button className="mini" disabled={empty} onClick={save}>Save the flights</button>
      </div>
    </div>
  );
}
