import { open } from './lib.mjs';
import fs from 'fs';
const { b, p } = await open({ w: 720, h: 1280 });
await p.waitForFunction(() => window.__avatar, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = __g, S = g.S; g.startRun(7, 1200); S.run = true; S.invul = 9999;
  for (let i = 0; i < 25; i++) { S.invul = 9999; g.upd(1 / 60); }
  const e = g.entities().find(e => e.kind === 'sign' && e.m.parent);
  const kids = e.m.children.map(c => ({ type: c.type, mat: c.material && c.material.type, hasMap: !!(c.material && c.material.map), tex: c.material && c.material.map ? c.material.map.image.width + 'x' + c.material.map.image.height : null, repeat: c.material && c.material.map ? [c.material.map.repeat.x, c.material.map.repeat.y] : null, offset: c.material && c.material.map ? [c.material.map.offset.x, c.material.map.offset.y] : null, url: c.material && c.material.map && c.material.map.image.toDataURL ? c.material.map.image.toDataURL('image/png').slice(0, 30) : null }));
  const plate = e.m.children.find(c => c.material && c.material.map && c.material.map.image.width === 512);
  const data = plate ? plate.material.map.image.toDataURL('image/png') : null;
  return { kids, data };
});
console.log(JSON.stringify(r.kids));
if (r.data) fs.writeFileSync('/downloads/sign_plate_tex.png', Buffer.from(r.data.split(',')[1], 'base64'));
await b.close();
