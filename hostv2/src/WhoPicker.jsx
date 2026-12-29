// "Who's got it" (WHO-GOT-IT.md §3, owner approved 12/28/2026): THE ONE PEOPLE DROP DOWN for Helpers and Gear, in this order everywhere:
// nobody, the people already helping (with what they have), the guests who haven't declined, someone new. It is the shipped BringerPicker
// with that order and those words; it holds no data of its own.
import BringerPicker, { guestOptions } from './BringerPicker';

export default function WhoPicker({ who, value, guestId, onChange, onGuestId, onCommit, id, label, noneLabel }) {
  const picked = guestId || (guestOptions(who.guests).find((o) => o.name.toLowerCase() === String(value || '').trim().toLowerCase()) || {}).id || null;
  return (
    <BringerPicker id={id} guests={who.guests} extra={who.helperNames} hints={who.hints} helpingIds={who.helpingIds} byId
      value={value} guestId={picked} onChange={onChange} onGuestId={onGuestId} onCommit={onCommit}
      label={label} textLabel={label + ': name'} placeholder="Aunt Rose" noneLabel={noneLabel} otherLabel="Someone new…" pickLabel="Pick from the list"
      groups={{ guests: 'Guests', extra: 'Already helping' }} style={{ display: 'flex', width: '100%' }} />
  );
}

/** Who the drop down offers, from the helper engine's own jobs: names, which guests already help, and each one's note ("3 jobs", "the grill"). */
export function whoFrom(event, jobs, helperNames) {
  const by = {};
  for (const r of jobs || []) { const k = r.guestId ? 'g:' + r.guestId : String(r.helperName || '').toLowerCase(); (by[k] = by[k] || []).push(r.label); }
  return {
    guests: (event && event.guests) || [],
    helperNames: helperNames || [],
    helpingIds: (jobs || []).filter((r) => r.guestId).map((r) => String(r.guestId)),
    hints: Object.fromEntries(Object.entries(by).map(([k, l]) => [k, l.length > 1 ? l.length + ' jobs' : l[0]])),
  };
}
