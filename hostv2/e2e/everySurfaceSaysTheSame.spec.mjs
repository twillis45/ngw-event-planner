// ─── DEFINITION 7, "two sources for one fact" (owner 12/15/2026: "remember single sources. we shouldn't be pulling the same answers from different places.") ───
// The same fact, read from every surface that shows it, must be one value. Three facts, measured at 1440x900, 1180x820, 820x1180 and 390x844 on the
// seat seed (8 confirmed guests, none seated, everything else answered):
//   S1 DOORS: a door's one-word key on Next step's rail grid is the same word as its key on the Your plan page (rail "Space" vs plan "Space & helpers";
//      cause: neuMode.js keyWord() maps the label, then HostShellV2 re-splits the result on " & " at the rail and the plan page, two derivations of one label).
//   S2 COUNT: the "Plan parts · N of M basics set" strip on Next step and the "N of M sections done" line on Your plan are two counts of two things
//   (basics set vs sections done); each states its own unit noun and they are not forced to agree (owner 12/17/2026).
//   S3 NEXT: the Next-up pointer on Your plan is the surface the hero's ask routes to (hero "Seat your guests." vs pointer "Venue").
// Expected values come from the seed (the ask is Seat your guests, its door is Seats), never from the screen. Local e2e build only; made-up plan.
// RED-PROOF: all three fail on origin/neu-preview (the faults are real; another branch, neu-one-plan-list, is fixing S1 and S3); S1 also has a
// source check (no second derivation after keyWord()) that fails the same way.
import fs from 'node:fs';
import { test, expect, settled, openShellMenu, unfoldYourPlanMore } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const EV = { id: 'one-source', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: Array.from({ length: 8 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: 'Yes', email: 'g' + i + '@example.com' })), vendors: [], budget: [], timeline: [], totalBudget: 1200,
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
const VPS = [{ n: '1440x900', w: 1440, h: 900, touch: false }, { n: '1180x820', w: 1180, h: 820, touch: true }, { n: '820x1180', w: 820, h: 1180, touch: true }, { n: '390x844', w: 390, h: 844, touch: true, mobile: true }];

const read = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[inert]'); };
  const T = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
  const keys = [...document.querySelectorAll('.neu-yp-key')].filter(vis).map((e) => e.textContent.trim());
  const strip = (/Plan parts\s*(?:·\s*)?(?:(\d+) of (\d+) basics set|All (\d+) set)/.exec(T(document.body)) || [])[0] || '';
  const sections = (/(\d+) of (\d+) sections done/.exec(T(document.body)) || [])[0] || '';
  const ask = ((document.querySelector('h2.ask') || {}).textContent || '').trim();
  const side = [...document.querySelectorAll('.srail [data-settings-key]')].filter(vis).map(T);
  return { keys, side, strip, sections, ask, view: ((document.querySelector('.board') || {}).dataset || {}).shellView || '' };
});

for (const vp of VPS) test(`${vp.n}: one source for the doors, the count and the next step`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await newPage(browser, vp);
  try {
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript(([e]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
    }, [EV]);
    await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1'); await settled(page); await page.waitForTimeout(800);
    await openShellMenu(page);   // owner 12/26/2026, "Approve the quiet iPad version": upright, the places, the count and the doors are behind the menu button
    const next = await read(page);
    expect(next.ask, 'the seed asks for seats').toBe('Seat your guests.');
    await page.locator('[data-shell-tab="plan"],[data-shell-place="plan"]').first().click(); await page.waitForTimeout(900);
    await unfoldYourPlanMore(page, 8000); await page.waitForTimeout(400);   // Your plan folds its last keys under More; every one is read
    const plan = await read(page);
    const problems = [];
    // S1: every key the rail grid shows is the same word on the plan page (only where the rail grid is drawn: desktop and landscape iPad)
    // Owner 12/26/2026, "Build the compact grid": beside the sidebar Your plan draws no Settings key, because the sidebar already has it. That one word
    // is accounted for only where the sidebar really shows it on Your plan; without a sidebar every rail key, Settings included, must be on the page.
    for (const k of next.keys) if (!plan.keys.includes(k) && !plan.side.includes(k)) problems.push(`S1 door key "${k}" on Next step is not "${k}" on Your plan (plan page keys: ${plan.keys.join(', ')})`);
    // S2: two counts of two different things, each saying its own unit (owner 12/17/2026: do not force them to agree).
    // The strip counts the plan's BASICS that are set (presence of a stored value); Your plan counts SECTIONS whose page steps are all done.
    // Neither may borrow the other's noun, and neither may say "handled" for a presence test.
    if (!next.strip) problems.push('S2 unit: Next step shows no "Plan parts · N of M basics set" line');
    if (!plan.sections) problems.push('S2 unit: Your plan shows no "N of M sections done" line');
    if (next.strip && /handled/i.test(next.strip)) problems.push(`S2 unit: Next step says "${next.strip}" (a presence test is "set", not "handled")`);
    // S3: the Next-up pointer names where the hero's ask goes (Seats), not another door
    const nextUp = await page.evaluate(() => [...document.querySelectorAll('[data-yp-next],[data-next-up],.yp-next,.neu-yp-next,[data-yp-section].is-next,[data-yp-section][aria-current]')].map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60)));
    const keyOn = await page.evaluate(() => [...document.querySelectorAll('.neu-yp-key')].filter((e) => { const k = e.closest('button'); return k && (k.classList.contains('on') || k.getAttribute('aria-current')); }).map((e) => e.textContent.trim()));
    const pointer = [...nextUp, ...keyOn].join(' | ');
    if (!/seat/i.test(pointer)) problems.push(`S3 next: hero asks "${next.ask}" (door: Seats) but Your plan points at "${pointer}"`);
    expect(problems, problems.join('\n')).toEqual([]);
  } finally { await ctx.close(); }
});

// S1 in the SOURCE: a one-word key is derived by keyWord() alone. A second derivation (a re-split of its result) is a second source for the label.
// Fails today (HostShellV2.jsx re-splits keyWord(...) on " & " where the rail and the plan page draw their keys); passes when the re-split is gone.
test('S1 source: nothing re-derives a key word after keyWord()', () => {
  const src = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
  const hits = [...src.matchAll(/keyWord\([^)]*\)\)?\.split\(' & '\)\[0\]/g)].map((m) => m[0]);
  expect(hits, 'keyWord(label).split(" & ")[0] turns "Space & helpers" into "Space": the label is derived twice').toEqual([]);
});
