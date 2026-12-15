import json,sys,collections
rows=[json.loads(l) for l in open('/private/tmp/claude-501/s/510490168880/scratchpad/hs-matrix.jsonl')]
errs=[r for r in rows if 'error' in r]
rows=[r for r in rows if 'error' not in r]
def fit(r):
    vh=r['h']
    f={}
    f['budget']= r['lines']<=4 or r['hh']<=0.30*vh
    f['first']= r['askTop']>=r['scrollerTop']-0.5 and r['askTop']<r['chrome']
    hb=max([x for x in (r['keysBottom'],r['late'],r['stripBottom'],r['hintBottom']) if x] or [0])
    f['hero']= hb<=r['chrome']+0.5 and (r['keysBottom'] or 0)>0
    f['clip']= not(r['clipped'] or r['clipAnc'] or r['ellipsis'] or r['clamp'] not in ('none','',None))
    f['open44']= (r['open'] or {}).get('h',0)>=44
    return f
agg=collections.defaultdict(lambda:collections.Counter())
for r in rows:
    f=fit(r); r['fit']=f
    r['ok']=f['budget'] and f['first'] and f['hero'] and f['clip']
for b in ('live','size','both'):
    R=[r for r in rows if r['build']==b]
    if not R: continue
    print('==',b,'cells',len(R),'fail fit',sum(not r['ok'] for r in R),'| budget',sum(not r['fit']['budget'] for r in R),'first',sum(not r['fit']['first'] for r in R),'hero',sum(not r['fit']['hero'] for r in R),'clip',sum(not r['fit']['clip'] for r in R),'open<44',sum(not r['fit']['open44'] for r in R))
    by=collections.defaultdict(lambda:[0,0])
    for r in R:
        k=(r['w'],r['h']); by[k][1]+=1; by[k][0]+= (not r['ok'])
    print('  by viewport fail/total',{ '%dx%d'%k:tuple(v) for k,v in by.items()})
    for look in ('neu','default'):
        for th in ('dark','light'):
            S=[r for r in R if r['look']==look and r['theme']==th]
            print('  ',look,th,'fail',sum(not r['ok'] for r in S),'/',len(S))
print('errors',[(e['build'],e['look'],e['theme'],e['w'],e['h'],e['error'][:60]) for e in errs])
json.dump(rows,open('/private/tmp/claude-501/s/510490168880/scratchpad/hs-rows.json','w'))
