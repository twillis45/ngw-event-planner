// ─── THE NEXT STEP HERO PLATE IS ONE CENTERED PLATE, AND ITS LABEL NEVER OVERPRINTS THE HEADLINE (owner 12/22/2026, approved after renders) ───
// Measured before the fix, on the desktop and the iPad held upright: the screen's name ("Next step", an absolute h1 laid over the plate's top padding)
// sat at the same y as the headline of a group trip's money question (no kicker above it) and the two overprinted; the plate was half centered (the
// headline and the kicker) and half left (the card's lines and the key row: .hero-card was text-align:left while .truth was centered).
// The board (canvas NV1-D, specs at theHeroHeadlineIsShort.spec.mjs:3-4 and neu-dn.css:2-4) draws ONE centered plate. Since 12/26/2026 the screen's
// name is the one exception: top-left, on the line every other column's name uses. This spec measures, in a real browser:
//   at 820x1180, 1280x800, 1440x900 and 1920x1080 (dark and light), on a couples trip and two group trips (made-up plans, ?neu=1):
//     1. the screen's name, where it is drawn, ends above the headline and above the kicker (rects, not line-heights), and stands top-left
//        inside the plate at its own inset (owner 12/26/2026, "Keep new, update tests"; it was centered under the 12/22 ruling);
//     2. the kicker, the headline, the sub line, the status chip over the answers ("30 days late") and the lit key are centered in the plate (rect centers, within 3px);
//     3. the answer rows keep their own left alignment (the answer key stays left-justified inside its row).
//   at 390x844 and 412x915 (the phone): the hero keeps its left alignment (text-align of the hero card and the lines under the headline), and
//   X1_PHASE=before|after writes every visible element's rect and text-align to X1_OUT/phone-<phase>.json so a before/after diff shows no change.
import fs from 'node:fs';
import { test, expect, settled, dateIn, screenNamePlace, nextNameInset } from './fixtures.mjs';

const OUT = process.env.X1_OUT || '';
const PHASE = process.env.X1_PHASE || '';
const base = (o) => ({ createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [], venue: 'The Hall', ...o });
const SEEDS = {
  // no budget set: the plan asks "How much do you want to spend?" and the card carries its `.grounding` lines (styles.css:9286 caps them at 36em like the sub line)
  cookout: base({ id: 'p-cook', name: 'Winter Cookout', type: 'Cookout', date: dateIn(4), isDestination: false, guestEstimate: 12 }),
  couples: base({ id: 'p-trip', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(120), endDate: dateIn(125), venueCity: 'Cancún', venueCountry: 'MX', isDestination: true, totalBudget: 6500 }),
  groupMoney: base({ id: 'p-grp', name: 'Girls Trip', type: 'Group Trip', date: dateIn(90), endDate: dateIn(94), venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, totalBudget: 3000 }),
  groupStay: base({ id: 'p-grp2', name: 'Girls Trip', type: 'Group Trip', date: dateIn(40), endDate: dateIn(44), venueCity: 'Cancun', venueCountry: 'Mexico', isDestination: true, guestsStayOvernight: true, totalBudget: 3000, foodChoices: { dest_money: 'Everyone pays a deposit before anything is booked' } }),
};
const DESK = [{ w: 820, h: 1180 }, { w: 1280, h: 800 }, { w: 1440, h: 900 }, { w: 1920, h: 1080 }, { w: 844, h: 390 }];
const PHONE = [{ w: 390, h: 844 }, { w: 412, h: 915 }];
const TOL = 3;

// waits for the plate to hold still: the headline's and the card's rects unchanged across 20 consecutive frames (replaces fixed sleeps)
const still = (page) => page.waitForFunction(() => { const r = () => ['h2.ask', '.hero-card'].map((q) => { const e = document.querySelector(q); if (!e) return ''; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round).join(','); }).join('|'); const w = window; const cur = r(); if (w.__x1 === cur) w.__x1n = (w.__x1n || 0) + 1; else { w.__x1 = cur; w.__x1n = 0; } return w.__x1n >= 20 && cur.indexOf('|') > 0 && !cur.startsWith('|'); }, null, { polling: 'raf', timeout: 15000 });

const boot = async (page, ev, vp, theme) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, theme]);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await still(page);
};

const measure = (page) => page.evaluate(() => {
  const box = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom, cx: (r.left + r.right) / 2 });
  const textBox = (el) => { const r = document.createRange(); r.selectNodeContents(el); const rs = [...r.getClientRects()].filter((x) => x.width > 1); if (!rs.length) return null;
    return box({ left: Math.min(...rs.map((x) => x.left)), right: Math.max(...rs.map((x) => x.right)), top: Math.min(...rs.map((x) => x.top)), bottom: Math.max(...rs.map((x) => x.bottom)) }); };
  const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 4 && e.getBoundingClientRect().height > 4;
  const ask = document.querySelector('h2.ask'); const frame = ask.closest('.ecenter') || ask.parentElement;
  const label = document.querySelector('h1.neu-screen-name'); const kicker = document.querySelector('.neu-dn-kicker');
  // EVERY visible line under the headline, not the first match: a hidden first match made the check skip the line that was on screen (and styles.css:9286 left that line in a 36em box at the start edge)
  const subs = [...document.querySelectorAll('.hero-card .because, .hero-card .grounding, .hzone .truth')].filter(vis);
  const key = [...document.querySelectorAll('.hero-card .cta:not(.soft), .eanswer .cta:not(.soft)')].find(vis);
  const rows = [...document.querySelectorAll('.optlist .optrow, .decopts .decopt')].filter(vis);
  const chip = [...document.querySelectorAll('.hero-card .card-top .of')].find(vis);
  const card = document.querySelector('.hero-card');
  const align = (e) => getComputedStyle(e).textAlign.replace('start', 'left').replace('-webkit-', '');
  return {
    ask: ask.textContent, frame: box(frame.getBoundingClientRect()),
    label: vis(label) ? { ...box(label.getBoundingClientRect()), text: textBox(label), align: align(label) } : null,
    askBox: textBox(ask), askTop: ask.getBoundingClientRect().top,
    kicker: vis(kicker) ? { top: kicker.getBoundingClientRect().top, text: box(kicker.getBoundingClientRect()) } : null, // the flex line's own box: its ::before dot is not text, so a text range would lean by half the dot
    subs: subs.map((e) => ({ text: e.tagName === 'SUMMARY' ? box(e.getBoundingClientRect()) : textBox(e), tag: e.className })).filter((x) => x.text), // the "How we got these" summary is a flex line with its own disclosure arrow: its box is what is centered, as the kicker's is
    key: key ? box(key.getBoundingClientRect()) : null,
    chip: chip ? box(chip.getBoundingClientRect()) : null,
    rows: rows.map((r) => ({ t: r.textContent.trim().slice(0, 30), align: align(r) })),
    cardAlign: card ? align(card) : null,
    card: card ? box(card.getBoundingClientRect()) : null,
  };
});

for (const [name, ev] of Object.entries(SEEDS)) for (const theme of ['dark', 'light']) for (const vp of DESK) {
  test(`hero plate is centered and never overprints: ${name}, ${theme}, ${vp.w}x${vp.h}`, async ({ page }) => {
    await boot(page, ev, vp, theme);
    const m = await measure(page);
    const c = (m.frame.l + m.frame.r) / 2;
    if (vp.w >= 1280) expect.soft(m.label, 'the screen name is drawn at 1280 and wider').not.toBeNull();
    if (m.label) {
      expect.soft(m.label.b, `the label ends (${m.label.b}) above the headline "${m.ask}" (${m.askTop})`).toBeLessThanOrEqual(m.askTop + 0.5);
      if (m.kicker) expect.soft(m.label.b, 'the label ends above the kicker').toBeLessThanOrEqual(m.kicker.top + 0.5);
      // owner 12/26/2026, "Keep new, update tests": the name stands top-left inside the plate (supersedes the 12/22 centered ruling)
      const at = await screenNamePlace(page); const want = nextNameInset(vp, name === 'cookout'); // cookout asks for a typed budget
      expect.soft(at.align, 'the label is left aligned').toBe('left');
      expect.soft(Math.abs(at.x - want.x), `the label starts at the plate's left inset (${at.x} vs ${want.x})`).toBeLessThanOrEqual(0.5);
      expect.soft(Math.abs(at.y - want.y), `the label stands at the plate's top inset (${at.y} vs ${want.y})`).toBeLessThanOrEqual(0.5);
    }
    expect.soft(Math.abs(m.askBox.cx - c), `the headline is centered (${m.askBox.cx} vs ${c})`).toBeLessThanOrEqual(TOL);
    if (m.kicker) expect.soft(Math.abs(m.kicker.text.cx - c), 'the kicker is centered').toBeLessThanOrEqual(TOL);
    if (name === 'couples' || name === 'cookout') expect.soft(m.subs.length, 'this plan shows a sub line or grounding lines to measure (the group trips carry none)').toBeGreaterThan(0);
    for (const s of m.subs) expect.soft(Math.abs((s.text.l - m.frame.l) - (m.frame.r - s.text.r)), `the sub line (${s.tag}) leaves the same gap left (${s.text.l - m.frame.l}) and right (${m.frame.r - s.text.r})`).toBeLessThanOrEqual(2 * TOL);
    if (m.chip) expect.soft(Math.abs(m.chip.cx - c), `the status chip is centered (${m.chip.cx} vs ${c})`).toBeLessThanOrEqual(TOL);
    if (m.key) expect.soft(Math.abs(m.key.cx - c), `the lit key is centered (${m.key.cx} vs ${c})`).toBeLessThanOrEqual(TOL);
    expect.soft(m.rows.filter((r) => r.align !== 'left').map((r) => `${r.t} is ${r.align}`), 'the answer rows stay left-justified').toEqual([]);
  });
}

// ─── THE CARD'S WIDTH DOES NOT DEPEND ON THE FONT (12/22/2026) ───
// styles.css capped the card at `62ch`. `ch` is the width of "0" in the resolved font: 624.84px on the Mac system font (wider than the 576px column,
// so it never bit) but 551.7px under Arial/Liberation (Linux CI) and Segoe UI/Roboto (Windows). The card then shrank and sat at the START edge of the column
// (center 687.85 vs the plate's 700, sub-line gaps 199.97 left vs 224.28 right). Forcing a narrow-`0` font on any machine reproduces it.
for (const name of ['cookout', 'couples']) for (const theme of ['dark', 'light']) {
  test(`hero card stays centered under a narrow-ch font: ${name}, ${theme}, 1440x900`, async ({ page }) => {
    await boot(page, SEEDS[name], { w: 1440, h: 900 }, theme);
    // a constructed sheet, not addStyleTag: the page's CSP refuses an inline <style>
    await page.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('*{font-family:Arial,Helvetica,sans-serif !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; });
    await still(page);
    const m = await measure(page);
    const c = (m.frame.l + m.frame.r) / 2;
    expect(m.card, 'the hero card is drawn').not.toBeNull();
    expect.soft(Math.abs(m.card.cx - c), `the card is centered in the plate (${m.card.cx} vs ${c}; width ${m.card.r - m.card.l})`).toBeLessThanOrEqual(TOL);
    // the width, not only the center: a cap that follows the font (62ch) shrinks the card below the column, whatever aligns it
    expect.soft(Math.abs((m.card.r - m.card.l) - (m.frame.r - m.frame.l)), `the card fills the column (width ${m.card.r - m.card.l} vs ${m.frame.r - m.frame.l})`).toBeLessThanOrEqual(1);
    for (const s of m.subs) expect.soft(Math.abs((s.text.l - m.frame.l) - (m.frame.r - s.text.r)), `the sub line (${s.tag}) leaves the same gap left (${s.text.l - m.frame.l}) and right (${m.frame.r - s.text.r})`).toBeLessThanOrEqual(2 * TOL);
  });
}

const phoneDump = (page) => page.evaluate(() => {
  const out = []; const q = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left * 10) / 10, Math.round(b.top * 10) / 10, Math.round(b.width * 10) / 10, Math.round(b.height * 10) / 10]; };
  for (const e of document.querySelectorAll('body *')) { if (!e.getClientRects().length) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
    out.push([e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 2).join('.'), q(e), cs.textAlign, cs.paddingTop, cs.fontSize]); }
  return out;
});
const phoneResults = {};
for (const [name, ev] of Object.entries(SEEDS)) for (const theme of ['dark', 'light']) for (const vp of PHONE) {
  test(`phone hero keeps its left alignment: ${name}, ${theme}, ${vp.w}x${vp.h}`, async ({ page }) => {
    await boot(page, ev, vp, theme);
    const m = await measure(page);
    expect.soft(m.cardAlign === null || m.cardAlign === 'left', `the phone hero card is left (is ${m.cardAlign})`).toBe(true);
    expect.soft(m.label, 'no visible screen name on the phone').toBeNull();
    phoneResults[`${name}-${theme}-${vp.w}`] = await phoneDump(page);
  });
}
test.afterAll(() => { if (OUT && PHASE) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/phone-${PHASE}.json`, JSON.stringify(phoneResults, null, 1)); } });
