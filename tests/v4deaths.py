import json, glob, collections
rows = []
for f in sorted(glob.glob('reports/results/gameplayV4_L*.json')):
    j = json.load(open(f))
    L = int(f.split('_L')[1].split('_')[0])
    for r in j['meta']['safe']:
        rows.append({'file': f.split('/')[-1], 'level': L, 'seed': r['seed'], 'died': r['died'], 'cause': r['cause'],
                     'dist': r['dist'], 'secs': r['secs'], 'brakeFrames': r['brakeFrames'],
                     'warn': (r['inst'] or {}).get('warningDistanceM'), 'free': (r['inst'] or {}).get('freeLanesAtObstacle'),
                     'lastDec': (r['inst'] or {}).get('lastDecisions')})
tot = len(rows); dead = [r for r in rows if r['died']]
by = collections.Counter(r['level'] for r in dead)
runs_by = collections.Counter(r['level'] for r in rows)
print('runs', tot, 'deaths', len(dead), 'rate %.1f%%' % (100 * len(dead) / max(1, tot)))
for L in sorted(runs_by):
    print('  L%d: %d runs, %d deaths' % (L, runs_by[L], by.get(L, 0)))
print('\ndeaths (level, seed, dist, speed/cause, warning m, free lanes at obstacle, last decision before death):')
for r in dead:
    sp = r['cause'].split('speed=')[1].split(' ')[0] if r['cause'] and 'speed=' in r['cause'] else '?'
    last = (r['lastDec'] or [{}])[-1]
    print('  L%d seed %s %sm speed %s warn %s free %s | last: lane %s clear %s action %s' % (
        r['level'], r['seed'], r['dist'], sp, r['warn'], r['free'], last.get('lane'), last.get('clear'), last.get('action')))
json.dump({'runs': tot, 'deaths': len(dead), 'per_level': {str(k): by.get(k, 0) for k in sorted(runs_by)},
           'detail': dead}, open('reports/results/gameplayV4_deaths.json', 'w'), indent=1, ensure_ascii=False)
