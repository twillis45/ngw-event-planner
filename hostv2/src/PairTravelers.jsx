// ─── WHO'S GOING, ON A TRIP FOR TWO (owner 12/13/2026: "for couples how are we treating who's going") ───
// Two travelers, not a guest list: no invite, no replies, no headcount to ask. Each has the facts a trip needs (lib/travelers):
// the name as on their ID, a passport expiry DATE, a birthday, allergies and diets as two separate lists each holding several,
// access needs and an emergency contact. Nothing here asks for a passport, ID or loyalty NUMBER. What they eat is written to the
// food plan's own answers, so the menu sees it. Saves go through the kit's one write path, so Undo is the page's own.
import { useState } from 'react';
import { travelersOf, setTraveler, toggleIn, travelerFoodPatch, travelerGaps, TRAVELER_ALLERGIES, TRAVELER_DIETS } from '@app/lib/travelers';
import './neu-travelers.css';

export default function PairTravelers({ ev, save, nav }) {
  const [ts, setTs] = useState(() => travelersOf(ev));
  const commit = (next, msg) => { setTs(next); save({ patch: { travelers: next, ...travelerFoodPatch(ev, next) }, msg: msg || 'Saved.' }); };
  const gaps = travelerGaps(ev, ts);
  const field = (i, key, label, props = {}) => (
    <label className="pt-f"><span className="pt-l">{label}</span>
      <input className="field" value={ts[i][key]} aria-label={label + ', traveler ' + (i + 1)} {...props}
        onChange={(e) => setTs(setTraveler(ts, i, { [key]: e.target.value }))}
        onBlur={() => commit(ts)} /></label>
  );
  const chips = (i, key, options, label) => (
    <div className="pt-chips" role="group" aria-label={label + ', traveler ' + (i + 1)}>
      {options.map((o) => (
        <button key={o} type="button" className="pt-chip" data-on={ts[i][key].includes(o) ? '' : undefined} aria-pressed={ts[i][key].includes(o)}
          onClick={() => commit(setTraveler(ts, i, { [key]: toggleIn(ts[i][key], o) }))}>{o}</button>))}
    </div>
  );
  return (
    <main className="view" data-view="pair-travelers">
      {nav}
      <div className="pt" data-pair-travelers>
      <p className="pt-sub">The two of you, and what each needs. Nothing here is sent to anyone.</p>
      {gaps.length > 0 && (
        <ul className="pt-gaps" data-traveler-gaps aria-label="Worth fixing">
          {gaps.map((g, k) => <li key={k}><b>{g.who}</b> {g.text}</li>)}
        </ul>)}
      {ts.map((t, i) => (
        <section key={i} className="pt-plate" data-traveler={i}>
          <h2 className="pt-h">{t.name || 'Traveler ' + (i + 1)}</h2>
          {field(i, 'name', 'Name as it is on their ID', { autoComplete: 'off' })}
          {field(i, 'birthday', 'Birthday', { type: 'date' })}
          {field(i, 'passportExpiry', 'Passport expires', { type: 'date' })}
          <h3 className="pt-g pt-allergy">Allergies</h3>
          <p className="pt-note">Pick every one that applies. Ask about ingredients at every meal and read the labels.</p>
          {chips(i, 'allergies', TRAVELER_ALLERGIES, 'Allergies')}
          <h3 className="pt-g">Diets</h3>
          {chips(i, 'diets', TRAVELER_DIETS, 'Diets')}
          {field(i, 'access', 'Anything that needs planning around (mobility, a seat, medicine)')}
          {field(i, 'emergency', 'Emergency contact, a name and a phone')}
        </section>))}
      </div>
    </main>
  );
}
