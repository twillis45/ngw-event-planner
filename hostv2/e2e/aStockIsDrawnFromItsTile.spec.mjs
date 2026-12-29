// ─── A STOCK IS DRAWN FROM ITS OWN TILE (owner-approved texture study, 12/10/2026) ─
// Rough linen (brown, navy, cream), Pebble leather (oxblood, navy) and Heavy
// ivory paper are papers with a textured ground: the guest's sheet carries
// data-stock, its ground is a pre-rendered tile under the copy (::before) with
// the stock's flat color beneath it, the title is one flat foil ink, and print
// draws the ground flat. Picked in the Looks deck (Foil and Finish menus ride the
// card) and in the classic Invite page sheet's Stock group.
// Made-up names only; nothing leaves the browser (every non-GET is aborted).
// Screenshots (390 x 844 at 2x, light and dark) go to STOCK_SHOTS when it is set.
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openInviteDesign, partTitle, withPartsOld, sheetSettled } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

// The offer switch, read from its one source (a root src/lib file cannot be imported on Node 20: rootLibKit.mjs).
const { NEW_INVITE_TEXTURES } = await loadRootLib('inviteNewLooks.js');
if (typeof NEW_INVITE_TEXTURES !== 'boolean') throw new Error('src/lib/inviteNewLooks.js no longer exports NEW_INVITE_TEXTURES');

const CODE = 'stock-tile-code-000000001';
const EVENT = (over = {}) => ({
  id: 'cust-stock-tile', rsvpCode: CODE, name: 'Sample Spring Dinner', type: 'Dinner',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Example', guestEstimate: 12, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
  inviteStyle: 'auto', ...over,
});
const STOCKS = [
  ['linen-brown', 'Brown linen', '#402B22', '#C0912E', 'linen', true],
  ['linen-navy', 'Navy linen', '#1E2C52', '#BD8E2C', 'linen', true],
  ['linen-cream', 'Cream linen', '#D1CABA', '#6F4E19', 'linen', false],
  ['pebble-oxblood', 'Oxblood leather', '#401C1D', '#B98A2A', 'pebble', true],
  ['pebble-navy', 'Navy leather', '#1E2C52', '#BD8E2C', 'pebble', true],
  ['heavy-ivory', 'Heavy ivory paper', '#F0E5CF', '#855F1F', 'heavy', false],
];
// Owner, 12/12/2026: the old invite options stay until the new textures are ready, so no stock is OFFERED (not in the
// deck, not in the Stock group). The tests that pick a stock wait with the switch; a saved stock must still draw, so the
// guest-page tests always run.
const whenStocksAreOffered = NEW_INVITE_TEXTURES ? test : test.skip;
const rgb = (h) => { const x = h.replace('#', ''); return `rgb(${[0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)).join(', ')})`; };
const SHOTS = process.env.STOCK_SHOTS || '';
const shot = async (page, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); };

const seed = async (page, over) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT(over));
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const guestSheet = async (page, style) => {
  await seed(page, { inviteStyle: style });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('?rsvp=' + CODE);
  await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.inv2 .rv')].every((el) => getComputedStyle(el).opacity === '1')), { timeout: 10_000 }).toBe(true);
};
const look = (page) => page.evaluate(() => {
  const clip = (el) => { const cs = getComputedStyle(el); return /text/.test(cs.backgroundClip || '') || /text/.test(cs.webkitBackgroundClip || ''); };
  const s = document.querySelector('.inv2-sheet');
  const b = getComputedStyle(s, '::before');
  return { paper: s.getAttribute('data-paper'), stock: s.getAttribute('data-stock'), press: s.getAttribute('data-press'),
    bg: getComputedStyle(s).backgroundColor, tile: b.backgroundImage, size: b.backgroundSize, repeat: b.backgroundRepeat, opacity: b.opacity,
    name: getComputedStyle(document.querySelector('.inv2-name')).color, nameFilter: getComputedStyle(document.querySelector('.inv2-name')).filter,
    lpShadow: getComputedStyle(document.querySelector('.inv2-label.lp')).textShadow,
    // The owner's 12/1 rules, held on a texture too: no copy filled with a gradient, no blend mode in the sheet,
    // the texture under the copy (z -1, an isolated sheet).
    // The title alone may be gradient-clipped (its metal, 12/11/2026 "Yes title"; theInviteCopyIsSolidInk.spec.mjs): every OTHER element must not be.
    clipped: [...s.querySelectorAll('*')].filter((el) => !el.classList.contains('inv2-name') && clip(el)).length,
    titleClipped: clip(document.querySelector('.inv2-name')),
    blend: [b.mixBlendMode, getComputedStyle(s, '::after').mixBlendMode], z: b.zIndex, isolation: getComputedStyle(s).isolation };
});

for (const scheme of ['light', 'dark']) {
  test.describe(`${scheme}, 390 at 2x`, () => {
    test.use({ colorScheme: scheme, deviceScaleFactor: 2 });
    for (const [key, name, ground, foil, family, dark] of STOCKS) {
      test(`${name}: the guest's sheet is its tile over its flat color, the title one flat foil ink`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await guestSheet(page, key);
        const l = await look(page);
        expect(l).toMatchObject({ paper: key, stock: family, bg: rgb(ground), opacity: '1' });
        expect(l.tile, 'the stock’s own tile, under the copy').toContain(`/assets/${key}__`);
        expect(l.repeat).toBe('repeat');
        expect(l).toMatchObject({ clipped: 0, blend: ['normal', 'normal'], z: '-1', isolation: 'isolate' });
        // The title's `color` stays the one flat foil ink (the fallback, and the card's); with foil on it is also filled with
        // the metal's gradient, except where the stock's ground cannot hold it at 3:1 (Cream linen: solid ink).
        expect(l.name, 'the title’s fallback color is the one flat foil ink').toBe(rgb(foil));
        expect(l.titleClipped, 'the title wears its metal where it clears the gate').toBe(key !== 'linen-cream');
        expect(l.nameFilter, 'embossed has no relief on the letters').toBe('none');
        // Small copy keeps a thin impression on the DARK stocks only.
        if (dark) expect(l.lpShadow).not.toBe('none'); else expect(l.lpShadow).toBe('none');
        await shot(page, `${key}-${scheme}-guest`);
      });
      whenStocksAreOffered(`${name}: on the Looks deck and in the classic sheet's Stock group`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await seed(page, {});
        await page.goto('?open=invite');
        await settled(page);
        await openInviteDesign(page);
        const frame = page.frameLocator('[data-looks-deck] [data-invite-preview]');
        await expect(frame.locator('.inv2-sheet')).toBeVisible({ timeout: 10_000 });
        await page.locator('[data-see-all]').click();
        await page.locator(`[data-look-tile="${key}"]`).click();
        await expect(page.locator('[data-look-name]')).toHaveText(name);
        await expect(frame.locator('.inv2-sheet')).toHaveAttribute('data-stock', family, { timeout: 10_000 });
        await expect(frame.locator('.inv2-name')).toBeVisible();
        await page.waitForTimeout(1200);
        await shot(page, `${key}-${scheme}-invite-page`);
        // The classic sheet (kept behind ?parts=old): the same stock from its Stock group.
        await page.goto(withPartsOld('?open=invite'));
        await expect(partTitle(page)).toHaveText('Invite page', { timeout: 10_000 });
        await sheetSettled(page);
        const group = page.getByRole('radiogroup', { name: 'Stock' });
        await group.getByRole('radio', { name }).click();
        await expect(page.locator('[data-invite-preview] .inv2-sheet')).toHaveAttribute('data-paper', key);
        await group.scrollIntoViewIfNeeded();
        await page.waitForTimeout(800);
        await shot(page, `${key}-${scheme}-picker`);
      });
      test(`${name}: print draws the ground flat, no texture`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await guestSheet(page, key);
        await page.emulateMedia({ media: 'print' });
        const p = await page.evaluate(() => { const s = document.querySelector('.inv2-sheet'); return { before: getComputedStyle(s, '::before').display, bg: getComputedStyle(s).backgroundColor, bgImage: getComputedStyle(s).backgroundImage }; });
        expect(p).toMatchObject({ before: 'none', bg: rgb(ground), bgImage: 'none' });
      });
    }
  });
}

test('Debossed presses the title with a moat; it is drawn only where it reads (the dark stocks)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guestSheet(page, 'linen-brown:debossed');
  const l = await look(page);
  expect(l.press).toBe('debossed');
  expect(l.nameFilter).toMatch(/drop-shadow/);
  expect(l.titleClipped, 'a pressed title carries a filter, so it stays one solid ink').toBe(false);
});

whenStocksAreOffered('the Looks deck: a stock is a card with Foil and Finish; Debossed is saved with Use; a light stock has no Finish menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, {});
  await page.goto('?open=invite');
  await settled(page);
  await openInviteDesign(page);
  await expect(page.locator('[data-looks-deck] [data-invite-preview]')).toBeVisible({ timeout: 10_000 });
  const sheet = page.frameLocator('[data-looks-deck] [data-invite-preview]').locator('.inv2-sheet');
  const pick = async (value) => { await page.locator('[data-see-all]').click(); await page.locator(`[data-look-tile="${value}"]`).click(); };
  await pick('pebble-oxblood');
  await expect(page.locator('[data-look-name]')).toHaveText('Oxblood leather');
  await expect(sheet).toHaveAttribute('data-stock', 'pebble', { timeout: 10_000 });
  await expect(page.locator('[data-foil-menu]')).toHaveText(/Foil: Gold/);
  await page.locator('[data-finish-menu]').click();
  await expect(page.getByRole('menuitemradio', { name: /^Embossed/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('menuitemradio', { name: /^Debossed/ }).click();
  await expect(sheet).toHaveAttribute('data-press', 'debossed', { timeout: 10_000 });
  await page.locator('[data-use-look]').click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('pebble-oxblood:debossed');
  await pick('heavy-ivory');
  await expect(sheet).toHaveAttribute('data-stock', 'heavy', { timeout: 10_000 });
  await expect(page.locator('[data-foil-menu]')).toHaveText(/Foil: Antique gold/);
  await expect(page.locator('[data-finish-menu]')).toHaveCount(0);
});

whenStocksAreOffered('the classic Invite page sheet: a Stock group beside the colors; Plain paper goes back to the colors', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, {});
  await page.goto(withPartsOld('?open=invite'));
  await expect(partTitle(page)).toHaveText('Invite page', { timeout: 10_000 });
  await sheetSettled(page);
  const group = page.getByRole('radiogroup', { name: 'Stock' });
  await expect(group.getByRole('radio')).toHaveCount(23);   // Plain paper, the six approved stocks and the sixteen palette stocks
  await expect(group.getByRole('radio', { name: 'Plain paper' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radiogroup', { name: 'Foil', exact: true })).toHaveCount(0);
  await group.getByRole('radio', { name: /Navy linen/ }).click();
  const sheet = page.locator('[data-invite-preview] .inv2-sheet');
  await expect(sheet).toHaveAttribute('data-paper', 'linen-navy');
  await expect(page.getByRole('radiogroup', { name: 'Foil', exact: true }).getByRole('radio')).toHaveCount(5);
  await page.getByRole('radiogroup', { name: 'Foil', exact: true }).getByRole('radio', { name: 'Silver' }).click();
  await expect(sheet).toHaveAttribute('data-metal', 'silver');
  await page.getByRole('radiogroup', { name: 'Finish' }).getByRole('radio', { name: 'Debossed' }).click();
  await expect(sheet).toHaveAttribute('data-press', 'debossed');
  await group.getByRole('radio', { name: /Cream linen/ }).click();      // the foil comes along; Debossed is not offered on cream, nor is Silver
  await expect(sheet).toHaveAttribute('data-paper', 'linen-cream');
  await expect(sheet).toHaveAttribute('data-metal', 'gold');   // Cream linen does not offer Silver (docs/STOCKS.md, Foils and metals): a metal the new stock lacks falls back to its own foil
  await expect(page.getByRole('radiogroup', { name: 'Finish' })).toHaveCount(0);
  await group.getByRole('radio', { name: 'Plain paper' }).click();
  await expect(sheet).not.toHaveAttribute('data-paper', /./);
  await group.getByRole('radio', { name: /Oxblood leather/ }).click();
  await page.getByRole('button', { name: 'Save your invite page' }).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('pebble-oxblood');
});

// ─── STOCK COLORS (owner, 12/11/2026): approved palettes on linen, leather and paper ──
// Each is a stock: the guest's sheet is ITS OWN tile over the palette's ground, the title is the palette's one flat
// foil ink, no blend, one ink, the thin impression on the dark grounds and none on a light one. Every entry at 390 light;
// the dark ones that carry a new palette (Graphite, Cherry) and the first four's linen at 390 dark.
// [key, name, ground, foil, family, dark?, colorful: also checked at 390 dark]
const PAL = [
  ['deep-forest-marigold', 'Deep Forest & Marigold', '#172619', '#E09E25'],
  ['deep-plum-marigold', 'Plum & Marigold', '#490839', '#E09E25'],
  ['deep-navy-marigold', 'Navy & Marigold', '#1B2C3B', '#E09E25'],
  ['wine-merlot-cashmere', 'Merlot & Cashmere', '#51121A', '#A4B9CE'],
  ['deep-graphite-pink', 'Graphite & Neon Pink', '#303030', '#F860A3'],
  ['wine-cherry-blush', 'Cherry & Blush', '#670626', '#E8B7C2'],
  ['wine-noir-caramel', 'Noir & Caramel', '#231F1B', '#A9855F'],
];
const COMBOS = [
  ...['linen', 'pebble'].flatMap((t) => PAL.map(([pk, name, ground, foil]) => [`${t}-${pk}`, `${name} ${t === 'linen' ? 'linen' : 'leather'}`, ground, foil, t, true])),
  ['heavy-wine-champagne-mocha', 'Champagne & Mocha paper', '#D8C2A8', '#5A4A3E', 'heavy', false],
  ['heavy-clay-blush', 'Clay & Blush paper', '#F7E7E1', '#9B573E', 'heavy', false],
];
const NEW_FIVE = ['linen-deep-graphite-pink', 'linen-wine-cherry-blush', 'pebble-deep-graphite-pink', 'pebble-wine-cherry-blush', 'heavy-wine-champagne-mocha', 'linen-wine-noir-caramel', 'pebble-wine-noir-caramel', 'heavy-clay-blush'];
for (const scheme of ['light', 'dark']) {
  test.describe(`stock colors, ${scheme}, 390 at 2x`, () => {
    test.use({ colorScheme: scheme, deviceScaleFactor: 2 });
    COMBOS.filter(([key]) => scheme === 'light' || /^linen-deep-(forest|plum|navy)|^linen-wine-merlot|graphite|cherry|noir/.test(key)).forEach(([key, name, ground, foil, family, dark]) => {
      test(`${name}: its own tile over the palette's ground, one flat foil ink${dark ? ', a thin impression' : ', no impression'}`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await guestSheet(page, key);
        const l = await look(page);
        expect(l).toMatchObject({ paper: key, stock: family, bg: rgb(ground), opacity: '1' });
        expect(l.tile, 'the stock’s own tile, under the copy').toContain(`/assets/${key}__`);
        expect(l.repeat).toBe('repeat');
        expect(l).toMatchObject({ clipped: 0, blend: ['normal', 'normal'], z: '-1', isolation: 'isolate' });
        expect(l.name, 'the title’s fallback color is the one flat foil ink').toBe(rgb(foil));
        expect(l.titleClipped, 'the title wears its metal').toBe(true);
        expect(l.nameFilter).toBe('none');
        if (dark) expect(l.lpShadow, 'dark grounds keep the thin impression').not.toBe('none'); else expect(l.lpShadow, 'a light ground has no impression').toBe('none');
        await shot(page, `${key}-${scheme}-guest`);
      });
    });
  });
}
test('the eight newest entries are in the table above', () => { NEW_FIVE.forEach((k) => expect(COMBOS.map((c) => c[0])).toContain(k)); });

for (const scheme of ['light', 'dark']) test.describe(`picker, ${scheme}`, () => { test.use({ colorScheme: scheme, deviceScaleFactor: 2 });
whenStocksAreOffered('the classic sheet groups its stocks Linen, Leather, Paper; a palette stock is picked, keeps its foil, and saves', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, {});
  await page.goto(withPartsOld('?open=invite'));
  await expect(partTitle(page)).toHaveText('Invite page', { timeout: 10_000 });
  await sheetSettled(page);
  const group = page.getByRole('radiogroup', { name: 'Stock' });
  await expect(group.locator('.ivd-stock-h')).toHaveText(['Linen', 'Leather', 'Paper']);
  await expect(group.getByRole('radio', { name: 'Champagne & Mocha paper' })).toBeVisible();   // under Paper, beside Heavy ivory
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll at 390').toBe(true);
  const names = await group.getByRole('radio').evaluateAll((els) => els.map((e) => ({ n: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height) })));
  names.forEach((x) => expect(x.h, x.n).toBeGreaterThanOrEqual(44));
  const sheet = page.locator('[data-invite-preview] .inv2-sheet');
  await group.scrollIntoViewIfNeeded(); await page.waitForTimeout(600); await shot(page, `picker-${scheme}-stock-group`);
  await group.getByRole('radio', { name: 'Plum & Marigold linen' }).click();
  await expect(sheet).toHaveAttribute('data-paper', 'linen-deep-plum-marigold');
  await page.getByRole('radiogroup', { name: 'Foil', exact: true }).getByRole('radio', { name: 'Silver' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Finish' })).toHaveCount(0);   // Debossed is not offered on a palette stock
  await group.getByRole('radio', { name: 'Plum & Marigold leather' }).click();
  await expect(sheet).toHaveAttribute('data-paper', 'pebble-deep-plum-marigold');
  await expect(sheet).toHaveAttribute('data-metal', 'silver');
  await page.getByRole('button', { name: 'Save your invite page' }).click();
  await expect.poll(async () => (await stored(page)).inviteStyle).toBe('pebble-deep-plum-marigold:silver');
}); });

// ─── FOILS AND METALS (owner, 12/11/2026: "make sure metallic and foil options are correct and added") ─────────────
// A sample of the audit (docs/STOCKS.md, "Foils and metals"): one stock per texture and per family. The Foil menu names each stock's own
// foil for what it is (Gold, Antique gold, or the palette's color: never "Gold" on a pink), then Silver (Pewter on a light stock), Rose gold,
// Copper, Off; each metal draws one flat label ink on the guest's sheet and the sheet wears it; Cream linen offers only its own foil.
const METAL_SAMPLE = [
  // [key, menu names, metal -> the label ink (the title's color)]
  ['linen-brown', ['Gold', 'Silver', 'Rose gold', 'Copper', 'Off'], { gold: '#C0912E', silver: '#D0D5DD', rose: '#ECCEC7', copper: '#E8A878' }],
  ['pebble-wine-cherry-blush', ['Blush', 'Silver', 'Rose gold', 'Copper', 'Off'], { gold: '#E8B7C2', silver: '#D0D5DD', rose: '#ECCEC7', copper: '#E8A878' }],
  ['linen-deep-graphite-pink', ['Neon pink', 'Silver', 'Rose gold', 'Copper', 'Off'], { gold: '#F860A3', silver: '#D0D5DD', rose: '#ECCEC7', copper: '#E8A878' }],
  ['heavy-wine-champagne-mocha', ['Mocha', 'Pewter', 'Rose gold', 'Copper', 'Off'], { gold: '#5A4A3E', silver: '#4B525B', rose: '#784336', copper: '#7F401D' }],
  ['heavy-ivory', ['Antique gold', 'Pewter', 'Rose gold', 'Copper', 'Off'], { gold: '#855F1F', silver: '#505761', rose: '#804739', copper: '#8A4620' }],
  ['linen-cream', ['Antique gold', 'Off'], { gold: '#6F4E19' }],
];
for (const [key, names, inks] of METAL_SAMPLE) {
  test.describe(`foils, ${key}, 390 light at 2x`, () => {
    test.use({ colorScheme: 'light', deviceScaleFactor: 2 });
    test(`the Foil menu: ${names.join(', ')}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await seed(page, { inviteStyle: key });   // a stock she wears rides as her own first card (the deal is the six approved stocks only)
      await page.goto('?open=invite');
      await settled(page);
      await openInviteDesign(page);
      await expect(page.locator('[data-look-name]')).toBeVisible({ timeout: 10_000 });
      await page.locator('[data-foil-menu]').click();
      await expect(page.getByRole('menuitemradio')).toHaveText(names.map((n) => new RegExp('^' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))));
      for (const n of names) expect((await page.getByRole('menuitemradio', { name: new RegExp('^' + n) }).boundingBox()).height, `${n} reads on one line`).toBeLessThan(70);
      await page.waitForTimeout(400);
      await shot(page, `foilmenu-${key}`);
    });
    for (const metal of Object.keys(inks)) {
      test(`${metal === 'gold' ? 'its own foil' : metal}: the guest's sheet wears ${inks[metal]} as one flat ink`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await guestSheet(page, key + (metal === 'gold' ? '' : ':' + metal));
        const l = await look(page);
        expect(l.name).toBe(rgb(inks[metal]));
        expect(l.nameFilter).toBe('none');
        expect(await page.evaluate(() => document.querySelector('.inv2-sheet').getAttribute('data-metal'))).toBe(metal);
        await shot(page, `metal-${key}-${metal}`);
      });
    }
  });
}
test('a saved ":silver" on Cream linen, which does not offer it, shows its Antique gold', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await guestSheet(page, 'linen-cream:silver');
  const l = await look(page);
  expect(l).toMatchObject({ paper: 'linen-cream', name: rgb('#6F4E19') });
  expect(await page.evaluate(() => document.querySelector('.inv2-sheet').getAttribute('data-metal'))).toBe('gold');
});

// ─── WHILE THE SWITCH IS OFF (owner, 12/12/2026) ────────────────────────────
// Declared only while the switch is off, so it is never a skipped test: with stocks offered, the picking tests above cover them.
if (!NEW_INVITE_TEXTURES) test('stock textures are not offered: no Stock group in the classic sheet and no stock in All looks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, {});
  await page.goto('?open=invite');
  await settled(page);
  await openInviteDesign(page);
  await expect(page.locator('[data-looks-deck] [data-invite-preview]')).toBeVisible({ timeout: 10_000 });
  await page.locator('[data-see-all]').click();
  await expect(page.locator('[data-look-tile]').first()).toBeVisible();   // All looks is open, so an absent stock is a real absence
  for (const [key, name] of STOCKS) await expect(page.locator(`[data-look-tile="${key}"]`), name).toHaveCount(0);
  await page.goto(withPartsOld('?open=invite'));
  await expect(partTitle(page)).toHaveText('Invite page', { timeout: 10_000 });
  await sheetSettled(page);
  await expect(page.locator('[data-invite-preview] .inv2-sheet')).toBeVisible();   // the classic sheet is drawn
  await expect(page.getByRole('radiogroup', { name: 'Stock' })).toHaveCount(0);
});
