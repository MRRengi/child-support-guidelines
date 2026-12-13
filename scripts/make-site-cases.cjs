// Writes test/fixtures/site-cases/<state>.json: inputs with the result the supportkept.com calculator code gives for them,
// computed from a checkout of the site (not from this package). test/site-cases.test.mjs checks the package gives the same.
// The inputs: every input the site's own test suite sends to the state's calc(), plus variations of them with other
// incomes and numbers of children (a seeded random generator, so the file is the same on every run).
// Each case stores the headline figures (amount, payer, error where the engine has them) and the SHA-256 of the whole
// result object as JSON (numbers to 10 significant digits), so every intermediate line must match too.
// Run: node scripts/make-site-cases.cjs <path-to-supportkept-checkout>
// North Dakota's site suite also sends inputs from Math.random(), so a rerun samples other North Dakota inputs (the other
// states come out the same); the committed test/fixtures/site-cases/nd.json is one such sample, and every case in it holds.
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const SITE = process.argv[2];
if (!SITE) { console.error('usage: node scripts/make-site-cases.cjs <supportkept checkout>'); process.exit(2); }
const OUT = path.join(__dirname, '..', 'test', 'fixtures', 'site-cases');
const DATE = '2026-12-13';   // engines that read the date (Maine poverty guideline year, Vermont reserve) get this one
const DATED = ['me', 'vt'];
const PER_STATE = 400;
// Each state's generator seed: its place in the order the states were added (the first release's 20, then later ones), so
// adding a state never changes another state's cases.
const ADDED = ['ak', 'ar', 'az', 'ca', 'ga', 'id', 'in', 'me', 'mo', 'nd', 'ne', 'ny', 'pa', 'ri', 'sc', 'tn', 'tx', 'vt', 'wa', 'wi',
  'al', 'dc', 'de', 'ia', 'ky', 'nm', 'sd', 'ut', 'wy'];

import('../src/states.mjs').then(({ STATES: META, STATE_CODES: STATES }) => {

function toJson(v) {
  if (v instanceof Date) return { $date: v.toISOString() };
  if (Array.isArray(v)) return v.map(toJson);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (v[k] !== undefined && typeof v[k] !== 'function') o[k] = toJson(v[k]); return o; }
  return v;
}
function fromJson(v) {
  if (Array.isArray(v)) return v.map(fromJson);
  if (v && typeof v === 'object') { if (Object.keys(v).length === 1 && typeof v.$date === 'string') return new Date(v.$date); const o = {}; for (const k of Object.keys(v)) o[k] = fromJson(v[k]); return o; }
  return v;
}

// 1. Record every input the site's suites pass to calc().
const engines = {}, originals = {}, seen = {};
for (const s of STATES) {
  const mod = require(path.join(SITE, 'site', 'assets', s + '.js'));
  engines[s] = mod; originals[s] = mod.calc; seen[s] = new Map();
  mod.calc = function (input) {
    if (input && typeof input === 'object') {
      let j;
      try { j = JSON.stringify(toJson(input)); } catch (e) { j = null; }
      if (j && !seen[s].has(j)) seen[s].set(j, toJson(input));
    }
    return originals[s].apply(this, arguments);
  };
}
const log = console.log;
console.log = () => {};
const suites = [...new Set(STATES.map((s) => (['tx', 'ca', 'in'].includes(s) ? 'calc' : s)))];
for (const t of suites) require(path.join(SITE, 'tests', t + '.test.js'));
console.log = log;
for (const s of STATES) engines[s].calc = originals[s];

// 2. Variations: other incomes and numbers of children, from a seeded generator.
function rng(seed) { return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const INCOME = /^(inc|gross|net|wages)[A-Z]?$|^inc[A-Z]|^net[A-Z]|^gross[A-Z]?$/;
function vary(input, rand) {
  const o = JSON.parse(JSON.stringify(input));
  let changed = false;
  const walk = (x) => {
    for (const k of Object.keys(x)) {
      if (typeof x[k] === 'number' && INCOME.test(k) && x[k] > 0) { x[k] = Math.round(x[k] * (0.2 + rand() * 2.8) * 100) / 100; changed = true; }
      else if (x[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) walk(x[k]);
    }
  };
  walk(o);
  if (typeof o.kids === 'number' && rand() < 0.5) { o.kids = 1 + Math.floor(rand() * 5); changed = true; }
  return changed ? o : null;
}

fs.mkdirSync(OUT, { recursive: true });
let total = 0;
// Numbers to 10 significant digits before hashing: Math.pow and similar give different last bits in different Node
// versions (Georgia's parenting time formula uses x^2.5), and those bits never reach a figure the worksheet shows.
const canon = (k, v) => (typeof v === 'number' && isFinite(v) && v !== 0 ? Number(v.toPrecision(10)) : v);
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
for (const s of STATES) {
  if (!ADDED.includes(s)) throw new Error(`${s}: add it to ADDED`);
  const rand = rng(ADDED.indexOf(s) + 1);
  // Every input the suite sent, or an evenly spaced sample of 200 when the suite sends more (North Dakota's and New York's
  // suites loop over thousands of incomes).
  const all = [...seen[s].values()];
  const step = Math.max(1, all.length / (PER_STATE / 2));
  const base = all.length > PER_STATE / 2 ? Array.from({ length: PER_STATE / 2 }, (_, k) => all[Math.floor(k * step)]) : all;
  const inputs = new Map();
  const add = (inp) => {
    if (DATED.includes(s) && inp.date === undefined) inp.date = { $date: DATE + 'T12:00:00.000Z' };
    const j = JSON.stringify(inp);
    if (!inputs.has(j)) inputs.set(j, inp);
  };
  base.forEach((b) => add(JSON.parse(JSON.stringify(b))));
  for (let k = 0; inputs.size < PER_STATE && k < PER_STATE * 20 && base.length; k++) {
    const v = vary(base[Math.floor(rand() * base.length)], rand);
    if (v) add(v);
  }
  const cases = [];
  for (const inp of inputs.values()) {
    let r;
    try { r = originals[s].call(engines[s], fromJson(inp)); } catch (e) { cases.push({ input: inp, throws: String(e.message) }); continue; }
    const full = JSON.stringify(r, canon);
    const head = {};
    for (const k of [...META[s].headline, 'error']) if (r && r[k] !== undefined) head[k] = r[k];
    cases.push({ input: inp, result: head, sha256: sha(full === undefined ? 'undefined' : full) });
  }
  cases.splice(PER_STATE);
  fs.writeFileSync(path.join(OUT, s + '.json'), '[\n' + cases.map((c) => JSON.stringify(c)).join(',\n') + '\n]\n');
  log(`${s}: ${all.length} inputs from the site's tests (${base.length} used), ${cases.length} cases written`);
  total += cases.length;
}
log(`total: ${total} cases`);
});
