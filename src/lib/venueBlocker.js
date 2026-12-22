// THE VENUE BLOCKER, KNOWN BY WHAT IT IS (rule 11: one reader). The venue ask is titled by the event ("Venue", "Your address",
// "Your stay"), so a test over the title misses it the moment a title changes. Every stage carries `blockerType`; read that.
export const isVenueBlocker = (b) => !!b && b.blockerType === 'venue-selection';
