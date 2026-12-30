// RIDES HOME IS A PLAN, NOT A HIRE (owner, 12/28/2026): who needs a ride, the pickup spot, the time home, who pays,
// plain links that open the Uber and Lyft sites (no integration), and a line for guests. One tick closes it.
// The parts and words come from the rides row in vendorKinds. The groups keep the card's data-vtab tabs.
import React from 'react';
import { clock24 } from '@app/lib/clock';
import { draftRideLine } from '@app/lib/doItForMe';
import { rideFrom } from '@app/lib/vendorKinds';
import { isVendorConfirmed } from '@app/lib/workstreams';
import { contactHref } from './ContactLink.jsx';

const PAYS = [['guests', 'Guests pay'], ['host', 'I’m paying']];

export default function RidesCard({ v, kind, event, writeVendor, setStatus, openDraft, openBoard }) {
  // An older record's Booked or Paid is this same standing, so one reader says it.
  const standing = isVendorConfirmed(v) ? 'Confirmed' : 'Considering';
  const set = standing === 'Confirmed';
  // Saved before this was a plan: drawn, never dropped (keep saved data).
  const paper = v.contractUrl || v.contractStoragePath || v.contractFileName;
  const held = [v.contactName && ['Contact', v.contactName], Number(v.depositAmt) > 0 && ['Deposit', '$' + Number(v.depositAmt).toLocaleString('en-US')],
    v.briefNote && ['Note', v.briefNote], v.email && ['Email', v.email]].filter(Boolean);
  const call = contactHref('call', v.phone);
  const field = (key, label) => (
    <label className="vd-field" htmlFor={'v-' + key + '-' + v.id}><span className="of vd-label">{label}</span>
      <input id={'v-' + key + '-' + v.id} className="field vd-input" data-vride={key} value={v[key] || ''}
        onChange={(e) => writeVendor(v.id, { [key]: e.target.value }, null)} /></label>
  );
  return (<>
    <div className="vd-group" data-vgroup="stands" data-vtab="status">
      <div className="shelf-label vd-group-label"><span>Where it stands</span></div>
      <button type="button" className="chip" data-vaction="booking" aria-pressed={standing === 'Confirmed'} onClick={() => setStatus(v, set ? 'Considering' : 'Confirmed')}>{set ? 'Plan set' : 'Mark the plan set'}</button>
      {(held.length > 0 || call || paper) && (
        <div data-vride-held>
          <span className="of vd-label">Also saved here</span>
          {held.map(([label, text]) => <p key={label} className="vc-detail">{label}: {text}</p>)}
          {call && <a className="mini clink" href={call}>{v.phone}</a>}
          {paper && <p className="vc-detail">Contract: {String(paper)}</p>}
        </div>
      )}
    </div>
    <div className="vd-group" data-vgroup="day" data-vtab="day">
      <div className="shelf-label vd-group-label"><span>Getting home</span></div>
      {/* one child, so the card's row ordering leaves the fields first and the links under them */}
      <div data-vride-fields>
      {field('rideWho', 'Who needs a ride')}
      {field('ridePickup', 'Pickup spot')}
      <label className="vd-field" htmlFor={'v-arrive-' + v.id}><span className="of vd-label">{kind.time.label}</span>
        <input data-vaction="arrival" id={'v-arrive-' + v.id} className="field vd-input" type="time" value={clock24(rideFrom(v))}
          onChange={(e) => writeVendor(v.id, { rideFrom: e.target.value, arrivalTime: '' }, null)} /></label>
      <div className="actions-row">
        {(kind.links || []).map(([label, href]) => <a key={href} className="mini clink" href={href} target="_blank" rel="noreferrer">{label}</a>)}
        <button type="button" className="mini" data-vride-board onClick={openBoard}>Open the ride board</button>
      </div>
      <button type="button" className="mini" data-vride-line onClick={() => openDraft('Write a note to guests', draftRideLine(event, v))}>Write a note to guests</button>
      </div>
    </div>
    <div className="vd-group" data-vgroup="money" data-vtab="money">
      <div className="shelf-label vd-group-label"><span>Who pays</span></div>
      <div className="actions-row">
        {PAYS.map(([key, label]) => (
          <button key={key} type="button" className="chip" data-vride-pays={key} aria-pressed={v.ridePays === key}
            onClick={() => writeVendor(v.id, { ridePays: v.ridePays === key ? '' : key }, null)}>{label}</button>
        ))}
      </div>
      {(v.ridePays === 'host' || Number(v.cost) > 0) && (
        <label className="vd-field" htmlFor={'v-cost-' + v.id}><span className="of vd-label">Set aside for rides ($), optional</span>
          <input id={'v-cost-' + v.id} className="field vd-input" type="number" inputMode="decimal" min="0" value={v.cost ?? ''}
            onChange={(e) => writeVendor(v.id, { cost: e.target.value === '' ? null : Math.max(0, Number(e.target.value)) }, null)} /></label>
      )}
    </div>
  </>);
}
