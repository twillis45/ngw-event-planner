// Summarizes results/*.json written by zzHeroHonesty{A,B,C}.spec.mjs: coverage by plan x state x viewport, and every failed check grouped by check id.
// usage: node zzHeroHonestyReport.mjs <results dir>
import fs from 'node:fs';
const dir = process.argv[2] || new URL('../results/', import.meta.url).pathname;
const cells = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(dir + f, 'utf8')));
const failed = cells.flatMap((c) => c.checks.filter((k) => !k.pass).map((k) => ({ cell: c.id, ...k })));
const total = cells.reduce((a, c) => a + c.checks.length, 0);
console.log(`cells ${cells.length}, checks ${total}, failed ${failed.length}, cells with a failure ${new Set(failed.map((f) => f.cell)).size}`);
const byId = {};
for (const f of failed) (byId[f.id] = byId[f.id] || []).push(f);
for (const [id, list] of Object.entries(byId).sort()) {
  console.log(`\n## ${id} (${list.length} failed in ${new Set(list.map((l) => l.cell)).size} cells): ${list[0].what.slice(0, 110)}`);
  for (const l of list.slice(0, 40)) console.log(`  - ${l.cell}: expected ${String(JSON.stringify(l.expected))} got ${String(JSON.stringify(l.actual)).slice(0, 160)}${l.what.length > 110 ? ' | ' + l.what.slice(0, 200) : ''}`);
}
console.log('\n## cells');
for (const c of cells.sort((a, b) => a.id.localeCompare(b.id))) console.log(`${c.id}\t${c.checks.filter((k) => k.pass).length}/${c.checks.length}`);
