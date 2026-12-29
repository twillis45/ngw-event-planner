// TripFlights — what the flights cost, host-entered (owner 12/11/2026: "use the
// group trip infrastructure"). On a group trip everyone books their own flight;
// the host keeps the total here and it becomes the 'Flights' line in Your money,
// the same row the stay writes (lib/tripBudget). No fare is looked up or
// estimated: an empty field stays empty, and nothing is sent anywhere.
import { useState } from 'react';
import CityField from './CityField.jsx';
import { airportPicks } from '@app/lib/airports';
import { withTripRow, tripPrepaid, tripMoney } from '@app/lib/tripBudget';
import { tripInsuranceRange } from '@app/lib/budgetEstimator';
import { moneyDisclosure } from '@app/lib/budgetEstimator/moneyProvenance';
import { formatCurrency } from '@app/lib/currency';
import { flightSearchLink, flightSearchChoices, flightSearchMissing } from '@app/lib/flightSearch';
import useWorldAirports from './useWorldAirports.js';
import { readFlightLink, linkPlaceLookup } from '@app/lib/flightLink';
import { loadWorldAirports } from '@app/lib/airports';
import { addFare, chooseFare } from '@app/lib/flightFares';
import FlightsCockpit from './FlightsCockpit.jsx';
import { neuOn } from './neuMode.js';
import { whyOff, WhyOff } from './whyOff.jsx';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';

// The depth look (?neu=1) is the staged flow (canvas FLC1–FLC11); every link without it keeps the one card below.
export default function TripFlights(props) {
  const neu = (() => { try { return neuOn(window.location.search); } catch { return false; } })();
  return neu ? <FlightsCockpit {...props} /> : <TripFlightsCard {...props} />;
}

function TripFlightsCard({ event, patch }) {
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
  // A pasted link is read by its ADDRESS only (lib/flightLink): route and dates. Never fetched, and a fare is never guessed.
  const [pasted, setPasted] = useState('');
  const [linkSaid, setLinkSaid] = useState(null);
  const readPasted = async () => {
    await loadWorldAirports();   // a link may name a city; the world list is what resolves it
    const r = readFlightLink(pasted, linkPlaceLookup(event));
    if (!r) { setLinkSaid({ bad: true }); return; }
    const air = Array.isArray(f.airports) ? f.airports : [];
    const hasTo = air.some((x) => x && String(x.code || '').toUpperCase() === r.to);
    setFrom(r.from);
    patch({ flights: { ...f, from: r.from, link: pasted.trim(), airports: hasTo ? air : [...air, { code: r.to, name: '' }] } }, 'Read ' + r.from + ' to ' + r.to + ' from the link.');
    setLinkSaid({ r, differs: !!(event && event.date && String(event.date).slice(0, 10) !== r.depart) });
  };
  const door = flightSearchLink({ ...event, flights: { ...f, from } });
  useWorldAirports();
  const evFlights = { ...event, flights: { ...f, from } };
  const choices = flightSearchChoices(evFlights);
  const missing = flightSearchMissing(evFlights);
  const n = tripMoney(total);
  const [otherAir, setOtherAir] = useState(!!f.airline && !AIRLINES.includes(f.airline));
  const empty = n == null && !from.trim() && !code.trim() && !note.trim() && !airline.trim();
  const tripish = /trip|couple/i.test(String((event && event.type) || '')) || !!String((event && event.venueCountry) || '').trim();
  const insure = tripish ? tripInsuranceRange(tripPrepaid(event, 'flights', total)) : null;
  const mark = insure ? (moneyDisclosure(insure.provenanceKeys).marker || 'est.') : '';
  const addOpt = () => {
    const t = tripMoney(newTot);
    if (t == null) return;
    const next = addFare(opts, { airline: newAir, total: t, link: linkSaid && linkSaid.r ? pasted : '' });
    setOpts(next); setNewAir(''); setNewTot('');
    patch({ flights: { ...f, options: next } });
  };
  const dropOpt = (i) => { const next = opts.filter((_, j) => j !== i); setOpts(next); patch({ flights: { ...f, options: next } }); };
  // Choosing is saved, like picking a stay: the fare is marked chosen, and its airline and total land in Your money.
  const useOpt = (o, i) => {
    const next = chooseFare(opts, i);
    const now = next[i] && next[i].status === 'chosen';
    const air = o.airline === 'Another airline' ? '' : o.airline;
    setOpts(next);
    if (now) { setTotal(String(o.total)); setOtherAir(!AIRLINES.includes(o.airline) && o.airline !== 'Another airline'); setAirline(air); }
    patch({
      ...(now ? withTripRow(event, 'flights', String(o.total)) : null),
      flights: { ...f, options: next, ...(now ? { totalCost: o.total, airline: air } : null) },
    }, now ? 'Chosen: ' + o.airline + '. It is the Flights line in Your money.' : 'Let go.');
  };
  const lowest = opts.length > 1 ? Math.min(...opts.map((o) => tripMoney(o.total))) : null;
  const save = () => typedMoney(total) !== null && patch({
    ...withTripRow(event, 'flights', total),
    flights: { ...f, ...(n != null ? { totalCost: n } : null), from: from.trim(), airline: airline.trim(), confirmation: code.trim(), note: note.trim() },
  }, n != null ? 'Flights saved — they are a line in Your money now.' : 'Flights saved.');
  return (
    <div data-trip-flights style={{ margin: '0 0 var(--sp-4)' }}>
      <div className="shelf-label" style={{ margin: '0 0 var(--sp-2)' }}>What the flights cost</div>
      <p className="grounding" style={{ margin: '0 0 var(--sp-2)' }}>{/couple/i.test(String((event && event.type) || '')) ? 'You book your own flights. Keep what was paid in total and the confirmation.' : 'Everyone books their own flight. Keep what was paid in total and the confirmation.'}{' '}It stays on this plan; nothing here is sent anywhere.</p>
      <div className="lodge-form">
        <label className="lodge-f full"><span className="of">Flying from</span>
          {/* The world's airports, by city or code (lib/airports loads them on demand). A pick writes the three letters. */}
          <CityField placeholder="Your airport or city, like IAD or Lisbon" value={from} ariaLabel="Airport or city you fly from"
            suggest={(q) => airportPicks(q, 'code')} onChange={setFrom} /></label>
      </div>
      <div className="lodge-form" data-flight-paste>
        <label className="lodge-f full"><span className="of">Paste a flight link</span>
          <input className="field" placeholder="From Google Flights, Kayak or Skyscanner" value={pasted}
            onChange={(e) => { setPasted(e.target.value); setLinkSaid(null); }} aria-label="Paste a flight link" /></label>
        <button type="button" className="mini" {...whyOff('why-read-link', !pasted.trim(), 'Paste a flight link above first.')} onClick={readPasted}>Read this link</button>
        <WhyOff id="why-read-link" off={!pasted.trim()}>Paste a flight link above first.</WhyOff>
        {linkSaid && linkSaid.r && <p className="grounding" data-flight-link-said role="status" style={{ gridColumn: '1 / -1', margin: 0 }}>
          Read from the link: {linkSaid.r.from} → {linkSaid.r.to}, {linkSaid.r.depart}{linkSaid.r.back ? ' to ' + linkSaid.r.back : ''}. A link has no fare, so type the total below.
          {linkSaid.differs ? ' These dates are not your plan’s dates.' : ''}</p>}
        {linkSaid && linkSaid.bad && <p className="grounding" data-flight-link-bad role="alert" style={{ gridColumn: '1 / -1', margin: 0 }}>I could not read a route from that link. Type the airports instead.</p>}
      </div>
      {door && <div data-flight-door style={{ margin: 'var(--sp-2) 0 var(--sp-3)' }}>
        {choices.map((c) => <a key={c.name} className="mini" data-flight-choice={c.name} href={c.href} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginRight: 'var(--sp-2)', marginBottom: 'var(--sp-2)' }}>{choices.length > 1 ? 'Search on ' + c.name.replace(' Flights', '') : 'Search flights on Google'}</a>)}
        <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>Opens with {door.said.join(', ')} already in it. Fares are {choices.length > 1 ? 'theirs' : 'Google’s'}, not ours; add the ones you find below.</p>
        {missing.length > 0 && <p className="grounding" data-flight-missing style={{ margin: 'var(--sp-2) 0 0' }}>Add {missing.join(' and ')} to search Kayak and Skyscanner too.</p>}
      </div>}
      <div className="lodge-form" data-flight-options>
        <span className="of" style={{ gridColumn: '1 / -1' }}>Fares you are comparing</span>
        {opts.map((o, i) => (
          <div key={i} className="optrow" style={{ gridColumn: '1 / -1', display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
            <span style={{ flex: 1 }} data-fare-row data-chosen={o.status === 'chosen' ? '' : undefined}>{o.airline} · {formatCurrency(tripMoney(o.total))}{lowest != null && tripMoney(o.total) === lowest ? ' · lowest' : ''}{o.status === 'chosen' ? ' · chosen' : ''}
              {o.link && <> · <a href={o.link} target="_blank" rel="noopener noreferrer">the link</a></>}</span>
            <button type="button" className="mini" aria-pressed={o.status === 'chosen'} onClick={() => useOpt(o, i)}>{o.status === 'chosen' ? 'Chosen' : 'Use this one'}</button>
            <button type="button" className="mini" aria-label={'Remove ' + o.airline} onClick={() => dropOpt(i)}>Remove</button>
          </div>))}
        <select className="field" value={newAir} aria-label="Airline for this fare" onChange={(e) => setNewAir(e.target.value)}>
          <option value="">Airline</option>
          {AIRLINES.map((a) => <option key={a} value={a}>{a}</option>)}
          <option value="Another airline">Another airline</option>
        </select>
        <input className="field" inputMode="decimal" placeholder="Total in dollars" value={newTot} onChange={(e) => setNewTot(e.target.value)} aria-label="Total for this fare" />
        <button type="button" className="mini" {...whyOff('why-add-fare', tripMoney(newTot) == null, 'Type the total in dollars first.')} onClick={addOpt}>Add this fare</button>
        <WhyOff id="why-add-fare" off={tripMoney(newTot) == null}>{typedMoney(newTot) === null ? MONEY_HINT : 'Type the total in dollars first.'}</WhyOff>
      </div>
      <div className="lodge-form">
        <label className="lodge-f full"><span className="of">Total for the flights</span>
          <input className="field" inputMode="decimal" placeholder="Amount in dollars" value={total}
            onChange={(e) => setTotal(e.target.value)} aria-label="Total cost of the flights" /></label>
        {typedMoney(total) === null && <p className="grounding" role="alert" style={{ gridColumn: '1 / -1', margin: 0 }}>{MONEY_HINT}</p>}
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
        <button className="mini" {...whyOff('why-save-flights', empty, 'Add a fare, an airline or a confirmation number first.')} onClick={save}>Save the flights</button>
        <WhyOff id="why-save-flights" off={empty}>Add a fare, an airline or a confirmation number first.</WhyOff>
      </div>
    </div>
  );
}
