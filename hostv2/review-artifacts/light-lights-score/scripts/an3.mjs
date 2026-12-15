import fs from 'node:fs'; import { createRequire } from 'node:module';
const require=createRequire('/private/tmp/claude-501/s/510490168880/scratchpad/ll-score-br/hostv2/package.json');
const {PNG}=require('pngjs');
const O='/private/tmp/claude-501/s/510490168880/scratchpad/lls/out/';
const lin=v=>{v/=255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4};
const toLab=(r,g,b)=>{r=lin(r);g=lin(g);b=lin(b);const l=Math.cbrt(0.4122214708*r+0.5363325363*g+0.0514459929*b),m=Math.cbrt(0.2119034982*r+0.6806995451*g+0.1073969566*b),s=Math.cbrt(0.0883024619*r+0.2817188376*g+0.6299787005*b);return [0.2104542553*l+0.793617785*m-0.0040720468*s,1.9779984951*l-2.428592205*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.808675766*s]};
const dE=(a,b)=>100*Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function boxblur(src,w,h,r){ // separable, 3 passes ~ gaussian
  const tmp=new Float32Array(w*h), out=new Float32Array(src); const pass=(a,b,horiz)=>{ const N=horiz?w:h, M=horiz?h:w; for(let j=0;j<M;j++){ let sum=0; const idx=i=>horiz?j*w+i:i*w+j; const clamp=i=>i<0?0:i>=N?N-1:i; for(let i=-r;i<=r;i++) sum+=a[idx(clamp(i))]; for(let i=0;i<N;i++){ b[idx(i)]=sum/(2*r+1); sum+=a[idx(clamp(i+r+1))]-a[idx(clamp(i-r))]; } } };
  let a=out,b=tmp; for(let k=0;k<3;k++){ pass(a,b,true); pass(b,a,false);} return a; }
const sig2r=s=>Math.max(1,Math.round(s*Math.sqrt(3/ 3)*1.0)); // 3 box passes of radius r ~ sigma ≈ r*sqrt(... ) ; for r: sigma≈ r*sqrt((2r+1)^2-1)/ (sqrt(12)/sqrt(3))... keep approx sigma≈ r*0.8*sqrt(3)/1.7
function saliency(png){ const {width:w,height:h,data}=png; const ch=[new Float32Array(w*h),new Float32Array(w*h),new Float32Array(w*h)]; for(let i=0;i<w*h;i++){ const lab=toLab(data[i*4],data[i*4+1],data[i*4+2]); ch[0][i]=lab[0];ch[1][i]=lab[1];ch[2][i]=lab[2]; }
  const rc=[1,2], rs=[8,16]; const map=new Float32Array(w*h);
  for(let c=0;c<3;c++){ const cm=new Float32Array(w*h); const bl={}; for(const r of [...rc,...rs]) bl[r]=boxblur(ch[c],w,h,r); for(const a of rc) for(const b of rs) for(let i=0;i<w*h;i++) cm[i]+=Math.abs(bl[a][i]-bl[b][i]); let mx=0; for(let i=0;i<w*h;i++) if(cm[i]>mx) mx=cm[i]; for(let i=0;i<w*h;i++) map[i]+=cm[i]/(mx||1); }
  let mx=0; for(let i=0;i<w*h;i++) if(map[i]>mx) mx=map[i]; for(let i=0;i<w*h;i++) map[i]/=mx; return map; }
const hueC=(r,g,b)=>{const L=toLab(r,g,b);return {C:Math.hypot(L[1],L[2]),h:(Math.atan2(L[2],L[1])*180/Math.PI+360)%360,L}};
function amberComps(png,exclude){ const {width:w,height:h,data}=png; const m=new Uint8Array(w*h); for(let i=0;i<w*h;i++){ const o=hueC(data[i*4],data[i*4+1],data[i*4+2]); if(o.C>=0.07&&o.h>=50&&o.h<=95) m[i]=1; }
  const seen=new Uint8Array(w*h), comps=[]; for(let i=0;i<w*h;i++){ if(!m[i]||seen[i]) continue; const st=[i]; seen[i]=1; let x0=w,y0=h,x1=0,y1=0,n=0; while(st.length){ const p=st.pop(); const x=p%w,y=(p/w)|0; n++; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){ const nx=x+dx,ny=y+dy; if(nx<0||ny<0||nx>=w||ny>=h) continue; const q=ny*w+nx; if(m[q]&&!seen[q]){seen[q]=1;st.push(q);} } } if(n>=8) comps.push({x0,y0,x1,y1,n}); } return comps; }
function region(map,w,h,x0,y0,x1,y1){ let pk=0,sum=0; for(let y=Math.max(0,y0);y<=Math.min(h-1,y1);y++) for(let x=Math.max(0,x0);x<=Math.min(w-1,x1);x++){ const v=map[y*w+x]; if(v>pk)pk=v; sum+=v; } return {pk,sum}; }
function meanCol(png,x0,y0,x1,y1,pred){ let r=0,g=0,b=0,n=0; for(let y=Math.max(0,y0);y<=Math.min(png.height-1,y1);y++) for(let x=Math.max(0,x0);x<=Math.min(png.width-1,x1);x++){ const i=(y*png.width+x)*4; if(pred&&!pred(x,y)) continue; r+=png.data[i];g+=png.data[i+1];b+=png.data[i+2];n++; } return n?[r/n,g/n,b/n]:null; }
const [,, build, vp, scn, st]=process.argv;
const png=PNG.sync.read(fs.readFileSync(`${O}${build}/shots/${vp}_light_${scn}_${st}.png`)); const D=JSON.parse(fs.readFileSync(`${O}${build}/data_${vp}.json`))['light_'+scn][st];
const map=saliency(png); const {width:w,height:h}=png;
const regs=[];
for(const l of D.lits){ const r=l.rect; if(r.y+r.h<0||r.y>h) continue; const x0=Math.round(r.x),x1=Math.round(r.x+r.w),yb=Math.round(r.y+r.h); const rg=region(map,w,h,x0,yb-4,x1,yb+1); const lip=meanCol(png,x0+4,yb-2,x1-4,yb-1); const face=meanCol(png,x0+4,yb-7,x1-4,yb-5); regs.push({kind:'BLUE-LIP',name:l.label+' "'+l.text.slice(0,16)+'" a='+l.alpha,area:(x1-x0)*2,dE:lip&&face?dE(toLab(...lip),toLab(...face)):null,...rg,x0,y0:yb-4,x1,y1:yb+1}); }
for(const c of amberComps(png)){ const inLit=D.lits.some(l=>c.x0>=l.rect.x-2&&c.x1<=l.rect.x+l.rect.w+2&&c.y0>=l.rect.y-2&&c.y1<=l.rect.y+l.rect.h+2); const ring=meanCol(png,c.x0-6,c.y0-6,c.x1+6,c.y1+6,(x,y)=>!(x>=c.x0-2&&x<=c.x1+2&&y>=c.y0-2&&y<=c.y1+2)); const core=meanCol(png,Math.floor((c.x0+c.x1)/2)-1,Math.floor((c.y0+c.y1)/2)-1,Math.floor((c.x0+c.x1)/2)+1,Math.floor((c.y0+c.y1)/2)+1); const rg=region(map,w,h,c.x0-1,c.y0-1,c.x1+1,c.y1+1); regs.push({kind:'AMBER',name:`amber ${c.x1-c.x0+1}x${c.y1-c.y0+1} @${c.x0},${c.y0}${inLit?' (inside a key)':''}`,area:c.n,dE:ring&&core?dE(toLab(...core),toLab(...ring)):null,...rg,x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1}); }
// global peak location
let gi=0; for(let i=0;i<w*h;i++) if(map[i]>map[gi]) gi=i; const gx=gi%w,gy=(gi/w)|0;
const hit=regs.find(r=>gx>=r.x0-3&&gx<=r.x1+3&&gy>=r.y0-3&&gy<=r.y1+3);
const f=x=>x==null?'-':x.toFixed(2);
const bl=regs.filter(r=>r.kind==='BLUE-LIP'), am=regs.filter(r=>r.kind==='AMBER');
const maxB=Math.max(0,...bl.map(r=>r.pk)), maxA=Math.max(0,...am.map(r=>r.pk)); const sumB=bl.reduce((s,r)=>s+r.sum,0), sumA=am.reduce((s,r)=>s+r.sum,0);
const dEB=Math.max(0,...bl.map(r=>r.dE||0)), dEA=Math.max(0,...am.map(r=>r.dE||0));
console.log(JSON.stringify({build,vp,scn,st,lips:bl.length,ambers:am.length,peakBlue:+maxB.toFixed(3),peakAmber:+maxA.toFixed(3),peakRatioAmberOverBlue:+(maxA/(maxB||1)).toFixed(2),sumBlue:+sumB.toFixed(1),sumAmber:+sumA.toFixed(1),dE_blueMax:+dEB.toFixed(1),dE_amberMax:+dEA.toFixed(1),globalPeakAt:[gx,gy],globalPeakIn:hit?hit.kind+' '+hit.name:'neither (text/edges/other)'}));
if(process.env.V) for(const r of regs.sort((a,b)=>b.pk-a.pk)) console.log('  ',r.kind.padEnd(9),r.name.padEnd(56),'dE',f(r.dE).padStart(6),'peak',f(r.pk),'sum',f(r.sum).padStart(7),'area',r.area);
