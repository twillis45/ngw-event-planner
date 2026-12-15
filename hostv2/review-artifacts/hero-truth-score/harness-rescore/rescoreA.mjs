import fs from 'node:fs';
const A=fs.readFileSync('RA/cells.jsonl','utf8').trim().split('\n').map(l=>JSON.parse(l));
const cells=A.filter(c=>c.neu&&c.next&&!c.err&&c.tag!=='fresh');
const app=cells.filter(c=>(c.next.tile||c.next.railToday)&&(c.seed.late>0||c.next.thenLate.length>0));
const r2=app.filter(c=>/nothing due today/i.test([c.next.tile,c.next.rail,c.next.railToday].filter(Boolean).join('|')));
const calm=A.filter(c=>c.calm&&c.calm.asideShown);
const lateAny=calm.filter(c=>c.calm.asideRows.some(r=>/\blate\b/i.test(r.text)));
const lateNL=calm.filter(c=>c.calm.asideRows.some(r=>!r.lead&&/\blate\b/i.test(r.text)));
const noLate=calm.filter(c=>!c.calm.asideRows.some(r=>/\blate\b/i.test(r.text)));
console.log('cells',A.length,'| R2 applicable',app.length,'contradict',r2.length);
console.log('R1: aside with any late row',lateAny.length,'wait shown',lateAny.filter(c=>c.calm.waitShown).length,'SR reads',lateAny.filter(c=>c.calm.srHasWait).length,'| non-lead late',lateNL.length,'shown',lateNL.filter(c=>c.calm.waitShown).length,'| no-late aside',noLate.length,'wait shown',noLate.filter(c=>c.calm.waitShown).length);
const withTile=cells.filter(c=>c.next.tileWords&&/\d+ late/.test(c.next.tileWords));
const mism=withTile.filter(c=>{const n=+c.next.tileWords.match(/(\d+) late/)[1];return [...c.next.text.matchAll(/\b(\d+) late\b/g)].some(m=>+m[1]!==n)});
console.log('tile N vs another "N late" on screen: mismatch',mism.length,'of',withTile.length,[...new Set(mism.map(c=>c.key))].join(','));
const seen=new Set();
for(const c of cells.filter(c=>c.tag==='next'&&c.tz==='UTC'&&c.theme==='dark'&&(c.vp==='D')&&c.calm===false&&c.hh===10)){const n=c.next;const o=[...new Set([...n.text.matchAll(/\b(\d+) late\b/g)].map(m=>m[1]))];console.log(c.key.padEnd(26),'seed',c.seed.late+'/'+c.seed.dueToday,'tile:',(n.tileWords||'-').padEnd(24),'rail:',(n.railBadge||'-').padEnd(8),'all N late on screen:',o.join(','))}
console.log('--- tz');for(const c of A.filter(c=>c.tz!=='UTC'||c.hh!==10).filter(c=>c.next))console.log(c.key.padEnd(22),c.tz,c.hh+':'+c.mm,'seed',c.seed.late+'/'+c.seed.dueToday,'|',c.next.tile);
console.log('--- calm late cells with lead late');for(const c of A.filter(c=>c.calm&&c.key.startsWith('quiet')&&c.vp==='D'))console.log(c.key,'wait shown',c.calm.waitShown,'rows',c.calm.asideRows.map(r=>(r.lead?'L:':'')+r.text.slice(0,30)).join(' | '));
console.log('--- fresh');for(const c of A.filter(c=>c.tag==='fresh'))console.log(c.key,c.vp,c.before&&c.before.ask,'->',c.after&&c.after.ask,c.after&&c.after.tileWords);
