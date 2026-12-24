// A time SHE said ("cookout at 5") is hers on the Date part page too: the card reads the one reader (startTimeReading) and does not say "We set this one, not you" over her own number (Opus round 4, P2-b).
import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(fileURLToPath(new URL('../src/DatePartPage.jsx', import.meta.url)), 'utf8');
describe('DatePartPage: a time she said', () => {
  test('reads the one reader', () => { expect(src).toMatch(/import \{ startTimeReading \} from '@app\/lib\/startTimeFieldsToPersist'/); expect(src).toMatch(/startTimeReading\(event\)/); });
  test('the "We set this one, not you" kicker is only for a time we chose', () => { expect(src).toMatch(/unsure && !saidByHer \? 'We set this one, not you'/); });
});
