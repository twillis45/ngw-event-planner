import json,glob,sys,collections
files=sorted(glob.glob(sys.argv[1]))
rows=[]
for f in files: rows+=json.load(open(f))
def halo(x):
    f=x.get('focus'); 
    if not f: return 'n/a'
    h=f['halo']; return h['kind']+':'+h['color']+':'+str(h['width'])
def rad(x):
    r=x['rest']['radius']; return r['tl'] if len({*r.values()})==1 else '/'.join(r.values())
def key(x):
    r=x['rest']; carve = 'carve' if r['shadow']==x['carve'] else ('none' if r['shadow']=='none' else 'other')
    return (x['tag'],rad(x),carve,'h'+str(round(r['h'])),halo(x))
g=collections.defaultdict(list)
for x in rows: g[key(x)].append(x)
print(len(rows),'fields',len(g),'groups')
for k,v in sorted(g.items(),key=lambda kv:-len(kv[1])):
    ex=v[0]; print(len(v),k,'|',ex['screen'],'|',ex['name'][:30],'|',ex['cls'][:30])
