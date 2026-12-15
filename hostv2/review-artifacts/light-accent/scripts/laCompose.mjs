// Side-by-side composites of the 4x crops: LEFT = now (#4DA3FF), RIGHT = original accent (#2F86E8). Reads crops/, writes compare/.
// Also dark|light pairs ("theme" composites: LEFT dark now, RIGHT light now) for the same target. Gap = 24 device px of mid gray.
import fs from 'node:fs';
import { PNG } from 'pngjs';
const BASE = process.env.LA_CROPS || new URL('../crops/', import.meta.url).pathname;
const OUT = new URL('../compare/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const rd = (f) => PNG.sync.read(fs.readFileSync(BASE + f));
const cat = (a, b, name) => { const gap = 24, h = Math.max(a.height, b.height), out = new PNG({ width: a.width + gap + b.width, height: h });
  out.data.fill(128); for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255;
  PNG.bitblt(a, out, 0, 0, a.width, a.height, 0, 0); PNG.bitblt(b, out, 0, 0, b.width, b.height, a.width + gap, 0); fs.writeFileSync(OUT + name, PNG.sync.write(out)); console.log(name); };
const files = fs.readdirSync(BASE).filter((f) => f.endsWith('.png'));
for (const f of files) { const m = /^light_(\d+)_(\w+?)_(\w+?)_now\.png$/.exec(f); if (!m) continue; const o = f.replace('_now', '_orig'); if (fs.existsSync(BASE + o)) cat(rd(f), rd(o), `ab_light_${m[1]}_${m[2]}_${m[3]}.png`);
  const d = f.replace('light_', 'dark_'); if (fs.existsSync(BASE + d)) cat(rd(d), rd(f), `theme_${m[1]}_${m[2]}_${m[3]}.png`); }
