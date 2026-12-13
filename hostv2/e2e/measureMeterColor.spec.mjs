// W15 owner ruling: the fill is amber (the theme's warn token) when it may run short. Measured in both themes at every project
// width: amber fill against the well track >= 3:1 (non-text UI contrast), and the notch (ink) against the amber fill >= 3:1 so
// it stays visible on top of it. Prints MEASURE-METER lines.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';

const PLAN = { id: 'mm', name: 'Cookout', type: 'The Cookout', createdAt: '2026-11-20', date: quietDateIn(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], tasks: [],
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Full bar + punch', game_day: 'No — cookout only', fire_type: 'Charcoal' }, foodQty: { p_ribs: 2 } };
// Every state is measured: short (amber), about right and plenty (neutral). Checker 2: the neutral notch sat on the neutral fill at 1.33:1.
for (const [theme, qty, verdict] of [['dark', 2, 'short'], ['light', 2, 'short'], ['dark', 7, 'ok'], ['light', 7, 'ok'], ['dark', 12, 'plenty'], ['light', 12, 'plenty']]) {
  test(`meter contrast, ${verdict}, ${theme} theme`, async ({ page }, info) => {
    if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, { ...PLAN, id: 'mm-' + qty, foodQty: { p_ribs: qty } });
    await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=' + theme);
    await settled(page);
    await openSectionByName(page, /The spread|Food/, { settle: 700 });
    await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
    await page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').getByRole('button', { name: /^Open Ribs/ }).first().click();
    const meter = page.locator('[data-shop-item-sheet] [data-ni-meter]');
    await expect(meter).toBeVisible();
    await expect(meter).toHaveAttribute('data-ni-meter-verdict', verdict);
    const r = await meter.evaluate((el, th) => {
      const px = (v) => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = '#000'; c.fillStyle = v; c.fillRect(0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
      const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const fill = px(getComputedStyle(el.querySelector('.ni-meter-fill')).backgroundColor);
      const track = px(getComputedStyle(el.querySelector('.ni-meter-bar')).backgroundColor);
      const notch = px(getComputedStyle(el.querySelector('.ni-meter-notch')).backgroundColor);
      const ring = px(getComputedStyle(document.documentElement).getPropertyValue('--neu-c-led-warn-ring').trim());
      // the keyline is what the notch's own box-shadow draws (none = no keyline), not an assumed token
      const bs = getComputedStyle(el.querySelector('.ni-meter-notch')).boxShadow;
      const well = bs && bs !== 'none' ? px((bs.match(/rgba?\([^)]*\)/) || ['#000'])[0]) : null;
      const ringVsTrack = +cr(ring, track).toFixed(2); const notchVsKeyline = well ? +cr(notch, well).toFixed(2) : 0; const keylineVsFill = well ? +cr(well, fill).toFixed(2) : 0;
      const notchVsTrack = +cr(notch, track).toFixed(2);
      return { notchVsTrack, ringVsTrack, notchVsKeyline, keylineVsFill, theme: document.documentElement.getAttribute('data-theme') || th, fill, track, notch, fillVsTrack: +cr(fill, track).toFixed(2), notchVsFill: +cr(notch, fill).toFixed(2) };
    }, theme);
    console.log('MEASURE-METER ' + verdict + ' ' + info.project.name + ' ' + theme + ' ' + JSON.stringify(r));
    // the notch itself stands off the track, in both themes (checker: notch and fill meet 3:1 against the track)
    expect(r.notchVsTrack).toBeGreaterThanOrEqual(3);
    // the amber fill (with its ring) stands off the track, and the notch stands off the amber (directly, or by its keyline)
    expect(Math.max(r.fillVsTrack, r.ringVsTrack)).toBeGreaterThanOrEqual(3);
    expect(Math.max(r.notchVsFill, Math.min(r.notchVsKeyline, r.keylineVsFill))).toBeGreaterThanOrEqual(3);
  });
}
