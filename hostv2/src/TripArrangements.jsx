// ─── GETTING AROUND AND COVER, AS BOOKINGS (?neu=1; owner 12/15/2026: "transportation, air and ground ... build what we don't have") ───
// A trip's ground is booked with a company: a rental car, a shuttle or private transfer, a train or bus, a parking spot. Each is a row with its
// company, confirmation number and pickup time, and the company reads through the one contact block (CompanyContacts). The trip's cover is the
// insurer and the policy number. All typed by the host, saved on the plan; nothing is looked up or sent. Pure parts: lib/tripArrangements.
import { useState } from 'react';
import { PartRows } from '@app/guestsKit/PartPage.jsx';
import { whyOff, WhyOff } from './whyOff.jsx';
import { GROUND_KINDS, groundKindLabel, groundNeedsCompany, groundBookings, addGround, removeGround, insuranceOf, insurancePatch, arrangementLines } from '@app/lib/tripArrangements';

const usWhen = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };

export default function TripArrangements({ event, patch }) {
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ kind: 'rental', name: '', confirmation: '', when: '' });
  const ins = insuranceOf(event);
  const [cover, setCover] = useState({ name: ins.name, policy: ins.policy });
  const lines = arrangementLines(event);
  const rows = groundBookings(event);
  const saveGround = () => { const p = addGround(event, f); if (!p.groundTransport) return; patch(p, 'Saved'); setAdding(false); setF({ kind: 'rental', name: '', confirmation: '', when: '' }); };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const company = groundNeedsCompany(f.kind);
  const noName = company && !f.name.trim();
  return (
    <div data-trip-arrangements>
      <h2 className="psh">Rides and rentals</h2>
      <p className="pt-sub" data-arr-count>{lines.done + ' of ' + lines.of + ' saved: a ride or rental booked, and your travel cover'}</p>
      <PartRows data="ground" rows={rows.map((g) => ({ key: g.id, label: g.name, sub: [g.name !== groundKindLabel(g.kind) && groundKindLabel(g.kind), !groundNeedsCompany(g.kind) && g.note && 'Pickup spot: ' + g.note, g.confirmation && 'Confirmation ' + g.confirmation, g.when && usWhen(g.when)].filter(Boolean).join(' · '),
        val: 'Remove', go: () => patch(removeGround(event, g.id), 'Removed') }))} />
      {adding ? (
        <div className="pt-plate cc-form" data-arr-form="ground">
          <label className="pt-f"><span className="pt-l">What is it</span>
            <select className="cc-in" value={f.kind} onChange={(e) => setF({ kind: e.target.value, name: '', confirmation: '', when: f.when, note: '' })} aria-label="What kind of ride">{GROUND_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select></label>
          {company ? (<>
            <label className="pt-f"><span className="pt-l">Company</span><input className="cc-in" value={f.name} onChange={set('name')} aria-label="Company" /></label>
            <label className="pt-f"><span className="pt-l">Confirmation number</span><input className="cc-in" value={f.confirmation} onChange={set('confirmation')} aria-label="Confirmation number" /></label>
          </>) : (
            <label className="pt-f"><span className="pt-l">Pickup spot</span><input className="cc-in" value={f.note || ''} onChange={set('note')} aria-label="Pickup spot" /></label>
          )}
          <label className="pt-f"><span className="pt-l">Pickup, day and time</span><input className="cc-in" type="datetime-local" value={f.when} onChange={set('when')} aria-label="Pickup day and time" /></label>
          <span className="cc-adds"><button type="button" className="mini" data-arr-save="ground" onClick={saveGround} {...whyOff('why-save-ground', noName, 'Type the company first.')}>Save this booking</button>
            <button type="button" className="mini" onClick={() => setAdding(false)}>Cancel</button></span>
          <WhyOff id="why-save-ground" off={noName}>Type the company first.</WhyOff>
        </div>
      ) : <button type="button" className="tb-link tb-add" data-arr-add="ground" onClick={() => setAdding(true)}>{rows.length ? 'Add another ride or rental' : 'Add a rental car, a shuttle, a train or parking'}</button>}
      <h2 className="psh">Travel insurance</h2>
      <div className="pt-plate cc-form" data-arr-form="cover">
        <label className="pt-f"><span className="pt-l">Insurer</span><input className="cc-in" value={cover.name} onChange={(e) => setCover({ ...cover, name: e.target.value })} aria-label="Insurer" /></label>
        <label className="pt-f"><span className="pt-l">Policy number</span><input className="cc-in" value={cover.policy} onChange={(e) => setCover({ ...cover, policy: e.target.value })} aria-label="Policy number" /></label>
        <span className="cc-adds"><button type="button" className="mini" data-arr-save="cover" {...whyOff('why-save-cover', !cover.name.trim(), 'Type the insurer first.')} onClick={() => patch(insurancePatch(event, cover), 'Saved')}>Save the cover</button></span>
        <WhyOff id="why-save-cover" off={!cover.name.trim()}>Type the insurer first.</WhyOff>
      </div>
    </div>
  );
}
