// target: 'guests' opens the headcount counter on the Next step card, so only a step whose
// work is the headcount may declare it. Birthday's two helper steps showed "Lock 12 in"
// (re-review of push3, 12/31/2026).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(__dirname, '..', 'playbooks');
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory()
  ? (e.name === '__tests__' ? [] : files(path.join(dir, e.name)))
  : (e.name.endsWith('.js') ? [path.join(dir, e.name)] : [])));
// Step rows only: a risk row (r_, r-) has no Next step card.
const declared = () => files(ROOT).flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/id: '([^']+)'(?:(?!id: ')[^\n])*?target: 'guests'/g)]
  .filter((m) => !/^r[-_]/.test(m[1]))
  .map((m) => `${path.relative(ROOT, f).split(path.sep).join('/')}:${m[1]}`)).sort();

// The rows that declared it on 12/31/2026, not yet sorted into counts and the rest. It only shrinks.
const KNOWN_COUNTER_STEPS = [
  'data/bachelorParty.js:t_collect',
  'data/birthday.js:t_after_bestshots',
  'data/clientDinner.js:t_av',
  'data/clientDinner.js:t_confirm',
  'data/clientDinner.js:t_guestlist',
  'data/conference.js:t_guarantee',
  'data/crabFeast.js:t_count',
  'data/crawfishBoil.js:t_count',
  'data/fishFry.js:t_count',
  'data/friendsgiving.js:t_confirm',
  'data/friendsgiving.js:t_order_prepared',
  'data/fundraiserGala.js:t_access_ask',
  'data/fundraiserGala.js:t_donordata',
  'data/groupTrip.js:t_commit',
  'data/holidayParty.js:t_nametags',
  'data/kwanzaaGathering.js:t_confirm',
  'data/lowCountryBoil.js:t_count',
  'data/newYearsEveParty.js:t_headcount',
  'data/newYearsEveParty.js:t_neighbors',
  'data/repast.js:t_memory',
  'data/retirementParty.js:t_book_chase',
  'data/retirementParty.js:t_speakers',
  'data/retirementParty.js:t_surprise_guest',
  'data/reunion.js:t-book-catering',
  'data/reunion.js:t-costshare-deadline',
  'data/reunion.js:t-costshare-ledger',
  'data/reunion.js:t-list-households',
  'data/reunion.js:t-nametags',
  'data/reunion.js:t-photo-send',
  'data/reunion.js:t-shirt-sizes',
  'data/reunion.js:t-tell-food',
  'data/reunion.js:t-update-roster',
  'data/sundayDinner.js:t-headcount',
  'data/sundayDinner.js:t-set-table',
  'data/sweet16.js:t_guestlist',
  'data/teamRetreat.js:t_purpose',
  'data/teamRetreat.js:t_setup',
  'data/thanksgivingHosting.js:t_guestroom',
  'data/thanksgivingHosting.js:t_headcount',
  'data/vowRenewal.js:t_guestbook',
  'data/watchParty.js:t_combat_maincard',
  'data/watchParty.js:t_derby_attire',
  'data/watchParty.js:t_stream',
  'data/watchParty.js:t_wimbledon_whites',
  'data/wedding.js:t_after_giftlog',
  'index.js:dest_t_health',
  'index.js:intl_t_passport',
];

test('no step newly opens the headcount counter, and a fixed one leaves the list', () => {
  expect(declared()).toEqual(KNOWN_COUNTER_STEPS);
});
