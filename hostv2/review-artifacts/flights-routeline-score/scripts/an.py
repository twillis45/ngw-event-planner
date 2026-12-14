import json,glob,sys,os
O='/private/tmp/claude-501/s/510490168880/scratchpad/rls/out/'
def L(tag,name,sz,th):
    p=O+f'{tag}__{name}__{sz}__{th}.json'
    return json.load(open(p)) if os.path.exists(p) else None
def summ(d):
    r=d['rows']; vh=d['vh']
    return dict(top=round(r[0]['box']['y']) if r else None, h=[round(x['box']['h']) for x in r], inview=sum(1 for x in r if x['priceBox'] and x['priceBox']['b']<=vh), ov=d['docOverflow'], small=len(d['small']))
if __name__=='__main__':
    tag=sys.argv[1]
    for sz in ['1440x900','1180x820','820x1180','390x844']:
      for th in ['dark','light']:
        for n in ['compare','drafts','expired','chosen','edge','nohome','skyscanner']:
            d=L(tag,n,sz,th)
            if d: print(tag,sz,th,n,summ(d))
