// ─── A SHOPPING ROW KEEPS ITS NAME COLUMN (live check of v2026.12.05.17) ────
//
// #500 made an estimated row say the figure its totals count: "about $44
// ($18–$70) est.". On one unbreakable line that is about 200px, and at 390 the
// price column took it from the name: "Turkey" got a 9px box and was painted
// over by the price, and "18 lbs · Not pescatarian" wrapped a word to a line.
// 1194 was fine.
//
// This measures every row of the open Food group, at 390 and 1194, dark and
// light:
//   1. the name's box is at least as wide as its widest word set on one line;
//   2. the name and the price do not overlap;
//   3. no part of the amount line ("18 lbs", "Not pescatarian") breaks inside
//      itself, so the line never wraps word by word.
// Self-pinned. Local plan; anything but a GET is aborted.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled, partSurface, toFoodSheet } from './fixtures.mjs';

const seed = {
  id: 'e2e-name-column', name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 600,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), email: `guest${i}@example.com`, rsvp: 'Yes' })),
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(),
  foodChoices: {
    hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
    turkey_method: 'Roasted in the oven',
    dietary_table: 'Nobody — the traditional menu works for everyone',
    service_style: 'Sit-down — everyone at the table',
    serve_time: 'Late afternoon, around 4 or 5',
    overnight_guests: 'No — everyone is local',
    dietary: ['Pescatarian', 'Dairy-free'],
  },
};
const VIEWPORTS = [[390, 844], [1194, 834]];

const boot = async (page, [w, h], theme) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', t);
  }, [seed, theme]);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, /Food, drinks & supplies/);
  await toFoodSheet(page);
  await sheetSettled(page);
  const g = partSurface(page).locator('.fgroup', { has: page.locator('.fg-label', { hasText: /^Food/ }) }).first();
  await expect(g).toBeVisible();
  if (!(await g.locator('[data-food-row]').count())) await g.locator('.fg-head').click();
  await expect(g.locator('[data-food-row="p_turkey"]')).toBeVisible();
  return g;
};

// Every row, measured in the page.
const measure = (group) => group.locator('.frow.food-row').evaluateAll((rows) => rows.map((row) => {
  const name = row.querySelector('.f-name');
  const price = row.querySelector('.f-price');
  if (!name || !price) return null;
  const r = (el) => el.getBoundingClientRect();
  // The widest word in the name, set on one line in the name's own font.
  const probe = document.createElement('span');
  const cs = getComputedStyle(name);
  Object.assign(probe.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap', font: cs.font, letterSpacing: cs.letterSpacing });
  document.body.appendChild(probe);
  const text = (name.firstChild && name.firstChild.nodeType === 3 ? name.firstChild.textContent : name.textContent).trim();
  const widest = Math.max(0, ...text.split(/\s+/).map((w) => { probe.textContent = w; return probe.getBoundingClientRect().width; }));
  probe.remove();
  const n = r(name); const p = r(price);
  const overlap = !(n.right <= p.left + 0.5 || p.right <= n.left + 0.5 || n.bottom <= p.top + 0.5 || p.bottom <= n.top + 0.5);
  // A part of the amount line that breaks inside itself (each part is one word group).
  // The item's kind ("whole bird, or breast for a small table", 12/10) is a sentence, not an
  // amount part: it may run to a second line.
  const amt = row.querySelector('[data-amount-line]');
  // Lines are counted on the text itself (a Range's line boxes), so a part set
  // inline-block that wraps inside its own box is still caught.
  const lines = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return new Set([...rg.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size; };
  const broken = amt ? [...amt.querySelectorAll(':scope > b, :scope > span:not([data-item-kind])')].filter((el) => lines(el) > 1).map((el) => el.textContent) : [];
  return { id: row.getAttribute('data-food-row'), text, nameW: Math.round(n.width * 10) / 10, widest: Math.round(widest * 10) / 10, overlap, broken,
    price: price.innerText.replace(/\s+/g, ' ').trim() };
}).filter(Boolean));

for (const [w, h] of VIEWPORTS) for (const theme of ['light', 'dark']) {
  test(`${w} ${theme}: every food row keeps its name column beside the price`, async ({ page }) => {
    const group = await boot(page, [w, h], theme);
    const rows = await measure(group);
    expect(rows.length, 'premise: the Food group has rows').toBeGreaterThan(3);
    const turkey = rows.find((x) => x.id === 'p_turkey');
    expect(turkey.price, 'premise: the turkey prints the long estimate').toMatch(/^about \$\d+ \(\$\d+–\$\d+\) est\.$/);
    const narrow = rows.filter((x) => x.nameW + 0.5 < x.widest).map((x) => `${x.text}: box ${x.nameW}px < word ${x.widest}px`);
    expect(narrow, 'the name box holds its widest word').toEqual([]);
    expect(rows.filter((x) => x.overlap).map((x) => `${x.text} under "${x.price}"`), 'the name and the price do not overlap').toEqual([]);
    expect(rows.filter((x) => x.broken.length).map((x) => `${x.text}: ${x.broken.join(', ')}`), 'no part of the amount line wraps inside itself').toEqual([]);
  });
}
