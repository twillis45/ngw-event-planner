// ─── NO PARTY WORDS ON A TRIP (owner 12/15/2026: "make sure copy is correct for each workflow, looking for leakage") ───
// Walks every reachable screen of a Couples Trip and a Group Trip (the Next step, Your plan, every door's page, with aria-labels and placeholders) at 1440x900 and
// 390x844 and asserts none of hostv2/e2e/tripCopyTerms.json's banned terms appears for that kind of trip, and that the required trip words are on Your plan.
// RED-PROOF: TRIP_LEAK_PROOF=1 adds a party word to the page after it loads and expects this spec to fail on it (the proof test below).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { TRIP_SEEDS } from './tripWorkflowsSeeds.mjs';
import { VPS, boot, walkTrip } from './tripWalkKit.mjs';

const TERMS = JSON.parse(fs.readFileSync(new URL('./tripCopyTerms.json', import.meta.url), 'utf8'));
const kindOf = (type) => Object.keys(TERMS.kinds).find((k) => TERMS.kinds[k].includes(type));
export const leaksIn = (kind, text) => TERMS.banned.filter((b) => b.kinds.includes(kind)).flatMap((b) => {
  const m = text.match(new RegExp(b.re, 'i')); return m ? [{ id: b.id, hit: m[0].trim().slice(0, 40), why: b.why }] : [];
});

for (const type of ['Couples Trip', 'Group Trip']) for (const vp of VPS) {
  test(`${type}, ${vp.width}: no party word on any screen, and the trip words are there`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== 'desktop');
    test.setTimeout(300_000);
    const kind = kindOf(type);
    const { ctx, page } = await boot(browser, TRIP_SEEDS[type], vp, 'dark');
    const screens = {};
    await walkTrip(page, { onScreen: async (name, text) => { screens[name] = text; } });
    const leaks = Object.entries(screens).flatMap(([name, text]) => leaksIn(kind, text).map((l) => `${name}: ${l.id} "${l.hit}" (${l.why})`));
    expect(Object.keys(screens).length, 'walked the screens').toBeGreaterThan(8);
    for (const r of TERMS.required.filter((x) => x.kinds.includes(kind))) for (const t of r.terms) expect(screens[r.screen] || '', `${r.screen} says ${t}`).toContain(t);
    expect(leaks, 'party words on a trip').toEqual([]);
    await ctx.close();
  });
}

test('red-proof: a party word on a trip screen is caught by the list', () => {
  expect(leaksIn('pair', 'Scan to RSVP for the party').map((l) => l.id)).toEqual(expect.arrayContaining(['rsvp', 'party']));
  expect(leaksIn('pair', 'Guests: the replies are in').map((l) => l.id)).toEqual(expect.arrayContaining(['guests-pair', 'replies-pair']));
  expect(leaksIn('group', 'The replies are in')).toEqual([]);    // a group trip may say guests
  // the "invite others" carve-out (a co-host power) must not hide a real leak: only that phrase is spared, an invitation to anyone is still caught
  expect(leaksIn('pair', 'They can’t delete it or invite others')).toEqual([]);
  expect(leaksIn('pair', 'Invite others to your trip with this link').map((l) => l.id)).toEqual(['invite-pair']);
  expect(leaksIn('pair', 'Send the invite. They can invite others').map((l) => l.id)).toEqual(['invite-pair']);
  expect(leaksIn('pair', 'Seat your guests').map((l) => l.id)).toEqual(expect.arrayContaining(['seat-guests']));
  expect(leaksIn('group', '1\nvendors').map((l) => l.id)).toEqual(['vendors-count']);
  expect(leaksIn('group', 'Final headcount still not locked 3 days out').map((l) => l.id)).toEqual(['headcount-locked']);
  expect(leaksIn('pair', 'Where you’re going, Bookings and the two of you')).toEqual([]);
});
