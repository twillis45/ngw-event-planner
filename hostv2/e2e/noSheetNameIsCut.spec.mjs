// ─── NO SHEET NAME IS CUT, AND DONE STANDS ON THE BACK LINE (owner 12/26/2026: "Yes move Done up") ───
// At default text size, 390 and 360 wide: a sheet's name has its row to itself; Done is on the way-back line above it and a
// tap there still closes the sheet. Every name the app itself writes is put into a real sheet's title and measured; names
// people type (a vendor, a step, a risk) are not counted. Made-up plans.
import fs from 'node:fs';
import { test, expect, settled, dateIn, sheetSettled, openSectionByName, checklistStepAction, goToStage } from './fixtures.mjs';

const SIZES = [[390, 844], [360, 780]];
const STEP = 'Confirm every reservation: the place to stay, the dinners, and anything else that is booked';
const PARTY = { id: 'sn-party', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(10),
  startTime: '15:00', startTimeSource: 'derived', guestEstimate: 14, guestMode: 'count', guestCountSource: 'host', venueKind: 'home',
  guests: [], timeline: [], budget: [], vendors: [{ id: 'v1', name: 'Bay Catering', category: 'Catering', status: 'Booked', bookingStatus: 'Booked', arrivalTime: '09:30' }] };
const TRIP = { id: 'sn-trip', name: 'Nashville Weekend', type: 'Group Trip', date: dateIn(20), endDate: dateIn(22), createdAt: '2026-10-01',
  venue: 'Nashville, TN', venueCity: 'Nashville', venueState: 'TN', guestMode: 'count', guestEstimate: 6, guestCountSource: 'host', guests: [], budget: [], foodChoices: {},
  lodging: { hotelName: 'The Gulch House', from: 'typed off the confirmation' },
  vendors: [{ id: 'v1', name: 'Husk dinner', category: 'Restaurant', status: 'Booked' }],
  timeline: [{ id: 'pbt-sn-trip-t_confirm', task: STEP, leadDays: 10, week: '10 days out', done: false, owner: '', category: 'planning', phase: 'logistics' }] };

const boot = async (page, e, query = '') => {
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', 'dark'); localStorage.setItem('ngw-neu-calm-seen', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
  }, e);
  await page.goto('?elegant=1&neu=1&theme=dark' + query);
  await settled(page);
};

// The real doors. Each leaves one sheet open.
// "Reconfirm your vendors" has no door to press here: its banner (.sweepcard) is display:none at 390, 820 and 1440 in the depth look
// (measured 12/26/2026, the same before the column rule). It is the same sheet as "confirm every booking"; its name is in the census below.
const SHEETS = [
  ['reminders', PARTY, '', async (page) => { await goToStage(page, 'The Day'); await page.locator('[data-open-remind]').click(); }],
  ['confirm every booking', TRIP, '', async (page) => { await openSectionByName(page, 'Your checklist'); await sheetSettled(page); await (await checklistStepAction(page, 'Reconfirm each booking')).click(); }],
  ['calendar', PARTY, '', async (page) => { await openSectionByName(page, 'Calendar', { settle: 600 }); }],
  ['ask', PARTY, '', async (page) => { await openSectionByName(page, 'Ask No Guesswork', { settle: 600 }); }],
  ['co-hosts', PARTY, '', async (page) => { await openSectionByName(page, 'Co-hosts', { settle: 600 }); }],
  ['the pass', PARTY, '', async (page) => { await openSectionByName(page, 'The One-Event Pass', { settle: 600 }); }],
];

// Read on the open sheet: the title, Done, and what Done would stand on.
const readSheet = () => {
  const sheet = [...document.querySelectorAll('.sheet')].pop();
  const title = sheet.querySelector('#sheet-title');
  const done = sheet.querySelector('.sheet-head .sheet-done');
  const box = (e) => e.getBoundingClientRect();
  const t = box(title); const d = done && box(done);
  const under = d ? [...sheet.querySelectorAll('button, a[href]')].filter((k) => k !== done && k.getClientRects().length && getComputedStyle(k).visibility !== 'hidden')
    .filter((k) => { const r = box(k); return Math.min(r.right, d.right) - Math.max(r.left, d.left) > 1 && Math.min(r.bottom, d.bottom) - Math.max(r.top, d.top) > 1; }).map((k) => k.textContent.trim().slice(0, 30)) : [];
  return { title: title.textContent.trim(), cut: title.scrollWidth > title.clientWidth + 1, need: title.scrollWidth, have: title.clientWidth,
    done: d && { top: d.top, bottom: d.bottom, right: d.right, h: d.height, w: d.width }, titleTop: t.top, vw: innerWidth, under };
};

for (const [w, h] of SIZES) for (const [name, plan, query, open] of SHEETS)
  test(`${name}: the sheet's name is whole and Done closes it from the back line — ${w}x${h}`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, colorScheme: 'dark', baseURL });
    const page = await ctx.newPage();
    try {
      await boot(page, plan, query);
      await open(page);
      await sheetSettled(page); await page.waitForTimeout(600);
      const s = await page.evaluate(readSheet);
      if (process.env.SHEET_SHOTS) await page.screenshot({ path: `${process.env.SHEET_SHOTS}/${name.replace(/[^a-z0-9]+/gi, '-')}-${w}.png` });
      console.log('SHEET ' + w + ' ' + JSON.stringify(s));
      expect.soft(s.cut, `"${s.title}" needs ${s.need}px of ${s.have}`).toBe(false);
      expect(s.done, 'premise: the sheet has a Done key').toBeTruthy();
      expect.soft(s.done.bottom, 'Done stands on the line above the name').toBeLessThanOrEqual(s.titleTop + 1);
      expect.soft(s.done.top, 'Done is wholly on the screen').toBeGreaterThanOrEqual(0);
      expect.soft(s.done.right).toBeLessThanOrEqual(s.vw);
      expect.soft(Math.min(s.done.h, s.done.w), 'Done keeps its tap size').toBeGreaterThanOrEqual(44);
      expect.soft(s.under, 'Done stands on nothing else').toEqual([]);
      await page.locator('.sheet').last().locator('.sheet-head .sheet-done').tap();
      await expect.poll(() => page.evaluate((t) => [...document.querySelectorAll('.sheet #sheet-title')].some((e) => e.textContent.trim() === t), s.title), { message: 'a tap on Done closes it' }).toBe(false);
    } finally { await ctx.close(); }
  });

// Every name the app writes for a sheet, read from the one place the shell chooses it.
const written = () => {
  const src = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('<strong id="sheet-title"'));
  const body = line.slice(line.indexOf('>{') + 2, line.lastIndexOf('</strong>'));
  // a quoted word after ? : or || (or voiced's second argument) is a name; a quoted word compared with === is not
  const lits = [...body.matchAll(/(?:\? |: |\|\| |voiced\('[a-z]+', )'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  const imported = ['../../src/lib/foodWords.js', '../../src/lib/stayWords.js', '../src/RemindersSheet.jsx']
    .flatMap((f) => [...fs.readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/(?:FOOD_LABEL|REMINDERS_LABEL|door:) *=? *'([^']+)'/g)].map((m) => m[1]).slice(0, 1));   // one each; stayWords: the group's door, which titles the sheet
  return [...new Set([...lits, ...imported])];
};

for (const [w, h] of SIZES)
  test(`every name the app writes fits a sheet's title row — ${w}x${h}`, async ({ browser, baseURL }) => {
    const names = written();
    expect(names.length, 'premise: the names were read from the shell').toBeGreaterThan(40);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, colorScheme: 'dark', baseURL });
    const page = await ctx.newPage();
    try {
      await boot(page, PARTY);
      await openSectionByName(page, 'Calendar', { settle: 600 }); await sheetSettled(page);
      const cut = await page.evaluate((list) => { const t = document.querySelector('.sheet #sheet-title'); return list.flatMap((n) => { t.textContent = n; return t.scrollWidth > t.clientWidth + 1 ? [`${n} (${t.scrollWidth} of ${t.clientWidth})`] : []; }); }, names);
      console.log(`CENSUS ${w}: ${names.length} names, cut: ${JSON.stringify(cut)}`);
      expect(cut).toEqual([]);
    } finally { await ctx.close(); }
  });
