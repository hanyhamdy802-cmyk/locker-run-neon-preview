import fs from 'fs';
const { buildRows } = await import('/home/sandbox/v6/tests/feelRows.mjs');
const res = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const rows = buildRows(res);
for (const r of rows) console.log(r.status.padEnd(6), r.name, '|', (r.worst||'').slice(0,150));
