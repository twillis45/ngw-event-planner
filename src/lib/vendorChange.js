// ─── SOMETHING CHANGED, FOR THE PEOPLE ALREADY TOLD (audit 6.2) ─ PURE. ─────
// A vendor who booked, was written to or was sent the details holds the old
// date, time, place, number or arrival. The first change keeps what they hold
// (`toldWas`) and stamps `changedAt`: the message reads the first, and an older
// "confirmed" answer no longer stands against the second.
import { isVendorBooked, isHiredVendor } from './bookedVendor';
import { guestCountFor } from './guestCountFor';
import { venueFor } from './venueFor';
import { getsHeadCount } from './vendorKinds';

const str = (x) => String(x == null ? '' : x).trim();

function factsFor(event, vendor) {
  const e = event || {};
  const vf = venueFor(e);
  const g = guestCountFor(e);
  return {
    date: str(e.date), start: e.startTimeSource === 'derived' ? '' : str(e.startTime),
    venue: vf.isHome ? '' : str(vf.name), guests: g.fromHost && getsHeadCount(vendor) ? g.count : 0,
  };
}
const moved = (was, now) => Object.keys(now).some((k) => was[k] && now[k] && was[k] !== now[k]);

const wasTold = (event, v) => isHiredVendor(v) && (isVendorBooked(v) || !!v.markedSentAt || (event.briefSharedVendorIds || []).includes(v.id));

/** The patch about to be written, with each told vendor's record of the change. */
export function withVendorChange(event, patch, now = new Date().toISOString()) {
  const ev = event || {};
  const list = (patch && patch.vendors) || ev.vendors;
  if (!patch || !Array.isArray(list) || !list.length) return patch;
  const next = { ...ev, ...patch };
  const before = new Map((ev.vendors || []).map((v) => [v.id, v]));
  let touched = false;
  const vendors = list.map((v) => {
    const old = before.get(v && v.id);
    if (!old || !wasTold(ev, old)) return v;
    const a = factsFor(ev, old), b = factsFor(next, v);
    const time = str(old.arrivalTime) && str(v.arrivalTime) && old.arrivalTime !== v.arrivalTime;
    if (!time && !moved(a, b)) return v;
    touched = true;
    return { ...v, changedAt: now, toldWas: v.toldWas || { ...a, arrival: str(old.arrivalTime) } };
  });
  return touched ? { ...patch, vendors } : patch;
}

/** What they were last told, when it still differs from the plan; else null. */
export function vendorChange(event, vendor) {
  const was = vendor && vendor.toldWas;
  if (!was) return null;
  const now = factsFor(event, vendor);
  const time = was.arrival && vendor.arrivalTime && was.arrival !== vendor.arrivalTime;
  return time || moved(was, now) ? was : null;
}

/** She told them: the next change compares with today's facts. `changedAt` stays, so an older answer stays old. */
export const toldPatch = () => ({ toldWas: null });

/** Was this answer given before the latest change? */
export function confirmationStale(row, vendor) {
  if (!row || !vendor || !vendor.changedAt) return false;
  return Date.parse(row.updated_at || row.submitted_at || 0) < Date.parse(vendor.changedAt);
}
