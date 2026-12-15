// Corner crops (48x48 css px at DPR 2, shown 5x, pixelated): Money and Flights plates, dark vs light. Reads shots/<kind>-<theme>-dpr2-corner.png.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('@playwright/test');
const HERE = path.dirname(fileURLToPath(import.meta.url)); const SH = path.join(HERE, 'shots');
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const cell = (k, t) => `<div style="margin:8px"><div style="font:600 16px sans-serif;color:#fc9;padding:4px">${k} ${t} (DPR 2)</div><img style="width:480px;height:480px;image-rendering:pixelated;border:1px solid #444" src="${b64(path.join(SH, `${k}-${t}-dpr2-corner.png`))}"></div>`;
const html = `<html><body style="margin:0;background:#111;display:flex;flex-wrap:wrap;width:1040px">${['money', 'flights'].map((k) => ['dark', 'light'].map((t) => cell(k, t)).join('')).join('')}</body></html>`;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1040, height: 1100 } }); await p.setContent(html); await p.waitForTimeout(200);
await p.screenshot({ path: path.join(HERE, 'crisp-corners-dpr2.png'), fullPage: true }); await b.close();
