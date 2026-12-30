// ─── EVERY PLACE INPUT SAVES ITS ZIP: THE SHELL'S WIRING (owner, 12/3/2026) ──
// The behavior is executed in jest against the lib each input calls
// (src/lib/__tests__/everyPlaceInputSavesItsZip.test.js) and rendered in
// hostv2/e2e/everyPlaceInputSavesItsZip.spec.mjs. This pins the one thing only
// the source can show: each input in the shell goes through that lib, and none
// keeps a private copy of the ZIP rule.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SHELL = fs.readFileSync(path.join(here, '..', 'src', 'HostShellV2.jsx'), 'utf8');

describe('every place input in the shell routes through the one ZIP reader', () => {
  it('the venue picker hands what the host typed to setVenue (a typed ZIP wins)', () => {
    expect(/setVenue\(event, \{ resolved: pendingPick, typed: v \}\)/.test(SHELL)).toBe(true);
  });
  it('both venueAddress AddressFields keep the whole pick and save through addressPickFields', () => {
    expect((SHELL.match(/addressPickFields\(event, /g) || []).length).toBe(2);
    expect(/onPick=\{sg => setAddressDraft\(sg\.label\)\}/.test(SHELL)).toBe(false);
    expect(/onPick=\{sg => setPlaceNoteDraft\(sg\.label\)\}/.test(SHELL)).toBe(false);
  });
  it('the city chips save through townChipFields', () => {
    expect(/const parsed = townChipFields\(c\)/.test(SHELL)).toBe(true);
  });
  it('the shell parses no ZIP of its own on a save path', () => {
    expect(/parsed\.zip \? \{ venueCity: parsed\.zip \}/.test(SHELL)).toBe(false);
  });
  // The lodging cockpit's "Save the venue" field (LodgingCockpit VenueInPlace) wrote `{ venue: text }` straight
  // to the plan, so a typed address lost its ZIP. It saves through typedPlaceEdit, the one rule every typed place uses.
  it('the lodging cockpit venue field saves through typedPlaceEdit, not a bare { venue }', () => {
    const LODGE = fs.readFileSync(path.join(here, '..', 'src', 'LodgingCockpit.jsx'), 'utf8');
    expect(/patch\(\{ venue: t \}\)/.test(LODGE)).toBe(false);
    expect(/typedPlaceEdit\(event, t\)/.test(LODGE)).toBe(true);
  });
  // A pick with no postcode asks Nominatim's /reverse once (lib/addressLookup pickWithZip; jest
  // aPickWithNoZipAsksOnce, rendered in the e2e spec). Each of the three pick inputs asks through that one
  // function; the one search (lib/addressLookup findPlaces, 12/30/2026) notes its calls so the reverse keeps the
  // one-a-second gap (jest aShortNameIsFoundInTheTownFirst measures it); nothing else fetches /reverse.
  it('the venue picker and both AddressFields ask through pickWithZip, and the search notes its calls', () => {
    expect((SHELL.match(/pickWithZip\(sug\)/g) || []).length).toBe(1);
    expect((SHELL.match(/zipForPick\(sg, set(AddressPick|PlaceNotePick)\)/g) || []).length).toBe(2);
    expect(SHELL).toContain('findPlaces(q, ');
    expect(SHELL).not.toContain('openstreetmap.org/search');   // no second search path that would skip the note
    expect(/nominatim\.openstreetmap\.org\/reverse/.test(SHELL)).toBe(false);   // the one /reverse URL lives in lib/addressLookup
  });
  it('no typed-address path asks: pickWithZip is not in typedPlaceEdit, townFieldsToPersist or venueFor', () => {
    for (const f of ['typedPlaceEdit', 'townFieldsToPersist', 'venueFor', 'placeZip']) {
      const src = fs.readFileSync(path.join(here, '..', '..', 'src', 'lib', f + '.js'), 'utf8');
      expect(/pickWithZip|\/reverse/.test(src), f).toBe(false);
    }
  });
});
