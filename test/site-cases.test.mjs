// The package gives the same result as the supportkept.com calculator code in every case of test/fixtures/site-cases/
// (written by scripts/make-site-cases.cjs from a checkout of the site): the headline figures, and the SHA-256 of the whole
// result object (numbers to 10 significant digits), so every worksheet line matches too. Both builds (ES module and CommonJS) are checked.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import * as esm from '../dist/index.mjs';
import { STATES, STATE_CODES } from '../src/states.mjs';

const cjs = createRequire(import.meta.url)('../dist/index.cjs');
// Numbers to 10 significant digits, as scripts/make-site-cases.cjs hashes them (last-bit differences between Node versions).
const canon = (k, v) => (typeof v === 'number' && isFinite(v) && v !== 0 ? Number(v.toPrecision(10)) : v);
const sha = (x) => createHash('sha256').update(x === undefined ? 'undefined' : x).digest('hex');
function fromJson(v) {
  if (Array.isArray(v)) return v.map(fromJson);
  if (v && typeof v === 'object') {
    if (Object.keys(v).length === 1 && typeof v.$date === 'string') return new Date(v.$date);
    const o = {};
    for (const k of Object.keys(v)) o[k] = fromJson(v[k]);
    return o;
  }
  return v;
}

let total = 0;
for (const s of STATE_CODES) {
  test(`${s}: ${STATES[s].name} equals the site's calculator code`, () => {
    const cases = JSON.parse(readFileSync(new URL(`./fixtures/site-cases/${s}.json`, import.meta.url), 'utf8'));
    assert.ok(cases.length >= 100, `${s}: ${cases.length} cases`);
    for (const [k, c] of cases.entries()) {
      for (const lib of [esm, cjs]) {
        if (c.throws) { assert.throws(() => lib.calculate(s, fromJson(c.input)), undefined, `${s} case ${k}`); continue; }
        const r = lib.calculate(s, fromJson(c.input));
        for (const f of Object.keys(c.result)) assert.deepStrictEqual(canon(f, r[f]), canon(f, c.result[f]), `${s} case ${k}: ${f} ${JSON.stringify(c.input)}`);
        assert.strictEqual(sha(JSON.stringify(r, canon)), c.sha256, `${s} case ${k}: full result ${JSON.stringify(c.input)}`);
      }
    }
    total += cases.length;
  });
}
test('11,600 site cases in all', () => assert.strictEqual(total, 11600));
