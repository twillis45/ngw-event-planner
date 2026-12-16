// Summarize review-artifacts/motion-r1/<tag>-*.json into one markdown table: node scripts/motionTable.mjs before
import fs from 'node:fs';
const tag = process.argv[2] || 'before'; const dir = new URL('../review-artifacts/motion-r1/', import.meta.url).pathname;
const rows = [];
for (const f of fs.readdirSync(dir).filter((x) => x.startsWith(tag + '-') && x.endsWith('.json')).sort()) {
  const d = JSON.parse(fs.readFileSync(dir + f, 'utf8'));
  for (const [k, s] of Object.entries(d.scenarios)) {
    const fin = s.animations.filter((a) => !a.infinite && a.kind !== 'animation:strataFocus');
    const anim = fin.map((a) => `${a.kind.replace('animation:', 'a:').replace('transition:', 't:')} ${a.props.slice(0, 2).join('+') || '-'} ${a.duration}ms ${a.easing.slice(0, 18)}${a.layout ? ' LAYOUT' : ''}`).join('; ') || 'none';
    rows.push(`| ${d.vp} ${d.theme} ${d.event} | ${k} | ${anim} | ${s.firstMutationMs ?? '-'} | ${s.cls} | ${s.framesOver50}/${s.frameMaxMs} | ${(s.longAnimationFrames || []).join(',') || '-'} |`);
  }
}
console.log('| run | scenario | animations (finite) | first DOM change ms | CLS | frames>50ms / max ms | LoAF ms |\n|---|---|---|---|---|---|---|\n' + rows.join('\n'));
