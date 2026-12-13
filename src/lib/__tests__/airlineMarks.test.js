import { markFor, marksFor, airlineNames } from '../airlineMarks';
import { parseFlightResults } from '../flightResultsText';
import fs from 'fs'; import path from 'path';

test('names seen in the real copies read as their IATA code', () => {
  const cases = { 'American Airlines': 'AA', American: 'AA', 'United Airlines': 'UA', United: 'UA', Delta: 'DL', Southwest: 'WN', 'Southwest Airlines': 'WN',
    JetBlue: 'B6', jetBlue: 'B6', Frontier: 'F9', 'Frontier Airlines': 'F9', Aeromexico: 'AM', 'Alaska Airlines': 'AS', Alaska: 'AS', Avianca: 'AV', 'Viva Aerobus': 'VB', 'Sun Country': 'SY', Breeze: 'MX' };
  for (const [n, c] of Object.entries(cases)) expect(markFor(n)).toEqual({ code: c, name: n, known: true });
});
test('an unknown airline gets a plain first-letter tile, flagged unknown, never a guessed code', () => {
  expect(markFor('Flybondi')).toEqual({ code: 'F', name: 'Flybondi', known: false });
  expect(markFor('')).toEqual({ code: '', name: '', known: false });
});
test('two airlines are two tiles in order', () => {
  expect(marksFor('Frontier and jetBlue').map((m) => m.code)).toEqual(['F9', 'B6']);
  expect(airlineNames('Frontier Airlines and jetBlue')).toEqual(['Frontier Airlines', 'jetBlue']);
  expect(marksFor('')).toEqual([]);
});
test('every airline in the real copies is known', () => {
  for (const n of ['kayak-bwi-cun.txt', 'kayak-real-owner-paste-1adult.txt', 'skyscanner-bwi-cun.txt']) {
    for (const o of parseFlightResults(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8')).options) for (const m of marksFor(o.airline)) expect(m.known).toBe(true);
  }
});
test('codes are unique per airline in the table', () => {
  const codes = ['American', 'United', 'Delta', 'Southwest', 'JetBlue', 'Frontier', 'Spirit', 'Alaska', 'Aeromexico', 'Avianca', 'Copa', 'Air Canada', 'Volaris', 'Viva Aerobus', 'British Airways', 'Lufthansa', 'Air France', 'KLM', 'Iberia', 'Virgin Atlantic', 'Emirates', 'Qatar Airways', 'Turkish Airlines', 'Allegiant', 'Sun Country', 'Breeze', 'Hawaiian'].map((n) => markFor(n).code);
  expect(new Set(codes).size).toBe(codes.length);
  expect(codes.every((c) => /^[A-Z0-9]{2}$/.test(c))).toBe(true);
});
