// ─── THE INVITE'S MESSAGE STANDS APART FROM ITS PICKER (owner, 12/3/2026) ────
// Owner report 12/3 4:53 PM EST, iPad landscape, dark, Guests & invite → Your
// invite: "Section blends a bit." Measured on main (6eb0018), dark and light,
// at 390, 834, 1194 and 1440:
//   - the tone picker and the message preview were ONE surface (dark #1e1f22
//     on both, light #fffefb on both: 1.00:1), 10px apart, no edge, no shadow;
//   - the picker wrapped 3 + 2 at every width (Playful and Formal alone);
//   - "Save this version" began 0px after "The reply link goes in when it's
//     sent." on one line, with no edge, so it did not read as a button.
// Owner OK 12/3 5:23 PM EST: option A without its label. The message is its
// own lifted surface with a 1px edge, 18px under a one-row picker, and "Save
// this version" is a 44px outlined button set apart from the sentence. The
// floors are option A's measured numbers: message vs picker 1.32:1 in dark,
// 1.185:1 in light (WCAG relative luminance, composited from the page down).
// MOVED (owner-approved invite renders, frame 4a, 12/4/2026): the words and
// their picker have their own page, Message, pushed from Your invite's Message
// row, and "Save this version" is gone: a voice picked is saved when she picks
// it. The surface, edge, gap and one-row floors are unchanged; the Save button
// checks become "a pick is saved with nothing more to tap".
// MIGRATED (renders frame r2-5, 12/4/2026): the one-row picker became a swipe
// card whose tap path, "Style: As written ⌄", sits under the message. The
// picker measured is that Style button: the message stands apart from it by
// the same floors, 16px or more away (now above it), its label on one line,
// unclipped; its menu lists the five styles in order, and a pick is saved.
// Read from this browser only; nothing is sent.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';
import { PART_NAME } from './partNames.mjs';

const SEED = JSON.parse(fs.readFileSync(new URL('../../src/lib/__tests__/fixtures/guestsAuditSeed.json', import.meta.url), 'utf8'));
const FLOOR = { dark: 1.32, light: 1.185 };

const openInvite = async (page, [w, h], theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [SEED.plan, theme]);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 700 });
  await page.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click();
  await page.locator('[data-guests-kit="invite"] [data-invite-row="message"]').click();
  await expect(page.locator('[data-guests-kit="invite-message"] [data-message]')).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-guests-kit] [data-message]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
};

const measure = (page) => page.evaluate(() => {
  const kit = document.querySelector('[data-guests-kit]');
  const msg = kit.querySelector('[data-message]');
  const seg = kit.querySelector('[data-style-menu]');
  const cv = document.createElement('canvas').getContext('2d');
  const rgb = (c) => {
    const m = c.match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/);
    if (m) return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
    cv.fillStyle = '#000'; cv.fillStyle = c; const s = cv.fillStyle;
    if (s.startsWith('#')) return { r: parseInt(s.slice(1, 3), 16), g: parseInt(s.slice(3, 5), 16), b: parseInt(s.slice(5, 7), 16), a: 1 };
    const x = s.match(/[\d.]+/g).map(Number); return { r: x[0], g: x[1], b: x[2], a: x.length > 3 ? x[3] : 1 };
  };
  // The color a surface shows: every background from the root down, composited.
  const shown = (el) => {
    const chain = []; for (let e = el; e; e = e.parentElement) chain.unshift(e);
    let c = { r: 255, g: 255, b: 255 };
    for (const e of chain) {
      const bg = getComputedStyle(e).backgroundColor; if (!bg || bg === 'transparent') continue;
      const x = rgb(bg); c = { r: x.r * x.a + c.r * (1 - x.a), g: x.g * x.a + c.g * (1 - x.a), b: x.b * x.a + c.b * (1 - x.a) };
    }
    return c;
  };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const sr = seg.getBoundingClientRect(); const mr = msg.getBoundingClientRect();
  const btns = [seg];
  const save = [...kit.querySelectorAll('button')].find((b) => /^Save this version$/.test(b.textContent.trim()));
  const line = save && save.closest('p');
  let sentence = null;
  if (line && line.firstChild && line.firstChild.nodeType === 3) { const rg = document.createRange(); rg.selectNodeContents(line.firstChild); sentence = rg.getBoundingClientRect(); }
  const br = save && save.getBoundingClientRect(); const bs = save && getComputedStyle(save);
  return {
    messageVsPicker: ratio(shown(msg), shown(seg)),
    edge: parseFloat(getComputedStyle(msg).borderTopWidth),
    gap: Math.round(sr.top - mr.bottom),
    // One line: no taller than its 44px target with the label's own line.
    rows: Math.round(sr.height) <= 48 ? 1 : 2,
    clipped: btns.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > sr.right + 1 || b.getBoundingClientRect().left < sr.left - 1).map((b) => b.textContent.trim()),
    save: save ? {
      h: Math.round(br.height), edge: parseFloat(bs.borderTopWidth),
      sameLine: !!sentence && Math.abs((sentence.top + sentence.height / 2) - (br.top + br.height / 2)) < 8,
      gapX: sentence ? Math.round(br.left - sentence.right) : null,
    } : null,
  };
});

for (const theme of ['dark', 'light']) {
  for (const [w, h] of [[1194, 834], [834, 1194]]) {
    test(`${theme} at ${w}x${h}: the message is its own surface, the picker is one row, a pick is saved`, async ({ page }) => {
      await openInvite(page, [w, h], theme);
      const r = await measure(page);
      const why = JSON.stringify(r);
      expect(r.messageVsPicker, `message vs picker (${theme}) ${why}`).toBeGreaterThanOrEqual(FLOOR[theme]);
      expect(r.edge, `the message has an edge ${why}`).toBeGreaterThanOrEqual(1);
      expect(r.gap, `space between picker and message ${why}`).toBeGreaterThanOrEqual(16);
      expect(r.rows, `the picker is one row ${why}`).toBe(1);
      expect(r.clipped, 'clipped').toEqual([]);
      expect(r.save, 'no Save this version: a pick is saved when made').toBeNull();
      await page.locator('[data-guests-kit] [data-style-menu]').click();
      const menu = page.getByRole('menu', { name: 'Style' });
      await expect(menu.getByRole('menuitemradio')).toHaveText(['As written ✓', 'Tighter', 'Warmer', 'Playful', 'Formal']);
      await menu.getByRole('menuitemradio', { name: 'Warmer' }).click();
      await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].inviteMessageDraft || {}).voice)).toBe('warmer');
      await expect(page.locator('[data-guests-kit] [data-done]')).toContainText('Warmer it is. Nothing was sent.');
    });
  }
}

test('dark at 390: the picker fits one row and the message still stands apart', async ({ page }) => {
  await openInvite(page, [390, 844], 'dark');
  const r = await measure(page);
  expect(r.clipped, 'clipped').toEqual([]);
  expect(r.rows, JSON.stringify(r)).toBe(1);
  expect(r.messageVsPicker).toBeGreaterThanOrEqual(FLOOR.dark);
  expect(r.save).toBeNull();
});
