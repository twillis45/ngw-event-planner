// FlightShortlist — "Flights to compare", on the Getting here (air) sheet.
//
// The lodging shortlist's pattern for flights (see lib/flightShortlist.js): the
// host pastes a flight-search link, the app keeps what the LINK states (where
// from, where to, the dates) and nothing else. Price, airline and stops are the
// host's to type; until then they read "Not tracked yet". Nothing is fetched.
//
// Built for the depth look (?neu=1): NeuTray / NeuKey / NeuWell from
// NeuSurface, spacing, radius and type from neuTokens.json through the
// --neu-* variables theme.js sets (neu-flights.css names no pixel above 2).
//
// Every write goes through the shell's patchEvent, so each one carries Undo.
import { useState } from 'react';
import './neu-flights.css';
import { NeuKey, NeuTray, NeuWell } from './NeuSurface.jsx';
import { Glyph } from './glyphs.jsx';
import {
  addFlightFromUrl, flightIntel, pickFlight, airportsNear, flightSearchUrl, realDay,
} from '@app/lib/flightShortlist';
import { formatMoney } from '@app/lib/currency';

const NOT_TRACKED = 'Not tracked yet';
const REASONS = {
  empty: 'Paste a flight-search link first.',
  'not-a-link': 'That does not look like a link. Copy it from the address bar.',
  'not-flights': 'That is not a flight search we can read yet. Google Flights links work.',
  duplicate: 'That search is already on your list.',
};
const day = (iso) => {
  const d = realDay(iso);
  return d ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null;
};
const STOPS = [[0, 'Nonstop'], [1, '1 stop'], [2, '2 stops'], [3, '3 stops']];
const stopsText = (n) => (n == null ? NOT_TRACKED : (STOPS.find(([v]) => v === n) || [])[1] || NOT_TRACKED);

export default function FlightShortlist({ event, patchEvent }) {
  const [paste, setPaste] = useState('');
  const [problem, setProblem] = useState('');
  const fi = flightIntel(event);
  const raw = Array.isArray(event.flightOptions) ? event.flightOptions : [];
  const tr = fi.travelers;
  const pair = tr.count === 2;
  const write = (options, msg) => patchEvent({ flightOptions: options }, msg);
  const edit = (id, key, value) => write(raw.map((o) => (o && o.id === id ? { ...o, [key]: value } : o)), null);

  const add = () => {
    const r = addFlightFromUrl(event, paste);
    if (!r.ok) { setProblem(REASONS[r.reason] || REASONS['not-flights']); return; }
    setProblem('');
    setPaste('');
    write(r.options, r.parsed.stated.length
      ? 'Added. The link said ' + r.parsed.stated.length + ' thing' + (r.parsed.stated.length === 1 ? '' : 's') + '; the rest is yours to fill in.'
      : 'Added the link. It did not say where or when, so those are blank.');
  };
  const pick = (o) => write(pickFlight(event, o.id), o.status === 'chosen' ? 'Pick cleared.' : o.title + ' is your pick. Not booked yet.');
  const remove = (o) => write(raw.map((x) => (x && x.id === o.id ? { ...x, status: 'removed' } : x)), 'Removed.');

  const first = fi.chosen || fi.options.find((o) => o.origin || o.destination) || null;
  const ends = first ? [['Leaving from', first.origin], ['Going to', first.destination]] : [];
  const lowest = fi.options.filter((o) => o.pricePerPerson != null);

  return (
    <NeuTray title="Flights to compare" className="neu-fl" data-flights>
      <p className="neu-fl-note">
        Paste a Google Flights search. We keep where it goes and when, and the link. Price, airline and stops are yours to add; we never guess them.
      </p>

      <div className="neu-fl-paste">
        <label className="neu-fl-label" htmlFor="flight-paste">A flight search link</label>
        <input id="flight-paste" className="field neu-fl-input" inputMode="url" autoComplete="off"
          placeholder="https://www.google.com/travel/flights?q=..." value={paste}
          onChange={(e) => { setPaste(e.target.value); setProblem(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <NeuKey lit={!!paste.trim()} onClick={add} data-flight-add>Add this search</NeuKey>
        <p className="neu-fl-problem" role="alert" aria-live="polite">{problem}</p>
      </div>

      <div className="neu-fl-who" data-flight-travelers>
        <label className="neu-fl-label" htmlFor="flight-travelers">Travelers</label>
        <input id="flight-travelers" className="field neu-fl-count" inputMode="numeric" placeholder="How many"
          defaultValue={event.flightTravelers || ''} key={'t' + (event.flightTravelers || '')}
          onBlur={(e) => {
            const n = Math.round(Number(e.target.value));
            const next = Number.isFinite(n) && n > 0 ? n : null;
            if (next !== (Number(event.flightTravelers) || null)) patchEvent({ flightTravelers: next }, null);
          }} />
        <span className="neu-fl-meta">
          {tr.count == null
            ? NOT_TRACKED + '. Say how many are flying to see totals.'
            : tr.source === 'typed' ? tr.count + (tr.count === 1 ? ' traveler, as you said' : ' travelers, as you said')
              : pair ? 'The two of you, from your plan' : tr.count + ' travelers, from your plan'}
        </span>
      </div>

      {fi.options.length === 0 && <p className="neu-fl-empty" data-flight-empty>No flights on your list yet.</p>}

      {fi.options.map((o) => (
        <article key={o.id} className={'neu-fl-card' + (o.status === 'chosen' ? ' is-pick' : '')} data-flight-option={o.id}>
          <header className="neu-fl-head">
            <Glyph name="air" size={16} />
            <h4 className="neu-fl-title">{o.title}</h4>
            {o.id === fi.cheapestId && <span className="neu-fl-badge" data-flight-cheapest>Cheapest so far</span>}
            {o.status === 'chosen' && <span className="neu-fl-badge is-pick" data-flight-picked>Your pick, not booked</span>}
          </header>
          <p className="neu-fl-meta">
            {day(o.departDate) ? 'Leaves ' + day(o.departDate) : 'Leaves: Missing'}
            {' · '}
            {day(o.returnDate) ? 'Returns ' + day(o.returnDate) : 'Returns: Missing'}
          </p>

          <div className="neu-fl-fields">
            <label className="neu-fl-f"><span className="neu-fl-label">Price per person</span>
              <input className="field" inputMode="decimal" placeholder={NOT_TRACKED} aria-label={o.title + ' price per person'}
                defaultValue={o.pricePerPerson || ''} key={'p' + o.id + (o.pricePerPerson || '')}
                onBlur={(e) => { const n = Number(String(e.target.value).replace(/[$,\s]/g, '')); const v = Number.isFinite(n) && n > 0 ? n : null; if (v !== o.pricePerPerson) edit(o.id, 'pricePerPerson', v); }} />
            </label>
            <label className="neu-fl-f"><span className="neu-fl-label">Airline</span>
              <input className="field" placeholder={NOT_TRACKED} aria-label={o.title + ' airline'}
                defaultValue={o.airline} key={'a' + o.id + o.airline}
                onBlur={(e) => { if (e.target.value.trim() !== o.airline) edit(o.id, 'airline', e.target.value.trim()); }} />
            </label>
            <label className="neu-fl-f"><span className="neu-fl-label">Stops</span>
              <select className="field" aria-label={o.title + ' stops'} value={o.stops == null ? '' : String(o.stops)}
                onChange={(e) => edit(o.id, 'stops', e.target.value === '' ? null : Number(e.target.value))}>
                <option value="">{NOT_TRACKED}</option>
                {STOPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>

          <p className="neu-fl-total" data-flight-total>
            {o.total != null ? <><strong>{formatMoney(o.total)}</strong> for {tr.count} {tr.count === 1 ? 'traveler' : 'travelers'}</>
              : o.pricePerPerson != null ? 'Total: ' + NOT_TRACKED + ' (how many are flying?)' : 'Total: ' + NOT_TRACKED}
          </p>

          <div className="neu-fl-actions">
            {o.url && <a className="neu-key" href={o.url} target="_blank" rel="noopener noreferrer" data-flight-open
              aria-label={'Open ' + o.title + ' in Google Flights, opens in a new tab'}>Open in Google Flights</a>}
            <NeuKey pressed={o.status === 'chosen'} onClick={() => pick(o)} data-flight-pick>{o.status === 'chosen' ? 'Clear the pick' : 'Make it the pick'}</NeuKey>
            <NeuKey onClick={() => remove(o)} data-flight-remove aria-label={'Remove ' + o.title}>Remove</NeuKey>
          </div>
        </article>
      ))}

      {fi.options.length >= 2 && (
        <section className="neu-fl-compare" aria-label="Side by side" data-flight-compare>
          <h4 className="neu-fl-sub">Side by side</h4>
          <NeuWell>
            <div className="neu-fl-scroll">
              <table className="neu-fl-table">
                <thead><tr><th scope="col">Trip</th>{fi.options.map((o) => <th scope="col" key={o.id}>{o.title}</th>)}</tr></thead>
                <tbody>
                  <tr><th scope="row">Per person</th>{fi.options.map((o) => <td key={o.id} className={o.id === fi.cheapestId ? 'is-low' : ''}>{o.pricePerPerson != null ? formatMoney(o.pricePerPerson) : NOT_TRACKED}</td>)}</tr>
                  <tr><th scope="row">Total</th>{fi.options.map((o) => <td key={o.id}>{o.total != null ? formatMoney(o.total) : NOT_TRACKED}</td>)}</tr>
                  <tr><th scope="row">Airline</th>{fi.options.map((o) => <td key={o.id}>{o.airline || NOT_TRACKED}</td>)}</tr>
                  <tr><th scope="row">Stops</th>{fi.options.map((o) => <td key={o.id}>{stopsText(o.stops)}</td>)}</tr>
                  <tr><th scope="row">Leaves</th>{fi.options.map((o) => <td key={o.id}>{day(o.departDate) || 'Missing'}</td>)}</tr>
                  <tr><th scope="row">Returns</th>{fi.options.map((o) => <td key={o.id}>{day(o.returnDate) || 'Missing'}</td>)}</tr>
                </tbody>
              </table>
            </div>
          </NeuWell>
          <p className="neu-fl-meta">
            {lowest.length < 2 ? 'Add a price to at least two to see which is cheapest.'
              : fi.cheapestId ? 'Cheapest is flagged by price per person.' : 'The lowest prices are tied, so none is flagged.'}
          </p>
        </section>
      )}

      {fi.chosen && (
        <p className="neu-fl-money" data-flight-money>
          {fi.chosen.total != null
            ? 'Your pick adds ' + formatMoney(fi.chosen.total) + ' to what the plan expects. It is a plan, not a ticket.'
            : 'Your pick is not in the plan’s money yet: it needs a price per person and a traveler count.'}
        </p>
      )}

      {ends.length > 0 && (
        <section className="neu-fl-airports" data-flight-airports>
          <h4 className="neu-fl-sub">Airports worth flying into</h4>
          {ends.map(([lead, end]) => {
            const near = airportsNear(end);
            return (
              <div key={lead} className="neu-fl-end">
                <span className="neu-fl-label">{lead}{end ? ': ' + end.text : ''}</span>
                {!end || !near.known
                  ? <span className="neu-fl-meta" data-flight-airports-unknown>{near.note}</span>
                  : (
                    <>
                      <ul className="neu-fl-ap">
                        {near.airports.map((a) => {
                          const side = lead === 'Leaving from';
                          const href = flightSearchUrl({
                            from: side ? a.code : first.origin && first.origin.text,
                            to: side ? first.destination && first.destination.text : a.code,
                            departDate: first.departDate, returnDate: first.returnDate,
                          });
                          return (
                            <li key={a.code}><strong>{a.code}</strong> {a.city}, {a.state} ({a.distanceMi} mi)
                              {href && <a className="neu-fl-try" href={href} target="_blank" rel="noopener noreferrer"
                                aria-label={'Search flights using ' + a.code + ', opens in a new tab'}>Search with {a.code}</a>}
                            </li>
                          );
                        })}
                      </ul>
                      <span className="neu-fl-meta">{near.note}</span>
                    </>
                  )}
              </div>
            );
          })}
        </section>
      )}
    </NeuTray>
  );
}
