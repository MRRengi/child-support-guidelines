// Runs each state's suite (test/suites/<state>.suite.cjs, ported from supportkept.com) against dist/index.cjs, and checks
// that every official example listed in test/official-examples.mjs has at least one passing check inside its block.
import { test } from 'node:test';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STATE_CODES } from '../src/states.mjs';
import { OFFICIAL } from './official-examples.mjs';

const require = createRequire(import.meta.url);
const suitePath = (s) => fileURLToPath(new URL(`./suites/${s}.suite.cjs`, import.meta.url));

// Records, for every passing assertion, the suite lines on its call stack.
function runSuite(file) {
  const calls = [];
  const names = ['ok', 'strictEqual', 'deepStrictEqual', 'equal', 'notStrictEqual', 'throws'];
  const saved = names.map((k) => assert[k]);
  const limit = Error.stackTraceLimit;
  Error.stackTraceLimit = 100;
  const base = file.replace(/\\/g, '/');
  names.forEach((k, j) => {
    assert[k] = function (...a) {
      const r = saved[j].apply(this, a);
      const lines = [];
      for (const m of String(new Error().stack).replace(/\\/g, '/').matchAll(/\((.*?):(\d+):\d+\)|at (.*?):(\d+):\d+$/gm)) {
        if ((m[1] || m[3]) === base) lines.push(Number(m[2] || m[4]));
      }
      calls.push(lines);
      return r;
    };
  });
  const log = console.log;
  let out = '';
  console.log = (...x) => { out += x.join(' ') + '\n'; };
  try { require(file); } finally {
    console.log = log;
    names.forEach((k, j) => { assert[k] = saved[j]; });
    Error.stackTraceLimit = limit;
  }
  return { calls, out };
}

const SUITES = [...STATE_CODES, 'helpers'];
for (const s of SUITES) {
  test(`${s}: the site's test suite passes against the package, with every official example checked`, () => {
    const file = suitePath(s);
    const { calls, out } = runSuite(file);
    assert.match(out, /ok: \d+ checks passed/);
    assert.ok(calls.length > 10, `${s}: ${calls.length} checks`);
    const lines = readFileSync(file, 'utf8').split('\n');
    for (const e of OFFICIAL.filter((x) => x.state === s)) {
      const a = lines.findIndex((l) => l.includes(e.from));
      assert.ok(a >= 0, `${e.id}: block start "${e.from}" not found`);
      const b = lines.findIndex((l, k) => k > a && l.includes(e.to));
      assert.ok(b > a, `${e.id}: block end "${e.to}" not found after line ${a + 1}`);
      const n = calls.filter((ls) => ls.some((l) => l >= a + 1 && l < b + 1)).length;
      assert.ok(n > 0, `${e.id} (${e.source}): no passing check in lines ${a + 1}-${b}`);
      e.checks = n;
    }
  });
}

test('every included state has an official example or saved official calculator runs, and no entry names another state', () => {
  for (const s of STATE_CODES) assert.ok(OFFICIAL.some((e) => e.state === s), `${s} has no official example listed`);
  for (const e of OFFICIAL) assert.ok(STATE_CODES.includes(e.state), e.id);
  assert.strictEqual(new Set(OFFICIAL.map((e) => e.id)).size, OFFICIAL.length, 'unique ids');
});
