// ─── A PAGE THAT IS GONE IS NOT CITED (audit batch 10, 12/30/2026) ───
//
// Each address below was opened on the date beside it and answered "not found".
// Shipped code may not point a host, the owner or a reader at it again. The list
// only grows when a page is confirmed gone; nothing here opens the network.
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');
const DEAD = [
  ['https://latestcost.com/cost-pack-water-bottles/', '2026-12-30'],
  ['https://www.hillsborough.net/395/Teenage-Party-Guide-for-Parents-Teens', '2026-12-30'],
  ['https://captainwhitesseafood.com/products/male-blue-crabs', '2026-12-30'],
  ['https://www.amazon.com/alm/storefront\'', '2026-12-30'],   // the bare path only; ?almBrandId= works
  ['https://www.instacart.com/developer', '2026-12-30'],
];
// publishedKcrs.json keeps what a past review was shown, on the date it was shown.
const HISTORY = new Set(['publishedKcrs.json']);

function files(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) return /__tests__|node_modules/.test(e.name) ? [] : files(rel);
    return /\.(js|jsx|mjs|json|py)$/.test(e.name) && !/\.test\./.test(e.name) && !HISTORY.has(e.name) ? [rel] : [];
  });
}
// The shells hold no source addresses of their own; they read these two.
const SHIPPED = ['src/lib', 'backend/app'].flatMap(files)
  .map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]);

test.each(DEAD)('nothing shipped cites %s (gone %s)', (url) => {
  expect(SHIPPED.filter(([, text]) => text.includes(url)).map(([f]) => f)).toEqual([]);
});

// The water page's own figures went with it. The store pages that replaced it
// (bottledwater-case-2026) price plain bottles at $0.12-0.24 and no premium brand.
const GONE_FIGURES = ['$0.13-0.25', '$0.17-0.38', '$4-7 on sale', '$6-9 at everyday', '$4-9', '$0.50-1.00', '$0.50 and up', '(LatestCost)'];
// Held by local/who-brings (owner: who-brings builder, expires 1/5/2027): its
// drink rows are being rewritten there. Remove each name when that lands.
const HELD = ['backyardBbq.js', 'watchParty.js'];

test('no price claim still quotes the figures of the water page that is gone', () => {
  const rows = [];
  files('src/lib/playbooks/data').filter((f) => !HELD.includes(path.basename(f))).forEach((f) => {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
      if (!line.includes('bottledwater-case-2026')) return;
      GONE_FIGURES.filter((g) => line.includes(g)).forEach((g) => rows.push(`${path.basename(f)}:${i + 1} ${g}`));
    });
  });
  expect(rows).toEqual([]);
});

test('a figure whose page is gone is not labeled as cited (Captain White\'s 2-4 crabs)', () => {
  const { CRAB_SERVING_GUIDE } = require('../crabServing');
  expect(CRAB_SERVING_GUIDE.dmvVendors.captainWhites.tier).toBe('unverified');
});

test('a claim whose water figures were re-read says so, and that the rest was not', () => {
  const rows = [];
  files('src/lib/playbooks/data').filter((f) => !HELD.includes(path.basename(f))).forEach((f) => {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
      if (!line.includes('bottledwater-case-2026') || !/\$0\.1[27]-0\.24|premium brand (is|was) priced|no premium brand/.test(line)) return;
      if (!line.includes('12/30/2026')) rows.push(`${path.basename(f)}:${i + 1}`);
    });
  });
  expect(rows).toEqual([]);
});
