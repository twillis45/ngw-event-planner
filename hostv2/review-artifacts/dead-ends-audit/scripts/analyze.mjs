// Aggregates the crawler's JSON (data/crawl-*.json) into one table per definition. Run: node analyze.mjs  (from this folder)
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const D = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const files = readdirSync(D).filter((f) => /^crawl-.*\.json$/.test(f));
const all = files.map((f) => ({ f, ...JSON.parse(readFileSync(join(D, f), 'utf8')) }));
const out = { configs: [], dead: [], errors: [], obscured: [], unreachable: [], wrong: [], landing: [], traps: [], empties: [], disabled: [], rows: [], refused: [], external: [], overflow: [] };
for (const c of all) {
  const clicks = c.obs.length;
  out.configs.push({ id: c.id, plan: c.cfg.plan, state: c.cfg.state, vp: c.cfg.vp, look: c.cfg.look, theme: c.cfg.theme, auth: c.cfg.auth || '', screens: Object.keys(c.screens).length, clicks, minutes: c.minutes, queueLeft: c.queueLeft, overBudget: !!c.overBudget });
  for (const o of c.obs) {
    const base = { cfg: c.id, screen: o.screen, name: o.name, tag: o.tag, w: o.w, h: o.h, shot: o.shot };
    if (o.dead) out.dead.push({ ...base, kbOnly: o.kbOnly });
    if (o.errors && o.errors.length) out.errors.push({ ...base, errors: o.errors.slice(0, 2) });
    if (o.res === 'obscured') out.obscured.push({ ...base, msg: o.msg });
    if (o.res === 'unreachable' || o.res === 'error') out.unreachable.push({ ...base, res: o.res, msg: o.msg });
    if (o.wrong) out.wrong.push({ ...base, to: o.toTitle });
    if (o.land && (o.land.covered || o.land.top < 0 || (!o.land.inView && o.land.top > 10))) out.landing.push({ ...base, land: o.land });
    if (o.sw) out.overflow.push(base);
  }
  for (const t of c.traps) out.traps.push({ cfg: c.id, ...t });
  for (const e of c.empties) out.empties.push({ cfg: c.id, ...e });
  for (const d of c.disabled) out.disabled.push({ cfg: c.id, ...d });
  for (const r of c.rows) out.rows.push({ cfg: c.id, ...r });
  for (const n of c.notClicked) { if (/REFUSED/.test(n.why)) out.refused.push({ cfg: c.id, ...n }); if (/external/.test(n.why)) out.external.push({ cfg: c.id, ...n }); }
}
console.log(JSON.stringify({ configs: out.configs, counts: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])) }, null, 1));
import('node:fs').then(({ writeFileSync }) => writeFileSync(join(D, 'summary.json'), JSON.stringify(out, null, 1)));
