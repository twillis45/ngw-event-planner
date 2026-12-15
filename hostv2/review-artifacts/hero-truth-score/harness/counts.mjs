import fs from 'node:fs';
const S='/private/tmp/claude-501/s/510490168880/scratchpad/hts/';
const load=(b)=>fs.readFileSync(S+b+'/cells.jsonl','utf8').trim().split('\n').map(JSON.parse.bind(JSON)).map(x=>x);
const L=load('live'), M=load('merge');
for (const [name,A] of [['live',L],['merge',M]]) {
  const uniq=new Map(); for (const c of A) uniq.set([c.tag,c.key,c.vp,c.tz,c.hh+':'+c.mm,c.neu,c.theme,c.calm?'C':'N'].join('|'),c);
  const cells=[...uniq.values()].filter(c=>c.neu&&c.next&&!c.err&&c.tag!=='fresh');
  const app=cells.filter(c=>(c.next.tile||c.next.railToday)&&(c.seed.late>0||c.next.thenLate.length>0));
  const r2=app.filter(c=>/nothing due today/i.test([c.next.tile,c.next.rail,c.next.railToday].filter(Boolean).join('|')));
  const calm=[...uniq.values()].filter(c=>c.calm&&c.calm.asideShown&&c.calm.asideRows.some(r=>!r.lead&&/\blate\b/i.test(r.text)));
  const r1=calm.filter(c=>c.calm.waitShown);
  const lead=[...uniq.values()].filter(c=>c.calm&&c.calm.asideShown&&c.calm.asideRows.some(r=>r.lead&&/\blate\b/i.test(r.text))&&!c.calm.asideRows.some(r=>!r.lead&&/\blate\b/i.test(r.text)));
  const sr=calm.filter(c=>c.calm.srHasWait);
  const noLate=[...uniq.values()].filter(c=>c.calm&&c.calm.asideShown&&!c.calm.asideRows.some(r=>/\blate\b/i.test(r.text)));
  console.log(name,'unique',uniq.size,'| R2 applicable',app.length,'contradict',r2.length,'| R1 applicable(non-lead late in aside)',calm.length,'wait shown',r1.length,'SR reads wait',sr.length,'| lead-late-only cells',lead.length,'wait shown',lead.filter(c=>c.calm.waitShown).length,'| no-late-aside cells',noLate.length,'wait shown',noLate.filter(c=>c.calm.waitShown).length);
  // N vs other late counts
  const mism=cells.filter(c=>c.next.tileWords&&/(\d+) late/.test(c.next.tileWords)).filter(c=>{const n=+c.next.tileWords.match(/(\d+) late/)[1];const o=[...c.next.text.matchAll(/\b(\d+) late\b/g)].map(m=>+m[1]);return o.some(x=>x!==n)});
  console.log('  tile N differs from another "N late" on the same screen:',mism.length,'of',cells.filter(c=>c.next.tileWords&&/\d+ late/.test(c.next.tileWords)).length,'keys',[...new Set(mism.map(c=>c.key))].join(','));
}
console.log('fresh:'); for (const c of M.filter(c=>c.tag==='fresh')) console.log(c.key,c.vp,'ask before',c.before&&c.before.ask,'| after',c.after&&c.after.ask,'| key',c.keyText,'| tile',c.after&&c.after.tileWords,'| err',c.err);
for (const c of L.filter(c=>c.tag==='fresh')) console.log('LIVE',c.key,c.vp,'ask before',c.before&&c.before.ask,'| after',c.after&&c.after.ask);
