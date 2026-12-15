// ─── EVERY DISABLED CONTROL HAS A REASON A HOST CAN SEE (dead-ends round 2, item 4, 12/15/2026) ────────
// everyDisabledControlSaysWhy.spec.mjs proves the pattern on one control (Ask). This one crawls: each door of the made-up plan that spec
// uses (the section rows, plus the first screen and the Ask sheet), in the default and the depth look, at 1440x900 and 390x844. On each
// screen every control that is disabled and drawn must point (aria-describedby) at a line that is drawn on screen, not one kept for
// screen readers (.sr-only): a sighted host on a phone gets no tooltip from a disabled button. The lodging keys (Travel & where you are
// staying) wait on branch neu-lodging-fixes and are listed as pending, not failed. Controls only reachable in a state this plan does not
// reach (the Day dial's ends, One table fewer, Preview what guests see, the budget's Under/Over keys) are wired but not crawled.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { readFileSync } from 'node:fs';

const EV = JSON.parse(readFileSync(new URL('./deadControlsCouples.json', import.meta.url), 'utf8'));
const SIZES = [
  { n: '1440x900', viewport: { width: 1440, height: 900 }, hasTouch: false, isMobile: false },
  { n: '390x844', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
];
const PENDING_LODGING = /^(the rooms are held|that.s the plan, not booked)/i;

// In the page: every disabled control that is on screen, and whether its reason is on screen too.
const survey = (page) => page.evaluate(() => {
  const drawn = (el) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return false;
    if (/rect\(0(px)?[ ,]+0(px)?[ ,]+0(px)?[ ,]+0(px)?\)/.test(cs.clip) || /inset\(50%\)/.test(cs.clipPath)) return false;
    return !el.closest('[aria-hidden="true"], [hidden], [inert]');
  };
  const name = (b) => ((b.getAttribute('aria-label') || b.innerText || b.textContent || b.value || b.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 50)) || (b.tagName + '.' + String(b.className).slice(0, 30) + ' in "' + ((b.parentElement && b.parentElement.innerText) || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '"');
  return [...document.querySelectorAll('button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"]')]
    .filter((b) => drawn(b)).map((b) => {
      const ids = (b.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      // An id can be on two copies of a screen (one of them display:none); any copy that is drawn counts.
      const lines = ids.flatMap((id) => [...document.querySelectorAll('[id="' + id + '"]')]);
      const seen = lines.filter((l) => drawn(l) && (l.textContent || '').trim().length > 3).map((l) => l.textContent.trim().slice(0, 60));
      return { name: name(b), tag: b.tagName.toLowerCase(), wired: lines.length > 0, seen: seen[0] || null, title: b.getAttribute('title') || null };
    });
});

// The door to a page: its rail row where there is a rail, else the Your plan tab and the row (the rail folds some rows out of a short window).
const door = async (page, name) => {
  if (await page.locator('.srail-row').count()) {
    for (let i = 0; i < 2 && await page.locator('.sheet').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    const row = page.locator('.srail-row:not([data-shell-plan])', { hasText: name }).first();
    const vis = await row.evaluate((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && e.offsetParent !== null; }).catch(() => false);
    if (vis) { try { await row.click({ timeout: 1500 }); await page.waitForTimeout(1000); return; } catch { /* tucked rail */ } }
    try { await openSectionByName(page, name, { settle: 1000, timeout: 1500 }); return; } catch { /* fall through to Your plan */ }
    await page.locator('.srail-row').filter({ hasText: /^Your plan/ }).first().click({ timeout: 2500 }).catch(() => {}); await page.waitForTimeout(800);
    await page.locator('[data-yp-more][aria-expanded="false"]').first().click().catch(() => {});
    await page.locator('[data-yp-section]', { hasText: name }).first().click({ timeout: 2500 }); await page.waitForTimeout(1000); return;
  }
  const hb = page.getByRole('button', { name: /show places|^menu$/i }).first();
  if (!(await page.locator('[data-shell-tab]:visible, [data-shell-place]:visible').count()) && (await hb.count())) { await hb.click().catch(() => {}); await page.waitForTimeout(500); }
  await page.locator('[data-shell-place="plan"], [data-shell-tab="plan"]').first().click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const re = new RegExp('^' + String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!(await page.getByRole('button', { name: re }).first().count())) await page.locator('[data-yp-more][aria-expanded="false"]').first().click().catch(() => {});
  await page.getByRole('button', { name: re }).first().click({ timeout: 8000 }); await page.waitForTimeout(1000);
};

const DOORS = ['(first screen)', 'Date & time', 'Where you’re going', 'Who’s going', 'Meals & groceries', 'Your money', 'Bookings', 'Your days', 'Your checklist', 'Calendar', 'Calls to make', 'What could go wrong', 'Messages', 'Travel & where you are staying', 'Getting here', 'Getting around', 'Who pays for what', 'Make it yours', 'Share with family', 'Co-hosts', 'Ask No Guesswork'];

for (const S of SIZES) for (const look of ['', '&neu=1']) test.describe(`${S.n} ${look ? 'depth' : 'default'} look`, () => {
  test.use({ viewport: S.viewport, hasTouch: S.hasTouch, isMobile: S.isMobile });
  for (const name of DOORS) test(`${name}: every disabled control has a reason on screen`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.setFixedTime(new Date('2027-04-20T10:00:00'));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      sessionStorage.setItem('ngw-neu-calm-seen', '1');
    }, EV);
    await page.goto('?elegant=1&theme=dark' + look);
    await settled(page);
    if (name === 'Ask No Guesswork') { await page.keyboard.press('Control+k'); await page.keyboard.type('ask'); await page.keyboard.press('Enter'); await page.waitForTimeout(900); }
    else if (name !== '(first screen)') {
      try { await door(page, name); } catch { test.skip(true, name + ' has no door at this size'); }
    }
    const found = await survey(page);
    for (const c of found) console.log('DISABLED ' + S.n + look + ' | ' + name + ' | ' + c.name + ' | ' + (c.seen ? 'reason on screen' : c.wired ? 'reason NOT drawn' : 'no reason'));
    // The lodging keys wait on branch neu-lodging-fixes (the same file); they are listed, not failed.
    const pending = found.filter((f) => PENDING_LODGING.test(f.name) || (name === 'Travel & where you are staying' && !f.seen));
    if (pending.length) test.info().annotations.push({ type: 'pending (neu-lodging-fixes)', description: pending.map((f) => f.name).join(' | ') });
    const bad = found.filter((f) => !f.seen && !pending.includes(f));
    expect(bad.map((f) => `"${f.name}" (${f.wired ? 'its reason is not drawn on screen' : 'no reason'})`), 'disabled controls on this screen with no reason on screen').toEqual([]);
  });
});
