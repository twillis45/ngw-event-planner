// ─── WHO SHE CAN REACH, AND HOW (owner, 12/28/2026: "Make sure we make contact from where that info exists") ────────
// One reader over the stored record; it saves no copy and makes nothing up. THE PHONE RULE: the day-of number on the
// day, the main number before it, whichever exists if there is only one. Screens draw it with hostv2 ContactActions.
import { isEventDay } from './dates';
import { venueFor } from './venueFor';

const str = (x) => String(x == null ? '' : x).trim();

/** The number to use for a vendor record today. */
export function vendorPhone(event, vendor) {
  const main = str(vendor && vendor.phone);
  const day = str(vendor && vendor.dayOfPhone);
  return isEventDay(event && event.date) ? day || main : main || day;
}

/** { name, phone, email, website, address, textOk } for a vendor or the venue, or null when there is no such record. */
export function contactOf(event, { kind, id } = {}) {
  const ev = event || {};
  if (kind === 'vendor') {
    const v = (Array.isArray(ev.vendors) ? ev.vendors : []).find((x) => x && x.id === id);
    if (!v) return null;
    return { name: str(v.name), phone: vendorPhone(ev, v), email: str(v.email), website: str(v.website), address: '', textOk: true };
  }
  if (kind === 'venue') {
    const vf = venueFor(ev);
    if (!vf.isSet || vf.isHome) return null;   // at home there is no one to call
    // A number read from the venue's website is likely a desk phone: Call, not Text.
    return { name: str(vf.name), phone: vf.phone, email: vf.email, website: str(ev.venueWebsite), address: str(vf.address ? vf.fullAddress : ''), textOk: !vf.contactFrom };
  }
  return null;
}
