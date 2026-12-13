// Every amount a saved official calculator run shows is rebuilt from the run's own inputs. The state suites
// (test/suites/) reproduce most of them with the engine itself. In a few runs the engine follows the guideline's text and
// the state's calculator works a step differently; the suites test the guideline's figure there, and this file rebuilds
// the calculator's own figure, to the cent, from the same inputs and the calculator's own step, so no saved number is
// left unaccounted for. Runs where the calculator showed no amount (an error page) are listed at the end.
// Where the engine already returns the calculator's figure (District of Columbia calcNoCap, Wyoming calcCap and
// calcNoReserve, South Dakota calcAlt), the suites check it and it is not repeated here.
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const lib = createRequire(import.meta.url)('../dist/index.cjs');
const fx = (p) => new URL(`./fixtures/${p}`, import.meta.url);
const json = (p) => JSON.parse(readFileSync(fx(p), 'utf8').replace(/^﻿/, ''));
const cents = (x) => Math.round(x * 100 + 1e-9) / 100;

test('Delaware D19 and D20: the workbook takes 7% of all the self-employment income; with that, every line it shows', () => {
  // Rule 502(b)(2) counts 7% of self-employment income only "to the extent that the sum of taxable wages and
  // self-employment income does not exceed the Social Security wage base" ($15,375 a month, Form 509i): with wages of
  // $14,000, 7% of $1,375 = $96.25. The workbook's cell U7 (V7 for the mother) shows 7% of all $3,000, $210. Entering the
  // difference, $113.75, as a further deduction gives the workbook's Line 8 ($15,190) and every later line of the run.
  const de = lib.engine('de');
  const LINES = [['line1', '4', '5'], ['line2', '6'], ['line4', '9', '10'], ['line6', '12'], ['line8', '15'], ['line9', '16'], ['line10h', '17'], ['line11', '18'],
    ['line13', '24'], ['line14', '25'], ['line15', '26'], ['line16a', '27'], ['line18a', '30'], ['line19', '32'], ['line20', '33'], ['line21', '34'],
    ['line22a', '35'], ['line22b', '36'], ['line23b', '38'], ['line23c', '39'], ['line24', '40'], ['line25', '42']];
  for (const id of ['D19', 'D20']) {
    const d = json(`sources/delaware/official-calculator-runs/${id}.json`), c = d.inputs, v = (a) => Number(d.outputs[a].value);
    const P = c.D7 ? 'Y' : 'O', wages = Number(P === 'Y' ? c.D4 : c.I4), se = Number(P === 'Y' ? c.D7 : c.I7);
    const rule = 0.07 * Math.min(se, Math.max(0, 15375 - wages)), workbook = 0.07 * se;
    assert.strictEqual(cents(rule), 96.25, `${id} Rule 502(b)(2)`);
    assert.strictEqual(cents(workbook), v(P === 'Y' ? 'U7' : 'V7'), `${id} the workbook's 7% cell`);
    const g = (a) => Number(c[a] || 0);
    const inp = { incY: g('D4') + g('D7'), seY: g('D7'), incO: g('I4') + g('I7'), seO: g('I7'), dedY: 0, dedO: 0,
      layout: { primY: g('C38'), primO: g('I38'), shared: 0, ptaY: [0, 0], ptaO: [0, 0] } };
    inp['ded' + P] = workbook - rule;
    const r = de.calc(inp);
    for (const [Q, col] of [['Y', 'U'], ['O', 'V']]) {
      for (const [k, row, row2] of LINES) {
        const cell = col + (k === 'line1' || k === 'line4' ? (col === 'U' ? row : row2) : row);
        let want = v(cell);
        if (['line9', 'line25', 'line22a', 'line23b'].includes(k)) want = Math.round(want * 100);
        if (k === 'line10h') want = Math.round(want * 2);
        // Line 4 (deductions) of the paying parent holds the stand-in for the workbook's larger 7% figure.
        if (k === 'line4' && Q === P) { assert.strictEqual(r[Q][k], Math.round(workbook - rule), `${id} ${Q} line 4: the stand-in`); continue; }
        if (k === 'line6') { assert.ok(Math.abs(r[Q][k] - want) <= 0.5, `${id} ${Q} line 6 (${cell})`); continue; }   // the workbook keeps Line 6 unrounded
        assert.strictEqual(r[Q][k], want, `${id} ${Q} ${k} (${cell})`);
      }
    }
    assert.strictEqual(r.total8, v('W15'), `${id} line 8 total`);
    assert.strictEqual(r.amount, 2470, `${id} the workbook's $2,470`);
    assert.strictEqual(Math.max(v('U40'), v('V40')), 2470, `${id} saved Line 24`);
  }
});

test('New Mexico A06, A08, A11, A12, B05, B11: the courts\' calculator\'s own row and minimum', () => {
  const nm = lib.engine('nm'), S = nm.data.sched, runs = json('tools-data/nm.json').runs;
  // The calculator's row search, from its Schedule.js (getScheduleIndex): below 1,450 the first row, below 1,501 the
  // second, then Math.trunc((income - 1,501) / 50) + 2. It searches the combined income as entered, where Worksheet A
  // says to round it to the nearest $50 first.
  const row = (x) => (x < 1450 ? 0 : x < 1501 ? 1 : Math.min(Math.trunc((x - 1501) / 50) + 2, S.length - 1));
  for (const id of ['A06', 'A08', 'A11']) {
    const r = runs.find((q) => q.id === id), x = r.in, combined = x.ncp + x.cp, cell = S[row(combined)][x.n + 1];
    assert.strictEqual(cell, r.line4, `${id} the calculator's schedule amount (row ${S[row(combined)][0]}-${S[row(combined)][1]})`);
    assert.strictEqual(row(combined), nm.calcRow(combined), `${id} the engine's note row`);
    assert.strictEqual(cents(x.ncp / combined * cell), r.amount, `${id} ${x.ncp} / ${combined} x ${cell}`);
  }
  // A12: paying parent exactly $1,450, in the shaded first row "0 - 1,450" ($60); the calculator's search puts $1,450 in
  // the second row, one child $89, also shaded, which the paying parent owes in full.
  { const r = runs.find((q) => q.id === 'A12'); assert.strictEqual(S[row(r.in.ncp)][r.in.n + 1], r.amount, 'A12 $89'); }
  // B05 and B11: Worksheet B; combined income under $1,450, so Line 4 is the first row ($60 for one child). Line 18 is $0
  // (equal shares and equal days; B11 has no income), and the calculator shows Line 4 as the amount.
  for (const id of ['B05', 'B11']) {
    const r = runs.find((q) => q.id === id);
    assert.ok(r.in.ncp + r.in.cp < 1450 && r.line11 === 0, `${id} line 11 is $0`);
    assert.strictEqual(S[0][r.in.n + 1], r.amount, `${id} the first row, $${r.amount}`);
  }
});

test('South Dakota R14, R19, R22, R34: the DSS calculator\'s table cell, wage base and retirement deduction', () => {
  const sd = lib.engine('sd'), runs = json('tools-data/sd.json').runs, dollars = (x) => Math.floor(x + 0.5);
  // R14: the calculator's table has 1,036 at $1,901-1,950, five children, where SDCL 25-7-6.2 prints 1,039. With 1,036:
  // 98% = 1,015.28 -> 1,015 and 2% = 20.72 -> 21; the paying parent's own-income amount, 1,012, is the lesser it shows.
  { const r = runs.find((q) => q.id === 'R14'), w = sd.basic(r.net[0], r.net[1], r.in.kids);
    assert.strictEqual(w.total, 1039, 'R14 the statute\'s cell');
    assert.strictEqual(r.total, 1036, 'R14 the calculator\'s cell');
    assert.deepStrictEqual([dollars(0.98 * 1036), dollars(0.02 * 1036)], r.share, 'R14 shares of 1,036');
    assert.strictEqual(Math.min(dollars(0.98 * 1036), w.own.amount), r.monthly, 'R14 $1,012'); }
  // R19 and R34: Social Security at 6.2% of the 2024 wage base ($168,600 / 12 = $14,050), Medicare 1.45% with no 0.9%
  // Additional Medicare tax; the 2026 base is $184,500. Net income, then the schedule, 100% to the paying parent.
  for (const id of ['R19', 'R34']) {
    const r = runs.find((q) => q.id === id), g = r.in.ncp;
    const ss = dollars(0.062 * Math.min(g, 168600 / 12)), med = dollars(0.0145 * g);
    assert.deepStrictEqual([ss, med], [r.ss[0], r.med[0]], `${id} Social Security and Medicare`);
    assert.strictEqual(g - r.fit[0] - ss - med, r.net[0], `${id} net income`);
    assert.strictEqual(sd.basic(g - r.fit[0] - ss - med, 0, r.in.kids).line8, r.adjusted, `${id} $${r.adjusted}`);
  }
  // R22: all $900 of retirement contributions deducted (25-7-6.7 allows up to 10% of gross income, $500).
  { const r = runs.find((q) => q.id === 'R22'), net = r.in.ncp - r.fit[0] - r.ss[0] - r.med[0] - r.in.ncp_ret;
    assert.strictEqual(net, r.net[0], 'R22 net with all $900 deducted');
    assert.strictEqual(sd.basic(net, r.net[1], r.in.kids).line8, r.adjusted, 'R22 $596'); }
});

test('District of Columbia R49: the calculator reads the schedule at the combined income with the negative figure', () => {
  // Parent A: $30,000 less $40,000 of other support = -$10,000 (the page prints "($10,000.00)"); with Parent B's $36,000
  // the calculator looks up $26,000: the $26,400 row, one child, $5,668. The engine counts A as $0; both give $75.
  const dc = lib.engine('dc');
  const page = readFileSync(fx('sources/district-of-columbia/official-calculator-runs/R49.html'), 'utf8').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const basic = Number(page.match(/4\. Basic Obligation \$([\d,]+\.\d\d)/)[1].replace(/,/g, ''));
  assert.strictEqual(dc.schedule(30000 - 40000 + 36000, 1).amount, basic);
});

test('runs where the calculator showed no amount', () => {
  // South Dakota R20 and R21: "The non-custodial parent's gross monthly income is too large for the calculator."
  const sd = json('tools-data/sd.json').runs;
  for (const id of ['R20', 'R21']) assert.match(sd.find((q) => q.id === id).error, /too large for the calculator/, id);
  // Wyoming B06: both incomes $0; the calculator answered with a server error (status 500).
  const b06 = json('sources/wyoming/official-calculator-runs/B06.json');
  assert.notStrictEqual(b06.status, 200);
});
