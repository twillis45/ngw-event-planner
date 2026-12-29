// ─── WHO'S GOING, ON A TRIP FOR TWO (owner 12/13/2026: "for couples how are we treating who's going") ───
// Two travelers, not a guest list: no invite, no replies, no headcount to ask. Each has the facts a trip needs (lib/travelers):
// the name as on their ID, a passport expiry DATE, a birthday, allergies and diets as two separate lists each holding several,
// access needs and an emergency contact. Nothing here asks for a passport, ID or loyalty NUMBER. What they eat is written to the
// food plan's own answers, so the menu sees it. Saves go through the kit's one write path, so Undo is the page's own.
import { PICK_ALL } from './pickAll.js';
import { useState } from 'react';
import { travelersOf, setTraveler, toggleIn, travelerFoodPatch, travelerGaps, TRAVELER_ALLERGIES, TRAVELER_DIETS } from '@app/lib/travelers';
import CompactOptions from './CompactOptions.jsx';
import './neu-travelers.css';

export default function PairTravelers({ ev, save, nav }) {
  const [ts, setTs] = useState(() => travelersOf(ev));
  const commit = (next, msg) => { setTs(next); save({ patch: { travelers: next, ...travelerFoodPatch(ev, next) }, msg: msg || 'Saved.' }); };
  const gaps = travelerGaps(ev, ts);
  const field = (i, key, label, props = {}, span = 'half') => (
    <label className={'pt-f pt-' + span}><span className="pt-l">{label}</span>
      <input className="field" value={ts[i][key]} aria-label={label + ', traveler ' + (i + 1)} {...props}
        onChange={(e) => setTs(setTraveler(ts, i, { [key]: e.target.value }))}
        onBlur={() => commit(ts)} /></label>
  );
  // A long pick-several list is one row and a key (CompactOptions); the options stay lib/travelers' own.
  const group = (i, key, options, label, extra = {}) => (
    <CompactOptions group={key} label={label} who={'traveler ' + (i + 1)} options={options} value={ts[i][key]}
      onToggle={(o) => commit(setTraveler(ts, i, { [key]: toggleIn(ts[i][key], o) }))} {...extra} />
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
          {field(i, 'name', 'Name as it is on their ID', { autoComplete: 'off' }, 'third')}
          {field(i, 'birthday', 'Birthday', { type: 'date' }, 'third')}
          {field(i, 'passportExpiry', 'Passport expires', { type: 'date' }, 'third')}
          {group(i, 'allergies', TRAVELER_ALLERGIES, 'Allergies', { warn: true, summarize: (o) => o.replace(/ allergy$/, ''),
            note: 'Pick every one that applies. Ask about ingredients at every meal and read the labels.' })}
          {group(i, 'diets', TRAVELER_DIETS, 'Diets', { note: PICK_ALL })}
          {field(i, 'access', 'Anything that needs planning around (mobility, a seat, medicine)')}
          {field(i, 'emergency', 'Emergency contact, a name and a phone')}
        </section>))}
      </div>
    </main>
  );
}
