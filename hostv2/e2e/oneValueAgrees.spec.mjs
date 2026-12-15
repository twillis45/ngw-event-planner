// ─── ONE VALUE ON EVERY SURFACE: the classes that agree today, held (single-source sweep, 12/15/2026) ───
// Owner: "remember single sources. we shouldn't be pulling the same answers from different places."
// docs/audits/2026-12-15_SINGLE_SOURCE_SWEEP.md section 2 reads every statement of a fact from every shell view. These are the classes
// that came back clean, so they are pinned: if a surface starts deriving its own answer, one of these goes red naming the surface.
// Expected values come from the seed and the pinned clock (cookout: 12 guests, 7 yes and 5 pending, the day is Fri Dec 18, today Mon Dec 14,
// so 4 days out, and the engine reads exactly one step late), never from a screen. Reads text only (e2e/oneValueKit.mjs).
// Local e2e build only; made-up plan (@example.com); nothing is sent or bought.
import { test, expect, settled, goToStage } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { harvest, sameEverywhere } from './oneValueKit.mjs';

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const EV = { id: 'ova-cookout', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2026-12-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
const SEED = { daysOut: 4, dayOfMonth: '18', yes: 7, pending: 5, late: 1 };
const VPS = { D: { name: '1440x900', w: 1440, h: 900, touch: false }, IL: { name: '1180x820', w: 1180, h: 820, touch: true },
  IP: { name: '820x1180', w: 820, h: 1180, touch: true }, P: { name: '390x844', w: 390, h: 844, touch: true, mobile: true } };
const LOOKS = { dark: '?elegant=1&neu=1&theme=dark&noanalytics=1', default: '?noanalytics=1' };
const VIEWS = ['Next step', 'Your plan', 'The Day', 'After'];
const num = (s) => Number((/\d+/.exec(s) || [NaN])[0]);

for (const [vk, vp] of Object.entries(VPS)) for (const [lk, q] of Object.entries(LOOKS)) {
  test(`${vk} ${vp.name} ${lk}: days out, the day's date, guest counts and the late count read the seed on every view`, async ({ browser }) => {
    test.setTimeout(150_000);
    const { ctx, page } = await newPage(browser, vp);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
    }, EV);
    await page.goto(q); await settled(page);
    const bad = []; let stated = 0;
    for (const v of VIEWS) {
      await goToStage(page, v, { timeout: 6000 }); await page.waitForTimeout(500); await settled(page);
      const { hits } = await harvest(page);
      const at = (h) => `${v} / ${h.surface}: "${h.text}"`;
      for (const h of hits) {
        if (h.fact === 'daysUntil') { stated++; if (num(h.value) !== SEED.daysOut) bad.push('days out ' + at(h) + ' (seed says ' + SEED.daysOut + ')'); }
        // the rail's Calendar lists other days (today, a step's date); only a statement of the DAY itself is held
        if (h.fact === 'dateWord' && !/data-vp-rail/.test(h.surface) && /Dec(?:ember)?\s+\d+/.test(h.value)) { stated++; if (!new RegExp('\\b' + SEED.dayOfMonth + '\\b').test(h.value)) bad.push('the day ' + at(h)); }
        if (h.fact === 'guests') {
          const t = h.text;
          const yes = /\b(\d+)\s+(?:coming|confirmed)\b/i.exec(t); if (yes) { stated++; if (Number(yes[1]) !== SEED.yes) bad.push('yes count ' + at(h) + ' (seed says ' + SEED.yes + ')'); }
          const pend = /\b(\d+)\s+(?:haven.t replied|replies)\b/i.exec(t); if (pend) { stated++; if (Number(pend[1]) !== SEED.pending) bad.push('pending count ' + at(h) + ' (seed says ' + SEED.pending + ')'); }
        }
        if (h.fact === 'late') { stated++; if (num(h.value) !== SEED.late) bad.push('late count ' + at(h) + ' (seed says ' + SEED.late + ')'); }
      }
      // and on any one screen the late statements agree with each other, whatever the seed says
      const l = sameEverywhere(hits, 'late'); if (!l.agrees) bad.push('late disagrees on ' + v + ': ' + JSON.stringify(l.bySurface));
    }
    expect(stated, 'the screens stated these facts at all (a clean pass on nothing is not a pass)').toBeGreaterThan(8);
    expect(bad, 'every statement reads the seed').toEqual([]);
    await ctx.close();
  });
}
