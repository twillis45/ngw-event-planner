// ─── WHERE THE OVER-BUDGET PANEL SITS, AND HOW IT READS (owner-approved
// renders, 12/4/2026) ─────────────────────────────────────────────────────
// iPad landscape: the panel sits in Where you stand (the right column),
// replacing its one-line budget readout. Phone: under the hero. Pinned
// geometry (390x844, 1194x834), both shells. Measured, not eyeballed: nothing
// clips at 390, every text in the panel reads at 4.5:1, its bar and outlined
// chips at 3:1. The step chips mark done with a green ✓ and muted text, open
// ones outlined and bold; the open steps are named ("Budget needs you") where
// "dated work needs you now" stood. Made-up plan only.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { OVER_PLAN, bootOver, visiblePanel } from './overBudgetPlan.mjs';

const PHONE = { width: 390, height: 844 };
const IPAD_LAND = { width: 1194, height: 834 };

// WCAG relative luminance contrast of two computed colors, the element's own
// color against the first opaque background up its tree (alpha composited).
const CONTRAST = () => {
  const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 0]; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1); };
  const bgOf = (el) => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) stack.push(c); if (c[3] >= 1) break; }
    let base = [255, 255, 255, 1];
    if (stack.length && stack[stack.length - 1][3] >= 1) base = stack.pop();
    for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
    return base;
  };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  window.__contrast = (el, prop = 'color', bgEl = el) => { const bg = bgOf(bgEl); const fg = over(parse(getComputedStyle(el)[prop]), bg); return ratio(fg, bg); };
};

test.describe('iPad landscape', () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize(IPAD_LAND); await page.addInitScript(CONTRAST); });

  // PR #467's CI (12/4/2026): beside the old board's fold handle the panel
  // does not fit in Where you stand (it pushed the handle off the first
  // screen; aShortLandscapeFitsEveryAsk, "over budget"). There the column
  // keeps its one-line readout and the panel sits right under the handle.
  test('old shell: Where you stand keeps its line, the panel sits right under the fold handle, and the hero keeps only the sentence', async ({ page }) => {
    await bootOver(page, 'old');
    const shown = await visiblePanel(page);
    expect(shown.length).toBe(1);
    const panel = shown[0];
    await expect(panel).toHaveAttribute('data-bop', 'fold');
    const pb = await panel.boundingBox();
    const fb = await page.locator('.hero.elegant > .efold').boundingBox();
    expect(pb.y, 'the panel is under the handle').toBeGreaterThanOrEqual(fb.y + fb.height - 1);
    await expect(page.locator('.bento .tile-c .t-sub')).toContainText(/\$[\d,]+ expected/);
    await expect(page.locator('[data-bop-sentence]:visible')).toHaveCount(1);
    // The definition note, on iPad.
    await expect(panel.locator('[data-bop-note]')).toHaveText('Expected = what the plan will cost when everything on it is bought, at the prices you chose.');
    await expect(panel.locator('[data-bop-note]')).toBeVisible();
  });

  test('new shell: Your plan’s Where you stand holds the panel', async ({ page }) => {
    await bootOver(page, 'new');
    // Next step: no Where you stand beside the hero, so the panel is under it.
    let shown = await visiblePanel(page);
    expect(shown.length).toBe(1);
    await expect(shown[0]).toHaveAttribute('data-bop', 'hero');
    await page.getByRole('button', { name: 'Your plan', exact: true }).first().click();
    await expect(page.locator('[data-bop="stand"]')).toBeVisible();
    shown = await visiblePanel(page);
    expect(shown.length).toBe(1);
    await expect(shown[0]).toHaveAttribute('data-bop', 'stand');
    await expect(shown[0].locator('[data-bop-note]')).toBeVisible();
  });

  test('the panel reads: text at 4.5:1, the head in the warn color, the bar and its tick at 3:1', async ({ page }) => {
    await bootOver(page, 'old');
    const [panel] = await visiblePanel(page);
    const read = await panel.evaluate((p) => {
      const texts = [...p.querySelectorAll('[data-bop-head],[data-bop-figures],[data-bop-legend] span,[data-bop-part] span,[data-bop-note]')];
      const warn = getComputedStyle(document.documentElement).getPropertyValue('--warn').trim();
      return {
        texts: texts.map((el) => ({ t: el.textContent.trim().slice(0, 30), r: window.__contrast(el) })),
        headColor: getComputedStyle(p.querySelector('[data-bop-head]')).color, warn,
        bought: window.__contrast(p.querySelector('[data-bop-bought]'), 'backgroundColor', p.querySelector('[data-bop-bar]').parentElement),
        tick: window.__contrast(p.querySelector('[data-bop-tick]'), 'backgroundColor', p.querySelector('[data-bop-bar]').parentElement),
        still: window.__contrast(p.querySelector('[data-bop-still]'), 'backgroundColor', p.querySelector('[data-bop-bar]').parentElement),
      };
    });
    for (const t of read.texts) expect(t.r, `"${t.t}" reads at 4.5:1`).toBeGreaterThanOrEqual(4.5);
    expect(read.warn.length).toBeGreaterThan(0);
    expect(read.bought, 'bought segment at 3:1').toBeGreaterThanOrEqual(3);
    expect(read.tick, 'budget tick at 3:1').toBeGreaterThanOrEqual(3);
    expect(read.still, 'still-expected segment at 3:1').toBeGreaterThanOrEqual(3);
    // The head wears the warn color (amber), the same token the app warns in.
    const warnRgb = await page.evaluate((w) => { const s = document.createElement('span'); s.style.color = w; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; }, read.warn);
    expect(read.headColor).toBe(warnRgb);
  });

  test('step chips: done is a green ✓ in muted text, open is outlined and bold', async ({ page }) => {
    await bootOver(page, 'old');
    const chips = page.locator('.part-chips .chip:visible');
    expect(await chips.count()).toBeGreaterThan(1);
    const read = await chips.evaluateAll((els) => els.map((el) => {
      const cs = getComputedStyle(el);
      // The ✓ is drawn by CSS on the chip's empty mark, so its text stays the step's name.
      const markEl = el.querySelector('.chip-mark');
      const before = markEl ? getComputedStyle(markEl, '::before') : { content: 'none' };
      const mark = before.content && before.content !== 'none' ? before.content.replace(/^["']|["']$/g, '') : '';
      return { label: el.getAttribute('aria-label') || '', weight: Number(cs.fontWeight), color: cs.color,
        border: window.__contrast(el, 'borderTopColor'), borderW: parseFloat(cs.borderTopWidth),
        mark, markColor: mark ? before.color : '', text: window.__contrast(el), name: el.innerText.trim() };
    }));
    const ok = await page.evaluate(() => { const s = document.createElement('span'); s.style.color = 'var(--ok)'; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; });
    const muted = await page.evaluate(() => { const s = document.createElement('span'); s.style.color = 'var(--muted)'; document.body.appendChild(s); const c = getComputedStyle(s).color; s.remove(); return c; });
    const done = read.filter((c) => /handled/.test(c.label));
    const open = read.filter((c) => /still open/.test(c.label));
    expect(done.length).toBeGreaterThan(0);
    expect(open.length).toBeGreaterThan(0);
    for (const c of done) {
      expect(c.mark).toBe('✓');
      expect(c.name, 'the chip’s text is the step’s name alone').not.toMatch(/✓/);
      expect(c.markColor).toBe(ok);
      expect(c.color).toBe(muted);
      expect(c.weight).toBeLessThan(700);
      expect(c.text, `${c.label} text reads`).toBeGreaterThanOrEqual(4.5);
    }
    for (const c of open) {
      expect(c.mark).toBe('');
      expect(c.weight).toBeGreaterThanOrEqual(700);
      expect(c.borderW).toBeGreaterThanOrEqual(1);
      expect(c.border, `${c.label} outline at 3:1`).toBeGreaterThanOrEqual(3);
      expect(c.text, `${c.label} text reads`).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('when dated work is due, the line names the open steps, never "dated work needs you now"', async ({ page }) => {
    // Three days out: the plan's dated work is today, and Budget is open.
    await bootOver(page, 'old', { ...OVER_PLAN, date: quietDateIn(3) });
    const body = await page.evaluate(() => document.body.innerText);
    expect(body).not.toMatch(/dated work needs you now/i);
    const line = page.locator('[data-open-steps]:visible').first();
    await expect(line).toHaveText(/^[A-Z][\w &,'’-]* (needs|need) you$/);
    await expect(line).toContainText('Budget');
  });
});

// ─── THE BUDGET TICK READS AGAINST EVERY SEGMENT IT CROSSES (coordinator,
// 12/4/2026: "a known contrast failure, don't ship it"). The tick sat on the
// grey still-expected segment at about 1.2:1. Non-text, so 3:1: the tick
// against each segment directly, or through a halo in the surface color
// (tick vs halo and halo vs the segment, both 3:1). Both themes, 390 and 1194.
for (const theme of ['dark', 'light']) {
  for (const [vp, shell] of [[PHONE, 'new'], [IPAD_LAND, 'old']]) {
    test(`the budget tick reads against every segment it crosses: ${theme}, ${vp.width}`, async ({ page }) => {
      await page.setViewportSize(vp);
      await page.addInitScript(CONTRAST);
      await page.addInitScript((t) => { try { localStorage.setItem('ngw-theme', t); } catch { /* private */ } }, theme);
      await bootOver(page, shell);
      const [panel] = await visiblePanel(page);
      const r = await panel.evaluate((p) => {
        const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const x = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [x[0], x[1], x[2], x.length > 3 ? x[3] : 1]; };
        const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const tick = p.querySelector('[data-bop-tick]');
        const tr = tick.getBoundingClientRect();
        const tickC = parse(getComputedStyle(tick).backgroundColor);
        const halo = parse((getComputedStyle(tick).boxShadow.match(/rgba?\([^)]+\)/) || [''])[0]);
        const segs = [...p.querySelectorAll('[data-bop-bought],[data-bop-still]')].filter((el) => {
          const r2 = el.getBoundingClientRect(); return r2.width > 0 && r2.left <= tr.right && r2.right >= tr.left;
        });
        return {
          crosses: segs.length,
          rows: segs.map((el) => {
            const seg = parse(getComputedStyle(el).backgroundColor);
            const direct = ratio(tickC, seg);
            return { seg: el.hasAttribute('data-bop-still') ? 'still' : 'bought', direct,
              tickHalo: halo && halo[3] >= 1 ? ratio(tickC, halo) : 0, haloSeg: halo && halo[3] >= 1 ? ratio(halo, seg) : 0 };
          }),
        };
      });
      expect(r.crosses, 'the tick sits on the bar').toBeGreaterThan(0);
      for (const row of r.rows) {
        const reads = row.direct >= 3 || (row.tickHalo >= 3 && row.haloSeg >= 3);
        expect(reads, `tick on the ${row.seg} segment: direct ${row.direct.toFixed(2)}:1, tick/halo ${row.tickHalo.toFixed(2)}:1, halo/segment ${row.haloSeg.toFixed(2)}:1`).toBe(true);
      }
    });
  }
}

test.describe('phone, 390', () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize(PHONE); await page.addInitScript(CONTRAST); });

  for (const shell of ['new', 'old']) {
    test(`shell=${shell}: the panel is under the hero and nothing in it clips`, async ({ page }) => {
      await bootOver(page, shell);
      const shown = await visiblePanel(page);
      expect(shown.length).toBe(1);
      const panel = shown[0];
      await expect(panel).toHaveAttribute('data-bop', 'hero');
      const hb = await page.getByText('Bring the plan inside your budget.').first().boundingBox();
      const pb = await panel.boundingBox();
      expect(pb.y).toBeGreaterThan(hb.y + hb.height - 1);
      // No clipping: every child inside the viewport and inside its own box.
      const clip = await panel.evaluate((p) => {
        const out = [];
        const vw = document.documentElement.clientWidth;
        for (const el of p.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          if (r.right > vw + 0.5 || r.left < -0.5) out.push(['viewport', el.className || el.tagName, Math.round(r.left), Math.round(r.right)]);
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') out.push(['overflow', el.className || el.tagName]);
        }
        return out;
      });
      expect(clip).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      // The definition note is the iPad's; the phone does not carry it.
      await expect(panel.locator('[data-bop-note]')).toBeHidden();
      // Both actions are 44px targets.
      for (const sel of ['[data-bop-trim]', '[data-bop-change]']) {
        const btn = page.locator(sel + ':visible').first();
        const b = await btn.boundingBox();
        expect(b.height).toBeGreaterThanOrEqual(44);
        // Inside the screen, and its words inside its own border (they were
        // squeezed past it beside the lit button, first cut).
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(390.5);
        expect(await btn.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      }
    });
  }

  test('old shell: Where you stand’s budget line names the expected total it is measured on', async ({ page }) => {
    await bootOver(page, 'old');
    const line = page.locator('.bento .tile-c .t-sub');
    await line.scrollIntoViewIfNeeded();
    await expect(line).toContainText(/\$[\d,]+ expected/);
    await expect(line).toContainText(/over/);
  });
});
