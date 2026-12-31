// ─── EVERY DOOR OF EVERY TRIP TYPE, AND WHETHER ITS SCREEN IS THE TRIP'S OWN (owner 12/15/2026) ───
// The doors come from the code (sectionGroups, the one list), for each overnight/travel type in the registry. The screen behind each door is
// recorded in SCREENS, below, from reading the shell: `own` = a screen built for trips (or pairs), `shared` = a party screen whose DATA and LABEL
// are trip-aware (playbook steps, voice table) but whose layout is the party's, `reskin` = a party screen with only the label swapped.
// The test (test/tripScreenCensus.test.mjs) fails if a door appears with no row here, so a new door cannot slip past the matrix.
export const SCREENS = {
  venue:     { screen: 'NeuVenuePage.jsx (Where you’re going: town, address, flights card inline)', kind: 'shared', note: 'party venue page; trip voice + TripFlights card inline' },
  guests:    { pair: { screen: 'PairTravelers.jsx / NeuGuestsPair.jsx', kind: 'own' }, group: { screen: 'NeuGuests.jsx (party guest page)', kind: 'reskin', note: 'RSVP, invite design and guest list under the label “Who’s going”' } },
  food:      { screen: 'Food page (PartsKitV2) with tripMeals / tripFood', kind: 'shared', note: 'meals-out vs house modes are trip-built; shopping list is the party’s' },
  budget:    { screen: 'Money (NeuMoneySheets) with tripBudget rows', kind: 'shared', note: 'trip rows (stay, flights, around) are trip-built; layout is the party’s' },
  vendors:   { screen: 'TripBookings.jsx', kind: 'own' },
  days:      { screen: 'Space sheet focused on the program (virtual kind)', kind: 'shared', note: 'one surface behind two doors; itinerary.js days' },
  tasks:     { screen: 'ChecklistPartPage.jsx (playbook steps)', kind: 'shared', note: 'steps are the trip playbooks’; page is the party’s' },
  calendar:  { screen: 'CalendarSheet.jsx', kind: 'shared' },
  decisions: { screen: 'CallsPartPage.jsx (playbook decisions)', kind: 'shared' },
  risks:     { screen: 'RisksPartPage.jsx (playbook risks)', kind: 'shared' },
  messages:  { screen: 'MessagesSheet.jsx', kind: 'shared', note: 'read-only log; same for every type' },
  lodging:   { screen: 'LodgingCockpit.jsx (stay cockpit)', kind: 'own' },
  air:       { screen: 'HostShellV2 air sheet (arrivals roster) + FlightsCockpit.jsx (fares)', kind: 'own' },
  ground:    { screen: 'HostShellV2 ground sheet', kind: 'reskin', note: 'one sheet for a party’s “getting back at night” and a trip’s airport transfer: tripG swaps four labels' },
  costshare: { screen: 'CostSplitSheet.jsx', kind: 'shared' },
  split:     { screen: 'CostSplitSheet.jsx', kind: 'shared' },
  meaning:   { screen: 'MeaningPartPage.jsx', kind: 'shared', note: 'moments for any occasion' },
  family:    { screen: 'FamilyLinkSheet.jsx', kind: 'shared' },
  cohosts:   { screen: 'CohostsSheet.jsx', kind: 'shared' },
  ask:       { screen: 'Ask sheet', kind: 'shared' },
  pass:      { screen: 'Pass sheet', kind: 'shared' },
  settings:  { screen: 'Settings', kind: 'shared' },
  space:     { screen: 'SpacePartPage.jsx', kind: 'shared' },
  helpers:   { screen: 'HelpersPartPage.jsx', kind: 'shared' },
  seating:   { screen: 'SeatingPartPage.jsx', kind: 'shared' },
  rain:      { screen: 'rain sheet', kind: 'shared' },
  crabs:     { screen: 'NeuCrabOrder.jsx', kind: 'shared' },
};
export const screenFor = (k, pair) => { const s = SCREENS[k]; if (!s) return null; const v = pair && s.pair ? s.pair : (!pair && s.group ? s.group : s); return v; };
