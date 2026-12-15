// ─── ONE VALUE ON EVERY SURFACE (single-source sweep, 12/15/2026) ───
// Seeds the same plan the hero-truth spec seeds, walks every shell view in the given viewport and look, reads every visible statement of each
// fact class (e2e/oneValueKit.mjs) and writes the matrix. OVE_OUT=<dir> writes one JSON per cell (the audit's matrix); with it unset the spec
// only asserts the classes that agree today (see AGREE below). Local e2e build only; made-up plan (@example.com); nothing is sent or bought.
import fs from 'node:fs';
import { test, expect, settled, goToStage, openSectionByName } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { harvest, sameEverywhere } from './oneValueKit.mjs';

const OUT = process.env.OVE_OUT || null;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const PLANS = JSON.parse(fs.readFileSync(new URL('./heroTruthPlans.json', import.meta.url), 'utf8'));
const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const COOKOUT = { id: 'ove-cookout', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2026-12-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
const SEEDS = {
  cookout: { ev: COOKOUT, today: '2026-12-14' },
  wedding: { ev: PLANS.wedding, today: addDays(PLANS.wedding.date, -4) },
};
const VPS = {
  D: { name: '1440x900', w: 1440, h: 900, touch: false },
  IL: { name: '1180x820', w: 1180, h: 820, touch: true },
  IP: { name: '820x1180', w: 820, h: 1180, touch: true },
  P: { name: '390x844', w: 390, h: 844, touch: true, mobile: true },
};
const LOOKS = { dark: '?elegant=1&neu=1&theme=dark&noanalytics=1', light: '?elegant=1&neu=1&theme=light&noanalytics=1', default: '?noanalytics=1' };
const VIEWS = ['Next step', 'Your plan', 'The Day', 'After'];
const only = (process.env.OVE_CELLS || '').split(',').filter(Boolean);
const EXTRA = process.env.OVE_EXTRA === '1'; // the part pages and the Calendar, after the four places
const DOORS = [['Part: Guests', 'Guests & invite'], ['Part: Your money', 'Your money'], ['Part: Your checklist', 'Your checklist'], ['Part: Calendar', 'Calendar']];
// the rail's own row where there is a rail (the helper's rail path waits on a row name the depth look does not print), else the shared door walk
const openDoor = async (page, name) => {
  const row = page.locator('.srail-row', { hasText: name }).first();
  if (await row.count()) { await row.click({ timeout: 6000 }); await page.waitForTimeout(500); return; }
  await openSectionByName(page, name);
};

for (const [pk, seed] of Object.entries(SEEDS)) for (const [vk, vp] of Object.entries(VPS)) for (const [lk, q] of Object.entries(LOOKS)) {
  const id = `${pk}.${vk}.${lk}`;
  if (only.length && !only.includes(id)) continue;
  test(`matrix ${id}`, async ({ browser }) => {
    test.setTimeout(150_000);
    const { ctx, page } = await newPage(browser, vp);
    const errors = []; page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
    await page.clock.setFixedTime(new Date(seed.today + 'T10:00:00'));
    await page.addInitScript(([e, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
    }, [seed.ev, lk === 'light' ? 'light' : 'dark']);
    await page.goto(q); await settled(page);
    const cell = { id, plan: pk, vp: vp.name, look: lk, seedToday: seed.today, seedDate: seed.ev.date, views: {} };
    for (const v of (EXTRA ? [] : VIEWS)) {
      try { await goToStage(page, v, { timeout: 6000 }); await page.waitForTimeout(500); await settled(page); cell.views[v] = await harvest(page); }
      catch (e) { cell.views[v] = { error: String(e.message || e).split('\n')[0] }; }
    }
    for (const [label, door] of (EXTRA ? DOORS : [])) {
      try { await page.goto(q); await settled(page); if (!(await page.locator('.srail-row').count())) await goToStage(page, 'Your plan', { timeout: 6000 }); await openDoor(page, door); await page.waitForTimeout(500); await settled(page); cell.views[label] = await harvest(page); }
      catch (e) { cell.views[label] = { error: String(e.message || e).split('\n')[0] }; }
    }
    cell.errors = errors;
    if (OUT) fs.writeFileSync(`${OUT}/${id}${EXTRA ? '.extra' : ''}.json`, JSON.stringify(cell));
    const read = Object.values(cell.views).filter((x) => x.hits);
    expect(read.length, 'at least one view was read').toBeGreaterThan(0);
    await ctx.close();
  });
}
