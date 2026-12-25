// The client's helper resolver reads the SAME table the server's test reads (backend/tests/data/helper_resolve_cases.json),
// so the two cannot drift (review HP M2: "Jordan Blake" keyed to "Jordan Avery" on the server only).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { deriveHelperResponsibilities } from '../../src/lib/helperResponsibility.js';

const T = JSON.parse(fs.readFileSync(new URL('../../backend/tests/data/helper_resolve_cases.json', import.meta.url), 'utf8'));

describe('the client resolves like the table the server resolves by', () => {
  for (const c of T.cases) {
    it(c.why, () => {
      const ev = { id: 'x', guests: T.guests, timeline: [{ id: 'h1', task: 'Runs the welcome table', owner: c.owner, ...(c.guestId ? { guestId: c.guestId } : {}), done: false, week: 'Day of', leadDays: 0, category: 'event-day' }] };
      expect(deriveHelperResponsibilities(ev).helpers[0].guestId).toBe(c.expect);
    });
  }
});
