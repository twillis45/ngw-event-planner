// A LEAF, on purpose: who is a hired vendor, whether one is booked, and the booked vendor of a kind.
// venueFor.js reads bookedVendorIn and promises the invite bundle no engine code; workstreams.js
// imports the vendor-intelligence graph, which reaches the playbook corpus. These readers live here
// so venueFor stays light (guestPayloadGate.spec.mjs). workstreams.js re-exports every name, so
// there is still one definition. Its one import, categoryMatch.js, is an import-free leaf (playbooks.js, the corpus, is not).
import { normalizeCategory } from './vendorAccountability/categoryMatch.js';

// Same "Booked" vocabulary as CommandCenter.jsx's vendorReadinessRollup /
// VendorPlanningWorkspace.jsx's hostStatusWord — kept in sync deliberately;
// see docs/POP1_PHASE1_FOUNDATION_AUDIT.md §6 for the contradiction this
// vocabulary mismatch caused before it was unified.
// 'Paid' added (per-screen audit, 2026-07-12): HostShellV2.jsx's own
// cycleVendorStatus already treats 'Booked' and 'Paid' as equivalent legacy
// synonyms that both normalize to 'Confirmed' when a status is advanced —
// this set had 'Booked' but was missing its documented equivalent, which is
// exactly how a vendor could read "ready" in one surface and unresolved on
// its own card in another.
// EXPORTED (2026-09-18). The predicates were exported; the SETS were not — so
// csvParsers, which needs the vocabulary itself rather than a yes/no about one
// vendor, had to MIRROR the list by hand. A mirror is a copy with a promise
// attached, and this file's own history is the argument against that: the
// comment above describes four surfaces drifting apart on exactly this
// vocabulary. Intake now derives from here, so a status added to the ladder
// cannot be one the importer rejects.
// Frozen so a consumer cannot mutate the canon it is reading from.
export const BOOKED_STATUSES = Object.freeze(new Set(['Confirmed', 'Booked', 'Paid', 'Deposit Paid', 'Contracted']));

// POP-1C: the ONE canonical "is this vendor booked?" status predicate. Four
// surfaces used to re-derive this with drifting vocabularies (a regex that
// omitted 'Deposit Paid', a 3-value set that omitted 'Booked') — the confirmed
// contradiction a 'Deposit Paid' vendor being READY here and a GAP elsewhere.
// Status only; surfaces with an EXTRA concern (e.g. unpaid deposit) layer it on.
export function isVendorBooked(vendor) {
  return !!vendor && BOOKED_STATUSES.has(vendor.status);
}

// ── THE BOOKED VENDOR OF A KIND, ONCE (11/22/2026) ───────────────────────────
// A booked, hired vendor whose category normalizes to `key` ('venue',
// 'catering'), or null. Moved here from playbooks/index.js so the place checks
// can read the same booked venue the venue call settles from without importing
// the playbook engine (which imports them).
export function bookedVendorIn(event, key) {
  return ((event && Array.isArray(event.vendors)) ? event.vendors : [])
    .find((v) => isHiredVendor(v) && isVendorBooked(v) && normalizeCategory(String(v.category || '')) === key) || null;
}


export function isHiredVendor(vendor) {
  return !!vendor && !vendor.isInformal;
}
