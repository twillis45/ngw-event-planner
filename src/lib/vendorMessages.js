// ─── THE WORDS FOR TALKING TO THE PEOPLE SHE HIRES (GAPS6 part 5; owner approved 12/28/2026) ───────────────────────
// Plain functions, no AI, one list by kind (lib/vendorKinds keys) and moment. RULES: a missing fact leaves its line
// out, never a bracket; nothing says sent, confirmed, booked or all set; "I paid" only when she marked it paid; a
// first message from a home gives the town only. She reads it, changes any word and sends it from her own apps.
// The frozen old shell keeps doItForMe's drafts; hostv2 reads these.
import { TIP_MESSAGE_QUESTION, tipKind } from './tips';
import { vendorKind, VENDOR_KINDS, timeLabelOf } from './vendorKinds';
import { isVendorBooked } from './bookedVendor';
import { fmtLongDate, outwardHeadCount, draftVendorOutreach, draftVendorReconfirm, eventWord, planningLine, thanksLine } from './doItForMe';
import { isSolemnEvent } from './solemn';
import { clock12 } from './clock';
import { formatMoney } from './currency';
import { guestCountNotice } from './guestCountFor';
import { venueFor } from './venueFor';
import { hostNameFor } from './hostNameFor';
import { vendorBalance, vendorPaid } from './vendorMoney';
import { vendorGreetingName } from './vendorDetailsMessage';
import { vendorDisplayName } from './vendorDisplayName';
import { daysUntil, isPastEvent, spanEnd } from './dates';
import { vendorChange, factsFor, changedFacts } from './vendorChange';
import { isCalledOff } from './offState';

const str = (x) => String(x == null ? '' : x).trim();

/** The picker's names (GAPS6 part 5 headings). */
export const MOMENT_WORDS = {
  ask: 'Ask the price and date', noAnswer: 'No answer yet', askPrice: 'Ask about their price', yes: 'Say yes', no: 'Say no thank you',
  paid: 'I paid the deposit', time: 'Ask for the time', changed: 'Something changed', balance: 'Ask about the balance', where: 'Where are you?',
  problem: 'Something isn’t right', cancel: 'Cancel them', backOn: 'It’s back on', noShow: 'They didn’t come', weekBefore: 'The week before', thanks: 'Thank you',
};

export const MOMENTS = ['ask', 'noAnswer', 'askPrice', 'yes', 'no', 'paid', 'time', 'changed', 'balance', 'where', 'problem', 'cancel', 'backOn', 'noShow', 'weekBefore', 'thanks'];

const DEPOSIT = 'What deposit do you ask for, and what if I have to cancel?';
const SICK = 'What happens if you are sick that day?';
const FINAL = 'Is there anything you need from us first?';
// noun: what she is looking for. free: the line after it. ask/more: price questions. week: the week-before questions
// after the kind row's time question. thing: what "something isn't right" is about. thanks: the thank-you line.
const WORDS = {
  caterer: { noun: 'a caterer', ask: ['What would you serve, and what would it cost for our number?', 'What is included: servers, plates, setup, cleanup?', 'How do you handle food allergies?', DEPOSIT],
    more: ['What does your kitchen setup need from us?', 'Can we taste the food first, and does that cost extra?', 'When do you need the final number?', 'What would cost extra?'],
    week: ['What time will food be ready?', 'Do you have our final number and the food allergies?'], thing: 'the food', thanks: 'Thank you for the food at' },
  venue: { noun: null, free: 'Is your place free that day?', ask: ['What does it cost, and what is included?', 'How many people can it hold, seated and standing?', 'What time can we get in, and when must we be out?', DEPOSIT],
    more: ['Can we bring our own food and drinks?', 'Are tables and chairs included?', 'When does music have to stop?', 'Do you need insurance from us or from anyone we hire?', 'Where do people park, and is there a way in with no steps?', 'What happens if it rains?'],
    week: ['Who do we call that day if a door is locked?', FINAL], thing: 'the space', thanks: 'Thank you for having us for' },
  photographer: { noun: 'a photographer', ask: ['What would it cost, and how many hours is that?', 'How many photos do we get, and when?', 'Will you be the one taking the photos?', DEPOSIT],
    more: ['Can I see one full event, not just the best shots?', SICK, 'What does an extra hour cost?'],
    week: ['What time do you finish?', 'Do you have my list of photos we must get?'], thing: 'the photos', thanks: 'Thank you for taking the photos at' },
  entertainment: { noun: 'music', ask: ['What would it cost, and how many hours is that?', 'Do you bring your own speakers and microphone?', 'Will you be the one playing?', DEPOSIT],
    more: ['Can I give you songs to play and songs to skip?', 'Can I hear you play, live or on video?', 'How much room and how many outlets do you need?', SICK],
    week: ['How long do you need to set up?', 'Do you have our songs to play and songs to skip?'], thing: 'the music', thanks: 'Thank you for the music at' },
  baker: { noun: 'a cake', free: 'Could you do that day?', ask: ['What would you suggest for our number, and what would it cost?', 'Which flavors can you make?', 'Can you work around food allergies?', 'Do you deliver, or do I pick it up?'],
    more: ['When do you need the final order and the words on the cake?', DEPOSIT, 'How should we store it until we cut it?'],
    week: ['Can you read me back the words on the cake?', 'How should we store it until we cut it?'], thing: 'the cake', thanks: 'Thank you for the cake at' },
  florist: { noun: 'flowers', ask: ['What could you do, and what would it cost?', 'Do you deliver and set up, or do I pick them up?', 'If a flower is not available, what would you use instead?', DEPOSIT],
    more: ['When do you need the final count of tables?', 'Do you come back for the vases?', 'Can I see photos of flowers you did for a party this size?'],
    week: ['How long do you need to set up?', 'Do the vases go back to you, and when?'], thing: 'the flowers', thanks: 'Thank you for the flowers at' },
  rentals: { noun: 'tables, chairs and other rentals', free: 'Could you do that day?', ask: ['What would you suggest for our number, and what would it cost?', 'Are delivery and pickup included?', 'Who sets up and takes down?', 'What happens if something breaks?'],
    more: [DEPOSIT, 'When is the last day I can change the count?', 'Do things need to be clean when you pick them up?'],
    week: ['Can you send me the list of what is coming?', 'Who sets up and takes down?'], thing: 'the rentals', thanks: 'Thank you for the rentals at' },
  bar: { noun: 'a bartender', ask: ['What would it cost, and how many hours is that?', 'How many bartenders would you bring for our number?', 'Who buys the drinks, ice and cups?', DEPOSIT],
    more: ['Do you have what our area asks for to serve alcohol?', 'Do you carry insurance?', 'What do you need from us: a table, water, a bin?'],
    week: ['What should I buy, and how much?', 'What time is last call?'], thing: 'the bar', thanks: 'Thank you for running the bar at' },
  hired: { noun: 'a shuttle', ask: ['What would it cost, and how many hours is that?', 'How many people does it hold?', 'Will the driver wait, or come back for us?', DEPOSIT],
    more: ['Can someone in a wheelchair ride?', 'Can we use our own car seats?', 'What happens if we run late?'],
    week: ['What is the driver’s name and cell phone number?', 'Do you have both addresses?'], thing: 'the rides', thanks: 'Thank you for the rides at' },
  cleaner: { noun: 'someone to clean up afterward', free: null, ask: ['Could you come the day after?', 'What would it cost, and what is included?', 'Do you bring your own supplies?', 'Do you take the trash with you?'],
    more: ['How long would it take?', 'How do you like to be paid?', 'What if I have to change the day?'],
    week: ['Do you bring your own supplies?', 'Is there anything we should do first?'], thing: 'the cleaning', thanks: 'Thank you for cleaning up after' },
  hair: { noun: 'hair and makeup', ask: ['What would it cost for each person?', 'How long does each person take?', 'Do you come to us?', DEPOSIT],
    more: ['Can we try it first, and what does that cost?', 'What should we have ready for you?'],
    week: ['What do you need from us: a chair, a mirror, an outlet?'], thing: 'the hair and makeup', thanks: 'Thank you for the hair and makeup at' },
  officiant: { noun: 'someone to lead the ceremony', ask: ['What would it cost, and what is included?', 'Can we choose or change the words?', 'Will you come to the rehearsal?', 'What paperwork do we need, and who files it?'],
    more: ['Do you need a microphone?', SICK],
    week: ['Do you have the final words and both names, and how to say them?'], thing: 'the ceremony', thanks: 'Thank you for leading the ceremony at' },
  sitter: { noun: 'a sitter', ask: ['What do you charge an hour?', 'How many children can you watch at once?', 'Do you have first aid and CPR training?', 'Can you give me two families I can call?'],
    more: ['How late can you stay?', 'What if I have to cancel?'],
    week: ['Do you have my cell phone number and the children’s allergies?'], thing: 'the children’s care', thanks: 'Thank you for looking after the children at' },
  other: { noun: null, ask: ['What would it cost, and what is included?', 'What do you need from us?', DEPOSIT], more: ['What would cost extra?'],
    week: [FINAL], thing: null, thanks: 'Thank you for your help with' },
};
WORDS.chef = { ...WORDS.caterer, noun: 'a chef' };
WORDS.foodtruck = { ...WORDS.caterer, noun: 'a food truck' };
WORDS.cart = { ...WORDS.caterer, noun: 'a food cart' };
WORDS.bounce = { ...WORDS.rentals, noun: 'a bounce house' };
// The photographer's, less the two photo-count questions.
WORDS.photobooth = { ...WORDS.photographer, noun: 'a photo booth', ask: WORDS.photographer.ask.filter((q) => !/photos/.test(q)), week: ['What time do you finish?'] };

const NO_HIRING = new Set(['rides', 'order', 'shop', 'paper']);   // rides keeps its line for guests; an order keeps Call
// Said to every kind, orders and rides too: what changed, that it is off, that it is back on.
const EVERY_KIND = new Set(['changed', 'cancel', 'backOn']);
WORDS.lodging = { ...WORDS.other, noun: 'rooms', free: 'Do you have rooms that night?' };
for (const [key, noun] of [['security', 'security'], ['av', 'sound equipment'], ['staffing', 'party staff'], ['coordinator', 'a coordinator']]) WORDS[key] = { ...WORDS.other, noun };

const wordsFor = (kind) => WORDS[kind] || WORDS.other;

/** The questions for a kind: `ask` go in the message, `more` are hers to add. Null for a kind that gets no messages. */
export function vendorQuestionsFor(kind, moment) {
  if (NO_HIRING.has(kind)) return null;
  const w = wordsFor(kind);
  const q = ((VENDOR_KINDS[kind] || VENDOR_KINDS.other).time || {}).question;
  if (moment === 'weekBefore') return { ask: [q, ...w.week].filter(Boolean), more: [] };
  return { ask: w.ask, more: w.more };
}

/** The moment to open on, from facts on the record only. */
export function momentFor(event, vendor) {
  const v = vendor || {};
  const past = isPastEvent(spanEnd(event || {})); // once the LAST day has gone (every message draft's rule)
  if (toldItsBackOn(event, v) && !past) return 'backOn';
  if (vendorChange(event, v) && !past) return 'changed';
  if (isVendorBooked(v)) {
    if (past) return 'thanks';
    if (!str(v.arrivalTime) && vendorKind(v).time && vendorKind(v).time.question) return 'time';
    return 'weekBefore';
  }
  // “Yes” is hers to pick, never the opening; “I wrote to you” only after she marked it sent (opening Mail is not sending).
  if (Number(v.cost) > 0) return 'askPrice';
  return v.markedSentAt ? 'noAnswer' : 'ask';
}

function facts(event, profile) {
  const e = event || {};
  const solemn = isSolemnEvent(e);
  // A mourning day is never called by the plan we lent it, so neither its type nor its name is used.
  const name = solemn ? '' : str(e.name);
  const type = eventWord(e, '');
  const vf = venueFor(e);
  return {
    name, type,
    what: name || (type ? 'the ' + type : 'the event'),
    planning: name ? `I’m planning ${name}` : planningLine(e, type || 'event'),
    bye: solemn ? thanksLine(e) : 'Thank you!',
    date: fmtLongDate(e.date),
    start: e.startTimeSource === 'derived' ? '' : clock12(e.startTime) || '',
    end: clock12(e.endTime) || '',
    count: outwardHeadCount(e) || 0,
    home: vf.isHome, venue: vf.isHome ? '' : str(vf.name), city: str(vf.city), address: vf.address ? str(vf.fullAddress) : '',
    host: str(hostNameFor(e, profile)),
  };
}

// Told it was off (lib/vendorChange.sentPatch), and it is on again.
const toldItsBackOn = (event, v) => !!(v && v.toldOff) && !isCalledOff(event);

// When each moment can be true. The words themselves refuse the rest (a missing price, deposit or change).
const BEFORE_YES = ['ask', 'noAnswer', 'askPrice', 'yes', 'no'];
function fits(moment, event, vendor) {
  const until = event && event.date ? daysUntil(event.date) : null;
  const booked = isVendorBooked(vendor);
  const past = isPastEvent(spanEnd(event || {}));
  if (moment === 'backOn') return !past && toldItsBackOn(event, vendor);
  if (BEFORE_YES.includes(moment)) return !booked && !past && (moment !== 'noAnswer' || !!vendor.markedSentAt);
  if (moment === 'thanks') return booked && past;
  if (moment === 'where') return booked && until === 0;
  if (moment === 'noShow') return booked && until !== null && until <= 0;
  if (moment === 'cancel' || moment === 'weekBefore' || moment === 'time') return booked && !past;
  if (moment === 'problem') return booked;
  return true;
}

/** The moments the picker offers for this vendor, in order. */
export function momentsFor(event, vendor, profile) {
  const v = vendor || {};
  if (NO_HIRING.has(vendorKind(v).key)) return [];   // rides, an order, a shop and paper keep their one note
  return MOMENTS.filter((m) => fits(m, event, v) && !!vendorDraft(event, v, profile, m));
}

/** { subject, body, notice } for one kind and moment, or null when there is nothing true to say. */
export function vendorMessage({ kind: given, moment, event, vendor, profile, questions, was } = {}) {
  const v = vendor || {};
  const kind = given || vendorKind(v).key;
  if (NO_HIRING.has(kind) && !EVERY_KIND.has(moment)) return null;
  const at = momentFor(event, v);
  const m = moment || at;
  const w = wordsFor(kind);
  const row = VENDOR_KINDS[kind] || VENDOR_KINDS.other;
  const f = facts(event, profile);
  const greet = vendorGreetingName({ ...v, name: vendorDisplayName(v) });
  const hi = greet ? `Hi ${greet},` : 'Hi there,';
  const on = f.date ? ' on ' + f.date : '';
  const about = `${f.what}${on}`;
  const where = f.home ? (f.city ? ` at my home in ${f.city}` : '') : [f.venue ? ' at ' + f.venue : '', f.city ? ' in ' + f.city : ''].join('');
  const arrival = clock12(v.arrivalTime) || str(v.arrivalTime);
  const cost = Number(v.cost) || 0;
  const paid = vendorPaid(v) || 0;
  const bal = cost ? vendorBalance(v) : 0;
  const dep = Number(v.depositAmt) || 0;
  const bullets = (list) => list.map((q) => '• ' + q);
  const sign = f.host ? ['', 'Thank you,', f.host] : ['', f.bye];
  const note = (subject, lines, tail = sign) => ({ subject, body: [hi, '', ...lines.filter((x) => x !== null), ...tail].join('\n'), notice: f.count ? guestCountNotice(event) : null });
  // Beside the words, never in them: what she paid and their terms (6.4), or who else she has (6.3).
  const beside = (msg, lines) => ({ ...msg, notice: lines.filter(Boolean).join(' ') });
  const own = (vendorQuestionsFor(kind, m) || {}).ask || [];
  // Every hire the tip rule names (caterer, bartender, driver) is asked in the first message too (W24).
  const ask = questions || (m === 'ask' && tipKind(v) === 'hire' ? [...own, TIP_MESSAGE_QUESTION] : own);
  const forNumber = (q) => (f.count ? q : q.replace(' for our number', ''));

  if (m === 'ask') {
    const at_ = kind === 'venue' ? '' : where;
    const open = `${f.planning}${on}${f.count ? ` for about ${f.count} people` : ''}${at_}.${w.noun ? ` I’m looking for ${w.noun}.` : ''}`;
    const free = !f.date ? 'Which days are you free?' : w.free === undefined ? 'Are you free that day?' : w.free;
    return note(f.date ? `${f.date}: are you free?` : 'Are you free?', [open, free, '', 'Could you tell me:', ...bullets(ask.map(forNumber))]);
  }
  if (m === 'noAnswer') return note('Checking back with you', [`I wrote to you about ${about} and I’m still looking. Are you free, and what would it cost?`, '', 'If you can’t do it, a quick no helps too.']);
  if (m === 'askPrice') {
    return note('A question about your price', [`${cost ? `Thank you for the price of ${formatMoney(cost, { estimate: true })}. ` : ''}Before I decide, could you tell me:`,
      ...bullets(['Does that include tax, tip and every fee?', 'What would cost extra?', 'How long can you hold the date for me?', ...(questions || [])])]);
  }
  if (m === 'yes') {
    return note(f.date ? `Yes for ${f.date}` : 'Yes, let’s go ahead', [`I’d like to go ahead with you for ${about}${cost ? `, at ${formatMoney(cost, { estimate: true })}` : ''}.`, '', 'Could you send me, in writing:',
      ...bullets(['What is included and the full price', 'The deposit, when it is due and how to pay it', 'When the rest is due', 'What happens if either of us has to cancel']), '', 'Please tell me when the date is held.']);
  }
  if (m === 'no') {
    if (cost) return note('Thank you for your time', [`Thank you for the price for ${about}. I’ve gone with someone else this time.`]);
    if (!v.markedSentAt) return null;
    return note('Thank you for your time', [`I wrote to you about ${about}. I’ve gone with someone else this time. Thank you.`], f.host ? ['', f.host] : []);
  }
  if (m === 'paid') {
    if (!v.depositPaid || !dep) return null;
    return note('The deposit', [`I paid the deposit of ${formatMoney(dep, { estimate: true })} for ${about}. Did it reach you?`, 'Could you send me a receipt, and tell me what is left and when it is due?']);
  }
  if (m === 'balance') {
    if (!isVendorBooked(v) || (cost ? bal <= 0 : v.balancePaid)) return null;
    return note('The rest of what I owe', [cost ? `I have ${formatMoney(bal, { estimate: true })} left to pay you for ${about}. Is that right?` : `What do I still owe you for ${about}?`, 'When do you need it, and how would you like it paid?']);
  }
  if (m === 'time') {
    const q = row.time && row.time.question;
    if (!q || arrival) return null;
    const place = f.venue ? ` at ${f.venue}${f.city ? ' in ' + f.city : ''}` : '';
    return note(f.date ? `Your time for ${f.date}` : 'Your time', [`About ${about}${place}: ${q[0].toLowerCase()}${q.slice(1)}`, 'Who should I call that day, and at what number?']);
  }
  if (m === 'changed') {
    // `was`: what they were last told. Nothing stored differs, nothing to write.
    // The same facts that stamped the change (lib/vendorChange), so every stamp has its line.
    const old = was || {};
    const now = factsFor(event, v);
    const say = { date: fmtLongDate, start: clock12, end: clock12, arrival: clock12, guests: (n) => `about ${n}`, venue: (x) => x };
    const name = { date: 'Date', start: 'Start', end: 'End', arrival: timeLabelOf(v), guests: 'People', venue: 'Place' };
    const order = ['guests', 'start', 'end', 'date', 'venue', 'arrival'];
    const lines = changedFacts(old, now).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map((k) => `• ${name[k]}: it was ${say[k](old[k]) || old[k]}, now ${now[k] ? say[k](now[k]) || now[k] : 'there’s no set end time'}`);
    if (!lines.length) return null;
    return note('Something changed', [`Something changed for ${f.what}:`, ...lines, '', 'Can you still do it? Does the price change?', 'Please write back so I know you have the new details.']);
  }
  if (m === 'backOn') {
    if (!toldItsBackOn(event, v)) return null;
    const what = f.name || f.what.charAt(0).toUpperCase() + f.what.slice(1);
    return note('It’s back on', [`${what} is back on${f.date ? ' for ' + f.date : ''}. Are you still free, and is the price the same? Please write back so I know.`]);
  }
  if (m === 'where') {
    // A text, on the day.
    return { subject: 'Are you on your way?', body: `Hi${greet ? ' ' + greet : ''}${f.host ? `, it’s ${f.host}` : ''}. ${arrival ? `You were due at ${arrival}. ` : ''}Are you on your way? What time will you get here? Please call me if anything is wrong.`, notice: null };
  }
  if (m === 'problem') {
    return note('Something isn’t right', [w.thing ? `Something isn’t right with ${w.thing} for ${about}.` : `Something isn’t right for ${about}.`, 'What can you do about it, and by when?']);
  }
  if (m === 'cancel') {
    return beside(note(f.date ? `Canceling ${f.date}` : 'Canceling', [`I need to cancel our booking for ${about}.${paid ? ` I paid you ${formatMoney(paid, { estimate: true })}.` : ''}`,
      paid ? 'Could you tell me what I still owe, what comes back to me, and when?' : 'Could you tell me what I owe, if anything?', 'Please write back so I know you have this.']),
    ['Read what you signed first. It may say how to cancel and what you owe.', paid ? `You have paid ${formatMoney(paid, { estimate: true })}.` : '', str(v.cancelTerms) ? `Their cancel terms: ${str(v.cancelTerms)}` : '']);
  }
  if (m === 'noShow') {
    const due = arrival ? `You were due at ${arrival}${on} for ${f.what}` : `You were due${on} for ${f.what}`;
    const said = note(f.date ? `${f.date}: nobody came` : 'Nobody came', [`${due}, and nobody came.`, paid ? `I paid you ${formatMoney(paid, { estimate: true })}. Please tell me when it will be returned.` : null, 'Please call me or write back by tomorrow.'], f.host ? ['', f.host] : []);
    return str(v.backup) ? beside(said, [`Your backup: ${str(v.backup)}`]) : said;
  }
  if (m === 'weekBefore') {
    const label = row.time && row.time.label;
    const place = f.home ? f.address || (f.city ? `my home in ${f.city}` : '') : [f.venue, f.city].filter(Boolean).join(', ');
    const have = [
      arrival ? `• ${!label || label === 'Arrives' ? 'You arrive' : label}: ${arrival}` : null,
      f.start ? `• Starts: ${f.start}` : null,
      f.end ? `• Ends: ${f.end}` : null,
      f.count ? `• People: about ${f.count}` : null,
      place ? `• Where: ${place}` : null,
    ].filter(Boolean);
    const qs = arrival && row.time && !questions ? ask.filter((q) => q !== row.time.question) : ask;
    return note(f.date ? `Before ${f.date}` : 'Before the day', [`Here is what I have for ${about}:`, ...have, '', have.length ? 'Is that what you have? Could you also tell me:' : 'Could you tell me:', ...bullets(qs)]);
  }
  if (m === 'thanks') return note('Thank you', [`${w.thanks} ${f.what}.`]);
  return null;
}

// The shell's one door. A kind that gets no hiring messages (rides, an order, a shop, paper) keeps its own note.
const OWN = { time: draftVendorReconfirm, weekBefore: draftVendorReconfirm };
export function vendorDraft(event, vendor, profile, moment) {
  const was = vendorChange(event, vendor);
  if (!NO_HIRING.has(vendorKind(vendor || {}).key) || (EVERY_KIND.has(moment) && (moment !== 'changed' || was))) return vendorMessage({ event, vendor, profile, moment, was });
  return moment === 'balance' ? null : (OWN[moment] || draftVendorOutreach)(event, vendor, profile);   // no balance note for these
}
