import puppeteer from 'puppeteer-core';
import fs from 'fs';
export async function open(opts = {}) {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const p = await b.newPage(); await p.setViewport({ width: opts.w || 450, height: opts.h || 800, deviceScaleFactor: opts.dpr || 1, isMobile: !!opts.mobile, hasTouch: !!opts.touch }); /* device profile set BEFORE navigation: changing it afterwards detaches the frame */
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto(`http://127.0.0.1:8099/${opts.notest ? '?' : '?test'}${opts.q ? 'q=' + opts.q : ''}`, { waitUntil: 'load' }); await p.waitForFunction(() => window.__g);
  return { b, p };
}
import { execSync } from 'child_process';
const COMMIT = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim() + (execSync('git status --porcelain src').toString().trim() ? '+dirty' : ''); } catch (e) { return 'unknown'; } })();
export function save(name, rows, meta = {}) { meta = { ...meta, commit: COMMIT }; fs.mkdirSync('reports/results', { recursive: true }); fs.writeFileSync(`reports/results/${name}.json`, JSON.stringify({ name, date: new Date().toISOString(), meta, rows }, null, 1)); for (const r of rows) console.log(r.status.padEnd(8), r.suite + '.' + r.name, '| thr', r.threshold, '| worst', r.worst); }
export const row = (suite, name, threshold, worst, pass, note = '') => ({ suite, name, threshold, worst, status: pass === null ? 'MANUAL' : pass ? 'PASS' : 'FAIL', note });
