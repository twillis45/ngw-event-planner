import fs from 'node:fs';
const S='/private/tmp/claude-501/s/510490168880/scratchpad/hts/';
const load=(b)=>fs.readFileSync(S+b+'/cells.jsonl','utf8').trim().split('\n').map((l)=>JSON.parse(l));
for (const b of ['Blive','Bmerge']) {
  const A=load(b); console.log('\n######',b,A.length);
  console.log('ASK variants (ask text | PL primary bot/below | PL2 | PL3 | P):');
  const seen=new Map();
  for (const c of A.filter(c=>c.tag==='ask')) { const p=(v)=>{const x=c.cells[v]; if(!x) return 'x'; if(x.none) return 'NONE('+(x.h1||'')+')'; return x.prim?('bot'+x.prim.bot+'/below'+x.prim.below+(x.prim.covered?'/COVERED':'')):('noprim ctrls:'+x.controls.length+' maxbot'+Math.max(0,...x.controls.map(k=>k.bot)));};
    const ask=c.cells.PL&&c.cells.PL.ask; console.log(c.variant.padEnd(18),(ask||'-').slice(0,36).padEnd(37),p('PL').padEnd(22),p('PL2').padEnd(22),p('PL3').padEnd(22),p('P')); }
}
for (const b of ['Blive','Bmerge']) { const A=load(b); console.log('\n##',b,'keyboard');
  for (const c of A.filter(c=>c.tag==='kbd')) console.log(c.variant,c.vp,'input?',c.hasInput,'value',c.value0,'kbd',JSON.stringify(c.kbd), 'ring',JSON.stringify(c.before&&c.before.ring), 'askFs',c.before&&c.before.askFs, 'dial amt');
  console.log('## rotate');
  for (const c of A.filter(c=>c.tag==='rot')) console.log(c.variant,'input?',c.hasInput,'p0',JSON.stringify(c.p0),'pl',JSON.stringify(c.pl),'p1',JSON.stringify(c.p1),'pl2',JSON.stringify(c.pl2),'prim',JSON.stringify(c.plProbe&&c.plProbe.prim),c.err||'');
  console.log('## doors');
  for (const c of A.filter(c=>c.tag==='doors')) console.log(c.variant,'tabs',JSON.stringify(c.probe&&c.probe.tabs),'rail',c.probe&&c.probe.rail,'scroll',JSON.stringify(c.scroll),'planTab',c.planTab,'planLate',c.planLate,JSON.stringify((c.planText||[]).slice(0,2)),'cal',JSON.stringify(c.menuCalendar),c.err||''); }
