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
import { isCalledOff } from './offState';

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
/** The facts that differ. A blank on either side is not a change, except an end time she took off. */
export const changedFacts = (was, now) => Object.keys(now).filter((k) => was && was[k] && (now[k] || k === 'end') && String(was[k]) !== String(now[k]));

const wasTold = (event, v) => isHiredVendor(v) && (isVendorBooked(v) || !!v.markedSentAt || (event.briefSharedVendorIds || []).includes(v.id));

// Back to what they hold: the card as it was before the change, so an answer given then stands again.
function unstamped(v, changedBefore) {
  const { toldWas, changedBefore: _b, changedAt, guestsChangedAt: _g, ...rest } = v;
  return changedBefore ? { ...rest, changedAt: changedBefore } : rest;
}

const agesAnswer = (fact) => fact !== 'guests';

const answerAt = (row) => Date.parse((row && (row.updated_at || row.submitted_at)) || 0);
/** Did they say "confirmed" at or after this stamp? */
const confirmedSince = (row, stamp) => !!row && row.state === 'confirmed' && !!stamp && answerAt(row) >= Date.parse(stamp);
// Their confirmation after the last change means they hold today's facts: the next change compares with those.
function heardBack(v, answers) {
  const latest = [v.guestsChangedAt, v.changedAt].filter(Boolean).sort().pop();
  if (!v.toldWas || !(answers || []).some((a) => a && String(a.vendor_id) === String(v.id) && confirmedSince(a, latest))) return v;
  const { toldWas, changedBefore, guestsChangedAt, ...rest } = v;
  return rest;
}

/** The guest count is no longer the one they were told, and they have not confirmed since it moved. */
export function guestsMoved(event, vendor, answer) {
  const was = vendorChange(event, vendor);
  // Called off (owner 1/1/2027, "hide them"): nobody is asked to check a number.
  return !isCalledOff(event) && !!was && changedFacts(was, factsFor(event, vendor)).includes('guests') && !confirmedSince(answer, vendor.guestsChangedAt);
}

/** The patch about to be written, with each told vendor's record of the change. */
export function withVendorChange(event, patch, now = new Date().toISOString(), answers = []) {
  const ev = event || {};
  const list = (patch && patch.vendors) || ev.vendors;
  if (!patch || !Array.isArray(list) || !list.length) return patch;
  const next = { ...ev, ...patch };
  const before = new Map((ev.vendors || []).map((v) => [v.id, v]));
  let touched = false;
  const vendors = list.map((row) => {
    const prev = before.get(row && row.id);
    if (!prev || !wasTold(ev, prev)) return row;
    const old = heardBack(prev, answers);
    const v = old === prev ? row : heardBack({ ...row, toldWas: prev.toldWas, changedAt: prev.changedAt, guestsChangedAt: prev.guestsChangedAt }, answers);
    const a = factsFor(ev, old), b = factsFor(next, v);
    if (!changedFacts(a, b).length) return row;
    const held = old.toldWas || a;
    touched = true;
    if (old.toldWas && !changedFacts(held, b).length) return unstamped(v, old.changedBefore);
    // A new guest count alone never ages their answer (owner ruling, F4): no stamp, the card says to check with them.
    const prior = old.toldWas ? old.changedBefore || null : old.changedAt || null;
    const changedAt = !changedFacts(held, b).some(agesAnswer) ? prior : changedFacts(a, b).some(agesAnswer) ? now : old.changedAt || null;
    const { changedAt: _c, ...rest } = v;
    return { ...rest, ...(changedAt ? { changedAt } : {}), ...(a.guests !== b.guests ? { guestsChangedAt: now } : {}), toldWas: held, changedBefore: prior };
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

/** What a sent draft leaves on the vendor's card; a copy is not a send. `toldOff`: they were told it is off. */
export function sentPatch(event, moment, channel) {
  if (moment === 'changed') return channel === 'other' ? toldPatch() : null;
  if (channel === 'copy') return null;
  if (moment === 'cancel') return isCalledOff(event) ? { toldOff: true } : null;
  return moment === 'backOn' ? { toldOff: null, ...toldPatch() } : null;
}

/** Was this answer given before the latest change? */
export function confirmationStale(row, vendor) {
  if (!row || !vendor || !vendor.changedAt) return false;
  return Date.parse(row.updated_at || row.submitted_at || 0) < Date.parse(vendor.changedAt);
}
