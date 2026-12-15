// ─── THE ONE CONTACT BLOCK FOR A COMPANY A TRIP NAMES (owner 12/15/2026: "I don't want the user having to do extra google searches") ───
// Reads lib/companyContacts (the host's typed values first, then the reviewed official table) and draws the same labeled links on every
// surface: Call, Email, Website, Directions (ContactLink), the day an official value was read, and for anything missing a typed-entry
// control that writes to the record the company already lives in. No search link is ever drawn.
import { useState } from 'react';
import ContactLink from './ContactLink.jsx';
import ContactInput from './ContactInput.jsx';
import { tripCompanies, contactPatch, missingCount, FIELDS } from '@app/lib/companyContacts';

const KIND_WORD = { airline: 'Airline', stay: 'Where you’re staying', booking: 'Booking', airport: 'Airport', ground: 'Ride or rental', insurance: 'Travel insurance' };
const ADD_WORD = { website: 'Add a website', phone: 'Add a phone', email: 'Add an email', address: 'Add an address' };
const usDay = (iso) => { const d = new Date(iso + 'T12:00:00'); return Number.isNaN(d.getTime()) ? '' : (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear(); };

function Adder({ company, field, onSave }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  if (!open) return <button type="button" className="tb-link tb-add" data-add={field} onClick={() => setOpen(true)}>{ADD_WORD[field]}</button>;
  const save = () => { if (String(v).trim()) onSave(company, field, v); setOpen(false); setV(''); };
  return (
    <span className="cc-adder" data-adder={field}>
      {field === 'phone' || field === 'email'
        ? <ContactInput kind={field} label={ADD_WORD[field] + ' for ' + company.name} value={v} onWrite={setV} className="cc-in" onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />
        : <input className="cc-in" aria-label={ADD_WORD[field] + ' for ' + company.name} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); }} />}
      <button type="button" className="mini" onClick={save}>Save</button>
    </span>
  );
}

/** `kinds` limits the block to some kinds of company (a flights card shows airlines only); `ids` to named ones. Every surface passes the same event. */
export default function CompanyContacts({ event, patch, kinds, ids, heading = true }) {
  const all = tripCompanies(event);
  const list = all.filter((c) => (!kinds || kinds.includes(c.kind)) && (!ids || ids.includes(c.id)));
  if (!list.length) return null;
  const save = (company, field, value) => patch(contactPatch(event, company, field, value), 'Saved');
  const noPhone = missingCount(list, 'phone');
  return (
    <div data-company-contacts>
      {heading && <h2 className="psh">How to reach them</h2>}
      {noPhone > 0 && <p className="pt-sub" data-cc-missing>{noPhone + (noPhone === 1 ? ' company is' : ' companies are') + ' still missing a phone'}</p>}
      <ul className="tb-contacts" data-trip-contacts>
        {list.map((c) => (
          <li key={c.kind + c.id} className="tb-contact" data-contact={c.kind + ':' + c.id} data-company={c.name}>
            <span className="tb-name">{c.name}</span>
            <span className="pt-l">{KIND_WORD[c.kind]}</span>
            <span className="cc-links">
              <ContactLink kind="call" value={c.phone} name={c.name} />
              <ContactLink kind="email" value={c.email} name={c.name} />
              <ContactLink kind="web" value={c.website} name={c.name} />
              <ContactLink kind="map" value={c.address} name={c.name} />
            </span>
            {c.verifiedOn && c.source.phone && c.source.phone !== 'host' && <span className="pt-l" data-cc-source>{'From ' + c.source.phone.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] + ', read ' + usDay(c.verifiedOn)}</span>}
            <span className="cc-adds">{FIELDS.filter((f) => !String(c[f] || '').trim()).map((f) => <Adder key={f} company={c} field={f} onSave={save} />)}</span>
          </li>))}
      </ul>
    </div>
  );
}
