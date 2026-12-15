// Side by side (owner rule): BOARD | BUILT before | BUILT after, same viewport and theme (dark, 390x844 and 1440x900; no light board exists).
// usage: node composite.mjs   (needs shots/before-*.png and shots/after-*.png from e2e/lodgingTripR2Capture.spec.mjs, and the board PNGs here)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('@playwright/test');
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SH = path.join(HERE, 'shots');
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const col = (src, label, color) => `<div><div style="padding:4px 0;color:${color}">${label}</div><img src="${src}" style="display:block;border:1px solid #444;max-height:900px"></div>`;
const html = (title, cols) => `<html><body style="margin:0;background:#111;font:600 18px -apple-system,Helvetica,sans-serif;color:#fff"><div style="padding:10px 16px">${title}</div><div style="display:flex;gap:20px;padding:0 16px 16px;align-items:flex-start">${cols.join('')}</div></body></html>`;
const SETS = [
  ['lodging-step2-390', 'Lodging step 2 (Go look) at 390x844, dark: the paste field is in the first screen', [['board-LD1-dark-390.png', 'BOARD LD1', '#9cf', HERE], ['before-find-390x844-dark.png', 'BUILT before (ebc0ba4d5): paste ends y 955 of 844', '#fc9', SH], ['after-find-390x844-dark.png', 'BUILT after: paste ends y 714', '#9f9', SH]]],
  ['lodging-booked-390', 'Lodging booked stage at 390x844, dark: sentence-case titles, label above field, 44px chips', [['board-LD3-dark-390.png', 'BOARD LD3', '#9cf', HERE], ['before-booked-390x844-dark.png', 'BUILT before', '#fc9', SH], ['after-booked-390x844-dark.png', 'BUILT after', '#9f9', SH]]],
  ['lodging-step2-1440', 'Lodging step 2 at 1440x900, dark (no wide board exists)', [['before-find-1440x900-dark.png', 'BUILT before: right column blank under what you brought back', '#fc9', SH], ['after-find-1440x900-dark.png', 'BUILT after: notice and needs fill the right column', '#9f9', SH]]],
  ['lodging-booked-1440', 'Lodging booked stage at 1440x900, dark', [['before-booked-1440x900-dark.png', 'BUILT before', '#fc9', SH], ['after-booked-1440x900-dark.png', 'BUILT after', '#9f9', SH]]],
];
const br = await chromium.launch(); const ctx = await br.newContext();
for (const [id, title, cols] of SETS) {
  const p = await ctx.newPage(); await p.setViewportSize({ width: 1000, height: 600 });
  await p.setContent(html(title, cols.map(([f, l, c, d]) => col(b64(path.join(d, f)), l, c))));
  await p.waitForTimeout(150); await p.screenshot({ path: path.join(HERE, `sidebyside-${id}.png`), fullPage: true }); await p.close();
}
await br.close();
