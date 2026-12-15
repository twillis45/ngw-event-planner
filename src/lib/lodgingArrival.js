// ─── THE ARRIVAL DETAILS (owner Q3A follow-on, 12/14/2026) ───────────────────────────────────────────────────────
// Typed only, off the confirmation: check-in time, check-out time, the property's address, the host's arrival notes.
// Nothing is looked up or inferred. The address also fills the plan's place (venueAddress, which venueFor reads for the
// hero's "Where it happens") when the host has not given the event one of her own; the stay remembers that it wrote it
// (lodging.addressWrote) so clearing it takes back only what it put there.
import { clock12 } from './clock';
import { venueFor } from './venueFor';

export function arrivalLines(event) {
  const lo = (event && event.lodging && typeof event.lodging === 'object') ? event.lodging : {};
  const out = [];
  const addr = String(lo.address || '').trim();
  const inn = clock12(lo.checkInTime);
  const outt = clock12(lo.checkOutTime);
  const notes = String(lo.arrivalNotes || '').trim();
  if (addr) out.push(`The address is ${addr}.`);
  if (inn && outt) out.push(`Check-in is at ${inn}; check-out by ${outt}.`);
  else if (inn) out.push(`Check-in is at ${inn}.`);
  else if (outt) out.push(`Check-out by ${outt}.`);
  if (notes) out.push(notes.replace(/[.!]*$/, '') + '.');
  return out;
}

export function stayAddressPatch(event, address) {
  const ev = event || {};
  const lo = (ev.lodging && typeof ev.lodging === 'object') ? ev.lodging : {};
  const next = String(address || '').trim();
  const out = { lodging: { ...lo, address: next } };
  let own = '';
  try { own = String((venueFor(ev) || {}).address || ''); } catch { own = ''; }
  if (next && !own) { out.venueAddress = next; out.lodging.addressWrote = true; }
  else if (!next && lo.addressWrote) { out.venueAddress = ''; out.lodging.addressWrote = false; }
  return out;
}
