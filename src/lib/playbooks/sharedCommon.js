// ─── THE SHARED COMMON RISKS — one copy each, attached by what the event involves
//
// Owner, 12/2/2026: "Go with your recommendations on all six" (audit decision
// 5) and "Allow v2-risk-common, start PR (c)". Six problems recur across the
// playbooks in different words and different tiers ("Final headcount still not
// locked 4 days out" was urgent at a Baby Shower and quiet at a Gender Reveal;
// "No ice / warm drinks" and "No ice / warm bar" were two risks). Each is now
// ONE copy, with one wording, one tier (owner's pick) and one page:
//
//   headcount        Worth planning now   always (retires on a locked count)
//   vendor-no-show   Worth planning now   a hired vendor is booked
//   weather          Worth planning now   any part may be outside, no rain plan yet
//   ice              Keep an eye on it    food on the plan (not in a restaurant's or hotel's room)
//   running-late     Keep an eye on it    the host sets up the space (no booked caterer)
//   cleanup          Minor                the host has the space afterward (no booked caterer)
//
// The playbook rows that said the same thing in other words were removed. A
// row that is the same problem WITH its own detail (Juneteenth's red drink,
// a Sweet 16's DJ) keeps its words and carries `topic`, which keeps the shared
// copy away, the same rule as `hazard` for the safety risks (sharedSafety.js).
//
// A host who covered the old row has covered this one: `replaces` names the
// ids the shared copy took over, and a dismissal of any of them still holds.
// PURE: no I/O, no clock, no storage.

// The answers to a plan's `venue` call that put the room in a restaurant's or a
// hotel's hands (the call the anniversary, engagement, holiday, retirement and
// New Year's Eve plans ask). One list, read by the plans' own row gates and by
// the shared risks, so they cannot drift (NYE-25 triage 12/16/2026, WP-3).
export const VENUE_RUNS_THE_ROOM = Object.freeze(['Restaurant private room', 'Hotel event room']);

const days = (n) => (Number(n) > 0 ? Number(n) : 3);

export const SHARED_COMMON_RISKS = Object.freeze([
  {
    id: 'r_common_headcount', topic: 'headcount', target: 'guests', severity: 'high',
    replaces: ['r_headcount'],
    trigger: (n) => `Final headcount still not locked ${days(n)} days out`,
    // By list she chases replies; by headcount nobody is chased, she confirms
    // the count (owner ruling 4b, 11/23/2026; lib/guestMode byGuestMode).
    mitigation: (n) => `Chase the maybes a week out and lock the count ${days(n)} days before. Send that number to everyone who needs it: the caterer, the venue and the rentals.`,
    mitigationByMode: { count: (n) => `Confirm the final count by ${days(n)} days before. Send that number to everyone who needs it: the caterer, the venue and the rentals.` },
    // A trip asks who is going; nobody there hires a caterer (tripCopyLeak, 12/16/2026). The words live on the row, so the shared copy stays one row.
    onTrip: {
      trigger: (n) => `Who’s going is still not locked ${days(n)} days out`,
      mitigation: (n) => `Chase the maybes a week out and lock who’s going ${days(n)} days before. Send that to everyone who needs it: the stay, the restaurants and the tours you booked.`,
      mitigationByMode: { count: (n) => `Confirm how many are going at least ${days(n)} days before the trip. Send the number to everyone who needs it: the stay, the restaurants and the tours you booked.` },
    },
  },
  {
    id: 'r_common_vendor_no_show', topic: 'vendor-no-show', target: 'vendors-tab', severity: 'high',
    replaces: ['r_vendor_noshow', 'r_vendor_dropout'],
    trigger: 'A vendor you booked cancels or doesn’t show',
    mitigation: 'Confirm each booked vendor’s arrival time the week before, and keep their day-of phone number. Know your backup for the one you can’t do without.',
    onTrip: {
      trigger: 'A booking you made falls through or no one shows',
      mitigation: 'Reconfirm each booking the week before, and keep the day-of phone number for the stay, the tables and the tours. Know your backup for the one you can’t do without.',
    },
  },
  {
    id: 'r_common_weather', topic: 'weather', target: 'rain', severity: 'high',
    replaces: ['r_weather', 'r-rain'],
    trigger: 'Bad weather with no plan for the outdoor part',
    mitigation: 'Decide now where everyone goes if it rains or gets too hot: a tent, shade or indoors; for thunder, a solid building or car, never a tent. Check the forecast three days out and make the call the day before.',
  },
  {
    id: 'r_common_ice', topic: 'ice', target: 'list', severity: 'med',
    replaces: ['r_ice'],
    trigger: 'Ice or drinks run out before the end',
    mitigation: 'Get about 1 to 2 pounds of ice a guest, more on a hot day, and keep one cooler just for ice. Put one person in charge of restocking drinks.',
    onTrip: {
      trigger: 'Ice or drinks run out before the end',
      mitigation: 'Get about 1 to 2 pounds of ice a person, more on a hot day, and keep one cooler just for ice. Put one person in charge of restocking drinks.',
    },
  },
  {
    id: 'r_common_running_late', topic: 'running-late', target: 'build-day', severity: 'med',
    replaces: [],
    trigger: 'Setup runs late and guests walk into an unfinished room',
    mitigation: 'Plan to finish setup an hour before guests are due, and hand one job to a helper. Anything not done by then gets skipped.',
    onTrip: {
      trigger: 'Setup runs late and the place isn’t ready when people arrive',
      mitigation: 'Plan to finish setup an hour before people arrive, and hand one job to a helper. Anything not done by then gets skipped.',
    },
  },
  {
    id: 'r_common_cleanup', topic: 'cleanup', target: 'day', severity: 'low',
    replaces: ['r_cleanup'],
    trigger: 'Cleanup falls on you at the end of the night',
    mitigation: 'Ask two people before the party to help clear up, and set out trash and recycling bags where guests can see them.',
    onTrip: {
      trigger: 'Cleanup falls on you at the end of the stay',
      mitigation: 'Ask two people before the last night to help clear up, and set out trash and recycling bags where everyone can see them.',
    },
  },
]);

const BY_TOPIC = Object.freeze(Object.fromEntries(SHARED_COMMON_RISKS.map((r) => [r.topic, r])));

/**
 * The shared common risks this event takes, as plain risk rows.
 *   facts: { food, outdoorsNoPlan, vendorBooked, hostsSpace, venueRunsTheRoom }
 *   covered: the topics the plan's shown risks already carry
 *   lockDays: the playbook's headcountLockDays (3 when it says nothing)
 *   dismissed: (id) => true when the host has covered that risk id
 */
export function sharedCommonRisksFor(facts, covered, lockDays, dismissed = () => false, trip = false) {
  const f = facts || {};
  const have = new Set(Array.isArray(covered) ? covered : []);
  const want = [
    'headcount',
    f.vendorBooked && 'vendor-no-show',
    f.outdoorsNoPlan && 'weather',
    // The house stocks a restaurant's or a hotel's bar (venueRunsTheRoom): no ice for the host to run out of.
    f.food && !f.venueRunsTheRoom && 'ice',
    f.hostsSpace && 'running-late',
    f.hostsSpace && 'cleanup',
  ].filter(Boolean);
  return want
    .filter((t) => !have.has(t))
    .map((t) => BY_TOPIC[t])
    .filter((r) => !r.replaces.some((id) => dismissed(id)))
    // A mourning day is not a party (owner, 2.17, 12/31/2026).
    .map((r) => (f.solemn ? { ...r, mitigation: typeof r.mitigation === 'string' ? r.mitigation.replace('before the party', 'ahead of time') : r.mitigation } : r))
    .map((r0) => {
      // On a trip the row reads its `onTrip` words (same id, topic, tier and page); a party's count-only caterer note is dropped, and a trip's own count words (if its onTrip has them) are kept.
      const r = trip && r0.onTrip ? { ...r0, ...r0.onTrip, mitigationByMode: r0.onTrip.mitigationByMode || null } : r0;
      return {
        id: r.id, topic: r.topic, target: r.target, severity: r.severity,
        trigger: typeof r.trigger === 'function' ? r.trigger(lockDays) : r.trigger,
        mitigation: typeof r.mitigation === 'function' ? r.mitigation(lockDays) : r.mitigation,
        ...(r.mitigationByMode ? { mitigationByMode: { count: r.mitigationByMode.count(lockDays) } } : null),
      };
    });
}

/** The shared row for an id, resolved with the default days (for target lookups). */
export function sharedCommonRiskById(id) {
  const r = SHARED_COMMON_RISKS.find((x) => x.id === id);
  return r ? { id: r.id, topic: r.topic, target: r.target, severity: r.severity } : null;
}
