// ─── WHO'S CONFIRMED — one read across vendors, helpers and guests ───────────
//
// The host board asked for ONE place that answers "who has said yes?" (11/15/2026).
// The answers already live in three places; this module adds no new state and no
// second source, it only reads them side by side:
//   vendors  — the vendor's OWN answer through the brief link
//              (fetchVendorConfirmations, latest row per vendor id). The host's own
//              The host's own "Locked in" also counts (owner ruling 11/15/2026);
//              a problem the vendor flagged still wins, being newer.
//   helpers  — deriveHelperResponsibilities, whose status comes from the single
//              seam helperStatusFor (helperResponsibility.js). A helper link that
//              lets a helper answer for themselves plugs in THERE, not here.
//   guests   — the RSVP answers on the guest list (event.guests[].rsvp).
//
// Three truthful states only: confirmed, hasn't answered, flagged a problem.
// Nothing is shown as confirmed without one of the sources above saying so.
// PURE: no I/O, no clock, no storage.
import { deriveHelperResponsibilities } from './helperResponsibility';
import { isVendorConfirmed, isVendorBooked, hiredVendors } from './workstreams';
import { vendorDisplayName } from './vendorDisplayName';
import { guestTally } from './guestTally';

const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
// Display name, not the stored one: "Still waiting: Beltway Sound Collective"
// rather than "…Collective — Arlington, VA" (owner's demo, 11/15/2026).
const vendorLabel = (v) => vendorDisplayName(v) || 'A vendor';

/**
 * @param {object} event
 * @param {Object<string, {state: string}>} confirmationByVendor latest confirm-back row per vendor id
 */
function classifyWhoIsConfirmed(event, confirmationByVendor, helperAnswerByKey) {
  const ev = event || {};
  const byVendor = (confirmationByVendor && typeof confirmationByVendor === 'object') ? confirmationByVendor : {};

  // Vendors — hired help with their own confirm lifecycle. An informal "vendor"
  // (a friend on the vendor list) is a helper, and is counted there instead.
  // hiredVendors is the one reader the sheet's rollup also counts (P0-9).
  const paid = hiredVendors(ev);
  let vendors = null;
  if (paid.length) {
    const confirmed = [], flagged = [], waiting = [];
    // The same names with the vendor id beside them, so a row can open that
    // vendor's own card (tall-iPad rows, 11/22/2026). Pushed in the same order.
    const flaggedRows = [], waitingRows = [];
    for (const v of paid) {
      const row = byVendor[String(v.id)];
      const state = row && clean(row.state);
      // The vendor's own answer first: a flagged problem is newer than any mark.
      // Then the host's own "Locked in" (owner ruling 11/15/2026).
      if (state === 'confirmed') confirmed.push(vendorLabel(v));
      else if (state) { flagged.push(vendorLabel(v)); flaggedRows.push({ id: v.id, label: vendorLabel(v) }); }
      else if (isVendorConfirmed(v)) confirmed.push(vendorLabel(v));
      else { waiting.push(vendorLabel(v)); waitingRows.push({ id: v.id, label: vendorLabel(v) }); }
    }
    // Booked (contract or deposit) is a wider bar than confirmed. The hiring
    // screen leads with it ("Booked so far 3 of 6"), so home names it too —
    // the owner's demo read 1-of-6 here against 3-of-6 there as a contradiction.
    const booked = paid.filter((v) => isVendorBooked(v)).length;
    vendors = { total: paid.length, confirmed: confirmed.length, booked, flagged, waiting, flaggedRows, waitingRows };
  }

  // Helpers — one row per responsibility ("stuffing (Jordan)"), the Helpers panel's own rows.
  let helpers = null;
  let resp = [];
  try { resp = (deriveHelperResponsibilities(ev) || {}).responsibilities || []; } catch { resp = []; }
  if (resp.length) {
    // A helper's own answer through their link (11/15/2026) outranks the
    // hand-tapped state, as a vendor's does: "confirmed" counts, "declined"
    // means the job needs someone else. No answer → the engine's own status.
    const answers = (helperAnswerByKey && typeof helperAnswerByKey === 'object') ? helperAnswerByKey : {};
    const answerOf = (r) => (r.status === 'handled' ? null : answers[String(r.helperId)] || null);
    // `route` is the job's own landing (helperResponsibility), carried so a row
    // can open that job; the sentence below reads only label and name.
    const row = (r) => ({ label: clean(r.label), name: clean(r.helperName), route: r.route || null });
    const waiting = []; const cantDo = []; let confirmed = 0;
    for (const r of resp) {
      const a = answerOf(r);
      if (a && a.state === 'declined') cantDo.push(row(r));
      else if ((a && a.state === 'confirmed') || r.status !== 'assigned') confirmed += 1;
      else waiting.push(row(r));
    }
    helpers = { total: resp.length, confirmed, waiting, ...(cantDo.length ? { cantDo } : {}) };
  }

  // Guests — the replies on the roster.
  let guests = null;
  const roster = (Array.isArray(ev.guests) ? ev.guests : []).filter(Boolean);
  if (roster.length) {
    const tally = guestTally(ev);
    const said = (g, w) => clean(g.rsvp).toLowerCase() === w;
    guests = {
      invited: roster.length,
      yes: roster.filter((g) => said(g, 'yes')).length,
      maybe: roster.filter((g) => said(g, 'maybe')).length,
      no: roster.filter((g) => said(g, 'no')).length,
      // People, as every guest surface counts them (lib/guestTally, F-09, 12/3/2026).
      coming: tally.coming,
      maybePeople: tally.maybe,
    };
  }

  return { vendors, helpers, guests };
}

export function summarizeWhoIsConfirmed(event, confirmationByVendor, helperAnswerByKey) {
  // The published shape is unchanged: the rows' ids and routes stay internal
  // to the classification, which whoIsConfirmedGroups reads below.
  const c = classifyWhoIsConfirmed(event, confirmationByVendor, helperAnswerByKey);
  const plain = (w) => ({ label: w.label, name: w.name });
  const vendors = c.vendors ? (({ flaggedRows, waitingRows, ...v }) => v)(c.vendors) : null;
  const helpers = c.helpers ? {
    ...c.helpers,
    waiting: c.helpers.waiting.map(plain),
    ...(c.helpers.cantDo ? { cantDo: c.helpers.cantDo.map(plain) } : {}),
  } : null;
  return { vendors, helpers, guests: c.guests };
}

/** The words, one part per source: "Vendors 2 of 3 confirmed", "Helpers 5 of 7", "Guests 12 coming, 2 maybe". */
export function whoIsConfirmedLines(summary) {
  const s = summary || {};
  const parts = [];
  if (s.vendors) parts.push({ key: 'vendors', text: `Vendors ${s.vendors.confirmed} of ${s.vendors.total} confirmed` + (s.vendors.booked > s.vendors.confirmed ? ` · ${s.vendors.booked} booked` : '') });
  if (s.helpers) parts.push({ key: 'helpers', text: `Helpers ${s.helpers.confirmed} of ${s.helpers.total}` });
  if (s.guests) parts.push({ key: 'guests', text: `Guests ${s.guests.coming} coming${s.guests.maybePeople ? `, ${s.guests.maybePeople} maybe` : ''}` });

  const waitingNames = [
    ...((s.vendors && s.vendors.waiting) || []),
    ...((s.helpers && s.helpers.waiting) || []).map((w) => (w.name ? `${w.label} (${w.name})` : w.label)),
  ].filter(Boolean);
  const flaggedNames = (s.vendors && s.vendors.flagged) || [];
  const cantDo = ((s.helpers && s.helpers.cantDo) || []).map((w) => (w.name ? `${w.label} (${w.name} can’t)` : w.label));
  return {
    parts,
    cantDo: cantDo.length ? `Needs someone else: ${cantDo.join(', ')}` : '',
    waiting: waitingNames.length ? `Still waiting: ${waitingNames.join(', ')}` : '',
    flagged: flaggedNames.length ? `Flagged a problem: ${flaggedNames.join(', ')}` : '',
  };
}

/**
 * The same "not confirmed yet" answer as ROWS, for the tall-tablet board
 * (owner, 11/22/2026). Built from the same classification the summary and the
 * sentence come from (never by parsing the sentence),
 * and counted the way the chips count: everyone who is not confirmed.
 *   vendors — waiting, then any who flagged a problem (note: 'flagged a problem')
 *   helpers — waiting, then any who said they can't (note: "can't")
 * Each vendor row carries its id; each helper row its job's route (or null).
 */
export function whoIsConfirmedGroups(event, confirmationByVendor, helperAnswerByKey) {
  const s = classifyWhoIsConfirmed(event, confirmationByVendor, helperAnswerByKey);
  const vendors = s.vendors ? (() => {
    const rows = [
      ...(s.vendors.waitingRows || []).map((r) => ({ id: r.id, label: r.label, note: '' })),
      ...(s.vendors.flaggedRows || []).map((r) => ({ id: r.id, label: r.label, note: 'flagged a problem' })),
    ];
    return { count: s.vendors.total - s.vendors.confirmed, rows };
  })() : null;
  const helpers = s.helpers ? (() => {
    const rows = [
      ...(s.helpers.waiting || []).map((w) => ({ label: w.label, name: w.name, route: w.route || null, note: '' })),
      ...(s.helpers.cantDo || []).map((w) => ({ label: w.label, name: w.name, route: w.route || null, note: 'can’t' })),
    ];
    return { count: s.helpers.total - s.helpers.confirmed, rows };
  })() : null;
  return { vendors, helpers };
}
