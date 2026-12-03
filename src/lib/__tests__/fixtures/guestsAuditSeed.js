// THE GUESTS PATH AUDIT'S PLAN (12/3/2026, F-09 / F-10), rebuilt: the audit
// kept the counts, not every reply, so this is a seed that reproduces them.
// Made-up people; @example.com addresses and 555-01XX numbers only.
//
// 12 guests. Avery Chen said yes and brings Pat Chen (+1): 2 people coming.
// Jordan Lee said maybe. Six have not replied: Casey Morgan, Jamie Fox and Sam
// Ortiz can be reached; Taylor Brooks's email is malformed; Riley Park and Robin
// Hart have no contact. Four can't make it, Morgan Diaz (2 kids) among them.
// Some guests carry an invite record (invitedAt) while the plan has no
// invitesSentAt (F-10): the invite page says it "went out", the path says
// "Not sent yet".
const SENT = '2026-11-24T15:00:00.000Z';
const g = (id, name, extra) => ({ id, name, rsvp: '', ...extra });

export const AUDIT_GUESTS = [
  g('g-casey', 'Casey Morgan', { email: 'casey@example.com' }),
  g('g-jamie', 'Jamie Fox', { email: 'jamie@example.com' }),
  g('g-jordan', 'Jordan Lee', { email: 'jordan@example.com', rsvp: 'Maybe' }),
  g('g-avery', 'Avery Chen', { email: 'avery@example.com', rsvp: 'Yes', plusOne: 'Pat Chen', invitedAt: SENT, invitedVia: 'email' }),
  g('g-sam', 'Sam Ortiz', { phone: '(555) 010-0144' }),
  g('g-taylor', 'Taylor Brooks', { email: 'taylor@example' }),
  g('g-riley', 'Riley Park', {}),
  g('g-robin', 'Robin Hart', {}),
  g('g-morgan', 'Morgan Diaz', { email: 'morgan@example.com', rsvp: 'No', kids: 2, invitedAt: SENT, invitedVia: 'email' }),
  g('g-drew', 'Drew Vance', { email: 'drew@example.com', rsvp: 'No', invitedAt: SENT, invitedVia: 'email' }),
  g('g-kai', 'Kai Ellis', { email: 'kai@example.com', rsvp: 'No', invitedAt: SENT, invitedVia: 'email' }),
  g('g-lee', 'Lee Nunez', { phone: '(555) 010-0177', rsvp: 'No', invitedAt: SENT, invitedVia: 'text' }),
];

/** The plan as the audit saw it: some invite records, no invitesSentAt. */
export const auditPlan = (over = {}) => ({
  id: 'audit-guests', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20',
  date: '2026-12-20', startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-12',
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', vendors: [], budget: [], timeline: [],
  guests: AUDIT_GUESTS.map((x) => ({ ...x })),
  ...over,
});

/** The same plan with the invite out to everyone (F-09's "every guest invited"). */
export const auditPlanAllInvited = () => auditPlan({
  invitesSentAt: SENT,
  guests: AUDIT_GUESTS.map((x) => ({ ...x, invitedAt: SENT, invitedVia: x.email ? 'email' : x.phone ? 'text' : 'link' })),
});

// What the plan holds, counted by hand: the numbers every surface must agree on.
export const AUDIT_TRUTH = { comingPeople: 2, maybe: 1, notReplied: 6, cantMakeIt: 4, reachableNotReplied: 3, planned: 12 };
