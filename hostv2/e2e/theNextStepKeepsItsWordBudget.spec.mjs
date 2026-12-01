// ─── NEXT STEP'S WORD BUDGET, MEASURED (UX_12 §1.5; owner 11/29/2026) ─────────
// "A question screen carries 40 words or fewer, counted with its button and tab
// bar. Measured, not judged." This counts what a host can actually see on the
// new shell's Next step at 390×844: every text node on screen, not covered and
// not clipped (the point at its middle hits it), with decorative glyphs
// (aria-hidden) left out — hostv4's rule for a word (it carries a letter, a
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
import { test, expect, settled, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const BUDGET = 40;
const base = { createdAt: '2026-11-20', startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', vendors: [], budget: [], timeline: [] };
const PLANS = [
  // A playbook call with our pick (the hero's lit "Go with …").
  { k: 'a call with our pick', ceiling: 65, ev: { ...base, id: 'cust-wb-1', name: 'Thanksgiving at ours', type: 'Thanksgiving', date: dateIn(18), guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(8), totalBudget: 900, guests: [{ id: 'g0', name: 'Ada Pine', rsvp: 'Yes' }, { id: 'g1', name: 'Bo Reed' }] } },
  // The budget question ("Plan with $…").
  { k: 'the budget question', ceiling: 63, ev: { ...base, id: 'cust-wb-2', name: 'Sam turns 40', type: 'Birthday', date: dateIn(30), guestEstimate: 25, guestCountSource: 'host', guests: [] } },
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

for (const p of PLANS) {
  test(`Next step, ${p.k}: the shell adds only its four tabs`, async ({ page }) => {
    await boot(page, p.ev);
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
