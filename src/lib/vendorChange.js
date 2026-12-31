// ─── SOMETHING CHANGED, FOR THE PEOPLE ALREADY TOLD (audit 6.2) ─ PURE. ─────
// A vendor who booked, was written to or was sent the details holds the old
// date, time, end, place, number or arrival. The first change keeps what they
// hold (`toldWas`) and stamps `changedAt`: the message reads the first, and an
// older "confirmed" answer no longer stands against the second. Put it back, by
// Undo or by hand, and the stamp comes off again.
import { isVendorBooked, isHiredVendor } from './bookedVendor';
import { guestCountFor } from './guestCountFor';
import { venueFor } from './venueFor';
import { getsHeadCount } from './vendorKinds';
import { clock24 } from './clock';

const str = (x) => String(x == null ? '' : x).trim();
const time = (x) => clock24(x) || str(x);   // one spelling: "5:00 PM" and "17:00" are no change

/** What a vendor is told, from the plan and their own card. */
export function factsFor(event, vendor) {
  const e = event || {};
  const vf = venueFor(e);
  const g = guestCountFor(e);
  return {
    date: str(e.date), start: e.startTimeSource === 'derived' ? '' : time(e.startTime), end: time(e.endTime),
    venue: vf.isHome ? '' : str(vf.name), guests: g.fromHost && getsHeadCount(vendor) ? g.count : 0,
    arrival: time(vendor && vendor.arrivalTime),
  };
}
/** The facts that differ. A blank on either side is not a change. */
export const changedFacts = (was, now) => Object.keys(now).filter((k) => was && was[k] && now[k] && String(was[k]) !== String(now[k]));

const wasTold = (event, v) => isHiredVendor(v) && (isVendorBooked(v) || !!v.markedSentAt || (event.briefSharedVendorIds || []).includes(v.id));

// Back to what they hold: the card as it was before the change, so an answer given then stands again.
function unstamped(v, changedBefore) {
  const { toldWas, changedBefore: _b, changedAt, ...rest } = v;
  return changedBefore ? { ...rest, changedAt: changedBefore } : rest;
}

const agesAnswer = (fact) => fact !== 'guests';

/** The guest count is no longer the one they were told. */
export function guestsMoved(event, vendor) {
  const was = vendorChange(event, vendor);
  return !!was && changedFacts(was, factsFor(event, vendor)).includes('guests');
}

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
    if (!changedFacts(a, b).length) return v;
    const held = old.toldWas || a;
    touched = true;
    if (old.toldWas && !changedFacts(held, b).length) return unstamped(v, old.changedBefore);
    // A new guest count alone never ages their answer (owner ruling, F4): no stamp, the card says to check with them.
    const prior = old.toldWas ? old.changedBefore || null : old.changedAt || null;
    const changedAt = !changedFacts(held, b).some(agesAnswer) ? prior : changedFacts(a, b).some(agesAnswer) ? now : old.changedAt || null;
    const { changedAt: _c, ...rest } = v;
    return { ...rest, ...(changedAt ? { changedAt } : {}), toldWas: held, changedBefore: prior };
  });
  return touched ? { ...patch, vendors } : patch;
}

/** What they were last told, when it still differs from the plan; else null. */
export function vendorChange(event, vendor) {
  const was = vendor && vendor.toldWas;
  return was && changedFacts(was, factsFor(event, vendor)).length ? was : null;
}

/** She told them: the next change compares with today's facts. `changedAt` stays, so an older answer stays old. */
export const toldPatch = () => ({ toldWas: null });

/** Was this answer given before the latest change? */
export function confirmationStale(row, vendor) {
  if (!row || !vendor || !vendor.changedAt) return false;
  return Date.parse(row.updated_at || row.submitted_at || 0) < Date.parse(vendor.changedAt);
}
