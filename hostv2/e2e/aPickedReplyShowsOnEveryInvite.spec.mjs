// ─── A PICKED REPLY SHOWS, ON EVERY INVITE (owner bug, iPad, 12/6/2026) ─────
// "Yes, I'm in" tapped on a cream invite looked the same as before: only a
// faint shadow moved. The selected green (styles.css, the invite's chip rules)
// was overridden by the palettes' later, more specific chip rule, so on every
// palette and paper a picked reply or meal kept the unpicked fill. Owner: "You
// had yes as green. Just fix it."
// For every invite look (today's cream and dark, every palette in its own
// order and its dark arrangement, every paper, two metals), at 390 and 1194,
// each reply button and each meal chip is tapped, and:
//   (a) only the tapped one is checked (aria-checked / aria-pressed),
//   (b) its computed fill differs from every untapped one beside it,
//   (c) its words read at 4.5:1 or better on that fill.
// Made-up event; every request that is not a GET is aborted, nothing is sent.
import { test, expect } from '@playwright/test';
import { loadRootLib } from './rootLibKit.mjs';

const CODE = 'picked-reply-code-000001';
const EVENT = (style) => ({
  id: 'cust-picked-reply', rsvpCode: CODE, name: 'Sam’s Winter Cookout', type: 'Cookout', date: '2027-01-16',
  startTime: '17:00', startTimeSource: 'host', venue: 'Example Yard', venueAddress: '100 Example St', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', inviteStyle: style, guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});

const PALETTES = ['cloud-clay', 'ecru-sky', 'butter-berry', 'sage-mauve', 'clay-blush', 'midnight-gold', 'forest-oxblood',
  'dusty-silver', 'burgundy-champagne', 'aubergine-lilac', 'teal-orange'];
const STYLES = [
  '', 'elegant',
  ...PALETTES, ...PALETTES.map((k) => `${k}:2`),
  'plum-suede', 'taupe-suede', 'ivory-paper', 'ivory-paper:silver', 'plum-suede:rose',
];
const SIZES = [[390, 844], [1194, 834]];

const open = async (page, style, [width, height]) => {
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route('https://e2e-mock.invalid/**', (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 200, json: { ok: true } }) : r.abort()));
  await page.addInitScript((ev) => {
    localStorage.clear();
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
  }, EVENT(style));
  await page.goto('./?rsvp=' + CODE);
  await expect(page.locator('.inv2-replies [role="radio"]').first()).toBeVisible({ timeout: 20000 });
};

// The group's state after a tap: each button's checked flag, its fill (laid
// over the card's paper when translucent) and the ratio of its words on it.
const MEAL_NAMES = ['Standard', 'Vegetarian', 'Vegan', 'Pescatarian'];
const groupState = (page, selector) => page.evaluate(([sel, meals]) => {
  const rgba = (s) => { const n = (s.match(/[\d.]+/g) || []).map(Number); return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1]; };
  const over = (top, under) => top.slice(0, 3).map((v, i) => v * top[3] + under[i] * (1 - top[3]));
  const lum = (c) => c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const sheet = document.querySelector('.inv2-sheet');
  const paperVar = getComputedStyle(sheet).getPropertyValue('--stock-paper').trim();
  const probe = document.createElement('span'); probe.style.color = paperVar || getComputedStyle(sheet).backgroundColor; sheet.appendChild(probe);
  let paper = rgba(getComputedStyle(probe).color); probe.remove();
  if (!paperVar && rgba(getComputedStyle(sheet).backgroundColor)[3] === 0) paper = [255, 255, 255, 1];
  // The meal row is the chips row that holds the four meals (the reply's
  // other rows of chips come after it).
  const all = [...document.querySelectorAll(sel)];
  const row = sel.includes('shelf-label') ? all.filter((b) => b.parentElement === (all.find((x) => meals.includes(x.textContent.trim())) || {}).parentElement) : all;
  return row.map((b) => {
    const cs = getComputedStyle(b);
    const fill = over(rgba(cs.backgroundColor), paper.slice(0, 3));
    const ink = over(rgba(cs.color), fill);
    return { label: b.textContent.trim(), on: (b.getAttribute('aria-checked') || b.getAttribute('aria-pressed')) === 'true',
      fill: fill.map(Math.round).join(','), ratio: ratio(ink, fill) };
  });
}, [selector, MEAL_NAMES]);

const checkPick = async (page, selector, label, where) => {
  await page.locator(selector).filter({ hasText: label }).first().click();
  await expect.poll(async () => (await groupState(page, selector)).find((b) => b.label === label)?.on, { timeout: 3000 }).toBe(true);
  // Let the fill's transition settle before reading it.
  await page.waitForTimeout(250);
  const g = await groupState(page, selector);
  const picked = g.find((b) => b.label === label);
  for (const b of g) {
    if (b === picked) continue;
    expect(b.on, `${where}: only “${label}” is checked, not “${b.label}”`).toBe(false);
    expect(picked.fill, `${where}: “${label}” picked looks different from “${b.label}”`).not.toBe(b.fill);
  }
  expect(picked.ratio, `${where}: “${label}” picked reads at 4.5:1`).toBeGreaterThanOrEqual(4.5);
};

const REPLIES = '.inv2-replies [role="radio"]';
const MEALS = '.inv2-more.open .shelf-label + .chips > .chip';

for (const size of SIZES) {
  for (const style of STYLES) {
    test(`${style || 'today’s cream'} at ${size[0]}: a picked reply and meal show`, async ({ page }) => {
      await open(page, style, size);
      const where = `${style || 'cream'} @${size[0]}`;
      await checkPick(page, REPLIES, 'Yes, I’m in', where);
      await expect(page.locator(MEALS).first()).toBeVisible();
      for (const meal of MEAL_NAMES) await checkPick(page, MEALS, meal, where + ' meal');
      await checkPick(page, REPLIES, 'Can’t make it', where);
      await checkPick(page, REPLIES, 'Maybe', where);
    });
  }
}

// ─── AS A GUEST HOLDS IT: A PHONE, HER OWN LINK, EVERY LOOK (owner, 12/25/2026:
// "the action buttons no longer go green"). The site the invite emails open
// showed the picked reply with its green shadow and the unpicked fill: a look's
// own chip rule sat over the selected one. So every look the app OFFERS is read
// from lib/inviteTone (a look added there is covered without touching this
// file), on a touch screen, through a personal link the server answers, and
// EVERY chip group on the reply form is tapped, then read again after a scroll
// and after a reload that brings her stored reply back.
const tone = await loadRootLib('inviteTone.js', { bundle: true });
const finishes = [...tone.INVITE_PAPERS, ...tone.INVITE_STOCKS];
const LOOKS = [
  '', 'elegant',
  ...tone.INVITE_PALETTES.flatMap((p) => tone.arrangementsFor(p.key).map((a) => tone.formatInviteStyle(p.key, a.index))),
  ...finishes.flatMap((p) => tone.paperFoils(p.key).map((f) => tone.formatPaper(p.key, true, f.metal))),
  ...finishes.map((p) => tone.formatPaper(p.key, false)),
  ...[...tone.INVITE_DEEP, ...tone.INVITE_WINES, ...tone.INVITE_GOLD].map((p) => p.key),
];
const TOKEN = 't'.repeat(22);
const CHIPS = '.inv2-ask .chips .chip';

// Every chip on the form: is it on, and is its fill the one selected fill?
const read = (page) => page.evaluate((sel) => {
  const probe = document.createElement('span');
  probe.style.backgroundColor = 'var(--inv-picked)';
  document.querySelector('.inv2-sheet').appendChild(probe);
  const picked = getComputedStyle(probe).backgroundColor; probe.remove();
  return { picked, chips: [...document.querySelectorAll(sel)].map((b) => ({ label: b.textContent.trim(),
    on: (b.getAttribute('aria-checked') || b.getAttribute('aria-pressed')) === 'true',
    fill: getComputedStyle(b).backgroundColor })) };
}, CHIPS);
const everyPickShows = async (page, where) => {
  await expect.poll(async () => {
    const { picked, chips } = await read(page);
    if (!chips.some((c) => c.on)) return ['nothing is picked'];
    return chips.filter((c) => c.on !== (c.fill === picked)).map((c) => `${c.label}: ${c.on ? 'picked, not' : 'not picked, but'} filled`);
  }, { message: where, timeout: 4000 }).toEqual([]);
};

test.describe('on a phone, through her own link', () => {
  test.use({ hasTouch: true });
  for (const [width, looks] of [[390, LOOKS], [520, ['butter-berry', 'butter-berry:2']]]) {
    for (const style of looks) {
      test(`${style || 'today’s cream'} at ${width}: every picked chip is filled, and stays filled`, async ({ page }) => {
        const where = `${style || 'cream'} @${width} touch`;
        let sent = null;
        await page.setViewportSize({ width, height: 844 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
        await page.route('https://e2e-mock.invalid/**', (r) => {
          const url = r.request().url();
          if (url.includes('/api/public/invite/')) {
            return r.fulfill({ json: { ok: true, event: { ...EVENT(style), type: 'Crab Feast', name: 'Sam’s Crab Feast', guest: { name: 'Rosa Lane' } } } });
          }
          if (url.endsWith('/mine')) return sent ? r.fulfill({ json: { ok: true, reply: sent } }) : r.fulfill({ status: 404, json: {} });
          if (r.request().method() === 'POST' && url.includes('/api/public/rsvp/')) {
            const b = r.request().postDataJSON();
            sent = { ...b, guest_name: b.name };
            return r.fulfill({ json: { ok: true, submitted_at: '2027-01-02T12:00:00Z' } });
          }
          return r.fulfill({ json: { ok: true } });
        });
        // The open reply form is capped at 1400px and, fully expanded on a phone, is longer than that: its foot is clipped under the
        // next card (found 12/25/2026, reported, not this spec's subject). This spec reads fills, so the cap is lifted to reach them.
        const uncap = () => page.locator('.inv2-more').evaluate((el) => { el.style.maxHeight = 'none'; });
        await page.goto(`./?rsvp=${CODE}&g=${TOKEN}`);
        await page.locator(REPLIES).first().tap();
        await uncap();
        await page.getByRole('button', { name: 'Add dietary or access needs' }).tap();
        await page.getByRole('button', { name: 'Add a plus-one' }).tap();
        // One tap in every other group (the reply and the plus-one are picked above).
        const groups = page.locator('.inv2-more .chips');
        await expect(groups.nth(6)).toBeVisible();
        for (const group of await groups.all()) {
          const chips = group.locator('.chip');
          if (await group.locator('.chip[aria-pressed="true"], .chip[aria-checked="true"]').count()) continue;
          await chips.last().tap();
        }
        await everyPickShows(page, where);
        await page.locator(CHIPS).last().scrollIntoViewIfNeeded();
        await page.locator(REPLIES).first().scrollIntoViewIfNeeded();
        await everyPickShows(page, where + ', scrolled');
        // Her stored reply brings the same picks back, filled.
        await page.getByRole('button', { name: /send my reply/i }).tap();
        await expect.poll(() => !!sent).toBe(true);
        await page.reload();
        await page.getByRole('button', { name: 'Change my answer' }).tap();
        await uncap();
        await everyPickShows(page, where + ', reloaded');
      });
    }
  }
});
