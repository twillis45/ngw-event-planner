// P4-1 (12/17/2026, findings #312-#314): ONE retailer table; the three link lists and the shell read it.
import fs from 'fs';
import path from 'path';
import { RETAILERS, KIND_DEFAULTS, retailerById, retailerIdFor, retailKindOf, retailLinks, retailerUrl, areaOf, mapsNearUrl } from '../retailers';
import { ALL_PLAYBOOKS, supplyRetailLinks, playbookFoodPlan } from '../playbooks';
import { buildShoppingPlan } from '../doItForMe';

const SRC = path.join(__dirname, '..');
// jest's expect takes no message; this carries the line id into the failure.
const ex = (v, m) => ({
  toBe: (x) => expect({ m, v }).toEqual({ m, v: x }),
  toContain: (x) => expect({ m, ok: v.includes(x), v }).toEqual({ m, ok: true, v }),
  toBeGreaterThan: (x) => expect({ m, ok: v > x }).toEqual({ m, ok: true }),
  not: { toBe: (x) => expect({ m, same: v === x }).toEqual({ m, same: false }), toContain: (x) => expect({ m, has: v.includes(x), v }).toEqual({ m, has: false, v }) },
});

describe('the table', () => {
  test('ids are unique, URLs are https and URL-encode the term', () => {
    expect(new Set(RETAILERS.map((r) => r.id)).size).toBe(RETAILERS.length);
    for (const r of RETAILERS) {
      const u = new URL(retailerUrl(r, "wine & cheese 100% (red)", ''));
      expect(u.protocol).toBe('https:');
      expect(u.href).not.toMatch(/ /);
      if (r.id !== 'amazon-fresh') expect(decodeURIComponent(u.href.replace(/\+/g, ' '))).toContain('wine & cheese 100% (red)');
    }
  });
  test('the area is added only for a retailer marked as supporting it', () => {
    for (const r of RETAILERS) {
      const withArea = retailerUrl(r, 'wine', '22314');
      if (!r.area) ex(withArea, r.id).toBe(retailerUrl(r, 'wine', ''));
      else ex(withArea, r.id).not.toBe(retailerUrl(r, 'wine', ''));
    }
    // an unverified parameter is never guessed: none carries a place today
    expect(RETAILERS.filter((r) => r.area)).toEqual([]);
  });
  test('every kind has a stated, non-empty rule, and each default serves that kind', () => {
    for (const kind of ['alcohol', 'grocery', 'supplies']) {
      ex(KIND_DEFAULTS[kind].length, kind).toBeGreaterThan(0);
      for (const id of KIND_DEFAULTS[kind]) ex(retailerById(id).kinds, kind + ' ' + id).toContain(kind);
    }
  });
  test('free-text where labels resolve to table ids', () => {
    expect(retailerIdFor('Total Wine')).toBe('total-wine');
    expect(retailerIdFor("Costco/Sam's")).toBe('costco');
    expect(retailerIdFor('Harris Teeter - Old Town Alexandria')).toBe('harris-teeter');
    expect(retailerIdFor('Amazon Fresh')).toBe('amazon-fresh');
    expect(retailerIdFor('Wine shop')).toBe(null);
  });
  test('the near-me link carries the area only through the documented Maps URL, and only for a known area', () => {
    const tw = retailerById('total-wine');
    expect(mapsNearUrl(tw, '')).toBe(null);
    expect(mapsNearUrl(retailerById('amazon'), 'Alexandria, VA')).toBe(null);
    expect(mapsNearUrl(tw, 'Alexandria, VA')).toBe('https://www.google.com/maps/search/?api=1&query=Total%20Wine%20near%20Alexandria%2C%20VA');
    expect(areaOf({ zip: '22314', city: 'Alexandria', state: 'VA' })).toBe('22314');
    expect(areaOf({ city: 'Alexandria', state: 'VA' })).toBe('Alexandria, VA');
    expect(areaOf({ city: 'Alexandria' })).toBe('');
  });
});

describe('the rule, over every playbook line', () => {
  const lines = [];
  for (const pb of ALL_PLAYBOOKS) for (const p of (pb && pb.purchases) || []) lines.push(p);
  test('(premise) the sweep sees the corpus', () => { expect(lines.length).toBeGreaterThan(300); });
  test('every line gets a non-empty set, every retailer serves the line\'s kind, and no chain is offered for a kind it does not serve', () => {
    for (const p of lines) {
      const kind = retailKindOf(p);
      const links = retailLinks(p);
      ex(links.length, p.id).toBeGreaterThan(0);
      for (const l of links) ex(retailerById(l.id).kinds, p.id + ' ' + l.id).toContain(kind);
    }
  });
  test('wine, beer and spirits always get Total Wine first; cider and zero-proof never do', () => {
    const alc = lines.filter((p) => retailKindOf(p) === 'alcohol');
    expect(alc.length).toBeGreaterThan(10);
    for (const p of alc) ex(retailLinks(p).map((l) => l.id), p.id).toContain('total-wine');
    const cider = lines.filter((p) => /cider|zero-proof/i.test(p.item));
    expect(cider.length).toBeGreaterThan(2);
    for (const p of cider) { const ids = retailLinks(p).map((l) => l.id); ex(ids, p.id).not.toContain('total-wine'); ex(ids, p.id).not.toContain('amazon'); }
  });
  test('a picked Harris Teeter store puts its link on a grocery line, with no area in the URL', () => {
    const cider = lines.find((p) => /sparkling cider/i.test(p.item));
    const ids = retailLinks(cider, { myStore: 'Harris Teeter - Old Town Alexandria', area: '22314' });
    expect(ids.map((l) => l.id)).toContain('harris-teeter');
    expect(ids.find((l) => l.id === 'harris-teeter').url).toBe('https://www.harristeeter.com/q/' + (cider.short || cider.item).trim().split(/\s+/).map(encodeURIComponent).join('+'));
  });
});

describe('the plan\'s own list lines (the shape the item sheet opens)', () => {
  const fp = playbookFoodPlan({ id: 'x', type: "New Year's Eve Party", guestEstimate: 25, guestMode: 'count', date: '2027-12-31' });
  const ids = (id, o) => retailLinks(fp.list.find((l) => l.id === id), o).map((l) => l.id);
  test('wine and bar: Total Wine only; cider: Walmart and Target; flutes: the shop it names, then Amazon, Walmart, Target', () => {
    expect(ids('p_bubbles')).toEqual(['total-wine']);
    expect(ids('p_bar')).toEqual(['total-wine']);
    expect(ids('p_zero_sparkler')).toEqual(['walmart', 'target']);
    expect(ids('p_flutes')).toEqual(['costco', 'amazon', 'walmart', 'target']);
  });
  test('a picked Harris Teeter leads the grocery set', () => {
    expect(ids('p_zero_sparkler', { myStore: 'Harris Teeter - Old Town Alexandria' })).toEqual(['harris-teeter', 'walmart', 'target']);
  });
});

describe('the three old lists read the table', () => {
  test('supplyRetailLinks gives the table\'s supplies set', () => {
    const r = supplyRetailLinks('Folding chairs', 'Alexandria, VA');
    expect(r.buy.map((l) => l.label)).toEqual(KIND_DEFAULTS.supplies.map((id) => retailerById(id).label));
  });
  test('ORDER_LINKS comes from the table (Instacart, Walmart, Amazon Fresh)', () => {
    const plan = buildShoppingPlan({ items: [{ id: 'x', item: 'Napkins', where: ['Grocery'], category: 'food' }] });
    expect(plan.orderLinks.map((l) => l.label)).toEqual(['Instacart', 'Walmart', 'Amazon Fresh']);
  });
});

describe('source ratchet: no second retailer list', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['__tests__', 'node_modules', 'data'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));
  // A search-URL TEMPLATE for a retailer. knowledge/ holds cited product pages (sources), not link builders: left out on purpose.
  const HOSTS = /(?:amazon|walmart|target|instacart|totalwine|costco|harristeeter|kroger|kingsoopers)\.com\/(?:search\?|s\?|s\/|q\/|CatalogSearch|store\/s\?|alm\/storefront)/;
  test('retailer hostnames in a string literal live only in retailers.js (frozen App.js is grandfathered)', () => {
    const files = [...walk(SRC), ...walk(path.join(SRC, '..', '..', 'hostv2', 'src'))].filter((f) => /\.(js|jsx|mjs)$/.test(f) && !/\.test\./.test(f) && !/[\\/]knowledge[\\/]/.test(f));
    const offenders = files.filter((f) => !/retailers\.js$/.test(f))
      .filter((f) => fs.readFileSync(f, 'utf8').split('\n').some((l) => /['"`]https?:\/\/(www\.)?/.test(l) && HOSTS.test(l) && !/^\s*(\/\/|\*)/.test(l)))
      .map((f) => path.relative(path.join(SRC, '..', '..'), f));
    expect(offenders).toEqual([]);
  });
});
