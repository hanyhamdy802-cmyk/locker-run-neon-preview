import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const d = await p.evaluate(() => { const t = __g.lockerMat ? __g.lockerMat.map : null; return t ? t.image.toDataURL('image/png') : null; });
if (d) { fs.writeFileSync('/downloads/locker_tex.png', Buffer.from(d.split(',')[1], 'base64')); console.log('dumped'); } else console.log('no tex');
await b.close();
