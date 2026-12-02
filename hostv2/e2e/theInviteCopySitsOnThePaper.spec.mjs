// ─── THE INVITE'S COPY SITS ON TOP OF THE PAPER (owner, 12/2/2026) ──────────
// "No copy should have gradient on top of the actual letters or the graphic."
// The paper's sheen (.inv2-sheet::after, a white wash from the upper left) and
// its linen (::before) were painting OVER the masthead, the title and the
// host's avatar: "AN INVITATION" washed out next to a dark "DEC 2026". The
// content was meant to sit above them (.inv2-sheet > * at z-index 1), but at
// most sizes the content wrapper is display:contents, so that rule reached no
// box. The paper's layers now sit beneath all of its content.
//
// Measured, not looked at: each piece's solid ink (pixels of exactly its own
// color; the avatar's initials for the avatar) must keep that color with the
// paper's layers on. Cream and dark paper; 390 and 1194. Made-up plan,
// read from this browser only (?invite-preview), nothing fetched or sent.
import { test, expect, dateIn, settled, openSectionByName } from './fixtures.mjs';
import { PNG } from 'pngjs';

const EV = {
  id: 'inv-ink', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host',
  hostName: 'Dana Lane', hostContact: '(555) 010-2299', deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [], guests: [],
};
const PIECES = [['the masthead', '.inv2-mast'], ['the title', '.inv2-name'], ['the host avatar', '[data-host-avatar]']];
const NO_PAPER = '.inv2-sheet::before, .inv2-sheet::after{ display:none!important; }';

const shot = async (page, box, css) => {
  const h = css ? await page.addStyleTag({ content: css }) : null;
  await page.waitForTimeout(150);
  const png = PNG.sync.read(await page.screenshot({ clip: box, animations: 'disabled' }));
  if (h) { await h.evaluate((n) => n.remove()); await page.waitForTimeout(150); }
  return png;
};

// Captured at 2x so each piece's solid ink is ~4x the pixels: at 1x, CI's font
// hinting left the avatar's 11px initials 29 solid pixels, at the edge of the
// 'has ink' guard (12/2/2026). The paint-over check is unchanged: every solid
// pixel must keep its color.
test.describe('the copy on the paper', () => {
test.use({ deviceScaleFactor: 2 });
for (const [paper, extra] of [['cream', {}], ['dark', { inviteStyle: 'elegant' }]]) {
  for (const vp of [[390, 844], [1194, 834]]) {
    test(`${paper} paper at ${vp[0]}: nothing paints over the masthead, the title or the avatar`, async ({ page }) => {
      await page.setViewportSize({ width: vp[0], height: vp[1] });
      await page.addInitScript((e) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); }, { ...EV, ...extra });
      await page.goto('./?invite-preview=' + EV.id);
      await expect(page.locator('.inv2-name')).toBeVisible({ timeout: 15_000 });
      if (paper === 'dark') await expect(page.locator('.inv2.inv2-dark')).toHaveCount(1);
      await page.addStyleTag({ content: '*{ transition:none!important; animation:none!important; } .inv2 .rv{ opacity:1!important; transform:none!important; }' });
      await page.waitForTimeout(1200);
      for (const [label, sel] of PIECES) {
        const el = page.locator('.inv2-sheet ' + sel).first();
        await el.scrollIntoViewIfNeeded();
        const b = await el.boundingBox();
        const box = { x: Math.floor(b.x), y: Math.floor(b.y), width: Math.ceil(b.width), height: Math.ceil(b.height) };
        // The ink's own color (the avatar here is the host's initials: its letters).
        const target = await el.evaluate((n) => getComputedStyle(n).color);
        const [tr, tg, tb] = target.match(/[\d.]+/g).map(Number);
        // Its solid core: pixels of exactly that color with the paper's layers off.
        // (An antialiased edge is part paper by nature; only the core is checked.)
        const inked = await shot(page, box, NO_PAPER);
        const full = await shot(page, box, null);
        const near = (img, i) => Math.abs(img.data[i] - tr) + Math.abs(img.data[i + 1] - tg) + Math.abs(img.data[i + 2] - tb);
        let ink = 0; let covered = 0; let worst = 0;
        for (let i = 0; i < inked.data.length; i += 4) {
          if (near(inked, i) > 12) continue;
          ink++;
          const off = near(full, i);
          if (off > 12) covered++;
          worst = Math.max(worst, off);
        }
        expect(ink, `${label}: has ink to measure`).toBeGreaterThan(30);
        expect(covered, `${label}: ${covered} of ${ink} ink pixels change under the paper's layers (worst ${worst})`).toBe(0);
      }
    });
  }
}
});

// ─── AND NOTHING FADES OVER IT IN THE PREVIEW FRAME (owner, 12/2/2026) ───────
// The framed preview (Your invite, Design this page) faded its bottom 56px into
// the page's background, over the invite's copy ("WHERE"). The frame has its
// own "See the full invite"; the fade is gone. Measured: the frame's bottom
// strip is the same pixels with anything drawn over the frame hidden.

const KIT_EV = { ...EV, id: 'inv-frame', guestMode: 'list', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }] };

for (const vp of [[390, 844], [1194, 834]]) {
  test(`the invite preview frame has no fade over the invite — ${vp[0]}`, async ({ page }) => {
    await page.setViewportSize({ width: vp[0], height: vp[1] });
    await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, KIT_EV);
    await page.goto('?elegant=1');
    await settled(page);
    await openSectionByName(page, 'Guests', { settle: 700 });
    await page.locator('[data-guests-kit] button').filter({ hasText: 'Your invite' }).first().click();
    const frame = page.locator('[data-guests-kit] [data-preview-frame]').first();
    await expect(frame).toBeVisible({ timeout: 10_000 });
    await expect(page.frameLocator('[data-invite-preview]').first().locator('.inv2-name')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(2500);
    await frame.scrollIntoViewIfNeeded();
    const b = await frame.boundingBox();
    const clip = { x: Math.ceil(b.x) + 2, y: Math.floor(b.y + b.height - 58), width: Math.floor(b.width) - 4, height: 56 };
    const asIs = PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' }));
    const h = await page.addStyleTag({ content: '[data-preview-frame]::before, [data-preview-frame]::after{ display:none!important; }' });
    await page.waitForTimeout(150);
    const bare = PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' }));
    await h.evaluate((n) => n.remove());
    let off = 0;
    for (let i = 0; i < asIs.data.length; i += 4) {
      if (Math.abs(asIs.data[i] - bare.data[i]) + Math.abs(asIs.data[i + 1] - bare.data[i + 1]) + Math.abs(asIs.data[i + 2] - bare.data[i + 2]) > 6) off++;
    }
    expect(off, `${off} pixels at the frame's foot are painted over the invite`).toBe(0);
  });
}
