// Labeled composite of two existing PNGs: node scripts/rescore-hero-comp.mjs <repoRoot> <left.png> <right.png> "<left label>" "<right label>" <out.png>
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const [ROOT, a, b, la, lb, out] = process.argv.slice(2);
const { chromium } = createRequire(path.join(ROOT, 'hostv2/package.json'))('playwright');
const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 1000, height: 600 } });
const A = fs.readFileSync(a).toString('base64'), B = fs.readFileSync(b).toString('base64');
await p.setContent(`<body style="margin:0;background:#444;font:600 20px Inter,sans-serif;color:#fff"><div style="display:flex;gap:16px;padding:12px;align-items:flex-start"><div><div style="padding:4px 0">${la}</div><img src="data:image/png;base64,${A}" style="display:block"></div><div><div style="padding:4px 0">${lb}</div><img src="data:image/png;base64,${B}" style="display:block"></div></div></body>`);
await p.waitForTimeout(300); await p.screenshot({ path: out, fullPage: true }); await br.close();
