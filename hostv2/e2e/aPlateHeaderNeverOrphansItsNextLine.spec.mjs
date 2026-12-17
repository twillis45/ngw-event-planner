// ─── A PLATE'S HEADER NEVER ORPHANS ITS "NEXT:" LINE (owner screenshot, 12/16/2026) ───
// Once the lit key named the work ("Answer the 3 guest questions", "Go with designated grill master"), the key got longer than the old "Open".
// Sitting top-right in the plate's head, it squeezed the name block: "Guests & invite" wrapped to two lines, and "Next: Your answers · 3 to answer"
// left "· 3 to answer" alone on a line. Every row on Your plan is opened here (the app's own list, never a hand list) and the head is MEASURED:
//   1. the "Next:" line has no orphan: its last line is not a lone fragment (under 25% of the line's box, or starting with the "·" separator);
//   2. the title is on one line whenever it fits one line in the head's full width (never wrapped needlessly);
//   3. the key overlaps neither the title nor the "Next:" line, and stays inside the head;
//   4. ONE layout rule for every key: either every key is beside the name block, or every key is below it.
// The phone has no plate (a row opens its page), so there the check reads zero plates and says so; it never passes by assuming.
// Seeds: a cookout and a wedding. Made-up plans only; nothing leaves the page.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const base = (o) => ({ createdAt: '2026-11-01', vendors: [], guests: [], timeline: [], budget: [], guestCountSource: 'host', ...o });
const guests = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i % 3 === 0 ? 'Pending' : 'Yes', email: 'g' + i + '@example.com' }));
const SEEDS = {
  cookout: base({ id: 'e2e-ph-cookout', name: 'Lee’s cookout', type: 'Backyard BBQ', date: dateIn(12), startTime: '15:00', venueKind: 'home', venue: 'Home', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestCount: 20, guests: guests(20), totalBudget: 500 }),
  wedding: base({ id: 'e2e-ph-wedding', name: 'Ana and Ben', type: 'Wedding', date: dateIn(120), startTime: '16:00', venue: 'Elm Court Hall', venueKind: 'venue', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestCount: 80, guests: guests(12), totalBudget: 20000,
    vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 2500, depositPaid: true, depositAmt: 500 }] }),
};

const boot = async (page, w, h, ev) => {
  await page.setViewportSize({ width: w, height: h });
  page.setDefaultTimeout(10_000);
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const toPlan = async (page) => {
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click();
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
};

// Reads the open plate's head. Lines are found per character (Range rects grouped by their top), so a fragment is a measured thing, not a guess.
const measure = (page) => page.evaluate(() => {
  const plate = document.querySelector('[data-dp-plate]');
  if (!plate || !plate.getClientRects().length) return null;
  const head = plate.querySelector('.neu-dp-head'), h2 = plate.querySelector('[data-dp-title]'), lede = plate.querySelector('[data-dp-lede]'), key = plate.querySelector('[data-dp-key]');
  const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const lines = (el) => {
    const out = []; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.data.length; i++) {
      const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1);
      const rc = rg.getClientRects()[0]; if (!rc || !rc.width) continue;
      const last = out[out.length - 1];
      if (last && Math.abs(last.top - rc.top) < 4) { last.right = Math.max(last.right, rc.right); last.left = Math.min(last.left, rc.left); last.text += n.data[i]; }
      else out.push({ top: rc.top, left: rc.left, right: rc.right, text: n.data[i] });
    }
    return out.map((l) => ({ text: l.text.trim(), w: l.right - l.left }));
  };
  const cs = getComputedStyle(head); const inner = head.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  // the title's natural one-line width: the same text, same type, never wrapping
  const probe = document.createElement('span'); const tcs = getComputedStyle(h2);
  probe.textContent = h2.textContent; probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${tcs.font};letter-spacing:${tcs.letterSpacing}`;
  document.body.appendChild(probe); const natural = probe.getBoundingClientRect().width; probe.remove();
  const t = R(h2), l = lede ? R(lede) : null, k = R(key), hd = R(head);
  const hit = (a, b) => b && a.x < b.r - 0.5 && b.x < a.r - 0.5 && a.y < b.b - 0.5 && b.y < a.b - 0.5;
  return {
    title: h2.textContent.trim(), key: key.textContent.trim(), ledeText: lede ? lede.textContent.trim() : '',
    titleLines: lines(h2).length, titleNatural: Math.round(natural), headInner: Math.round(inner),
    ledeLines: lede ? lines(lede) : [], ledeBox: l ? Math.round(l.w) : 0,
    keyHitsTitle: hit(k, t), keyHitsLede: hit(k, l), keyInHead: k.x >= hd.x - 0.5 && k.r <= hd.r + 0.5 && k.b <= hd.b + 0.5 && k.y >= hd.y - 0.5,
    // beside the name block (same row as the title's top, to its right) or below it (under the last line of the block)
    layout: k.y >= (l || t).b - 1 ? 'below' : 'beside',
    keyBox: [Math.round(k.x), Math.round(k.y), Math.round(k.w)],
  };
});

const VIEWPORTS = [[1440, 900], [1180, 820], [390, 844]];
for (const [family, ev] of Object.entries(SEEDS)) {
  for (const [w, h] of VIEWPORTS) {
    test(`${family} at ${w}: the plate's head never orphans its Next line`, async ({ page }) => {
      test.setTimeout(180_000);
      await boot(page, w, h, ev);
      await toPlan(page);
      const keys = await page.locator('.board[data-shell-view="plan"] .yp-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-yp-section') ? 'section:' + e.getAttribute('data-yp-section') : 'part:' + e.getAttribute('data-yp-part')));
      expect(keys.length, 'the app lists its parts').toBeGreaterThan(3);
      const bad = []; const seen = []; const layouts = new Set();
      for (const k of keys) {
        const sel = '.board[data-shell-view="plan"] ' + (k.startsWith('section:') ? '[data-yp-section="' + k.slice(8) + '"]' : '[data-yp-part="' + k.slice(5) + '"]');
        const row = page.locator(sel).first();
        if (!(await row.count()) || !(await row.isVisible())) continue;
        await row.click().catch(() => {}); await page.waitForTimeout(350);
        const m = await measure(page);
        if (!m) { await page.keyboard.press('Escape'); await page.waitForTimeout(100); if (!(await page.locator('.board[data-shell-view="plan"] .yp-row:visible').count())) await toPlan(page).catch(() => {}); continue; }
        // HW_SHOTS=<dir> also saves the open plate of the named rows (the before/after crops in review-artifacts/card-header-wrap); off by default.
        if (process.env.HW_SHOTS && ['section:guests', 'section:food', 'section:vendors'].includes(k)) { fs.mkdirSync(process.env.HW_SHOTS, { recursive: true }); await page.locator('[data-dp-plate]').screenshot({ path: `${process.env.HW_SHOTS}/${family}-${k.replace(':', '-')}-${w}.png` }); }
        seen.push({ k, ...m }); layouts.add(m.layout);
        const tag = `${family} @${w} ${k} "${m.title}" key "${m.key}"`;
        const lines = m.ledeLines;
        if (lines.length > 1) {
          const lastL = lines[lines.length - 1];
          if (lastL.w < 0.25 * m.ledeBox) bad.push(`${tag}: Next line's last line "${lastL.text}" is ${Math.round(lastL.w)}px of ${m.ledeBox}px (under 25%)`);
          if (lastL.text.startsWith('·')) bad.push(`${tag}: Next line's last line starts with the separator: "${lastL.text}"`);
        }
        if (m.titleLines > 1 && m.titleNatural <= m.headInner) bad.push(`${tag}: title wrapped to ${m.titleLines} lines though it is ${m.titleNatural}px and the head is ${m.headInner}px`);
        if (m.keyHitsTitle || m.keyHitsLede) bad.push(`${tag}: the key overlaps the ${m.keyHitsTitle ? 'title' : 'Next line'}`);
        if (!m.keyInHead) bad.push(`${tag}: the key leaves the head`);
      }
      if (layouts.size > 1) bad.push(`${family} @${w}: two layout rules for the key (${[...layouts].join(' and ')}): ` + seen.map((s) => s.k + '=' + s.layout).join(', '));
      console.log('PLATE_HEAD ' + JSON.stringify({ family, w, plates: seen.length, layouts: [...layouts], rows: seen.map((s) => ({ k: s.k, title: s.title, key: s.key, tl: s.titleLines, nat: s.titleNatural, inner: s.headInner, lede: s.ledeLines.map((x) => x.text + ' [' + Math.round(x.w) + '/' + s.ledeBox + ']'), layout: s.layout })) }));
      if (w < 1024) { console.log(`PLATE_HEAD ${family} @${w}: ${seen.length} plates drawn (a phone row opens its page, so no plate head to measure)`); }
      else expect(seen.length, 'a desktop plate is drawn for at least 3 rows').toBeGreaterThan(2);
      expect(bad, 'plate heads that orphan, wrap needlessly or collide').toEqual([]);
    });
  }
}
