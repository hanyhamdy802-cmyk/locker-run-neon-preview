import json,glob,sys
# merges gameplayTests_L{L}_p{P}.json parts (25 runs x 300 s each) into one honest row set per level
out={}
for L in range(1,7):
    parts=sorted(glob.glob(f'reports/results/gameplayTests_L{L}_p[0-9].json'))
    runs=[];naive=[]
    for f in parts:
        d=json.load(open(f)); runs+=d['meta']['safe']; naive+=d['meta']['naive']
    died=[r for r in runs if r['died']]; secs=sum(r['secs'] for r in runs)
    out[L]={'parts':len(parts),'runs':len(runs),'secs':secs,'deaths':[(r['seed'],r['dist'],r['cause']) for r in died],'complete':len(runs)>=100 and all(r['secs']>=300 or r['died'] for r in runs)}
    print(f"L{L}: {len(parts)} parts, {len(runs)} runs, {secs} s played, {len(died)} deaths {out[L]['deaths']}, spec 100 runs x 300 s {'MET' if len(runs)>=100 else 'NOT MET'}")
json.dump(out,open('reports/results/gameplayMerged.json','w'),indent=1)
