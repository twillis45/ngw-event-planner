// ─── A PAPER WEARS ITS METAL AND ITS FINISH (round 3, 2c; owner-approved
// renders "Round 3: Foil colors and finish", 12/4/2026) ───────────────────────
// On the guest's own page (?rsvp=), in a real browser, for each paper under
// Silver (Pewter on Ivory) and Rose gold: LABELS FOLLOW THE FOIL (owner,
// 12/4/2026). The labels, the title (one ink, owner 12/2), the Yes button's
// fill and words, the outlined buttons and the field borders wear the renders'
// inks, each measured from the computed colors against the paper. Finish:
// Embossed (today's) and Debossed press the name in opposite light; Flat
// presses nothing; foil off presses nothing.
// Made-up event; nothing leaves the browser (every non-GET is aborted).
import { test, expect } from '@playwright/test';

const EVENT = (style) => ({
  id: 'cust-paper-metal', rsvpCode: 'paper-metal-code-000001', name: 'Sample Spring Dinner', type: 'Dinner', date: '2027-03-06',
  startTime: '19:00', startTimeSource: 'host', venue: 'Example Hall', venueAddress: '12 Example Ln', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});
const open = async (page, style) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('https://e2e-mock.invalid/**', (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 200, json: { ok: true } }) : r.abort()));
  await page.addInitScript((ev) => {
    localStorage.clear();
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
  }, EVENT(style));
  await page.goto('./?rsvp=paper-metal-code-000001');
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.inv2 .rv')].every((el) => getComputedStyle(el).opacity === '1')), { timeout: 10_000 }).toBe(true);
};
const hex = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;

const look = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const cs = (el) => getComputedStyle(el);
  const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const sheet = q('.inv2-sheet'), paper = cs(sheet).backgroundColor;
  const yes = q('.inv2-replies .inv2-yes'), chip = q('.inv2-replies .chip:not(.inv2-yes)'), label = q('.inv2-label'), name = q('.inv2-name');
  return {
    metal: sheet.getAttribute('data-metal'), press: sheet.getAttribute('data-press'), paper,
    label: cs(label).color, name: cs(name).color, nameFilter: cs(name).filter,
    yesFill: cs(yes).backgroundColor, yesText: cs(yes).color, outline: cs(chip).borderTopColor,
    r: { label: ratio(cs(label).color, paper), name: ratio(cs(name).color, paper), yesText: ratio(cs(yes).color, cs(yes).backgroundColor),
      yes: ratio(cs(yes).backgroundColor, paper), outline: ratio(cs(chip).borderTopColor, paper) },
  };
});

const SPEC = [
  ['plum-suede:silver', '#D0D5DD', '#EDEFF2', '#26292E', '#99A5B5', '#8B98AB'],
  ['plum-suede:rose', '#ECCEC7', '#F8ECEA', '#3D221C', '#D69383', '#CF8370'],
  ['taupe-suede:silver', '#D3D8DF', '#EFF1F4', '#2E3238', '#9EA9B8', '#96A2B3'],
  ['taupe-suede:rose', '#EDD1CA', '#F9EEEC', '#4A2921', '#D89889', '#D59180'],
  ['ivory-paper:silver', '#505761', '#2D3137', '#F7F7F9', '#778190', '#778190'],
  ['ivory-paper:rose', '#804739', '#482821', '#FCF6F5', '#B56D5B', '#B56D5B'],
];

for (const [style, label, yes, onYes, outline, field] of SPEC) {
  test(`${style}: labels, title, Yes, outlines and fields follow the foil, each measured`, async ({ page }) => {
    await open(page, style);
    const l = await look(page);
    expect(l.metal).toBe(style.split(':')[1]);
    expect(l.label).toBe(hex(label));
    expect(l.name, 'the title is one ink: the label ink').toBe(hex(label));
    expect(l.yesFill).toBe(hex(yes));
    expect(l.yesText).toBe(hex(onYes));
    expect(l.outline).toBe(hex(outline));
    expect(l.r.label).toBeGreaterThanOrEqual(4.5);
    expect(l.r.name).toBeGreaterThanOrEqual(4.5);
    expect(l.r.yesText).toBeGreaterThanOrEqual(4.5);
    expect(l.r.yes).toBeGreaterThanOrEqual(3);
    expect(l.r.outline).toBeGreaterThanOrEqual(3);
    // The field border and the focus ring, on a field she can type in.
    await page.locator('.inv2-replies .inv2-yes').click();
    const f = page.locator('.inv2 input.field:visible').first();
    await expect(f).toBeVisible({ timeout: 10_000 });
    await f.focus();
    const ff = await f.evaluate((el) => ({ border: getComputedStyle(el).borderTopColor, ring: getComputedStyle(el).outlineColor }));
    expect(ff.border).toBe(hex(field));
    expect(ff.ring).toBe(hex(label));
  });
}

// WCAG 1.4.11 (coordinator, 12/4/2026): every paper's field edge clears 3:1,
// gold included (it was a translucent cream at 1.43–1.83:1). Measured here.
for (const p of ['plum-suede', 'taupe-suede', 'ivory-paper', 'ivory-paper:flat']) {
  test(`${p}: the field edge and the outlined buttons clear 3:1 on the paper`, async ({ page }) => {
    await open(page, p);
    const l = await look(page);
    expect(l.r.outline).toBeGreaterThanOrEqual(3);
    await page.locator('.inv2-replies .inv2-yes').click();
    const f = page.locator('.inv2 input.field:visible').first();
    await expect(f).toBeVisible({ timeout: 10_000 });
    const r = await f.evaluate((el) => {
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const lum = (c) => c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const b = getComputedStyle(el).borderTopColor, paper = getComputedStyle(el.closest('.inv2-sheet')).backgroundColor;
      const a = rgb(b)[3] ?? 1, x = lum(rgb(b)), y = lum(rgb(paper));
      return { alpha: a, ratio: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) };
    });
    expect(r.alpha, 'a solid edge, not a translucent one').toBe(1);
    expect(r.ratio).toBeGreaterThanOrEqual(3);
  });
}

test('the gold looks are unchanged: Plum gold’s Yes is the gold ink on the paper', async ({ page }) => {
  await open(page, 'plum-suede');
  const l = await look(page);
  expect(l.metal).toBe('gold');
  expect(l.yesFill).toBe(hex('#E8D3A0'));
  expect(l.yesText).toBe(hex('#4A2A40'));
});

test('finish: Embossed and Debossed press the name in opposite light; Flat and foil off press nothing', async ({ page }) => {
  await open(page, 'ivory-paper');
  const emb = await look(page);
  expect(emb.press).toBe('embossed');
  expect(emb.nameFilter).toMatch(/drop-shadow/);
  await open(page, 'ivory-paper:debossed');
  const deb = await look(page);
  expect(deb.press).toBe('debossed');
  expect(deb.nameFilter).toMatch(/drop-shadow/);
  expect(deb.nameFilter).not.toBe(emb.nameFilter);
  await open(page, 'ivory-paper:unpressed');
  expect((await look(page)).nameFilter).toBe('none');
  await open(page, 'ivory-paper:flat:debossed');
  const off = await look(page);
  expect(off.press).toBe(null);
  expect(off.nameFilter).toBe('none');
});
