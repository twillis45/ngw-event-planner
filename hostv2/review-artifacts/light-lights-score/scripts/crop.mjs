import fs from 'node:fs'; import { createRequire } from 'node:module';
const require=createRequire('/private/tmp/claude-501/s/510490168880/scratchpad/ll-score-br/hostv2/package.json'); const {PNG}=require('pngjs');
const O='out/'; fs.mkdirSync(O+'compare',{recursive:true});
const rd=(b,n)=>PNG.sync.read(fs.readFileSync(`${O}${b}/shots/${n}.png`));
const crop=(p,x,y,w,h,k)=>{const o=new PNG({width:w*k,height:h*k});for(let j=0;j<h*k;j++)for(let i=0;i<w*k;i++){const sx=Math.min(p.width-1,x+((i/k)|0)),sy=Math.min(p.height-1,y+((j/k)|0));const a=(sy*p.width+sx)*4,b=(j*o.width+i)*4;for(let c=0;c<4;c++)o.data[b+c]=p.data[a+c];}return o};
const side=(a,b)=>{const gap=16;const o=new PNG({width:a.width+gap+b.width,height:Math.max(a.height,b.height)});o.data.fill(255);PNG.bitblt(a,o,0,0,a.width,a.height,0,0);PNG.bitblt(b,o,0,0,b.width,b.height,a.width+gap,0);return PNG.sync.write(o)};
const jobs=JSON.parse(process.argv[2]); // [name, shotName, x,y,w,h,k]
for(const [name,shot,x,y,w,h,k] of jobs){ const A=rd('live',shot),B=rd('br',shot); fs.writeFileSync(`${O}compare/${name}.png`,side(crop(A,x,y,w,h,k),crop(B,x,y,w,h,k))); console.log('wrote',name,A.width,A.height); }
