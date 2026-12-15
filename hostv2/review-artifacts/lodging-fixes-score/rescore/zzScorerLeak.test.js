const fs = require('fs');
const D = require('../doItForMe');
const L = require('../lodgingIntel');
const SEEDS = JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/seeds/seeds.json', 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const mk = (base, mut) => { const e = clone(base); e.lodging.contact = { name: 'Desk', phone: '555-0142', email: '', url: '' }; e.lodging.depositEach = 150; e.lodging.payBy = '2027-01-10'; e.hostContact = '(703) 555-0142'; e.hostName = 'Pat Example'; e.venueCity = 'Nashville'; e.venueState = 'TN'; mut && mut(e); return e; };
const V = {
  groupRental: mk(SEEDS.group),
  coupleHotel: mk(SEEDS.couple),
  coupleTypeThreeGuests: mk(SEEDS.couple, (e) => { e.guestMode = 'count'; e.guests = []; e.guestEstimate = 3; e.guestCount = 3; }),
  groupBlock: mk(SEEDS.group, (e) => { e.lodging.url = ''; e.lodging.from = 'the hotel gave us'; e.lodgingOptions = []; e.foodChoices = { dest_lodging: 'block' }; e.lodging.hotelName = 'Hotel Magnolia'; }),
  groupHotelNoTold: mk(SEEDS.group, (e) => { e.lodging.url = ''; e.lodging.from = 'typed off the confirmation'; e.lodgingOptions = []; e.lodging.hotelName = 'Hotel Magnolia'; }),
  twoPersonGroupHotel: mk(SEEDS.group, (e) => { e.lodging.url = ''; e.lodgingOptions = []; e.lodging.hotelName = 'Hotel Magnolia'; e.guestMode = 'count'; e.guests = []; e.guestEstimate = 2; e.guestCount = 2; }),
};
const TOK = { code: /CONF-12345/, r727: /\$?727\b/, r212: /\$212\b/, phone: /555-0142/, deposit: /\$150\b/, bookby: /book by|Book by/ };
const fns = ['draftInvite', 'draftGuestBrief', 'draftGuestUpdate', 'draftHelperBrief', 'draftRecap', 'draftTripDetails', 'draftLodgingNote', 'draftGettingHereNote', 'draftThankYou', 'draftRsvpChase', 'draftDayBeforeDetails'];
test('scan', () => {
  const out = {};
  for (const [k, ev] of Object.entries(V)) {
    out[k] = { guestsBook: L.guestsBookTheBlock(ev), rental: L.isHostBookedRental(ev), pair: L.isPairTrip(ev), inviteStayLine: L.inviteStayLine(ev), tripLines: D.tripLines(ev), leaks: {} };
    for (const f of fns) {
      let r; try { r = D[f](ev, { name: 'Pat Example' }, {}); } catch (e) { out[k].leaks[f] = 'ERR ' + String(e.message).slice(0, 60); continue; }
      const s = typeof r === 'string' ? r : JSON.stringify(r);
      const hit = Object.entries(TOK).filter(([, re]) => re.test(s)).map(([t]) => t);
      if (hit.length) out[k].leaks[f] = hit.join(',');
    }
  }
  fs.writeFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/leaks-re.json', JSON.stringify(out, null, 1));
});
