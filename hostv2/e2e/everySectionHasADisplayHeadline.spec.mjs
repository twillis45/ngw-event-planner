// ─── EVERY SECTION OPENS WITH A STRONG HEADLINE (owner, 11/29/2026: "I want to
// keep the strong hero large headlines for each section"; UX_12 §4) ──────────
// Measured on live: nine sections and home opened with a display-size line;
// Venue, Guests and Calendar opened with their 28px title alone. Here, on the
// sample plan the owner reads, at phone, iPad, desktop and wide: the biggest
// words in every section are at least the display size (36 on a phone, 52 from
// 1024), heavy, and are not the section's title.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const SECTIONS = ['Venue', 'Guests & invite', 'Food, drinks & supplies', 'Your money', 'People you’re hiring',
  'Space, seats & helpers', 'Who sits where', 'Your checklist', 'Calendar', 'Calls to make', 'What could go wrong', 'Make it yours',
  // 11/30/2026 ("Go with recommendations"): the four that opened with their title alone.
  'Split the costs', 'Share with family', 'Co-hosts', 'Feeling stuck?'];

// A NEW PLAN (11/30/2026): no vendors, nobody has said yes, no checklist steps.
// People you're hiring, Who sits where and Your checklist dropped their figure
// in exactly this state while the sample plan above showed it.
const NEW_PLAN = { id: 'headline-new-plan', name: 'Thanksgiving at the Lanes', type: 'Thanksgiving Hosting',
  date: new Date(Date.now() + 18 * 864e5).toISOString().slice(0, 10), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX', venueCity: 'Austin, TX',
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 900,
  guests: [], budget: [], vendors: [], timeline: [], createdAt: new Date(Date.now() - 30 * 864e5).toISOString() };
const NEW_PLAN_SECTIONS = ['People you’re hiring', 'Who sits where', 'Your checklist', ...SECTIONS.slice(-4)];

const boot = async (page) => {
  await page.addInitScript(() => {
    localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  });
  await page.goto('?elegant=1');
  await settled(page);
};
// The biggest visible words on the open screen, above the fold.
const biggest = (page) => page.evaluate(() => {
  const root = document.querySelector('.sheet, [role=dialog], [data-guests-kit]') || document.body;
  let best = null;
  for (const el of root.querySelectorAll('*')) {
    if (!el.offsetParent) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    if (own.length < 2) continue;
    if (el.getBoundingClientRect().top > innerHeight) continue;
    const cs = getComputedStyle(el); const fs = parseFloat(cs.fontSize);
    if (!best || fs > best.fs) best = { fs, w: Number(cs.fontWeight), t: own.slice(0, 40), title: el.id === 'sheet-title' || el.classList.contains('lt') };
  }
  return best;
});

const bootNew = async (page) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, NEW_PLAN);
  await page.goto('?elegant=1');
  await settled(page);
};

for (const [w, h] of [[390, 844], [1024, 768], [1194, 834], [1440, 900], [1920, 1080]]) {
  test(`a new plan's sections keep their headline too — ${w}`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    const min = w >= 1024 ? 52 : 36;
    const short = [];
    for (const s of NEW_PLAN_SECTIONS) {
      await bootNew(page);
      await openSectionByName(page, s, { settle: 700 });
      const b = await biggest(page);
      if (!b || b.fs < min - 0.5 || b.w < 700 || b.title) short.push(`${s}: ${b ? `${b.fs}px/${b.w} "${b.t}"` : 'nothing'}`);
    }
    expect(short, `sections without a ${min}px headline on a new plan at ${w}`).toEqual([]);
  });
  test(`every section opens with a display-size headline — ${w}`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    const min = w >= 1024 ? 52 : 36;
    const short = [];
    for (const s of SECTIONS) {
      await boot(page);
      await openSectionByName(page, s, { settle: 700 });
      const b = await biggest(page);
      if (!b || b.fs < min - 0.5 || b.w < 700 || b.title) short.push(`${s}: ${b ? `${b.fs}px/${b.w} "${b.t}"` : 'nothing'}`);
    }
    expect(short, `sections without a ${min}px headline at ${w}`).toEqual([]);
  });
}
