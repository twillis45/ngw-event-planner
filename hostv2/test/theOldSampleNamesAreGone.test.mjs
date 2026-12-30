// The demo plan was written from a real brief. Its old names and street must not come back anywhere in the source.
// They are held as hashes, so this file does not repeat them. src/App.js is frozen and left out (reported to the owner).
import { test, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PAIRS = new Set(['7a6c5141a449f4186cc131aecaf935fd961725c01c862477606b617bf992c196', '97b8eba1f48b3cb6a826dfd948302154517d50011e6c00ab00105798cda79d2e', '2a3b858af800cc5ef1f14ae393c383b75eb0748bedf19bcaf22c80831bcd6dd7']);
const WORDS = new Set(['2f6dd74c97c1613c513bfd84fa3ca7da50bbdee0b912a9a56303bd376c782064', '0e4e2a4c4dd7fc94f6f1dd9aed8db7e71d3f08dc6c29f69e856af2bf1161f033']);
const SKIP = /^src\/App\.js$|usCitiesFull|airportsWorld|\.(png|jpe?g|gif|webp|woff2?|ttf|ico|mp4|mov|zip)$/i;
const hash = (s) => createHash('sha256').update(s).digest('hex');

test('no source file carries an old sample name or street', () => {
  const files = execFileSync('git', ['ls-files', '-z', '--', 'src', 'hostv2', 'backend', 'scripts', 'docs', 'handoff'], { cwd: ROOT, maxBuffer: 1 << 26 })
    .toString().split('\0').filter((f) => f && !SKIP.test(f));
  const seen = new Map();
  const is = (set, s) => { if (!seen.has(s)) seen.set(s, hash(s)); return set.has(seen.get(s)); };
  const bad = [];
  for (const f of files) {
    let text; try { text = readFileSync(ROOT + f, 'utf8'); } catch { continue; }   // left out of a sparse checkout
    const w = text.toLowerCase().match(/[a-z]+/g) || [];
    if (w.some((x, i) => is(WORDS, x) || (i && is(PAIRS, w[i - 1] + ' ' + x)))) bad.push(f);
  }
  expect(files.length).toBeGreaterThan(500);
  expect(bad).toEqual([]);
}, 60000);
