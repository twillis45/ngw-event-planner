import fs from 'fs'; import path from 'path';
import { logoFor, logoUrl } from '../airlineLogos';

const dir = path.join(__dirname, '..', '..', '..', 'hostv2', 'public', 'airline-logos');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));

test('every file the manifest lists exists, and every byIata code points at a listed file', () => {
  manifest.entries.forEach((e) => expect(fs.existsSync(path.join(dir, e.slug + '.svg'))).toBe(true));
  const slugs = new Set(manifest.entries.map((e) => e.slug));
  Object.values(manifest.byIata).forEach((s) => expect(slugs.has(s)).toBe(true));
});
test('a code with a logo resolves, a code without one does not', () => {
  expect(logoFor('AA')).toEqual({ slug: 'american-airlines', variant: expect.stringMatching(/^(icon|logo)$/) });
  expect(logoFor('NK')).toBeNull();
  expect(logoFor('SY')).toBeNull();
  expect(logoFor('SL')).toBeNull();
  expect(logoFor('Q')).toBeNull();                      // a first-letter tile is not a code
  expect(logoFor('AA', {})).toBeNull();
});
test('the three source collisions resolve as the manifest says', () => {
  expect(logoFor('AS').slug).toBe('alaska-airlines');
  expect(logoFor('AV').slug).toBe('avianca');
  expect(logoFor('HA').slug).toBe('hawaiian-airlines');
});
test('of the app\'s own airline table only Spirit and Sun Country lack a logo', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'airlineMarks.js'), 'utf8');
  const codes = [...src.matchAll(/\b([A-Z0-9]{2}): \[/g)].map((m) => m[1]);
  expect(codes.length).toBeGreaterThanOrEqual(27);
  expect(codes.filter((c) => !logoFor(c)).sort()).toEqual(['NK', 'SY']);
});
test('the address is the app\'s own, under any base', () => {
  expect(logoUrl('alaska-airlines', '/hostv2-next/')).toBe('/hostv2-next/airline-logos/alaska-airlines.svg');
  expect(logoUrl('alaska-airlines', './')).toBe('./airline-logos/alaska-airlines.svg');
  expect(logoUrl('alaska-airlines', '/hostv2-next')).toBe('/hostv2-next/airline-logos/alaska-airlines.svg');
});
