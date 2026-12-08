// ─── THE LIVE ACCESSIBILITY AUDIT IS CLOSED (Stage 9 W7, 12/3/2026) ─────────
// docs/audits/2026-12-03_W7_A11Y_LIVE.md measured the live build (6eb0018a)
// against the bar: axe 0 serious / 0 critical in both themes at 390 and 1440,
// plus measure-don't-look. One test group per finding, each written red first:
//   1. CRITICAL aria-allowed-attr: the engine's pick on Calls to make (new
//      parts, new shell) was a role="note" carrying aria-checked.
//   2. SERIOUS color-contrast: the Guests and Budget tiles (.tile-b/.tile-c) at
//      2.31-2.51:1 in light. They sat under a decorative scroll-in fade
//      (strataFocus, opacity .5 -> 1) while below the fold.
//   3. Focus fell to <body> when Search closed (Escape or Done).
//   4. The vendor booking-status pill's hit area was 24 tall at 390 (its 44px
//      expander was switched off for fine pointers).
//   5. The first-visit privacy notice dimmed a board that still works to
//      2.88-4.24:1. The page is no longer dimmed; the notice keeps its title
//      and lit edge.
//   6. "Show less" in the dark invite preview: white on the hovered default
//      button, 4.16:1.
// axe-core 4.10.2 is the audit's version, injected as the audit's runner did
// (bypassCSP). Made-up and built-in sample plans only; nothing is sent.
// THE AUDIT'S "DEFAULT SHELL" WAS THE OLD SHELL (#417 flip, 12/4/2026). It was
// measured on main, where the old shell is the default. With the new shell the
// default, the findings that live in the old shell's structure are pinned
// ?shell=old, each with its counterpart on the new shell named beside it:
//   2. the tiles: the new shell draws no tiles on the board; its own board is
//      measured at 390 in "2. new shell (the default) …" below.
//   3. Search at 390: the new shell's phone board has no Search button to
//      return to; the new shell's opener is measured at 1440 ("3. new shell").
//   5. the privacy notice: the new shell puts it in the page, not in a toast
//      (theNewShellsNoticesSitInThePage, "without any switch the note sits in
//      the page, not in a toast", which also counts no [data-toast-dim]).
//   6. "Show less": ?open=invite opens Your invite in the Guests kit (audit
//      F-24); the old sheet's button is pinned ?parts=old, and the kit's own
//      on Design this page is measured the same way ("6. default …").
import { test, expect, settled, sheetSettled, openSectionByName, openVendorCards } from './fixtures.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PNG } from 'pngjs';
import { PART_NAME } from './partNames.mjs';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
test.use({ bypassCSP: true });

const PHONE = [390, 844];
const DESK = [1440, 900];

const seriousOrCritical = async (page, include) => {
  await page.evaluate(AXE);
  return page.evaluate(async (inc) => {
    const r = await window.axe.run(inc ? { include: [inc] } : document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .flatMap((v) => v.nodes.map((n) => `${v.impact} ${v.id}: ${n.target.join(' ')}`));
  }, include || null);
};

// The built-in sample, entered the way a first-time host does (as the audit did).
const sample = async (page, [w, h], theme, query = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(`./?theme=${theme}${query}`);
  await page.getByRole('button', { name: /explore a sample/i }).first().click();
  await settled(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
};

// ── 1. The engine's pick on Calls to make carries no ARIA it may not ─────────
for (const theme of ['light', 'dark']) {
  for (const vp of [PHONE, DESK]) {
    test(`1. new shell, Calls to make, ${theme} at ${vp[0]}: axe has no serious or critical`, async ({ page }) => {
      await sample(page, vp, theme, '&parts=new&shell=new');
      await openSectionByName(page, 'Calls to make');
      const pick = page.locator('[data-engine-pick] .row.choice.pick').first();
      await expect(pick).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(800);
      expect(await seriousOrCritical(page)).toEqual([]);
      // Still reads as our pick, with its filled dot.
      await expect(pick).toContainText('Our pick');
      expect(await pick.locator('.radio').evaluate((r) => getComputedStyle(r, '::after').content)).not.toBe('none');
    });
  }
}

// ── 2. The Guests and Budget tiles read in light, below the fold too ────────
// Below the fold is where the scroll-in fade holds them at its first frame.
const tilesStayBelowTheFold = async (page) => {
  const top = await page.locator('.tile-b').first().evaluate((t) => t.getBoundingClientRect().top);
  expect(top, 'the tiles must start below the fold for this to measure the fade').toBeGreaterThan(await page.evaluate(() => innerHeight));
};
test('2. ?shell=old, light at 390: the board has no serious or critical (tiles below the fold)', async ({ page }) => {
  await sample(page, PHONE, 'light', '&shell=old');
  await page.reload();
  await settled(page);
  await page.waitForTimeout(1200);
  await tilesStayBelowTheFold(page);
  expect(await seriousOrCritical(page)).toEqual([]);
});
test('2. new shell (the default), light at 390: the board has no serious or critical', async ({ page }) => {
  await sample(page, PHONE, 'light');
  await expect(page.locator('[data-shell]').first()).toBeVisible();
  await page.waitForTimeout(1200);
  expect(await seriousOrCritical(page)).toEqual([]);
});
for (const vp of [PHONE, DESK]) {
  test(`2. default shell, Guests kit, light at ${vp[0]}: axe has no serious or critical`, async ({ page }) => {
    await sample(page, vp, 'light');
    await openSectionByName(page, PART_NAME.guests);
    await sheetSettled(page);
    await page.waitForTimeout(1500);
    expect(await seriousOrCritical(page)).toEqual([]);
  });
}

// ── 3. Closing Search gives focus back to what opened it ─────────────────────
const searchOpener = (page) => page.getByRole('button', { name: /^(Search|Search your plan|Find anything in your plan)$/ }).filter({ visible: true }).first();
for (const [label, vp, query] of [['?shell=old', PHONE, '&shell=old'], ['default', DESK, ''], ['new shell', DESK, '&parts=new&shell=new']]) {
  for (const how of ['Escape', 'Done']) {
    test(`3. ${label} at ${vp[0]}: closing Search with ${how} returns focus to its opener`, async ({ page }) => {
      await sample(page, vp, 'light', query);
      const opener = searchOpener(page);
      await opener.focus();
      const mark = await opener.evaluate((e) => { e.dataset.w7Opener = '1'; return e.getAttribute('aria-label') || e.textContent.trim(); });
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Search' });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('input')).toBeFocused();
      if (how === 'Escape') await page.keyboard.press('Escape');
      else await dialog.getByRole('button', { name: 'Done' }).click();
      await expect(dialog).toHaveCount(0);
      await page.waitForTimeout(300);
      const at = await page.evaluate(() => { const a = document.activeElement; return a && a.dataset.w7Opener ? 'opener' : (a ? a.tagName.toLowerCase() : 'none'); });
      expect(at, `focus after closing Search opened from "${mark}"`).toBe('opener');
      // The next Tab moves on from there, not from the top of the page.
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement && document.activeElement.tagName.toLowerCase())).not.toBe('body');
    });
  }
}

// ── 4. The booking-status pill is a 44-tall target at 390 ────────────────────
test(`4. default shell at 390, ${PART_NAME.vendors}: each booking-status pill hit-tests 44 tall`, async ({ page }) => {
  await sample(page, PHONE, 'light');
  // The cards are one tap down from the part page (openVendorCards).
  await openVendorCards(page);
  await sheetSettled(page);
  const pills = page.locator('button.vc-pill[data-vaction="booking"]');
  await expect(pills.first()).toBeVisible();
  const n = await pills.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const pill = pills.nth(i);
    await pill.scrollIntoViewIfNeeded();
    const { tall, box } = await pill.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const hits = (y) => { const t = document.elementFromPoint(x, y); return t === el || el.contains(t); };
      let up = 0; while (up < 40 && hits(r.top + r.height / 2 - up - 1)) up++;
      let down = 0; while (down < 40 && hits(r.top + r.height / 2 + down + 1)) down++;
      return { tall: up + down + 1, box: [Math.round(r.width), Math.round(r.height)] };
    });
    expect(tall, `pill ${i} (box ${box.join('x')}) is a ${tall}px-tall target`).toBeGreaterThanOrEqual(44);
  }
  // The look is kept: the pill itself is still its quiet size.
  expect((await pills.first().boundingBox()).height).toBeLessThan(30);
});

// ── 5. The privacy notice does not dim a board that still works ─────────────
// Analytics is off on localhost, so the page is reached under a made-up host
// (as theAnalyticsNoticeStandsOut does). PostHog is answered locally.
const mapHost = (page) => page.route(/^http:\/\/ngw\.test(:\d+)?\//,
  async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));
const shot = async (page, clip) => PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' }));
for (const theme of ['light', 'dark']) {
  for (const vp of [PHONE, DESK]) {
    test(`5. ?shell=old, ${theme} at ${vp[0]}: the board is painted the same with the privacy notice up`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width: vp[0], height: vp[1] });
      await page.emulateMedia({ colorScheme: theme });
      await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
      await page.addInitScript(() => {
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
        localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      });
      await mapHost(page);
      await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + `?elegant=1&shell=old&theme=${theme}`);
      await settled(page);
      const notice = page.locator('.toast', { hasText: 'We count which parts of the app' });
      await expect(notice).toBeVisible({ timeout: 8000 });
      await page.waitForTimeout(900); // past any fade-in
      // The whole frame, less the notice's own box and its glow.
      const clip = { x: 0, y: 0, width: vp[0], height: vp[1] };
      const t = await notice.boundingBox();
      const pad = 48;
      const inToast = (x, y) => x >= t.x - pad && x <= t.x + t.width + pad && y >= t.y - pad && y <= t.y + t.height + pad;
      const up = await shot(page, clip);
      await notice.evaluate((e) => { e.style.setProperty('display', 'none', 'important'); });
      await page.evaluate(() => document.querySelectorAll('[data-toast-dim]').forEach((d) => d.remove()));
      await page.waitForTimeout(200);
      const clear = await shot(page, clip);
      let worst = 0;
      for (let y = 0; y < up.height; y++) {
        for (let x = 0; x < up.width; x++) {
          if (inToast(x, y)) continue;
          const k = (y * up.width + x) * 4;
          const d = Math.abs(up.data[k] - clear.data[k]) + Math.abs(up.data[k + 1] - clear.data[k + 1]) + Math.abs(up.data[k + 2] - clear.data[k + 2]);
          if (d > worst) worst = d;
        }
      }
      expect(worst, 'the board under the notice was painted darker than without it').toBeLessThan(24);
      await expect(page.locator('[data-toast-dim]')).toHaveCount(0);
    });
  }
}

// ── 6. "Show less" in the dark invite preview reads at 4.5:1 ────────────────
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// The glyphs are the pixels that change when only the text is made transparent;
// the 95th percentile of their ratio is the glyph core (the audit's method).
const paintedRatio = async (page, loc) => {
  const b = await loc.boundingBox();
  const clip = { x: Math.floor(b.x), y: Math.floor(b.y), width: Math.ceil(b.width), height: Math.ceil(b.height) };
  const a = await shot(page, clip);
  await loc.evaluate((e) => { e.style.setProperty('transition', 'none', 'important'); e.style.setProperty('color', 'transparent', 'important'); });
  const n = await shot(page, clip);
  await loc.evaluate((e) => { e.style.removeProperty('color'); e.style.removeProperty('transition'); });
  const rs = [];
  for (let k = 0; k < a.data.length; k += 4) {
    const p = [a.data[k], a.data[k + 1], a.data[k + 2]]; const q = [n.data[k], n.data[k + 1], n.data[k + 2]];
    if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 6) continue;
    rs.push(ratio(p, q));
  }
  rs.sort((x, y) => x - y);
  return { ratio: +rs[Math.floor(rs.length * 0.95)].toFixed(2), glyphs: rs.length };
};
for (const vp of [PHONE, DESK]) {
  test(`6. ?parts=old, dark at ${vp[0]}: "Show less" in the invite preview reads at 4.5:1, hovered and at rest`, async ({ page }) => {
    await sample(page, vp, 'dark', '&parts=old');
    await page.goto('./?theme=dark&parts=old&open=invite');
    await settled(page);
    const btn = page.locator('.ivd-full');
    await expect(btn).toBeVisible({ timeout: 15_000 });
    await btn.click();
    await expect(btn).toHaveText('Show less');
    await page.waitForTimeout(300);
    const hovered = await paintedRatio(page, btn);
    expect(hovered.glyphs).toBeGreaterThan(8);
    expect(hovered.ratio, 'hovered (where a tap leaves it)').toBeGreaterThanOrEqual(4.5);
    await page.mouse.move(0, 0);
    await btn.blur();
    await page.waitForTimeout(300);
    expect((await paintedRatio(page, btn)).ratio, 'at rest').toBeGreaterThanOrEqual(4.5);
  });
}
// The same button on the default path: Your invite → Design this page in the
// Guests kit (audit F-24), whose framed preview has its own "See the full
// invite" / "Show less" (src/guestsKit/InvitePreview.jsx).
// MOVED (owner-approved invite renders, frame r2-1, 12/4/2026): Design this
// page's card is the Looks deck, the frame alone; the button lives on the
// preview on Your invite, a page back. Same button, same floors.
for (const vp of [PHONE, DESK]) {
  test(`6. default (Your invite), dark at ${vp[0]}: "Show less" in the invite preview reads at 4.5:1, hovered and at rest`, async ({ page }) => {
    await sample(page, vp, 'dark');
    await page.goto('./?theme=dark&open=invite');
    await settled(page);
    const kit = page.locator('[data-guests-kit="invite"]');
    await expect(kit.locator('[data-preview-frame]')).toBeVisible({ timeout: 15_000 });
    const btn = kit.getByRole('button', { name: 'See the full invite' });
    await expect(btn).toBeVisible();
    await btn.click();
    const less = kit.getByRole('button', { name: 'Show less' });
    await expect(less).toBeVisible();
    await less.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const hovered = await paintedRatio(page, less);
    expect(hovered.glyphs).toBeGreaterThan(8);
    expect(hovered.ratio, 'hovered (where a tap leaves it)').toBeGreaterThanOrEqual(4.5);
    await page.mouse.move(0, 0);
    await less.blur();
    await page.waitForTimeout(300);
    expect((await paintedRatio(page, less)).ratio, 'at rest').toBeGreaterThanOrEqual(4.5);
  });
}
