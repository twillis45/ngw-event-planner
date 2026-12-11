// Canvas polish on five depth-look pages (?neu=1): Risks, Calendar, Make it yours, Ask, Co-hosts. node:test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const CSS = read('neu-polish.css');

test('the polish css is imported by neu.css; every selector is behind the flag; no colour literal, no :is()', () => {
  assert.match(read('neu.css'), /@import '\.\/neu-polish\.css';/);
  const sels = CSS.split('\n').filter((l) => l.includes('{') && !l.startsWith('/*') && !l.startsWith(' '));
  assert.ok(sels.length > 25);
  for (const l of sels) assert.match(l, /^(\[data-neu\]|\.neu-)/);
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b|rgba?\(|:is\(/);
});

test('Risks: tier rows with a light and the tier at the right, "I’ve covered this" a key; default path unchanged', () => {
  const R = read('RisksPartPage.jsx');
  assert.ok(R.includes('neu-rk-row is-'));
  assert.ok(R.includes("r.sev === 'critical' || r.sev === 'high' ? 'is-needs' : 'is-open'"));
  assert.ok(R.includes("{neu ? neuRows : <PartRows data=\"risks\""));
  assert.ok(R.includes("className={neu ? 'neu-key neu-rk-covered' : 'link'}"));
});

test('Calendar: "+ N more" has its own line (third word), not inside the step', () => {
  const C = read('NeuCalendarRail.jsx');
  assert.ok(C.includes('b.count > 1 ? `+ ${b.count - 1} more` : \'\''));
  assert.ok(!C.includes('b.first + (b.count > 1'));
});

test('Make it yours: step lights and "N to answer", behind the flag', () => {
  const M = read('MeaningPartPage.jsx');
  assert.ok(M.includes('NeuDateKick'));
  assert.ok(M.includes("toAnswer + ' to answer'"));
  assert.ok(M.includes('neu && toAnswer > 0'));
});

test('Ask: suggestions are a 2 x 2 plate of keys under the flag; chevron rows otherwise', () => {
  const H = read('HostShellV2.jsx');
  assert.ok(H.includes('data-neu-ask-keys'));
  assert.ok(H.includes('className="later-row" style={{ width: \'100%\''));
  assert.match(CSS, /\.neu-ak-keys\{[^}]*grid-template-columns:1fr 1fr/);
});

test('Co-hosts: never blank; says what they are and how to add; sign-in key only when sign-in exists; no fake co-hosts', () => {
  const S = read('CohostsSheet.jsx');
  assert.ok(S.includes("if (!isCohostApiConfigured()) return neuIsOn() && !isCohost ? <NeuCohostsIntro"));
  assert.ok(S.includes('data-signin-from-sheet onClick={onSignIn}'));
  assert.ok(S.includes('{!signedIn && onSignIn ?'));
  assert.ok(S.includes('How it works'));
  const intro = S.slice(S.indexOf('function NeuCohostsIntro'), S.indexOf('// The strong headline'));
  assert.doesNotMatch(intro, /@|example\.com|jordan/i);
});
