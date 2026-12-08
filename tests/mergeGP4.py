import json, glob, re
# merges gameplayV4_L{L}_p{P}.json parts into per-level rows and classifies every death from the recorded decision log.
# ghost = the last decision moved the bot INTO the lane where it died, and that lane read 1e9 (nothing within the horizon)
# clip  = the bot was leaving the killer's lane; it died mid lane-change (lateral hitbox +-1.332 m)
out = {}
tot = {'runs': 0, 'deaths': 0, 'ghost': 0, 'clip': 0, 'other': 0}
for L in range(1, 7):
    parts = sorted(glob.glob(f'reports/results/gameplayV4_L{L}_p*.json'))
    runs = []; naive = []; commits = set()
    for f in parts:
        d = json.load(open(f)); runs += d['meta']['safe']; naive += d['meta']['naive']; commits.add(d['meta']['commit'])
    died = [r for r in runs if r.get('died')]
    cls = []
    for r in died:
        m = re.search(r'@lane(-?\d+)', r['cause']); killane = int(m.group(1)) if m else None
        inst = r.get('inst') or {}; dec = (inst.get('lastDecisions') or [])[-1] if inst.get('lastDecisions') else None
        dest = None; destclear = None
        if dec:
            mm = re.search(r'lane (-?\d+)$', dec.get('action', ''))
            if mm: dest = int(mm.group(1)); destclear = dec['clear'].get(str(dest))
        if dest is not None and dest == killane and destclear is not None and destclear >= 1e8:
            kind = 'ghost'
        elif killane is not None and (dest is None or dest != killane):
            kind = 'clip'
        else:
            kind = 'other'
        cls.append({'seed': r['seed'], 'dist': r['dist'], 'secs': r['secs'], 'killerLane': killane, 'destLane': dest,
                    'destClear': destclear, 'kind': kind, 'cause': r['cause']})
    g = sum(1 for c in cls if c['kind'] == 'ghost'); cl = sum(1 for c in cls if c['kind'] == 'clip'); ot = len(cls) - g - cl
    rate = round(100.0 * len(died) / len(runs), 1) if runs else None
    out[L] = {'parts': len(parts), 'runs': len(runs), 'secs': sum(r['secs'] for r in runs), 'deaths': len(died), 'rate': rate,
              'ghost': g, 'clip': cl, 'other': ot, 'complete': len(runs) >= 100, 'commits': sorted(commits), 'deathsDetail': cls}
    tot['runs'] += len(runs); tot['deaths'] += len(died); tot['ghost'] += g; tot['clip'] += cl; tot['other'] += ot
    print(f"L{L}: {len(parts)} parts, {len(runs)} runs, {len(died)} deaths ({rate}%): ghost {g}, clip {cl}, other {ot}  commits {sorted(commits)}")
tot['rate'] = round(100.0 * tot['deaths'] / tot['runs'], 1) if tot['runs'] else None
out['total'] = tot
print(f"TOTAL: {tot['runs']} runs, {tot['deaths']} deaths ({tot['rate']}%): ghost {tot['ghost']}, clip {tot['clip']}, other {tot['other']}")
json.dump(out, open('reports/results/gameplayV4_merged.json', 'w'), indent=1)
