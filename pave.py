import sys
from PIL import Image
for f in sys.argv[1:]:
    im=Image.open(f).convert('RGB'); w,h=im.size
    box=im.crop((int(w*0.66),int(h*0.42),w,int(h*0.80)))  # right-hand pavement band
    px=list(box.getdata()); n=len(px)
    mean=[sum(p[i] for p in px)/n for i in range(3)]
    teal=sum(1 for p in px if p[1]>55 and p[2]>55 and p[1]>p[0]+18)
    print(f.split('/')[-1], 'pavement mean RGB %.1f/%.1f/%.1f'%tuple(mean), 'teal px %d of %d (%.1f%%)'%(teal,n,100*teal/n))
