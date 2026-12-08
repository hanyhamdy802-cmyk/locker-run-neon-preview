import json,urllib.request,hashlib
B='https://raw.githubusercontent.com/hanyhamdy802-cmyk/locker-run-neon-preview/main/models/player-parts/'
man=json.load(urllib.request.urlopen(B+'manifest.json',timeout=20))
h=hashlib.sha256(); n=0; parts=0
for name in man['parts']:
    d=urllib.request.urlopen(B+name,timeout=30).read()
    h.update(d); n+=len(d); parts+=1
print('parts',parts,'bytes',n,'manifest',man['bytes'],'match',n==man['bytes'])
print('sha',h.hexdigest())
print('sha_match',h.hexdigest()==man['sha256'])
