import json,sys
def load(p):
    d=json.load(open(p)); out={}
    def walk(s,f=''):
        for sp in s.get('specs',[]):
            for t in sp['tests']:
                r=t['results'][-1] if t['results'] else {}
                out[(sp['file'],sp['title'],t['projectName'])]=r.get('status','none')
        for c in s.get('suites',[]): walk(c)
    for s in d['suites']: walk(s)
    return d['stats'],out
S='/private/tmp/claude-501/s/510490168880/scratchpad/hts/'
sl,L=load(S+'reg-live.json'); sm,M=load(S+'reg-merge.json')
print('live',sl['expected'],sl['unexpected'],sl['flaky'],sl['skipped'],len(L)); print('merge',sm['expected'],sm['unexpected'],sm['flaky'],sm['skipped'],len(M))
bad=lambda s:s not in('passed','skipped')
fl={k for k,v in L.items() if bad(v)}; fm={k for k,v in M.items() if bad(v)}
print('failing live',len(fl),'merge',len(fm))
print('\nMERGE-ONLY failures (not failing on live):')
for k in sorted(fm-fl): print(' ',k[0].replace('e2e/',''),'|',k[1][:90],'|',k[2],'| live:',L.get(k,'absent'))
print('\nLIVE-ONLY failures:')
for k in sorted(fl-fm): print(' ',k[0].replace('e2e/',''),'|',k[1][:90],'|',k[2],'| merge:',M.get(k,'absent'))
import collections
c=collections.Counter(k[0].replace('e2e/','') for k in fm&fl); print('\nCOMMON failures by file:',dict(c))
