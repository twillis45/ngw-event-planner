// ─── A PAPER CARD WEARS ITS FOIL, AND PRINTS FLAT (owner-approved invite
// renders r2b and the foil spec, round 3; coordinator 12/4/2026) ─────────────
// On the guest's own page (?rsvp=), in a real browser:
//   - Plum suede and Ivory paper, foil on: the masthead rule and the rule
//     under the message wear the spec's foil gradient; the name is the foil's
//     one flat ink (owner 12/2: the title is one ink from its left to its
//     right; coordinator 12/4/2026); the paper is its own flat color with its
//     suede or paper texture under the copy;
//   - foil off (':flat'), and Taupe (no gradient yet): the name is the foil's
//     one flat ink;
//   - the labels are in sentence case ("An invitation", "When"): no capitals;
//   - forced colors, or a browser without text clipping: no gradient on the name;
//   - PRINT (the honest flat version): the invite prints, on the paper's color,
//     its words in its ink and its foil as one flat ink, no texture and no
//     gradient. Each printed pair is measured from the computed colors, 4.5:1.
// Made-up event; nothing leaves the browser (every API call is answered here).
import { test, expect } from '@playwright/test';

const EVENT = (style) => ({
  id: 'cust-paper-foil', rsvpCode: 'paper-foil-code-0000001', name: 'Sample Spring Dinner', type: 'Dinner', date: '2027-03-06',
  startTime: '19:00', startTimeSource: 'host', venue: 'Example Hall', venueAddress: '12 Example Ln', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});
const open = async (page, style, media = {}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce', ...media });
  await page.route('https://e2e-mock.invalid/**', (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 200, json: { ok: true } }) : r.abort()));
  await page.addInitScript((ev) => {
    localStorage.clear();
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
  }, EVENT(style));
  await page.goto('./?rsvp=paper-foil-code-0000001');
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.inv2 .rv')].every((el) => getComputedStyle(el).opacity === '1')), { timeout: 10_000 }).toBe(true);
};
const hex = (h) => `rgb(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;

// What the browser computed for the card's parts, and the WCAG ratio of each
// text color against the sheet's own background color.
const look = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const cs = (el, p) => (el ? getComputedStyle(el, p) : null);
  const sheet = q('.inv2-sheet'), name = q('.inv2-name'), mast = q('.inv2-mast'), label = q('.inv2-label'), rule = q('.inv2-rule'), val = q('.inv2-val') || q('.inv2-fact .l1');
  const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const paper = cs(sheet).backgroundColor;
  const fill = (el) => { const c = cs(el); const f = c.webkitTextFillColor; return f && !/rgba\(0, 0, 0, 0\)/.test(f) ? f : c.color; };
  return {
    paperKey: sheet.getAttribute('data-paper'), foil: sheet.getAttribute('data-foil'),
    paper, sheetImage: cs(sheet).backgroundImage, before: cs(sheet, '::before').backgroundImage, beforeDisplay: cs(sheet, '::before').display,
    nameImage: cs(name).backgroundImage, nameClip: cs(name).webkitBackgroundClip || cs(name).backgroundClip, nameFill: fill(name), nameVisible: cs(name).visibility, nameShadow: cs(name).textShadow,
    ruleImage: cs(rule).backgroundImage, ruleColor: cs(rule).backgroundColor,
    mastCase: cs(mast).textTransform, labelCase: cs(label).textTransform, labelColor: cs(label).color,
    ratios: { name: ratio(fill(name), paper), label: ratio(cs(label).color, paper), words: val ? ratio(cs(val).color, paper) : null },
  };
});

// The title's first foil stop, as computed: Ivory d3 #AF890D, Plum #C8A05A.
const TITLE_STOP = { 'ivory-paper': 'rgb(175, 137, 13)', 'plum-suede': 'rgb(200, 160, 90)' };
const PAPERS = [
  ['plum-suede', '#4A2A40', '#F5EEE8', '#E8D3A0', true],
  ['taupe-suede', '#4D423A', '#F6F0E9', '#EBD6A6', false],
  ['ivory-paper', '#F7F1E4', '#241F18', '#6E5212', true],
];

for (const [key, paper, , foil, gradient] of PAPERS) {
  test(`${key}, foil on: ${gradient ? 'the rules and the name are foil (the plan)' : 'no gradient yet, the foil is its flat ink'}; sentence case`, async ({ page }) => {
    await open(page, key);
    const l = await look(page);
    expect(l.paperKey).toBe(key);
    expect(l.paper, 'the paper is its own flat color').toBe(hex(paper));
    expect(l.before, 'the finish’s texture sits under the copy').toMatch(/^url\(/);
    if (gradient) {
      expect(l.foil).toBe('on');
      expect(l.ruleImage).toMatch(/linear-gradient/);
    }
    // THE PLAN (approved "Invite Foil Renders", round 3; Ivory d3 the owner's
    // pick 12/4; restored 12/6/2026): with a gradient, the name is the foil
    // clipped to its letters (its 3:1 large-text gate is measured in pixels by
    // theFoilCatchesTheLight); Taupe, with none, keeps the one flat foil ink.
    if (gradient) {
      expect(l.nameImage).toContain(TITLE_STOP[key]);
      expect(l.nameClip).toBe('text');
      expect(l.nameFill).toBe('rgba(0, 0, 0, 0)');
    } else {
      expect(l.nameImage).toBe('none');
      expect(l.nameClip).not.toBe('text');
      expect(l.nameFill).toBe(hex(foil));
      expect(l.ratios.name).toBeGreaterThanOrEqual(4.5);
    }
    // No letterpress on a paper: a white shadow under clipped foil paints the
    // letters white (seen on Ivory, 12/4/2026).
    expect(l.nameShadow).toBe('none');
    expect(l.mastCase).toBe('none');
    expect(l.labelCase).toBe('none');
    expect(l.labelColor).toBe(hex(foil));
  });

  test(`${key}, foil off: the name is the foil’s one flat ink`, async ({ page }) => {
    await open(page, `${key}:flat`);
    const l = await look(page);
    expect(l.foil).toBe('off');
    expect(l.nameImage).toBe('none');
    expect(l.nameFill).toBe(hex(foil));
    expect(l.ruleImage).toBe('none');
    expect(l.ruleColor).toBe(hex(foil));
    expect(l.ratios.name).toBeGreaterThanOrEqual(4.5);
  });

  test(`${key} prints flat: paper color, ink, one foil ink, no texture; each pair 4.5:1`, async ({ page }) => {
    await open(page, key, { media: 'print' });
    const l = await look(page);
    expect(l.nameVisible, 'the invite prints (it is not hidden by the app’s print sheet rule)').toBe('visible');
    expect(l.paper).toBe(hex(paper));
    expect(l.sheetImage).toBe('none');
    expect(l.beforeDisplay === 'none' || l.before === 'none', 'no texture in print').toBe(true);
    expect(l.nameImage).toBe('none');
    expect(l.nameFill).toBe(hex(foil));
    expect(l.ruleImage).toBe('none');
    for (const [part, r] of Object.entries(l.ratios)) if (r != null) expect(r, `${key} ${part} in print`).toBeGreaterThanOrEqual(4.5);
  });
}

test('forced colors: the name drops the foil gradient', async ({ page }) => {
  await open(page, 'plum-suede', { forcedColors: 'active' });
  const l = await look(page);
  expect(l.nameImage).toBe('none');
});

test('a palette card is not a paper: no foil, its labels as they were', async ({ page }) => {
  await open(page, 'cloud-clay');
  const l = await look(page);
  expect(l.paperKey).toBe(null);
  expect(l.foil).toBe(null);
  expect(l.labelCase).toBe('uppercase');
});
