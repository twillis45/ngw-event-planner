// Both flight pickers read the one airline list (src/lib/companyContacts AIRLINE_CHOICES). Spirit ceased 5/2/2026.
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

for (const f of ['FlightsCockpit.jsx', 'TripFlights.jsx']) {
  test(f + ' reads the one airline list', () => {
    const src = readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
    expect(src).toMatch(/AIRLINE_CHOICES[^;]*from '@app\/lib\/companyContacts'/);
    expect(src).not.toMatch(/\[\s*'American',\s*'Delta'|'Spirit'/);
  });
}
