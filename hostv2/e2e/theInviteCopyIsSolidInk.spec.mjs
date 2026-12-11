// ─── THE INVITE'S COPY IS ONE SOLID INK, ON AN EVEN PAPER (owner, 12/1–12/2/2026) ──
//
// Owner, on the invite: "Don't want copy to have gradient on top", then
// "Gradient coming from the top left is still too strong. Dark papers are still
// too mottled." Nothing used a text gradient: on a phone the copy's wrapper is
// display:contents, so the paper's texture (::before) and its 118° white sheen
// (::after) painted OVER the title, lighter on its left. The paper's layers now
// sit under the copy, the sheen is gone, and the paper's colour is even.
// Measured on the rendered page, at 390 and 1194, on a light and a dark paper.
// The plan's foil (12/6/2026) is the only copy clipped to a gradient: the title
// and the monogram's letter, on Plum and Ivory.
// Made-up event; no real names.
//
// 12/11/2026 AMENDMENT (owner approved scoping it: "Yes title"): the ruling is relaxed for ONE element, the TITLE
// (.inv2-name), on a STOCK with foil on. There the title may be filled with the chosen metal's gradient (a mirror on a
// dark stock, a restrained leaf on a light one; lib/inviteTone titleFoil, gated at 3:1 on the stock's ground).
// Nothing else is relaxed: every other line of copy is still one solid ink on an even paper, a paper (not a stock)
// keeps its flat title, and foil Off, Debossed and a metal that cannot clear the gate (Cream linen) stay solid.
// The title that wears a gradient keeps a solid `color` fallback, has no blend mode, no filter and no animation, and
// NO other element is gradient-clipped (the last block of this file).
import { test, expect } from '@playwright/test';
import { PNG } from 'pngjs';
import { addSheet } from './fixtures.mjs';

const EVENT = (style) => ({
  id: 'cust-solid-ink', rsvpCode: 'solid-ink-code', name: "Sam's Football Watch Party", type: 'Watch Party', date: '2027-01-17',
  startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Example Ln', venueCity: 'Springfield, VA',
  hostName: 'Sam', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});
const open = async (page, size, style) => {
  await page.setViewportSize(size);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => {
    localStorage.clear();
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
  }, EVENT(style));
  await page.goto('./?rsvp=solid-ink-code');
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1500);
};
// CIE L* of a pixel.
const lstar = (r, g, b) => {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};
const pixels = (buf) => { const png = PNG.sync.read(buf); return { w: png.width, h: png.height, at: (x, y) => { const i = (y * png.width + x) * 4; return lstar(png.data[i], png.data[i + 1], png.data[i + 2]); } }; };

// The paper cards too. A paper with a foil gradient (Plum, Ivory) follows the
// approved foil plan (round 3; Ivory d3 the owner's pick 12/4; restored
// 12/6/2026): its TITLE is foil, the gradient clipped to the letters, and is
// the one clipped copy; every other word stays one solid ink. Taupe (no
// gradient) keeps the flat title.
const CASES = [['a light paper', 'cloud-clay'], ['a dark paper', 'midnight-gold:4'],
  ['Plum suede', 'plum-suede'], ['Taupe suede', 'taupe-suede'], ['Ivory paper', 'ivory-paper']];
const DARK = new Set(['midnight-gold:4', 'plum-suede', 'taupe-suede']);
const FOIL_TITLE = new Set(['plum-suede', 'ivory-paper']);
const SIZES = [{ width: 390, height: 844 }, { width: 1194, height: 834 }];

for (const [label, style] of CASES) for (const size of SIZES) {
  test.describe(`${label} at ${size.width}`, () => {
    if (FOIL_TITLE.has(style)) test('the title is the plan’s foil: a gradient clipped to its letters', async ({ page }) => {
      await open(page, size, style);
      const t = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.inv2-name')); return { clip: c.webkitBackgroundClip || c.backgroundClip, grad: /linear-gradient/.test(c.backgroundImage) }; });
      expect(t).toEqual({ clip: 'text', grad: true });
    });
    else test('the title is one ink from its left to its right', async ({ page }) => {
      await open(page, size, style);
      const shot = pixels(await page.locator('.inv2-name').screenshot());
      // The glyph ink in each third: the darkest pixels on a light paper, the brightest on a dark one.
      const dark = DARK.has(style);
      const third = (k) => {
        const vals = [];
        for (let y = 0; y < shot.h; y++) for (let x = Math.floor(k * shot.w / 3); x < Math.floor((k + 1) * shot.w / 3); x++) vals.push(shot.at(x, y));
        vals.sort((a, b) => a - b);
        const n = Math.max(1, Math.floor(vals.length * 0.02));
        const ink = dark ? vals.slice(-n) : vals.slice(0, n);
        return ink.reduce((s, v) => s + v, 0) / ink.length;
      };
      const [left, , right] = [third(0), third(1), third(2)];
      expect(Math.abs(left - right), `title ink L* left ${left.toFixed(1)} vs right ${right.toFixed(1)}`).toBeLessThanOrEqual(2);
    });

    test('no copy is filled with a gradient, and the paper’s layers sit under it', async ({ page }) => {
      await open(page, size, style);
      const found = await page.evaluate(() => {
        const sheet = document.querySelector('.inv2-sheet');
        const clipped = [...sheet.querySelectorAll('*')].filter((el) => {
          const cs = getComputedStyle(el);
          return /text/.test(cs.backgroundClip || '') || /text/.test(cs.webkitBackgroundClip || '') || (cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color && cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)');
        }).map((el) => el.className);
        const b = getComputedStyle(sheet, '::before'), a = getComputedStyle(sheet, '::after');
        // No blend mode either: one inside the sheet drops the copy's subpixel
        // smoothing, so its own pixels change with the paper (CI, 12/2/2026).
        return { clipped, isolation: getComputedStyle(sheet).isolation, beforeZ: b.zIndex, afterZ: a.zIndex, sheen: /118deg/.test(a.backgroundImage),
          blend: [b.mixBlendMode, a.mixBlendMode] };
      });
      found.clipped = found.clipped.map((c) => (/inv2-name/.test(c) ? 'the title' : /inv2-mono-v/.test(c) ? 'the monogram letter' : c));
      expect(found).toEqual({ clipped: FOIL_TITLE.has(style) ? ['the monogram letter', 'the title'] : [], isolation: 'isolate', beforeZ: '-1', afterZ: '-1', sheen: false, blend: ['normal', 'normal'] });
    });

    test('the paper is one even colour: no top-left glow, no mottle', async ({ page }) => {
      await open(page, size, style);
      await addSheet(page, '.inv2-sheet > *{visibility:hidden !important}');
      await page.waitForTimeout(200);
      const box = await page.locator('.inv2-sheet').boundingBox();
      const clip = { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, size.height - box.y) };
      const shot = pixels(await page.screenshot({ clip }));
      // Average L* over 24px cells, inset from the rounded edges, then the spread
      // between the 3rd and 97th percentile cell and the top-left cell's lift.
      const cell = 24, cells = [];
      const x0 = Math.floor(shot.w * 0.06), y0 = Math.floor(shot.h * 0.06);
      for (let y = y0; y + cell <= shot.h - y0; y += cell) for (let x = x0; x + cell <= shot.w - x0; x += cell) {
        let s = 0; for (let j = 0; j < cell; j += 2) for (let i = 0; i < cell; i += 2) s += shot.at(x + i, y + j);
        cells.push({ x, y, v: s / ((cell / 2) ** 2) });
      }
      const vals = cells.map((c) => c.v).sort((a, b) => a - b);
      const spread = vals[Math.floor(vals.length * 0.97)] - vals[Math.floor(vals.length * 0.03)];
      const mid = cells.filter((c) => Math.abs(c.x - shot.w / 2) < shot.w / 8 && Math.abs(c.y - shot.h / 2) < shot.h / 10);
      const corner = cells.filter((c) => c.x < x0 + shot.w / 4 && c.y < y0 + shot.h / 6);
      const avg = (a) => a.reduce((s, c) => s + c.v, 0) / a.length;
      const lift = avg(corner) - avg(mid);
      expect({ spread: spread <= 4, lift: lift <= 2.5 }, `spread ${spread.toFixed(2)} L*, top-left lift ${lift.toFixed(2)} L*`).toEqual({ spread: true, lift: true });
    });
  });
}

// ─── The title of a STOCK may wear its metal; nothing else may (12/11/2026, owner: "Yes title") ──────────────────
// [label, inviteStyle, wears a gradient]
const STOCK_CASES = [
  ['Navy linen, gold (dark, mirror)', 'linen-navy', true],
  ['Oxblood leather, silver (dark, mirror)', 'pebble-oxblood:silver', true],
  ['Noir & Caramel linen, rose gold (dark, mirror)', 'linen-wine-noir-caramel:rose', true],
  ['Heavy ivory, gold (light, leaf)', 'heavy-ivory', true],
  ['Cream linen (cannot clear 3:1: solid ink)', 'linen-cream', false],
  ['Navy linen, foil off (solid ink)', 'linen-navy:flat', false],
  ['Brown linen, Debossed (a filter: solid ink)', 'linen-brown:debossed', false],
];
for (const [label, style, wears] of STOCK_CASES) for (const size of SIZES) {
  test.describe(`${label} at ${size.width}`, () => {
    test(wears ? 'the title is the metal’s gradient over a solid color fallback; no blend, no filter, no animation' : 'the title stays one solid ink', async ({ page }) => {
      await open(page, size, style);
      const t = await page.evaluate(() => {
        const el = document.querySelector('.inv2-name'), cs = getComputedStyle(el);
        return { color: cs.color, fill: cs.webkitTextFillColor, clip: cs.webkitBackgroundClip || cs.backgroundClip, image: cs.backgroundImage,
          blend: cs.mixBlendMode, filter: cs.filter, animation: cs.animationName, transition: cs.transitionProperty };
      });
      // A solid color fallback either way: the one flat foil ink, opaque.
      expect(t.color).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
      expect(t.blend).toBe('normal');
      expect(t.animation, 'static: no shimmer').toBe('none');
      if (wears) {
        expect(t.filter, 'the gradient title carries no filter').toBe('none');
        expect(t.clip).toBe('text');
        expect(t.image).toMatch(/^linear-gradient\(/);
        expect(t.fill).toBe('rgba(0, 0, 0, 0)');
      } else {
        // Debossed keeps its pressed-letter filter on ONE solid ink (as it always did); it is never combined with the gradient.
        expect(t.clip).not.toBe('text');
        expect(t.image).toBe('none');
      }
    });
    test('no other element is gradient-clipped, and the stock’s layers sit under the copy with no blend', async ({ page }) => {
      await open(page, size, style);
      const found = await page.evaluate(() => {
        const sheet = document.querySelector('.inv2-sheet');
        const clipped = [...sheet.querySelectorAll('*')].filter((el) => {
          const cs = getComputedStyle(el);
          return /text/.test(cs.backgroundClip || '') || /text/.test(cs.webkitBackgroundClip || '') || cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)';
        }).map((el) => (el.classList.contains('inv2-name') ? 'TITLE' : el.className));
        const b = getComputedStyle(sheet, '::before'), a = getComputedStyle(sheet, '::after');
        return { clipped, isolation: getComputedStyle(sheet).isolation, beforeZ: b.zIndex, afterZ: a.zIndex, blend: [b.mixBlendMode, a.mixBlendMode] };
      });
      expect(found).toEqual({ clipped: wears ? ['TITLE'] : [], isolation: 'isolate', beforeZ: '-1', afterZ: '-1', blend: ['normal', 'normal'] });
    });
  });
}
