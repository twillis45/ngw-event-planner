// ─── ONE PARTS COUNTER (hero re-score of 6322a30bf, item 1; dead-ends audit R4 F-R4-2) ───
// The late-rows screen said "Plan parts 9 of 9" (the strip) over an open vendor conflict, and the catering-count ask said the same. The Vendors part of the
// plan ledger (lib/phaseProgress) read the vendor rows' status only, never the two asks the hero ranks first. One source now: the ledger reads the same
// raiser and the same drift rule the hero reads, and every parts figure on the screen reads the one ribbon.
// Per seed, at 1440 and 1180: every visible "N of M" PARTS figure (the "Plan parts · N of M basics set" line, the strip under the key, its aria-label, "All N set")
// is read from the page and they must all agree; where the seed leaves an ask open the count must be below the total; where nothing is open it says all.
// Since 12/18/2026 (one progress bar, e2e/oneProgressBarOnNextStep.spec.mjs) the strip under the key is drawn on the PHONE only: at 1440 and 1180 the bar above the card (the "Plan parts · N of M" line) is the one figure,
// so the strip's reads below simply find nothing there. They stay so a strip that comes back, or a figure that drifts, is still caught.
// The "8 of 8 confirmed" pill-note on that screen is the guests pillar (confirmed guests of guests), not a parts figure, and is drawn hidden here: it is not read.
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const quiet = (over = {}) => ({
  id: 'one-count', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  ...over,
});
const CLASH = [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })];
// open: an ask is open, so the count must be below the total. Names are the hero's own ask, so a case cannot pass by asking something else.
const SEEDS = [
  { k: 'late-rows', ev: quiet({ vendors: CLASH }), lead: 10, ask: /^Confirm early access or adjust arrival time\.$/, open: true },
  { k: 'vendor-conflict', ev: quiet({ vendors: CLASH }), lead: 20, ask: /^Confirm early access or adjust arrival time\.$/, open: true },
  { k: 'catering-count', ev: quiet({ catererCount: 30, vendors: [vend('v1', 'Catering', 'Booked')] }), lead: 20, ask: /^Fix the catering count\.$/, open: true },
  // the re-score of ebc0ba4d5: a clean vendor plan 10 and 20 days out has no ask but 14 and 3 late rows; the strip said "9 of 9" and the aside "Nothing else is waiting"
  { k: 'late-10', ev: quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '13:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] }), lead: 10, ask: /^$/, open: true },
  { k: 'late-20', ev: quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '13:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] }), lead: 20, ask: /^$/, open: true },
  { k: 'seat', ev: quiet({ guests: guests(8, 'Yes') }), lead: 60, ask: /^Seat your guests\.$/, open: true },
];
const VPS = [{ n: '1440x900', w: 1440, h: 900, touch: false }, { n: '1180x820', w: 1180, h: 820, touch: true }];

const read = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && !e.closest('[inert],[aria-hidden="true"]'); };
  const T = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const figs = [];
  const add = (src, d, t) => figs.push({ src, n: d + '/' + t });
  for (const e of document.querySelectorAll('.neu-dn-line')) if (vis(e)) { const m = /Plan parts\s*·\s*(\d+) of (\d+)/.exec(T(e)); if (m) add('line', m[1], m[2]); }
  for (const e of document.querySelectorAll('.neu-strip')) if (vis(e)) {
    const n = e.querySelector('.neu-strip-n'); const m = n && /(\d+) of (\d+)/.exec(T(n)); if (m) add('strip', m[1], m[2]);
    const all = e.querySelector('.neu-strip-all'); const a = all && /All (\d+) set/.exec(T(all)); if (a) add('strip-all', a[1], a[1]);
    const l = /Plan parts: (\d+) of (\d+) (?:set|handled)/.exec(e.getAttribute('aria-label') || ''); if (l) add('strip-label', l[1], l[2]);
  }
  // any other visible text that calls an "N of M" parts or handled
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd;
  while ((nd = w.nextNode())) { const el = nd.parentElement; if (!el || el.closest('.neu-dn-line,.neu-strip')) continue; const m = /(\d+) of (\d+) (?:plan )?parts?\b|(\d+) of (\d+) (?:basics set|handled)/.exec(nd.textContent); if (m && vis(el)) add('text:' + nd.textContent.trim().slice(0, 50), m[1] || m[3], m[2] || m[4]); }
  const body = T(document.body);
  return { figs, ask: (document.querySelector('h2.ask') || {}).textContent || '', late: [...body.matchAll(/(\d+) late/g)].map((m) => +m[1]), allDone: /All \d+ set/.test([...document.querySelectorAll('.neu-strip-all')].filter(vis).map(T).join(' ')), nothingElse: [...document.querySelectorAll('[data-shell-empty]')].filter(vis).map(T).join(' ') };
});

for (const vp of VPS) for (const c of SEEDS) test(`${c.k} ${vp.n}: every parts figure reads the one count`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await newPage(browser, vp);
  try {
    const e = { ...c.ev, date: addDays(TODAY, c.lead) };
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
    }, e);
    await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1'); await settled(page); await page.waitForTimeout(800);
    const r = await read(page);
    expect(r.ask, 'the seed reaches the ask this case is about').toMatch(c.ask);
    const distinct = [...new Set(r.figs.map((f) => f.n))];
    expect(distinct.length, 'every parts figure on the screen is one count: ' + JSON.stringify(r.figs)).toBeLessThanOrEqual(1);
    // an ask leads or rows are late: the count is under the total, or not claimed at all (never "9 of 9", never a green "All N set")
    for (const n of distinct) { const [d, t] = n.split('/').map(Number); if (c.open) expect(d, `"${r.ask}" / ${r.late} late, so the plan cannot read ${d} of ${t} set`).toBeLessThan(t); }
    if (c.open) expect(r.allDone, 'no green "All N set" row over an open ask or late rows').toBe(false);
    // the aside reads the same late count the Calendar says
    if (r.late.length && Math.max(...r.late) > 0) expect(r.nothingElse, `the Calendar says ${Math.max(...r.late)} late, so the aside cannot say nothing else is waiting`).not.toMatch(/Nothing else is waiting/);
  } finally { await ctx.close(); }
});
