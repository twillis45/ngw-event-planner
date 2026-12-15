import json,collections,sys
rows=[json.loads(l) for l in open(sys.argv[1]) if 'hh' in l]
VPS=[(390,844),(360,740),(820,1180),(1180,820),(1280,720),(1440,900),(1920,1080),(844,390)]
def ok(r):
    ch=r['chrome']; f=[]
    boxed=r.get('boxed')
    budget = r['lines']<=4 or r['hh']<=0.30*r['h']+0.5 or boxed
    first = r['askTop']>=r['scrollerTop']-0.5 and r['askTop']<ch
    parts=[x for x in (r['keysBottom'],r['late']) if x]
    if r['look']=='neu': parts+=[x for x in (r['stripBottom'],r['hintBottom']) if x]
    hero = bool(parts) and max(parts)<=ch+0.5
    clip = not(r['clipAnc'] or r['ellipsis'] or r['clamp'] not in ('none','',None))
    own = r['clipped'] and not boxed
    return dict(budget=budget,first=first,hero=hero,clip=clip)
for r in rows: r['f']=ok(r); r['ok']=all(r['f'].values())
print('cells',len(rows),'fail',sum(not r['ok'] for r in rows))
for look,th in (('neu','dark'),('neu','light'),('default','dark'),('default','light')):
    print('%-7s %-5s'%(look,th),[sum(not r['ok'] for r in rows if r['look']==look and r['theme']==th and (r['w'],r['h'])==vp) for vp in VPS])
for vp in VPS:
    R=[r for r in rows if r['look']=='neu' and r['theme']=='dark' and (r['w'],r['h'])==vp]
    c=collections.Counter(k for r in R for k,v in r['f'].items() if not v)
    print(vp,dict(c),'boxed',sum(1 for r in R if r.get('boxed')),'max%',round(100*max(r['hh']/r['h'] for r in R)),'min fs',min(r['fs'] for r in R),'open min',min((r['open'] or {}).get('h',0) for r in R),'done min',min((r['done'] or {}).get('h',0) for r in R if r['done']))
json.dump(rows,open('hs-rows2.json','w'))
