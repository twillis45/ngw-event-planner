// ─── TYPE PARITY: ONE SCALE FOR TITLES, HEROES, SECTIONS AND LABELS (UX_12 §4) ──
//
// Owner, 11/29/2026, through the coordinator: header and font parity across the
// whole app. One sans, three weights (800/700/600), no capitals, no serif.
// The scale lives as tokens in styles.css:
//   screen title    --t-title    28 / 800   #sheet-title, the event name, kit h1.lt
//   question        --t-display  clamp(36px, 6vw, 52px) / 800
//   big figure      --t-figure   44 phone, 52 from 1024 / 800
//   section heading --t-section  20 / 700   .shelf-label, .bento-head, .ef-sect, .sect h2 …
//   small label     --t-label    15 / 600   .t-label, .eyebrow, the date line, .wc-bar-t …
//   pill or badge   --t-pill     13 / 600   .vc-pill, .decopt-badge
//   verdict line    --t-verdict  17 / 400, upright sans
// This walks what a host walks: the board, The Day, After and every section
// the rail lists, at 390x844 and 1194x834, and reads every visible element that
// carries words. Made-up plan; no real names.
import { test, expect, settled, dateIn, openSectionByName, goToStage } from './fixtures.mjs';
import { thanksgivingSettled } from './thanksgivingSettled.mjs';
import { previewUrl } from '../deployBase.mjs';

const ALL_SET = thanksgivingSettled(['diets_table']);
const EVENT = {
  id: 'type-parity', name: 'Thanksgiving at the Lanes', type: 'Thanksgiving Hosting', date: dateIn(18),
  startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 50, foodChoices: ALL_SET,
  guests: [], budget: [{ id: 'food', category: 'Food', budgeted: 50, actual: 0 }], vendors: [], timeline: [],
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
};

// Every section the rail lists for this plan (read off the 1194 rail; the first
// test below fails if the rail and this list ever part).
// Date & time joined the list with the new shell's sidebar (theShellHasFourTabs
// "Your plan has Date & time, and it opens").
// UPDATED 12/31/2026 (owner approved 12/28: the Helpers page, handoff/2026-12-28/PLAN-finish.md): Helpers joined the list.
const SECTIONS = ['Date & time', 'Venue', 'Guests & invite', 'Helpers', 'Food & supplies', 'Your money', 'People you’re hiring',
  'Gear', 'Who sits where', 'Your checklist', 'Calendar', 'Calls to make', 'What could go wrong',
  'Messages', 'Split the costs', 'Make it yours', 'Share with family', 'Co-hosts', 'Ask No Guesswork',
  'The One-Event Pass', 'Feeling stuck?'];

// The sidebar ends in its own Settings key (owner 12/13/2026: Settings in one tap, the header that held it being hidden in this
// shell). It is the one row for the "You & settings" sheet (owner 12/28/2026), so the list above has no row of that name; the
// walk still opens and reads that sheet, through this key.
const RAIL_SETTINGS = 'Settings';
const SETTINGS_SHEET = 'You & settings';
const expectSettingsKey = async (page) => {
  const key = page.locator('.srail [data-settings-key]');
  await expect(key).toBeVisible();
  await expect(key).toHaveAccessibleName(RAIL_SETTINGS);
  const box = await key.boundingBox();
  expect(Math.min(box.width, box.height), 'the Settings key is at least 44 by 44').toBeGreaterThanOrEqual(44);
};

// Words that are capitals because they are abbreviations, not styling. Kept
// short: each is read as letters, not as a word.
const ABBREVIATIONS = ['RSVP', 'RSVPs', 'QR', 'AM', 'PM', 'TBD', 'ID', 'OK', 'USA', 'US', 'TX', 'VA', 'DMV', 'PDF', 'CSV', 'ICS', 'BYOB', 'FAQ'];

// The guest's invite paper is the host's stationery (serif and italic allowed there), shown as the guest will
// see it; its display serif is the invitation's, not the shell's.
const STATIONERY = '.inv2-paper, .inv2-card, .invite-card, .pv-card, [data-invite-paper]';

// role → selector → the token it measures to.
// A step or risk docked beside its list (#sheet-title[data-title-step]) is a
// card's title at section size, by owner ruling (styles.css "A checklist step
// docked beside its list", 12/1/2026). The page's large title is still on
// screen at rest above it (.gk .lt, 28/800) and is measured as the screen
// title (coordinator ruling, #417 flip triage, 12/3/2026: case (a)).
const ROLES = [
  { role: 'screen title', sel: '#sheet-title:not([data-title-step]), [data-tt-title] .tt-name, .gk .lt', fs: 28, fw: 800 },
  { role: 'section heading', sel: '#sheet-title[data-title-step], .shelf-label:not(.srail-t), .bento-head, .hero .ef-sect, .sect > h2, .cal-group-label', fs: 20, fw: 700 },
  { role: 'small label', sel: '.t-label, #whats-counted .wc-bar-t, .palette-kind, .now-label, .eyebrow, .counted-caret, .eb-text, [data-tt-head] .tt-r1, .srail-t', fs: 15, fw: 600 },
  { role: 'pill', sel: '.vc-pill, .decopt-badge', fs: 13, fw: 600 },
  { role: 'verdict', sel: '.hero .verdict', fs: 17, fw: 400 },
];

const boot = async (page, w, h) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1');
  await settled(page);
};

// Read the screen as she sees it: every visible element with words of its own.
const read = (page, where) => page.evaluate(({ where, ABBREVIATIONS, STATIONERY, ROLES }) => {
  const bad = [];
  const seen = (el) => el.checkVisibility && el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  for (const el of document.querySelectorAll('body *')) {
    if (!seen(el)) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!/[A-Za-z]/.test(own)) continue;
    const cs = getComputedStyle(el);
    const key = el.tagName.toLowerCase() + [...el.classList].slice(0, 2).map((c) => '.' + c).join('');
    const say = (why) => bad.push(`${where} · ${key} · ${why} · "${own.slice(0, 40)}"`);
    if (cs.textTransform === 'uppercase') say('text-transform: uppercase');
    if (/small-caps|unicase|titling-caps/.test(cs.fontVariantCaps)) say(`font-variant-caps: ${cs.fontVariantCaps}`);
    // No italics (owner, 11/29/2026: "We can stop italicizing").
    if (cs.fontStyle !== 'normal' && !el.closest(STATIONERY)) say(`font-style: ${cs.fontStyle}`);
    if (/newsreader|georgia|times|playfair|(^|,\s*)serif\s*($|,)/i.test(cs.fontFamily) && !el.closest(STATIONERY)) say(`serif: ${cs.fontFamily.split(',')[0]}`);
    // Words typed in capitals: all its letters are capitals and one word is not an abbreviation.
    const words = own.match(/[A-Za-z]{3,}/g) || [];
    if (!/[a-z]/.test(own) && words.some((w) => !ABBREVIATIONS.includes(w))) say('written in capitals');
  }
  const off = [];
  for (const r of ROLES) {
    for (const el of document.querySelectorAll(r.sel)) {
      if (!seen(el) || !el.textContent.trim()) continue;
      const cs = getComputedStyle(el);
      const fs = parseFloat(cs.fontSize); const fw = Number(cs.fontWeight);
      if (Math.abs(fs - r.fs) > 0.25 || fw !== r.fw) {
        off.push(`${where} · ${r.role} · ${el.tagName.toLowerCase()}.${[...el.classList].join('.')} · ${fs}/${fw}, wants ${r.fs}/${r.fw} · "${el.textContent.trim().slice(0, 30)}"`);
      }
    }
  }
  return { bad, off };
}, { where, ABBREVIATIONS, STATIONERY, ROLES });

const walk = async (page, w, sections = SECTIONS) => {
  const walked = [...sections, SETTINGS_SHEET];
  const bad = []; const off = [];
  const take = async (where) => { const r = await read(page, `${w} ${where}`); bad.push(...r.bad); off.push(...r.off); };
  await take('board');
  for (const stage of ['The Day', 'After']) {
    await goToStage(page, stage);
    await settled(page);
    await take(stage);
  }
  await goToStage(page, 'Plan');
  await settled(page);
  for (const name of walked) {
    // On the phone's Your plan, Date & time is its own part row (data-yp-part),
    // not a section row: walk it the way theShellHasFourTabs does.
    if (name === 'Date & time' && await page.locator('[data-shell-tabs]').count()) {
      await goToStage(page, 'Your plan');
      await page.locator('[data-your-plan] [data-yp-part="datetime"], [data-your-plan] [data-yp-section="date"]').first().click();
    } else await openSectionByName(page, name);
    await settled(page);
    // A section opens as a sheet, or as the guests kit's own page (its title is h1.lt).
    await expect(page.locator('#sheet-title, .gk .lt').first(), `${name} opened`).toBeVisible();
    await take(`section "${name}"`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
  return { bad: [...new Set(bad)], off: [...new Set(off)] };
};

test('the rail lists exactly the sections this walk opens — 1194x834', async ({ page }) => {
  await boot(page, 1194, 834);
  // The new shell's sidebar (the default since 12/1/2026; flip triage,
  // 12/3/2026): its rows after the plan switcher, search and the four places
  // are the sections, Date & time first and Feeling stuck? last.
  const rail = await page.locator('[data-shell-side] [data-shell-row]:not([data-shell-plan]):not([data-shell-search]):not([data-shell-place])').evaluateAll((els) =>
    // A row is named by its visible label (aria-labelledby since the merge of
    // flip-triage-vendors-board), so read that label, not aria-label.
    els.map((e) => ((e.querySelector('.srail-l') || {}).textContent || e.getAttribute('aria-label') || '').split(' · ')[0].trim()).filter((l) => l && !/^(This event|Search|Icons only)$/.test(l)));
  expect(rail).toEqual([...SECTIONS, RAIL_SETTINGS]);
  await expectSettingsKey(page);
});

for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`one scale, no capitals, no serif: the board, The Day, After and every section — ${w}x${h}`, async ({ page }) => {
    test.setTimeout(240_000);
    await boot(page, w, h);
    const { bad, off } = await walk(page, w);
    expect(bad, 'no capitals, small caps or serif in the shell').toEqual([]);
    expect(off, 'titles, section headings, labels, pills and the verdict measure their tokens').toEqual([]);
  });
}

// THE OLD SHELL KEEPS ITS TYPE COVERAGE UNTIL CUTOFF (coordinator ruling,
// #417 flip triage, 12/3/2026). The two tests above walk the new shell (the
// default). These are the same two on ?shell=old, as they read before
// 389d92e: the rail's .srail-g rows, and no Date & time row (the old shell
// opens the date from the board, not the rail).
const OLD_SECTIONS = SECTIONS.filter((n) => n !== 'Date & time');
test.describe('the old shell (?shell=old)', () => {
  test.use({ shellOld: true });

  test('the rail lists exactly the sections this walk opens — 1194x834', async ({ page }) => {
    await boot(page, 1194, 834);
    const rail = await page.locator('.srail-g .srail-row:not(.srail-stage)').evaluateAll((els) =>
      els.map((e) => (e.getAttribute('aria-label') || '').split(' · ')[0]).filter((l) => l && !/^(This event|Search|Icons only)$/.test(l)));
    expect(rail).toEqual([...OLD_SECTIONS, RAIL_SETTINGS]);
    await expectSettingsKey(page);
  });

  for (const [w, h] of [[390, 844], [1194, 834]]) {
    test(`one scale, no capitals, no serif: the board, The Day, After and every section — ${w}x${h}`, async ({ page }) => {
      test.setTimeout(240_000);
      await boot(page, w, h);
      const { bad, off } = await walk(page, w, OLD_SECTIONS);
      expect(bad, 'no capitals, small caps or serif in the shell').toEqual([]);
      expect(off, 'titles, section headings, labels, pills and the verdict measure their tokens').toEqual([]);
    });
  }
});

// THE HOME QUESTION KEEPS THE DISPLAY SIZE UNDER THE SIGN-IN ROW (live check of
// 916415ce, 11/30/2026). Signed out at 1194x834, the "Not saved yet" row turned
// on a height-sized question meant for the card and three-answer asks
// (aShortLandscapeFitsEveryAsk), and "How much do you want to spend?" read 42
// while it is 52 at 1194 everywhere else. The budget question is a scrolling
// page, not a one-screen ask; shrinking it fit nothing. The synctest harness
// (a fake account service, signed out) is where the row shows.
const SYNC = previewUrl(Number(process.env.PW_SYNCTEST_PORT || 5244));
const BUDGET_ASK = { ...EVENT, id: 'type-parity-budget', totalBudget: undefined, budget: [], foodChoices: undefined };
for (const withRow of [false, true]) {
  test(`the home question is the display size at 1194x834${withRow ? ', under the sign-in row' : ''}`, async ({ page }) => {
    if (withRow) await page.route('https://synctest.supabase.co/**', (r) => r.fulfill({ status: 200, contentType: 'application/json',
      body: r.request().url().includes('/auth/v1/') ? '{}' : '[]' }));
    await page.setViewportSize({ width: 1194, height: 834 });
    await page.addInitScript((e) => {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
      localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, BUDGET_ASK);
    await page.goto(withRow ? SYNC + '?elegant=1' : '?elegant=1');
    if (withRow) await expect(page.locator('[data-keep-ask]'), 'the sign-in row is up').toBeVisible({ timeout: 20000 });
    await settled(page);
    const ask = page.locator('.hero h2.ask');
    await expect(ask).toHaveText('How much do you want to spend?');
    expect(parseFloat(await ask.evaluate((el) => getComputedStyle(el).fontSize))).toBe(52);
  });
}
