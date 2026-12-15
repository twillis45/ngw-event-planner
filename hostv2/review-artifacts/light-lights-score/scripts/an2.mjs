import fs from 'node:fs';
const O='/private/tmp/claude-501/s/510490168880/scratchpad/lls/out/';
const L=(b,v)=>JSON.parse(fs.readFileSync(`${O}${b}/data_${v}.json`,'utf8'));
const VPS=['1440','390','820','1180'];
const agg=new Map(); // key -> {live:[...], br:[...]}
const tagg=new Map();
for(const v of VPS){ for(const b of ['live','br']){ const D=L(b,v); for(const scn of ['A','B']) for(const [st,S] of Object.entries(D['light_'+scn])){ if(!S.ambers) continue;
  const seen=new Map();
  for(const a of S.ambers){ const base=`${a.label}`; const n=(seen.get(base)||0)+1; seen.set(base,n); const key=`${st}|${base}#${n}|${a.text.slice(0,12)}`; const k2=`${v}|${scn}|${key}`; const r=agg.get(k2)||{}; r[b]=a; agg.set(k2,r);} 
  const seenT=new Map(); for(const t of S.texts){ const base=t.label+'|'+t.text.slice(0,20); const n=(seenT.get(base)||0)+1; seenT.set(base,n); const k2=`${v}|${scn}|${st}|${base}#${n}`; const r=tagg.get(k2)||{}; r[b]=t; tagg.set(k2,r);} } } }
const rows=[...agg].filter(([k,r])=>r.live&&r.br);
const unmatched=[...agg].filter(([k,r])=>!(r.live&&r.br)).length;
console.log('amber painters matched',rows.length,'unmatched',unmatched);
// group by label (strip viewport etc.) summarizing live vs br contrast
const byLabel=new Map();
for(const [k,r] of rows){ const lab=k.split('|').slice(2,4).join('|').replace(/#\d+/,''); const e=byLabel.get(lab)||{n:0,live:[],br:[],bgL:new Set(),bgB:new Set(),shL:new Set(),shB:new Set(),w:new Set()}; e.n++; e.live.push(r.live.contrastToGround); e.br.push(r.br.contrastToGround); e.bgL.add(r.live.bg);e.bgB.add(r.br.bg); e.shL.add(r.live.sh.slice(0,90)); e.shB.add(r.br.sh.slice(0,90)); e.w.add(r.live.w+'x'+r.live.h); byLabel.set(lab,e);}
for(const [lab,e] of [...byLabel].sort()){ const mn=a=>Math.min(...a).toFixed(2), mx=a=>Math.max(...a).toFixed(2);
  console.log(lab.padEnd(60),'n',e.n,'size',[...e.w].join('/'),'\n    live fill',[...e.bgL].join(' ; ').slice(0,60),'contrast',mn(e.live),'-',mx(e.live),'\n    br   fill',[...e.bgB].join(' ; ').slice(0,60),'contrast',mn(e.br),'-',mx(e.br),'\n    ring live:',[...e.shL][0],'\n    ring br  :',[...e.shB][0]); }
console.log('\n=== TEXT ON AMBER LAYERS (light) ===');
const tr=[...tagg].filter(([k,r])=>r.live&&r.br);
const byT=new Map();
for(const [k,r] of tr){ const lab=k.split('|').slice(3).join('|').replace(/#\d+/,''); const e=byT.get(lab)||{n:0,l:[],b:[],c:r.live.color,cb:r.br.color,al:r.live.amberLayers.join(','),gl:r.live.ground[0].join(','),gb:r.br.ground[0].join(','),size:r.live.size,wt:r.live.weight}; e.n++; e.l.push(r.live.contrastMin); e.b.push(r.br.contrastMin); byT.set(lab,e);}
for(const [lab,e] of byT){ const mn=a=>Math.min(...a).toFixed(2); console.log(lab.padEnd(50),'n',e.n,e.size,e.wt,'ink',e.c,'->',e.cb,'| live',mn(e.l),'br',mn(e.b),'| ground',e.gl,'->',e.gb,'| layers',e.al); }
