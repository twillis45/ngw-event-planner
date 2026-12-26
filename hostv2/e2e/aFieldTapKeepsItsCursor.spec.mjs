// ─── A TAP ON A FIELD KEEPS ITS CURSOR (12/26/2026: in Safari's engine, with Haptics on, the venue address field and
// "Split the costs" > add someone lost the cursor) ───────────────────────────────────────────────────────────────
// The iPhone tap is a hidden switch that neuPress clicks, and in WebKit that click takes focus. A field inside a <label>
// read as a press on a key. Run without navigator.vibrate, so the switch path runs. Both engines lost the cursor here
// before the fix (measured 12/26/2026). NOT verified on a real iPhone.
import { test, expect, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const PLAN = { id: 'e2e-cursor', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '15:00', venue: '', venueKind: '', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

// Every kind of thing she types in or picks from. A new kind is one more row.
const FIELDS = [
  ['no type', '<input>'], ['text', '<input type="text">'], ['email', '<input type="email">'], ['tel', '<input type="tel">'],
  ['number', '<input type="number">'], ['search', '<input type="search">'], ['password', '<input type="password">'],
  ['url', '<input type="url">'], ['date', '<input type="date">'], ['time', '<input type="time">'],
  ['textarea', '<textarea></textarea>'], ['select', '<select><option>one</option></select>'],
  ['contenteditable', '<div contenteditable="true" tabindex="0">words</div>'],
];

const boot = async (page, opts) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
    window.__taps = 0;
    window.addEventListener('click', (e) => { if (e.target.matches('[data-neu-press-tap] input')) window.__taps += 1; }, true);
  });
  await bootNeu(page, PLAN, opts);
};
const taps = (page) => page.evaluate(() => window.__taps);
// Past neuPress's once-per-press window, so the next press is counted on its own.
const nextPress = async (page) => { await page.waitForTimeout(150); await page.evaluate(() => { window.__taps = 0; document.activeElement?.blur(); }); };

const holds = async (page, field, what) => {
  await expect.soft(field, what + ': the cursor stays').toBeFocused();
  expect.soft(await taps(page), what + ': a field is not a key, no tap').toBe(0);
};

test('no field wrapped in, or named by, a label loses the cursor to the press tap', async ({ page }) => {
  await boot(page);
  await page.evaluate((rows) => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;overflow:auto;background:Canvas;color:CanvasText';
    box.innerHTML = rows.map(([name, html], i) => '<label style="display:block">wrap ' + name + ' ' + html.replace(/^<(\w+)/, '<$1 id="w' + i + '"') + '</label>'
      + '<label style="display:block" for="f' + i + '">for ' + name + '</label>' + html.replace(/^<(\w+)/, '<$1 id="f' + i + '"')).join('');
    document.body.appendChild(box);
  }, FIELDS);
  for (const [i, [name]] of FIELDS.entries()) {
    for (const id of ['#w' + i, '#f' + i]) {
      await nextPress(page);
      await page.locator(id).click();
      await holds(page, page.locator(id), name + ' ' + id);
      await page.keyboard.press('Escape'); // closes a picker that opened
    }
    // The label's own words hand the cursor to a box she types in.
    if (!/^(date|time|select|contenteditable)$/.test(name)) {
      await nextPress(page);
      await page.getByText('for ' + name, { exact: true }).click();
      await holds(page, page.locator('#f' + i), name + ' by its label');
    }
  }
});

test('a press on a button still taps, and leaves the cursor where it was', async ({ page }) => {
  await boot(page);
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:Canvas;color:CanvasText';
    box.innerHTML = '<input id="typing"><button type="button" id="key">key</button><label><input type="checkbox" id="tick">tick</label>';
    document.body.appendChild(box);
  });
  for (const id of ['#key', '#tick']) {
    await nextPress(page);
    await page.locator(id).click();
    expect(await taps(page), id + ' taps').toBe(1);
  }
  // Safari does not move focus to a tapped button, so a script click while she types shows what the tap alone does.
  await nextPress(page);
  await page.locator('#typing').focus();
  await page.evaluate(() => document.getElementById('key').click());
  expect(await taps(page)).toBe(1);
  await expect(page.locator('#typing')).toBeFocused();
});

test('the venue address field keeps the cursor', async ({ page }) => {
  await boot(page, { section: 'Venue' });
  const kit = page.locator('[data-parts-kit="venue"]').first();
  await kit.getByRole('button', { name: /^A private home/ }).click();
  const field = kit.locator('input[type="text"], input:not([type])').first();
  await nextPress(page);
  await field.click();
  await holds(page, field, 'venue address');
  await page.keyboard.type('12 Elm');
  await expect(field).toHaveValue(/12 Elm/);
});

test('Split the costs > add someone keeps the cursor', async ({ page }) => {
  await boot(page, { section: 'Split the costs' });
  const field = page.locator('[data-cost-split]').getByRole('textbox', { name: 'Add someone to the split' });
  await nextPress(page);
  await field.click();
  await holds(page, field, 'add someone');
  await page.keyboard.type('Sam');
  await expect(field).toHaveValue('Sam');
});
