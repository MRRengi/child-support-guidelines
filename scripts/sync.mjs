// Copies the calculation files of the included states from a supportkept.com checkout into engines/, byte for byte,
// and writes engines/MANIFEST.json (the commit and the SHA-256 of each file).
//   node scripts/sync.mjs <path-to-supportkept-checkout>          copy and write the manifest
//   node scripts/sync.mjs <path-to-supportkept-checkout> --check  fail if any copy differs from the checkout
//   node scripts/sync.mjs --live                                   fail if any copy differs from the file supportkept.com serves
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { STATE_CODES } from '../src/states.mjs';

const ROOT = new URL('../', import.meta.url);
const ENGINES = new URL('engines/', ROOT);
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

function fileList() {
  const files = ['calc.js'];
  for (const s of STATE_CODES) {
    files.push(`${s}.js`);
    files.push(`data-${s}.js`);
  }
  return files;
}

const args = process.argv.slice(2);
if (args[0] === '--live') {
  const manifest = JSON.parse(readFileSync(new URL('MANIFEST.json', ENGINES), 'utf8'));
  let bad = 0;
  for (const [f, h] of Object.entries(manifest.files)) {
    const res = await fetch(`https://supportkept.com/assets/${f}`, { headers: { 'user-agent': 'child-support-guidelines sync check' } });
    const live = sha(Buffer.from(await res.arrayBuffer()));
    const ok = res.ok && live === h;
    if (!ok) bad++;
    console.log(`${ok ? 'same' : 'DIFFERENT'}  ${f}${ok ? '' : `  (HTTP ${res.status})`}`);
  }
  console.log(bad ? `${bad} file(s) differ from the live site` : 'every file equals the one supportkept.com serves');
  process.exit(bad ? 1 : 0);
}

const src = args[0];
if (!src) { console.error('usage: node scripts/sync.mjs <supportkept checkout> [--check] | --live'); process.exit(2); }
const assets = join(src, 'site', 'assets');
const commit = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const files = {};
let diff = 0;
for (const f of fileList()) {
  const from = join(assets, f);
  if (!existsSync(from)) continue;
  const h = sha(readFileSync(from));
  if (args.includes('--check')) {
    const ours = existsSync(new URL(f, ENGINES)) ? sha(readFileSync(new URL(f, ENGINES))) : '';
    if (ours !== h) { diff++; console.log(`DIFFERENT  ${f}`); }
  } else {
    copyFileSync(from, new URL(f, ENGINES));
  }
  files[f] = h;
}
if (args.includes('--check')) {
  console.log(diff ? `${diff} file(s) differ from ${commit.slice(0, 7)}` : `every file equals supportkept ${commit.slice(0, 7)}`);
  process.exit(diff ? 1 : 0);
}
writeFileSync(new URL('MANIFEST.json', ENGINES), JSON.stringify({
  from: 'supportkept.com, site/assets/', commit, copied: new Date().toISOString().slice(0, 10), files }, null, 2) + '\n');
console.log(`copied ${Object.keys(files).length} files from ${commit.slice(0, 7)}`);
