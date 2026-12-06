// ─── NEXT STEP'S WORD BUDGET, MEASURED (UX_12 §1.5; owner 11/29/2026) ─────────
// "A question screen carries 40 words or fewer, counted with its button and tab
// bar. Measured, not judged." This counts what a host can actually see on the
// new shell's Next step at 390×844: every text node on screen, not covered and
// not clipped (the point at its middle hits it), with decorative glyphs
// (aria-hidden) left out — the rule for a word (it carries a letter, a
// digit or $).
//
// THE SHELL'S SHARE IS HELD AT ITS FLOOR: outside the board and its one button,
// the only words are the four tab labels. The shell adds nothing else.
//
// THE QUESTIONS THEMSELVES ARE STILL OVER 40, AND THIS FILE SAYS BY HOW MUCH.
// S1 is the shell (the tabs, Your plan, the button's place, the notices). The
// question screens keep today's hero, which puts its own copy on screen: the
// playbook's option labels (the Thanksgiving pick is 12 words, said again on
// the button), the budget tiers, a bundle's options. 40 is the target; each
// ceiling below is today's measured count, a ratchet that may only fall. It
// is not met, and the PR says so.
import { test, expect, settled, dateIn, quietDateIn } from './fixtures.mjs';

const BUDGET = 40;
const base = { createdAt: '2026-11-20', startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', vendors: [], budget: [], timeline: [] };
const PLANS = [
  // A playbook call with our pick (the hero's lit "Go with …").
  { k: 'a call with our pick', ceiling: 65, ev: { ...base, id: 'cust-wb-1', name: 'Thanksgiving at ours', type: 'Thanksgiving', date: dateIn(18), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(8), totalBudget: 900, guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g1', name: 'Bo Reed' }] } },
  // The budget question ("Plan with $…"). On a premium-free date (12/2/2026):
  // dateIn(30) walked onto Jan 1 and the ask said "New Year's Day prices",
  // four words the calendar added, not the copy. The ratchet measures copy
  // that does not move with the date; the premium line is measured below.
  // 63 -> 67 (owner, 12/5/2026, option A): the lit tier's "Covers your plan's
  // $1,112" note (budget audit K) is four words the host asked to keep here.
  { k: 'the budget question', ceiling: 67, ev: { ...base, id: 'cust-wb-2', name: 'Sam turns 40', type: 'Birthday', date: quietDateIn(30), guestEstimate: 25, guestCountSource: 'host', guests: [] } },
  // A bundle (the food calls, each option with its note).
  { k: 'a bundle of calls', ceiling: 116, ev: { ...base, id: 'cust-wb-3', name: 'Game night', type: 'Game Night', date: dateIn(12), guestEstimate: 8, guestCountSource: 'host', totalBudget: 150, guests: [] } },
];

const boot = async (page, ev) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&shell=new');
  await settled(page);
  await expect(page.locator('[data-shell-tab="next"]')).toHaveAttribute('aria-current', 'page');
};

// The words on screen; `outside` keeps only those outside these selectors.
const onScreen = (page, outside = null) => page.evaluate((sel) => {
  const vw = innerWidth; const vh = innerHeight; const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = walk.nextNode())) {
    const t = n.nodeValue; if (!t.trim()) continue;
    const el = n.parentElement;
    if (!el || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    if (sel && el.closest(sel)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const rects = [...r.getClientRects()].filter((b) => b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < vh && b.right > 0 && b.left < vw);
    if (!rects.length) continue;
    const b = rects[0];
    const hit = document.elementFromPoint(Math.min(vw - 1, b.left + b.width / 2), Math.min(vh - 1, b.top + b.height / 2));
    if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
    out.push(t);
  }
  return out.join(' ').split(/\s+/).filter((w) => /[A-Za-z0-9$]/.test(w));
}, outside);

// AT THE TOP, WHERE THE LARGE NAME IS (12/6/2026). Since #495 (12/5) a question
// whose answers end under the bar is scrolled to fit on arrival, and once the
// large name is under the top the small title carries it in the shell
// (UX_12 §2; nothingRestsUnderTheBottomBar holds that rule). Whether the fit
// scrolls rides on font metrics: the bundle's last answer ended 2.5px inside
// the bar's top with CI's Liberation Sans and 15.5px past it with a machine's
// Inter, so this test passed in CI on 12/5 and failed locally with the same
// clock and the same seed. Not the date: pinned to CI's 12/5 run, it still
// failed locally. Her own wheel back to the top ends the fit, so the shell's
// share is measured in one known state on every machine.
const atTop = async (page) => {
  await page.mouse.move(195, 300);
  await page.mouse.wheel(0, -2000);
  await expect.poll(() => page.locator('#app').evaluate((a) => a.scrollTop)).toBe(0);
  await expect(page.locator('[data-shell-ctitle][data-on]')).toHaveCount(0);
};

for (const p of PLANS) {
  test(`Next step, ${p.k}: the shell adds only its four tabs`, async ({ page }) => {
    await boot(page, p.ev);
    await atTop(page);
    const shellOwn = await onScreen(page, '.app, [data-shell-cta]');
    expect(shellOwn.join(' ')).toBe('Next step Your plan The Day After');
  });

  test(`Next step, ${p.k}: measured against the ${BUDGET}-word budget (ratchet)`, async ({ page }) => {
    await boot(page, p.ev);
    const w = await onScreen(page);
    const n = w.length;
    console.log(`${p.k}: ${n} words on screen (budget ${BUDGET}, ${n > BUDGET ? 'over by ' + (n - BUDGET) : 'within'}): ${w.join(' ')}`);
    expect(n, w.join(' ')).toBeLessThanOrEqual(p.ceiling);
  });
}

// ─── ON A HOLIDAY DATE THE ASK ADDS ONE SHORT LINE, AND ONLY THAT ─────────────
// The budget question names a date premium in one line ("Christmas week
// prices", lib/estimatorFactors datePremiumLine; live check .16). It must stay
// one short line (5 words at most) and be the only thing the date adds: the
// page is the premium-free page plus that line. Prices and the date change,
// so a word holding a digit or $, a weekday or a month is compared by kind. The
// holiday page's own count is logged, not held to a ceiling (owner's call).
const nextDec23 = () => {
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const d = new Date(now.getFullYear(), 11, 23, 12);
  // At least 30 days out, like the premium-free plan it is compared with
  // (quietDateIn(30)): inside that, the hero reads the schedule as tight
  // ("Mostly on course — …"), and the calendar, not the premium, adds words.
  // Red from 12/3/2026, when Dec 23 came 20 days out.
  if (d.getTime() - now.getTime() < 30 * 86400000) d.setFullYear(d.getFullYear() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const daysTo = (ymd) => { const now = new Date(); now.setHours(12, 0, 0, 0); const [y, m, d] = ymd.split('-').map(Number); return Math.round((new Date(y, m - 1, d, 12) - now) / 86400000); };
const ASK = PLANS.find((p) => p.k === 'the budget question').ev;
// The date itself is spelled on screen ("Wednesday, December 23"), so weekday
// and month names are compared as a date too, not by value.
const DATE_WORD = /^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day,?$|^(January|February|March|April|May|June|July|August|September|October|November|December),?$/;
const shape = (words) => words.map((w) => (/[0-9$]/.test(w) || DATE_WORD.test(w) ? '#' : w)).sort();

test('Next step, the budget question on a holiday date: one short premium line, and nothing else added', async ({ page, browser }) => {
  const holidayDate = nextDec23();
  await boot(page, { ...ASK, date: holidayDate });
  const line = page.locator('[data-budget-premium]');
  await expect(line).toHaveCount(1);
  const premium = (await line.innerText()).trim().split(/\s+/).filter((w) => /[A-Za-z0-9$]/.test(w));
  expect(premium.length, premium.join(' ')).toBeLessThanOrEqual(5);
  const holiday = await onScreen(page);

  const quietPage = await (await browser.newContext()).newPage();
  // The same distance out, premium-free, so only the premium differs.
  await boot(quietPage, { ...ASK, date: quietDateIn(daysTo(holidayDate)) });
  await expect(quietPage.locator('[data-budget-premium]')).toHaveCount(0);
  const quiet = await onScreen(quietPage);

  console.log(`the budget question on a holiday date: ${holiday.length} words on screen (premium-free: ${quiet.length}; the line: "${premium.join(' ')}")`);
  // The holiday page, less the premium line, is the premium-free page.
  const rest = [...holiday];
  for (const w of premium) { const i = rest.indexOf(w); if (i >= 0) rest.splice(i, 1); }
  expect(shape(rest)).toEqual(shape(quiet));
});
