import fs from 'node:fs';
const O='/private/tmp/claude-501/s/510490168880/scratchpad/lls/out/';
const L=(b,v)=>JSON.parse(fs.readFileSync(`${O}${b}/data_${v}.json`,'utf8'));
const lin=v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4};const lum=c=>0.2126*lin(c[0])+0.7152*lin(c[1])+0.0722*lin(c[2]);
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const over=(f,a,b)=>f.map((v,i)=>v*a+b[i]*(1-a));
const hex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
const mode=process.argv[2];
const VPS=['1440','390','820','1180'];
if(mode==='lip'){
  for(const v of VPS){ const A=L('live',v),B=L('br',v);
    const rows=new Map();
    for(const [b,D] of [['live',A],['br',B]]) for(const scn of ['A','B']) for(const st of Object.keys(D['light_'+scn])){ const S=D['light_'+scn][st]; if(!S.lits) continue;
      for(const l of S.lits){ if(!l.paint) continue; const key=`${st}|${l.label}|${l.text.slice(0,14)}`; const face=l.paint.face; const comp=over([77,163,255],l.alpha,face); const p15=l.paint.painted['1.5']; const below=l.paint.below;
        const r=rows.get(key)||{}; (r[b] ||= []).push({a:l.alpha,face:hex(face),comp:hex(comp),cc:ratio(comp,face),pc:ratio(p15,face),pcb:ratio(p15,below),w:l.paint.box.w}); rows.set(key,r);} }
    console.log('== viewport',v);
    for(const [k,r] of rows){ const f=(x)=>x?`a=${x[0].a} comp ${x[0].comp} on ${x[0].face} cc=${x[0].cc.toFixed(2)} painted1.5=${x[0].pc.toFixed(2)} vsBelow=${x[0].pcb.toFixed(2)} w=${x[0].w}`:'-';
      console.log(k.padEnd(52),'\n   live',f(r.live),'\n   br  ',f(r.br)); } }
}
if(mode==='dark'){
  const keys=['bg','bgi','boxShadow','color'];
  let tot=0,diff=0;
  for(const v of VPS){ const A=L('live',v),B=L('br',v);
    for(const scn of ['A','B']) { const a=A['dark_'+scn],b=B['dark_'+scn];
      for(const st of Object.keys(a)){ const x=a[st],y=b[st]; if(x.error||y.error){console.log(v,scn,st,'error',x.error,y.error);continue}
        const norm=o=>JSON.stringify({lits:o.lits.map(l=>({label:l.label,text:l.text,rect:l.rect,boxShadow:l.boxShadow,bg:l.bg,bgi:l.bgi,color:l.color})),ambers:o.ambers.map(l=>({label:l.label,text:l.text,bg:l.bg,bgi:l.bgi,sh:l.sh,w:l.w,h:l.h,hostRect:l.hostRect})),texts:o.texts.map(t=>({label:t.label,text:t.text,color:t.color,ground:t.ground,contrastMin:t.contrastMin}))});
        tot++; const same=norm(x)===norm(y); if(!same){diff++; console.log('DARK DIFF',v,scn,st); const nx=JSON.parse(norm(x)),ny=JSON.parse(norm(y)); for(const k of ['lits','ambers','texts']){ if(JSON.stringify(nx[k])!==JSON.stringify(ny[k])) { console.log(' ',k,nx[k].length,ny[k].length); for(let i=0;i<Math.max(nx[k].length,ny[k].length);i++){ if(JSON.stringify(nx[k][i])!==JSON.stringify(ny[k][i])){console.log('   live',JSON.stringify(nx[k][i]).slice(0,300));console.log('   br  ',JSON.stringify(ny[k][i]).slice(0,300));break;} } } } }
        console.log(v,scn,st,'dark: lits',x.lits.length,'ambers',x.ambers.length,'texts',x.texts.length,same?'IDENTICAL':'DIFF'); } } }
  console.log('dark states compared',tot,'different',diff);
}
