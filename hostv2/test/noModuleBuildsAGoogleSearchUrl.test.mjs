// ─── NO MODULE BUILDS A GOOGLE SEARCH OR TRAVEL URL (owner rulings 12/14 and 12/15/2026: no lodging lookup; flights are a licensed lookup (Duffel) only; no Google scraping) ───
// A search URL standing in for a company contact, a flight or a stay is a lookup by another name. Maps, calendar, voice and meet links are a different thing (they
// open a place or an event the host already has) and are not counted. The four modules below predate the ruling: each is grandfathered at today's count, the number
// can only fall, and a new module or a higher count fails here naming the file. Open (b), not removed in this round: cvbIntel.js and stepTarget.js (the visitors-bureau
// finder), flightSearch.js (the Google Flights door), lodgingIntel.js (the Google hotel door); each is a host-facing link whose replacement is an owner decision.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BANNED = /google\.com\/(?:search|travel)\b/g;
export const GRANDFATHERED = { 'src/lib/cvbIntel.js': 1, 'src/lib/stepTarget.js': 1, 'src/lib/flightSearch.js': 1, 'src/lib/lodgingIntel.js': 2 };

export const scan = (roots = ['src', 'hostv2/src']) => {
  const found = {};
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '__tests__') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|jsx|mjs)$/.test(e.name)) { const n = (fs.readFileSync(p, 'utf8').match(BANNED) || []).length; if (n) found[path.relative(REPO, p)] = n; }
  } };
  for (const r of roots) walk(path.join(REPO, r));
  return found;
};
export const over = (found) => Object.entries(found).filter(([f, n]) => n > (GRANDFATHERED[f] || 0)).map(([f, n]) => `${f}: ${n} (allowed ${GRANDFATHERED[f] || 0})`);

describe('no module builds a google.com search or travel URL', () => {
  it('today every one is grandfathered and none grew', () => { expect(over(scan())).toEqual([]); });
  it('(premise) the scan sees the grandfathered builders', () => { for (const f of Object.keys(GRANDFATHERED)) expect(scan()[f], f).toBeGreaterThan(0); });
  it('red-proof: a new builder, or a second one in a grandfathered file, is caught', () => {
    expect(over({ ...scan(), 'src/lib/newThing.js': 1 })).toEqual(['src/lib/newThing.js: 1 (allowed 0)']);
    expect(over({ ...scan(), 'src/lib/cvbIntel.js': 2 })).toEqual(['src/lib/cvbIntel.js: 2 (allowed 1)']);
  });
});
