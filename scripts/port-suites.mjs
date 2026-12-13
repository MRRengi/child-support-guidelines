// Ports the supportkept.com test suites of the included states into test/suites/, so the same checks run against this
// package (dist/index.cjs) instead of the site's files. The only edits: the require paths, the fixtures they read, and
// the removal of checks on the site's HTML pages and on the saved source files' SHA-1 hashes (those stay in the site's
// repository, with the files). Every edit is listed below, and each one fails loudly if its anchor text is not found.
// Run: node scripts/port-suites.mjs <path-to-supportkept-checkout>
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { STATE_CODES } from '../src/states.mjs';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/port-suites.mjs <supportkept checkout>'); process.exit(2); }
const out = new URL('../test/suites/', import.meta.url);
const fx = new URL('../test/fixtures/', import.meta.url);
mkdirSync(out, { recursive: true });
mkdirSync(new URL('tools-data/', fx), { recursive: true });
const commit = execFileSync('git', ['-C', src, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const read = (p) => readFileSync(join(src, p), 'utf8').replace(/\r\n/g, '\n');

function cut(text, from, to, label) {
  const a = text.indexOf(from);
  if (a < 0) throw new Error(`${label}: start anchor not found: ${from}`);
  const b = to ? text.indexOf(to, a + from.length) : text.length;
  if (b < 0) throw new Error(`${label}: end anchor not found: ${to}`);
  return text.slice(0, a) + text.slice(b);
}
function swap(text, from, to, label) {
  if (!text.includes(from)) throw new Error(`${label}: text not found: ${from}`);
  return text.split(from).join(to);
}
function paths(text) {
  return text
    .replace(/require\('\.\.\/site\/assets\/calc\.js'\)/g, "require('../../dist/index.cjs').helpers")
    .replace(/require\('\.\.\/site\/assets\/(\w+)\.js'\)/g, "require('../../dist/index.cjs').engine('$1')")
    .replace(/require\('\.\.\/tools\/data\/(\w+)\.json'\)/g, "require('../fixtures/tools-data/$1.json')");
}
const END = "console.log(";
const header = (s, from) => `// Ported from supportkept.com tests/${from} at commit ${commit.slice(0, 7)} by scripts/port-suites.mjs.\n` +
  `// Runs against this package (dist/index.cjs). Run all suites with: node --test\n`;

const edits = {
  az: (t) => cut(t, '// ---------- The Parenting Time Table printed on the page', END, 'az'),
  mo: (t) => cut(t, '// ---------- The page ----------', END, 'mo'),
  wi: (t) => cut(t, '// ---------- Numbers quoted on the page match the data', END, 'wi'),
  id: (t) => cut(t, '// ---------- Saved sources are the files the README lists', '// ---------- The schedule', 'id'),
  ri: (t) => swap(t, "path.join(__dirname, '..', 'research', 'ri-data.json')", "path.join(__dirname, '..', 'fixtures', 'ri-research-parse.json')", 'ri'),
  ny: (t) => swap(t, "path.join(__dirname, '..', 'tools', 'data', 'ny.json')", "path.join(__dirname, '..', 'fixtures', 'tools-data', 'ny.json')", 'ny'),
  sc: (t) => {
    const a = "const RUNS = path.join(__dirname, '..', 'sources', 'south-carolina', 'dss-calculator-runs-2026-11-11');";
    t = cut(t, a, '// Where we still differ from the DSS tool', 'sc runs');
    return t.replace('// Where we still differ from the DSS tool', "const DSS = require('../fixtures/sc-dss-calculator-runs.json');\n" +
      "const runs = DSS.runs;\nis(runs.length, 20, '20 saved DSS runs');\nfunction ours(inp) {\n" + OURS_FN + '}\n' +
      'function dssPage(id) { return DSS.pages[id]; }\n// Where we still differ from the DSS tool');
  },
  vt: (t) => {
    t = swap(t, "path.join(__dirname, '..', 'sources', 'vermont', 'official-calculator-runs')", "path.join(__dirname, '..', 'fixtures', 'vt-official-calculator-runs')", 'vt');
    t = cut(t, "const readme = fs.readFileSync(path.join(RUNS, 'README.md'), 'utf8');\n", 'const differ', 'vt readme');
    t = cut(t, "  const html = fs.readFileSync(", '  const c = d.inputs', 'vt html');
    t = cut(t, '  // the page\'s own summary line', '  const offB', 'vt summary');
    t = cut(t, "  is(typeof shown, 'string', c.id + ' summary shown');\n", "  if (official.v === 'DBC')", 'vt shown');
    return t;
  },
};

// The SC suite's ours() is kept as written; read it from the original before the cut.
const scOrig = read('tests/sc.test.js');
const OURS_FN = scOrig.slice(scOrig.indexOf('function ours(inp) {\n') + 'function ours(inp) {\n'.length, scOrig.indexOf('\n}\n', scOrig.indexOf('function ours(inp) {')) + 1);

let count = 0;
for (const s of STATE_CODES) {
  if (['tx', 'ca', 'in'].includes(s)) continue;
  let t = paths(read(`tests/${s}.test.js`));
  if (edits[s]) t = edits[s](t);
  writeFileSync(new URL(`${s}.suite.cjs`, out), header(s, `${s}.test.js`) + t);
  count++;
}

// tests/calc.test.js holds the Texas, California and Indiana suites (and others not included): split by section.
const calcTest = read('tests/calc.test.js');
const lines = calcTest.split('\n');
const at = (re) => { const i = lines.findIndex((l) => re.test(l)); if (i < 0) throw new Error('calc.test.js: ' + re); return i; };
const setup = lines.slice(0, at(/^\/\/ -{10} Shared helpers/)).join('\n');
const section = (start, end) => lines.slice(at(start), end ? at(end) : lines.length).join('\n');
const parts = {
  helpers: section(/^\/\/ -{10} Shared helpers/, /^\/\/ -{10} Florida/),
  tx: section(/^\/\/ -{10} Texas/, /^\/\/ -{10} California/),
  ca: section(/^\/\/ -{10} California/, /^\/\/ -{10} Illinois/),
  in: section(/^\/\/ -{10} Indiana/).split('\n').filter((l) => !/\bil\.|Illinois|^console\.log/.test(l)).join('\n'),
};
for (const [k, body] of Object.entries(parts)) {
  const t = paths(setup + '\n' + body.replace(/\n+$/, '') + "\n\nconsole.log(`ok: ${n} checks passed`);\n");
  writeFileSync(new URL(`${k}.suite.cjs`, out), header(k, 'calc.test.js (its ' + k + ' section)') + t);
  count++;
}

// Fixtures the suites read.
for (const s of ['me', 'vt', 'tx', 'ny']) copyFileSync(join(src, 'tools', 'data', `${s}.json`), new URL(`tools-data/${s}.json`, fx));
const ri = JSON.parse(read('research/ri-data.json'));
writeFileSync(new URL('ri-research-parse.json', fx), JSON.stringify({ note: 'research/ri-data.json of supportkept.com: the second OCR parse of the Rhode Island schedule (RapidOCR), schedule rows only', schedule: { rows: ri.schedule.rows } }) + '\n');
const runs = join(src, 'sources', 'vermont', 'official-calculator-runs');
mkdirSync(new URL('vt-official-calculator-runs/', fx), { recursive: true });
for (const f of readdirSync(runs).filter((f) => /^V\d+\.json$/.test(f))) copyFileSync(join(runs, f), new URL(`vt-official-calculator-runs/${f}`, fx));
// South Carolina DSS calculator runs: the inputs from the folder's README and the result panels read from each saved page,
// with the same expressions the site's test uses.
{
  const RUNS = join(src, 'sources', 'south-carolina', 'dss-calculator-runs-2026-11-11');
  const runsSc = readFileSync(join(RUNS, 'README.md'), 'utf8').split(/\r?\n/)
    .map(l => l.match(/^\| (\S+)\.html \| `(\{.*\})` \| ([^|]+) \| ([0-9a-f]{40}) \|$/)).filter(Boolean)
    .map(m => ({ id: m[1], inp: Function('return ' + m[2])(), readme: m[3].trim(), sha1OfSavedPage: m[4] }));
  const pages = {};
  for (const r of runsSc) {
    const t = readFileSync(join(RUNS, r.id + '.html'), 'utf8');
    const panels = [...t.matchAll(/<div class="panel-heading">\s*(\w+)\s*<\/div>\s*<div class="panel-body">\s*\$([\d,]+\.\d\d)\s*<\/div>/g)];
    pages[r.id] = { results: panels.map(m => ({ who: m[1], amount: Number(m[2].replace(/,/g, '')) })), hasPanel: /class="result-panels"/.test(t) };
  }
  writeFileSync(new URL('sc-dss-calculator-runs.json', fx), JSON.stringify({
    note: 'South Carolina DSS online calculator (https://dss.sc.gov/child-support/calculator/), 20 runs saved 2026-11-11 by supportkept.com. Inputs from the run folder README; results read from each saved result page (Father/Mother panel and amount).',
    runs: runsSc, pages }, null, 1) + '\n');
}
console.log(`ported ${count} suites from ${commit.slice(0, 7)}`);
