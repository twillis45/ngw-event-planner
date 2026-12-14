import json,sys
import numpy as np
from PIL import Image
O='/private/tmp/claude-501/s/510490168880/scratchpad/rls/out/'
def lum(rgb):
    c=np.asarray(rgb,dtype=float)/255; c=np.where(c<=0.03928,c/12.92,((c+0.055)/1.055)**2.4); return 0.2126*c[...,0]+0.7152*c[...,1]+0.0722*c[...,2]
def cr(a,b):
    la,lb=lum(a),lum(b); hi,lo=np.maximum(la,lb),np.minimum(la,lb); return (hi+0.05)/(lo+0.05)
def run(tag,theme):
    J=json.load(open(O+f'logos-{tag}-{theme}.json')); im=Image.open(O+f'logos-{tag}-{theme}.png').convert('RGB'); A=np.asarray(im)
    S=4; res=[]
    for t,e in zip(J['tiles'],J['entries']):
        x0,y0,w,h=[int(round(t[k]*S)) for k in 'xywh']
        crop=A[y0:y0+h,x0:x0+w].astype(int)
        # ground sample: 3px outside the tile
        gy=A[max(0,y0-8):y0-2, x0:x0+w].reshape(-1,3).mean(0) if y0>8 else A[y0,x0]
        # tile interior excluding 14px ring (border+padding) => measure the padding ring pixels for uniformity
        ring=np.concatenate([crop[5:11,44:-44].reshape(-1,3),crop[-11:-5,44:-44].reshape(-1,3),crop[44:-44,5:11].reshape(-1,3),crop[44:-44,-11:-5].reshape(-1,3)])
        white=np.array([255,255,255])
        ring_dev=np.abs(ring-white).max(1)
        # edge: border pixel row at 1-3 px in from outer edge, middle of top side
        edge=crop[2:5,w//2-10:w//2+10].reshape(-1,3).mean(0)
        inner=crop[16:-16,16:-16].reshape(-1,3)
        inkmask=cr(inner,white)>=1.5   # visibly not white
        strong=cr(inner,white)>=3
        res.append(dict(slug=e['slug'],variant=e['variant'],bg=t['bg'],bgi=t['bgi'],shadow=t['shadow'][:40],border=t['border'],ring_maxdev=int(ring_dev.max()),ring_meandev=round(float(ring_dev.mean()),2),
          edge_vs_ground=round(float(cr(edge,gy)),2),edge_vs_white=round(float(cr(edge,white)),2),ink=round(float(inkmask.mean()),3),strong=round(float(strong.mean()),3),w=t['w'],h=t['h'],imgW=t['imgW'],imgH=t['imgH'],ok=t['ok']))
    return res
if __name__=='__main__':
    for tag in sys.argv[1:]:
        for th in ['dark','light']:
            try: r=run(tag,th)
            except Exception as ex: print(tag,th,'ERR',ex); continue
            json.dump(r,open(O+f'logoan-{tag}-{th}.json','w'),indent=1)
            n=len(r); print(tag,th,'tiles',n,'unloaded',sum(1 for x in r if not x['ok']),
              'ring max dev>0:',sum(1 for x in r if x['ring_maxdev']>0),'ring dev>12:',sum(1 for x in r if x['ring_maxdev']>12),
              'edge<3:',sum(1 for x in r if x['edge_vs_ground']<3),'min edge',min(x['edge_vs_ground'] for x in r),
              'ink<2%:',[x['slug'] for x in r if x['ink']<0.02],'strong<1%:',[x['slug'] for x in r if x['strong']<0.01][:12])
