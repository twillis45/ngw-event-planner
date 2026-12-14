import fs from 'fs'; import { PNG } from '/private/tmp/claude-501/s/510490168880/scratchpad/invite-old/node_modules/pngjs/lib/png.js';
const D='/private/tmp/claude-501/s/510490168880/scratchpad/verify-money/hostv2/review-artifacts/flights-build-score-2/';
const pairs=[['phone-old-compare','phone-new-compare'],['phone-old-drafts','phone-new-drafts'],['ph3-old-compare1','ph3-new-compare1'],['ph3-old-expired','ph3-new-expired'],['ph3-old-choose','ph3-new-choose'],['ph3-old-nocount','ph3-new-nocount'],['ph3-old-drafts-full','ph3-new-drafts-full'],['ph3-old-keepone','ph3-new-keepone'],['phone-prepick-old','phone-prepick-new']];
for(const [a,b] of pairs){ if(!fs.existsSync(D+a+'.png')||!fs.existsSync(D+b+'.png')){console.log(a,'missing');continue;}
 const A=PNG.sync.read(fs.readFileSync(D+a+'.png')),B=PNG.sync.read(fs.readFileSync(D+b+'.png'));
 if(A.width!==B.width||A.height!==B.height){console.log(a,b,'SIZE',A.width,A.height,B.width,B.height);continue;}
 let n=0;for(let i=0;i<A.data.length;i+=4){if(A.data[i]!==B.data[i]||A.data[i+1]!==B.data[i+1]||A.data[i+2]!==B.data[i+2])n++;}
 console.log(a,'vs',b,'differing px',n);}
