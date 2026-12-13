// The package itself: the engines are the files the manifest names, both builds export the same thing, the API behaves,
// and the README and the types list exactly the states in src/states.mjs.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import * as esm from '../dist/index.mjs';
import { STATES, STATE_CODES } from '../src/states.mjs';
import { OFFICIAL } from './official-examples.mjs';

const cjs = createRequire(import.meta.url)('../dist/index.cjs');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('engines/MANIFEST.json'));

test('each engine file has the SHA-256 the manifest records (the supportkept.com file, unchanged)', () => {
  for (const [f, h] of Object.entries(manifest.files)) {
    assert.strictEqual(createHash('sha256').update(readFileSync(new URL(`../engines/${f}`, import.meta.url))).digest('hex'), h, f);
  }
  assert.deepStrictEqual({ ...esm.SOURCE.files }, manifest.files);
  assert.strictEqual(esm.SOURCE.commit, manifest.commit);
});

test('the ES module and the CommonJS build export the same API and states', () => {
  assert.deepStrictEqual(Object.keys(cjs).sort(), Object.keys(esm).filter((k) => k !== 'default').sort());
  assert.deepStrictEqual([...esm.STATE_CODES], STATE_CODES);
  assert.deepStrictEqual([...cjs.STATE_CODES], STATE_CODES);
  assert.strictEqual(esm.VERSION, JSON.parse(read('package.json')).version);
  for (const s of STATE_CODES) {
    assert.strictEqual(esm.STATES[s].name, STATES[s].name);
    assert.strictEqual(typeof esm.engine(s).calc, 'function', s);
    assert.strictEqual(typeof cjs.engine(s.toUpperCase()).calc, 'function', s);
  }
});

test('a state not included yet throws and names the included ones', () => {
  assert.throws(() => esm.calculate('oh', {}), /"oh" is not included yet\. Included: ak, al, ar/);
  assert.throws(() => esm.engine(''), /not included yet/);
});

test('metadata is frozen, and data() gives each state\'s tables with a source', () => {
  assert.ok(Object.isFrozen(esm.STATES) && Object.isFrozen(esm.STATES.pa.sources));
  for (const s of STATE_CODES) {
    const d = esm.data(s);
    if (s === 'ca') { assert.strictEqual(d, null); continue; }   // California's figures are in its engine
    assert.ok(d && typeof d.source === 'string' && d.source.length > 20, s);
    assert.deepStrictEqual(JSON.parse(read(`data/${s}.json`)), JSON.parse(JSON.stringify(d)), `data/${s}.json`);
  }
});

test('the README table and the types list every included state, with its effective date and official example count', () => {
  const readme = read('README.md');
  for (const s of STATE_CODES) {
    const printed = OFFICIAL.filter((e) => e.state === s && e.kind === 'printed').reduce((a, e) => a + (e.count || 1), 0);
    const runs = OFFICIAL.filter((e) => e.state === s && e.kind === 'calculator').reduce((a, e) => a + e.runs, 0);
    const row = readme.split('\n').find((l) => l.startsWith(`| ${STATES[s].name} |`));
    assert.ok(row, `README row for ${STATES[s].name}`);
    const cells = row.split('|').map((c) => c.trim());
    assert.ok(cells.includes(STATES[s].effective), `${s} effective date in README`);
    assert.ok(cells.includes(String(printed)), `${s}: ${printed} printed examples in README`);
    assert.ok(cells.includes(runs ? String(runs) : '-'), `${s}: ${runs} calculator runs in README`);
  }
  const dts = read('index.d.ts');
  const typed = [...dts.split('export type StateCode')[1].split(';')[0].matchAll(/'(\w\w)'/g)].map((m) => m[1]).sort();
  assert.deepStrictEqual(typed, [...STATE_CODES].sort());
});
