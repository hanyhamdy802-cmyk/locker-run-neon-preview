import sys
from PIL import Image
import numpy as np
p=sys.argv[1]
im=np.asarray(Image.open(p).convert('RGB')).astype(float)
h,w,_=im.shape
def lum(a): return (0.2126*a[:,:,0]+0.7152*a[:,:,1]+0.0722*a[:,:,2])
r0,r1=int(h*.70),int(h*.90); c0,c1=int(w*.10),int(w*.45)
L=lum(im[r0:r1,c0:c1])
hb=im[int(h*.44):int(h*.52),:]
print(f"road mean L {L.mean():.1f}  (p90 {np.percentile(L,90):.1f}, max {L.max():.0f})")
print(f"horizon band mean RGB {hb[:,:,0].mean():.0f},{hb[:,:,1].mean():.0f},{hb[:,:,2].mean():.0f}")
print(f"frame mean L {lum(im).mean():.1f}")
