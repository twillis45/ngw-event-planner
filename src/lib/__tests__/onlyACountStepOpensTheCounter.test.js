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

// The steps whose work is the headcount (sorted 12/31/2026).
const KNOWN_COUNTER_STEPS = [
  'data/bachelorParty.js:t_collect',
  'data/conference.js:t_guarantee',
  'data/crabFeast.js:t_count',
  'data/crawfishBoil.js:t_count',
  'data/fishFry.js:t_count',
  'data/friendsgiving.js:t_confirm',
  'data/kwanzaaGathering.js:t_confirm',
  'data/lowCountryBoil.js:t_count',
  'data/newYearsEveParty.js:t_headcount',
  'data/sundayDinner.js:t-headcount',
  'data/thanksgivingHosting.js:t_headcount',
  'data/watchParty.js:t_stream',
];

test('no step newly opens the headcount counter, and a fixed one leaves the list', () => {
  expect(declared()).toEqual(KNOWN_COUNTER_STEPS);
});
