// ─── THE BUDGET QUESTION WEARS T2 (owner, 11/27/2026: "T2 applied version is fine") ─
//
// The approved render put the budget question in the T2 mockup's own sizes
// (UX_12 decision T2: display weight 800, a big chosen figure with its per-head):
//   How much do you want to spend?        28px · 800 · tracking −0.02em, wraps plainly
//   $400  $33 a head · est.               52px · 800 · −0.02em; per-head 17px · 600
//   ┌ ( ) Lean               $100 ┐       one grouped card, 16px corners
//   │ ( ) Mid-range          $300 │       22px radios, 1.5px ring, a filled dot when on
//   │ (•) All-out            $400 │       labels in ink at 17px, amounts 16px
//   │     Covers your plan         │       green, 12px · 600 (owner: "why is green gone"); "Less than…" amber (owner 12/26/2026)
//   └ ( ) A different amount       ┘
// and dropped the card's own "Your budget" title, which repeated the question.
// Measured, not eyeballed: every number here is the mockup's. Made-up names only.
import { test, expect, settled, quietDateIn, contrastOf } from './fixtures.mjs';

// A DATE WITH NO PRICE PREMIUM (12/1/2026, #388; shared since 12/2/2026): the
// estimate's holiday premium moves the tiers, and dateIn(21) walked into
// Christmas week. fixtures quietDateIn asks the product's own getDatePremium.

const EVENT = {
  id: 't2-budget', name: 'Thanksgiving at the Lanes', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: quietDateIn(21), startTime: '15:00', startTimeSource: 'host', venue: 'Our place', venueKind: 'home', venueCity: 'Springfield, VA',
  guestMode: 'count', guestCount: 12, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
};

const open = async (page, w, h, theme, look = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1&theme=' + theme + look);
  await settled(page);
  if (look) await page.locator('[data-neu-calm-go]').click();   // the depth look opens on its quiet first screen
  await expect(page.locator('.hero h2.ask')).toHaveText('How much do you want to spend?');
};

const style = (page, sel, props) => page.locator(sel).first().evaluate((el, ps) => {
  const cs = getComputedStyle(el);
  return Object.fromEntries(ps.map((p) => [p, cs.getPropertyValue(p)]));
}, props);
const px = (v) => parseFloat(v);
const tokenRgb = (page, name) => page.evaluate((n) => {
  const d = document.createElement('i'); d.style.color = `var(${n})`; document.body.appendChild(d);
  const c = getComputedStyle(d).color; d.remove(); return c;
}, name);

// every note on the question, each in the color its own words call for, and at least one of each so neither check is empty
const notesWear = async (page, want) => {
  const notes = await page.locator('.hero .optlist[aria-label="Budget"] .optnote').evaluateAll((els) => els.map((e) => ({ t: e.textContent, c: getComputedStyle(e).color })));
  const kind = (t) => (/^Less than/.test(t) ? 'under' : 'covers');
  expect([...new Set(notes.map((n) => kind(n.t)))].sort(), JSON.stringify(notes)).toEqual(['covers', 'under']);
  for (const n of notes) expect(n.c, n.t).toBe(await tokenRgb(page, want[kind(n.t)]));
  for (const el of await page.locator('.hero .optlist[aria-label="Budget"] .optnote').all()) { const c = await contrastOf(el); expect(c.ratio, `${await el.textContent()}: contrast`).toBeGreaterThanOrEqual(c.need); }
};

// the status dot (neu-light is-needs, neu-dot.css): drawn, in the needs-you fill, on the words' own line and clear of them
const wearsTheDot = async (note, want) => {
  await expect(note).toBeVisible();
  await expect(note.locator('.neu-light.is-needs')).toHaveCount(want ? 1 : 0);
  if (!want) return;
  const m = await note.evaluate((el) => {
    const d = el.querySelector('.neu-light'), r = document.createRange(); r.selectNodeContents([...el.childNodes].find((n) => n.nodeType === 3));
    const p = document.createElement('i'); p.style.color = 'var(--neu-dot-needs)'; el.appendChild(p); const fill = getComputedStyle(p).color; p.remove();
    const b = d.getBoundingClientRect(), w = r.getClientRects(); return { b: { w: b.width, h: b.height, right: b.right, mid: b.y + b.height / 2 }, lines: w.length, left: w[0].left, top: w[0].top, bottom: w[0].bottom, bg: getComputedStyle(d).backgroundColor, fill };
  });
  expect(m.b.w, 'the dot is drawn').toBeGreaterThan(0); expect(m.b.h, 'and round').toBeCloseTo(m.b.w, 1);
  expect(m.bg, 'the needs-you fill').toBe(m.fill);
  expect(m.lines, 'the words stay on one line').toBe(1);
  expect(m.b.right, 'clear of the words').toBeLessThan(m.left);
  expect(m.b.mid).toBeGreaterThan(m.top); expect(m.b.mid).toBeLessThan(m.bottom);
};

// the depth look (?neu=1): the under note wears that look's warning token for words (ruling 8): amber in dark, and ink in light, where amber is never the
// color of words (neuTokens "$light", owner 12/9/2026). The upright iPad's line reads the same token. The covering note keeps that look's quiet ink.
for (const theme of ['dark', 'light'])
test(`the budget question's under-the-plan note wears the warning token in the depth look — 390x844 ${theme}`, async ({ page }) => {
  await open(page, 390, 844, theme, '&neu=1');
  await notesWear(page, { under: '--neu-c-warn', covers: '--neu-c-ink2' });
  // In light the words are ink, so each shortfall carries one amber status dot beside them (owner 12/26/2026, "Yes on amber"); dark words are amber already.
  for (const n of await page.locator('.hero .optlist[aria-label="Budget"] .optnote').all())
    await wearsTheDot(n, theme === 'light' && /^Less than/.test(await n.textContent()));
});

// the upright iPad says the same shortfall as one line under the choices: the same dot, in light only
for (const theme of ['dark', 'light'])
test(`the upright iPad's under-the-plan line wears the same dot in light — 820x1180 ${theme}`, async ({ page }) => {
  await open(page, 820, 1180, theme, '&neu=1');
  await page.getByRole('radiogroup', { name: 'Budget' }).getByRole('radio', { name: /Lean/ }).click();
  await wearsTheDot(page.locator('[data-budget-under]'), theme === 'light');
});

for (const theme of ['dark', 'light'])
test(`the budget question in T2's sizes — 390x844 ${theme}`, async ({ page }) => {
  await open(page, 390, 844, theme);
  const hero = page.locator('.hero').first();

  // The card's "Your budget" title is gone: the question says it.
  await expect(hero.locator('.hero-card h3')).toHaveCount(0);

  // The question: the display role (type parity, UX_12 §4, 11/29/2026:
  // clamp(36px, 6vw, 52px) / 800 / −0.02em, so 36 on a phone; was 28), plain wrap (not balance).
  const q = await style(page, '.hero h2.ask', ['font-size', 'font-weight', 'letter-spacing', 'text-wrap']);
  expect(px(q['font-size'])).toBe(36);
  expect(q['font-weight']).toBe('800');
  expect(px(q['letter-spacing'])).toBeCloseTo(-0.72, 2);   // the −0.02em floor, never tighter
  expect(q['text-wrap']).not.toContain('balance');

  // The figure and its per-head.
  const fig = await hero.locator('[data-budget-fig]').evaluate((el) => {
    const cs = getComputedStyle(el); return { fs: cs.fontSize, fw: cs.fontWeight, ls: cs.letterSpacing, t: el.textContent.trim() };
  });
  expect(fig.t).toBe('$400');
  // The figure role (type parity, 11/29/2026): 44 on a phone, 52 from 1024; was 52 here.
  expect(px(fig.fs)).toBe(44);
  expect(fig.fw).toBe('800');
  expect(px(fig.ls)).toBeCloseTo(-0.88, 2);
  const per = await style(page, '.hero [data-budget-per]', ['font-size', 'font-weight']);
  expect(px(per['font-size'])).toBe(17);
  expect(per['font-weight']).toBe('600');

  // The choices: one grouped card.
  const list = await style(page, '.hero .optlist[aria-label="Budget"]', ['background-color', 'border-top-left-radius']);
  expect(list['background-color']).toBe(await tokenRgb(page, '--card'));
  expect(px(list['border-top-left-radius'])).toBe(16);
  const dot = await style(page, '.hero .optlist[aria-label="Budget"] .optdot', ['width', 'height', 'border-top-width']);
  expect(px(dot.width)).toBe(22);
  expect(px(dot.height)).toBe(22);
  // Authored 1.5px; Chrome reports border widths snapped (1 here), so the check
  // is the ring's band, not its decimal: thicker than a hairline would fail it.
  expect(px(dot['border-top-width'])).toBeGreaterThanOrEqual(1);
  expect(px(dot['border-top-width'])).toBeLessThanOrEqual(1.5);
  const ink = await tokenRgb(page, '--ink');
  const lbl = await style(page, '.hero .optlist[aria-label="Budget"] .optrow:not(.on) .optlabel', ['font-size', 'color']);
  expect(px(lbl['font-size'])).toBe(17);
  expect(lbl.color).toBe(ink);
  const amt = await style(page, '.hero .optlist[aria-label="Budget"] .optsub', ['font-size']);
  expect(px(amt['font-size'])).toBe(16);
  // The picked row's dot is filled.
  const on = await hero.locator('.optlist[aria-label="Budget"] .optrow.on .optdot').evaluate((el) => getComputedStyle(el, '::after').content);
  expect(on).not.toBe('none');

  // Each choice's note: "Covers your plan’s $X" is green; "Less than your plan’s $X" is amber, the warning token (owner 12/26/2026, ruling 8).
  const note = await style(page, '.hero .optlist[aria-label="Budget"] .optnote', ['font-size', 'font-weight']);
  expect(px(note['font-size'])).toBe(12);
  expect(note['font-weight']).toBe('600');
  await notesWear(page, { under: '--warn', covers: '--ok' });

  // At 36 the headline has its room because what is under it is shorter: the note and the key still end above the tab bar (owner 12/26/2026, ruling 1).
  const bar = await page.locator('.shell-tabs').boundingBox();
  for (const sel of ['.hero [data-budget-why] summary', '[data-budget-plan]']) {
    const b2 = await page.locator(sel).first().boundingBox();
    expect(b2.y + b2.height, `${sel} ends above the tab bar`).toBeLessThanOrEqual(bar.y);
  }

  // Every row still clears the tap floor.
  for (const b of await hero.locator('.optlist[aria-label="Budget"] .optrow').all()) {
    expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});

// THE DEPTH LOOK IS WHAT PREVIEW SHOWS (owner 12/26/2026, ruling 1): the question is 36 there too, and the choices give the room.
for (const theme of ['dark', 'light'])
test(`the budget question keeps its 36px in the depth look — 390x844 ${theme}`, async ({ page }) => {
  await open(page, 390, 844, theme, '&neu=1');
  const hero = page.locator('.hero').first();
  await expect.poll(async () => px((await style(page, '.hero h2.ask', ['font-size']))['font-size'])).toBe(36);
  const bar = await page.locator('.shell-tabs').boundingBox();
  for (const sel of ['.hero [data-budget-why] summary', '[data-budget-plan]']) {
    const b = await page.locator(sel).first().boundingBox();
    expect(b.y + b.height, `${sel} ends above the tab bar`).toBeLessThanOrEqual(bar.y);
  }
  for (const r of await hero.locator('.optlist[aria-label="Budget"] .optrow').all()) {
    expect((await r.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
});
