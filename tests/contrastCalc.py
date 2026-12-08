import json, statistics
from PIL import Image
LV = [('L1_day','L1'),('L3_tunnel','L3'),('L5_spiral','L5'),('L6_ultimate','L6')]
def lum(px):
    def f(c):
        c = c/255
        return c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(px[0]) + 0.7152*f(px[1]) + 0.0722*f(px[2])
rows = []
for name, tag in LV:
    try:
        on = Image.open(f'/downloads/contrast/{name}_on.png').convert('RGB')
        off = Image.open(f'/downloads/contrast/{name}_off.png').convert('RGB')
    except Exception as e:
        rows.append({'suite':'contrastTests','name':name,'threshold':'player vs road behind, per-pixel median >= 3:1','worst':f'no captures ({e})','status':'FAIL','note':''}); continue
    W,H = on.size; po, pf = on.load(), off.load(); ratios = []
    for y in range(0,H,2):
        for x in range(0,W,2):
            a, b = po[x,y], pf[x,y]
            if max(abs(a[0]-b[0]), abs(a[1]-b[1]), abs(a[2]-b[2])) <= 14: continue
            la, lb = lum(a), lum(b); hi, lo = max(la,lb), min(la,lb); ratios.append((hi+0.05)/(lo+0.05))
    if not ratios:
        rows.append({'suite':'contrastTests','name':name,'threshold':'player vs road behind, per-pixel median >= 3:1','worst':'no player pixels found','status':'FAIL','note':''}); continue
    med = statistics.median(ratios); share = 100.0*sum(1 for r in ratios if r >= 3)/len(ratios)
    rows.append({'suite':'contrastTests','name':name,'threshold':'player vs road behind, per-pixel median >= 3:1 (feel-numbers item 13)',
                 'worst':f'median {med:.2f}:1, {share:.0f}% of player pixels >=3:1, {len(ratios)} samples',
                 'status':'PASS' if med >= 3 else 'FAIL','note':'level %s, 1080x1920, same frame twice with player meshes hidden' % tag})
print(json.dumps(rows, ensure_ascii=False, indent=1))
open('/home/sandbox/v6/reports/results/contrastTests.json','w').write(json.dumps({'name':'contrastTests','date':'2026-12-06','meta':{'commit':'7ff30d5','method':'two captures of the same frame, one with the player body hidden; per-pixel WCAG contrast between the player pixel and the road pixel behind it'},'rows':rows}, ensure_ascii=False, indent=1))
