// Ported from supportkept.com tests/ut.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Utah calculator tests. Run: node tests/ut.test.js
// Sources (sources/utah/, see its README): Utah Code Title 81, Chapter 6 as effective September 1, 2024 (chapter PDF, an
// Internet Archive capture of le.utah.gov), with the tables of 81-6-304 and 81-6-305, as amended by 2025 H.B. 463 and H.B. 224
// and 2026 S.B. 257 (enrolled bills, IA captures of le.utah.gov; none changes the tables or 81-6-204 to 81-6-208); 81-9-101
// (2026); the courts' worksheet instructions 1020.5FA-1023.5FA (revised September 1, 2024).
// Official examples: the statute and the courts' instructions have no numeric example. The Office of Recovery Services'
// online calculator (https://orscsc.dhs.utah.gov/orscscapp/orscscweb/actions/Csc0002) was run 45 times on 2026-11-12; the
// worksheet PDFs are saved in sources/utah/official-calculator-runs/ and their lines were read by tools/fetch_ut.py (PyMuPDF
// words by position) into tools/data/ut.json, which this file checks against the README (SHA-1 of each PDF recomputed here).
// Every other expected value is worked by hand in the comments, never taken from this code's output. Where the statute is
// silent we do what the calculator does (shares to 0.1%, lines to the cent, awards to the dollar), stated on the page.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ut = require('../../dist/index.cjs').engine('ut');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ut.data;
const row = (t, lo) => t.find((r) => r[0] === lo);
const calc = (o) => ut.calc(Object.assign({ kids: 1, arr: 'time', nightsY: 0 }, o));

// ---------- The tables (cells as printed in the chapter PDF) ----------
is(D.base.length, 221, '81-6-304: 221 rows, $1,951 to $100,000');
is(JSON.stringify(row(D.base, 1951)), JSON.stringify([1951, 2000, 366, null, null, null, null, null]), '"1,951 - 2,000 366" (one child only)');
is(JSON.stringify(row(D.base, 2301)), JSON.stringify([2301, 2400, 420, 652, 756, 843, 927, null]), '"2,301 - 2,400 420 652 756 843 927"');
is(JSON.stringify(row(D.base, 7901)), JSON.stringify([7901, 8000, 915, 1442, 1642, 1831, 2014, 2192]), '$7,901-8,000 row');
is(JSON.stringify(row(D.base, 98001)), JSON.stringify([98001, 100000, 5908, 8356, 9751, 11139, 12313, 13472]), 'last row "98,001 - 100,000 5,908 8,356 9,751 11,139 12,313 13,472"');
is(D.low.length, 88, '81-6-305: 88 rows, $0 to $2,450');
is(JSON.stringify(row(D.low, 0)), JSON.stringify([0, 50, 30, 30, 30, 30, 30, 30]), '"0- 50 30 30 30 30 30 30"');
is(JSON.stringify(row(D.low, 751)), JSON.stringify([751, 1256, 60, 111, 151, 181, 201, 211]), '"751 - 1,256 60 111 151 181 201 211"');
is(JSON.stringify(row(D.low, 1961)), JSON.stringify([1961, 1970, null, 471, 549, 608, 647, 667]), '1,961-1,970: no one-child amount');
is(JSON.stringify(row(D.low, 2401)), JSON.stringify([2401, 2450, null, null, null, null, null, 1008]), '"2,401 - 2,450 ... 1,008" (six children only)');
is(D.minimum, 30, '81-6-205(5) "may not be less than $30"'); is(D.jointMin, 111, 'joint: at least 111 overnights (1020.5FA)');
is(D.joint1.join(), '110,130,27', '81-6-206(4)(a) "over 110 and under 131 ... by .0027"'); is(D.joint2.join(), '130,84', '(4)(c) "over 130 ... by .0084"');
is(D.top, 100000, 'table top'); is(D.lowTop, 2450, 'low income table top'); is(D.maxKids, 6, '"up to six children"');

// ---------- The 45 official calculator runs ----------
const readme = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'utah', 'README.md'), 'utf8');
const runs = require('../fixtures/tools-data/ut.json').runs;
is(runs.length, 45, '45 saved runs');
const tenths = (p) => Math.round(p * 10);
for (const swap of [false, true]) {
  for (const r of runs) {
    if (!swap) {
      const pdf = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'utah', 'official-calculator-runs', r.id + '.pdf'));
      const h = crypto.createHash('sha1').update(pdf).digest('hex');
      is(h, r.sha1, `${r.id} PDF SHA-1`);
      const line = readme.split(/\r?\n/).find((l) => l.startsWith('| `' + r.id + '` |'));
      n++; assert.ok(line && line.includes(h), `${r.id}: README row with the SHA-1`);
    }
    const x = r.in, A = swap ? 'O' : 'Y', B = swap ? 'Y' : 'O', P = (p) => (p === 'P1' ? A : p === 'P2' ? B : null);
    const i = { kids: x.n };
    i['inc' + A] = x.p1; i['inc' + B] = x.p2; i['cs' + A] = x.cs1 || 0; i['cs' + B] = x.cs2 || 0; i['al' + A] = x.al1 || 0; i['al' + B] = x.al2 || 0;
    i['oc' + A] = x.oc1 || 0; i['oc' + B] = x.oc2 || 0; i['ocInc' + A] = x.spouse1 || 0; i['ocInc' + B] = x.spouse2 || 0;
    if (r.kind === 'split') { i.arr = 'split'; i.kidsY = swap ? x.split2 : x.split1; }
    else i.nightsY = r.kind === 'joint' ? (swap ? x.on2 : x.on1) : 0;
    const o = calc(i), tag = `${r.id}${swap ? ' (roles swapped)' : ''}`;
    is(o.agi[A], r.agi[0], `${tag} line 3 P1`); is(o.agi[B], r.agi[1], `${tag} line 3 P2`);
    is(o.bcso, r.bcso, `${tag} base combined obligation`);
    is(o.share ? o.share[A] : 0, tenths(r.pct[0]), `${tag} P1 share`); is(o.share ? o.share[B] : 0, tenths(r.pct[1]), `${tag} P2 share`);
    is(o.line6[A], Math.round(r.line6[0] * 100), `${tag} line 6 P1`); is(o.line6[B], Math.round(r.line6[1] * 100), `${tag} line 6 P2`);
    if (r.kind === 'sole') {
      is(o.type, 'sole', `${tag} sole worksheet`);
      is(o.line7[A].value, r.line7[0], `${tag} line 7 P1 = calculator ${r.line7[0]}`);
      is(o.line7[B].value, r.line7[1], `${tag} line 7 P2 = calculator ${r.line7[1]}`);
      if (r.line2d) { is(o.oc[A] ? o.oc[A].line7 : 0, r.line2d[0], `${tag} line 2d P1`); is(o.oc[B] ? o.oc[B].line7 : 0, r.line2d[1], `${tag} line 2d P2`); }
    } else if (r.kind === 'joint') {
      is(o.type, 'joint', `${tag} joint worksheet`);
      is(o.lesser, P(r.lesser), `${tag} fewer overnights`);
      is(o.l8b, Math.round(r.l8b * 100), `${tag} line 8b`); is(o.l8c, Math.round(r.l8c * 100), `${tag} line 8c`);
      is(o.l9b, Math.round(r.l9b * 100), `${tag} line 9b`);
      if (r.l9b) is(o.l9c, Math.round(r.l9c * 100), `${tag} line 9c`);
      is(o.amount, r.award, `${tag} line 10 = calculator ${r.award}`);
      if (!(r.id === 'J12')) is(o.payer, P(r.payer), `${tag} payer`);
    } else {
      is(o.type, 'split', `${tag} split worksheet`);
      is(o.kidShare[A], tenths(r.pctKids[0]), `${tag} P1 percentage of children`);
      is(o.ob[A], Math.round(r.ob[0] * 100), `${tag} line 8`); is(o.ob[B], Math.round(r.ob[1] * 100), `${tag} line 9`);
      is(o.amount, r.award, `${tag} line 10 = calculator ${r.award}`);
      is(o.payer, P(r.payer), `${tag} payer`);
    }
  }
}
// J12 (4,000 / 4,000, 182 / 183 entered as such): the parent with 182 pays $8; it is a plain 182/183 schedule, so we do the same
is(calc({ incY: 4000, incO: 4000, nightsY: 182 }).payer, 'Y', 'J12: entered 182 / 183, the parent with 182 pays');

// ---------- Hand-worked cases ----------
// Default form: J01 with you = Parent 1: $3,000 / $5,000, 2 children, 150 overnights with you -> $221, you pay.
let r = calc({ incY: 3000, incO: 5000, kids: 2, nightsY: 150 });
is(r.amount, 221, 'default J01 $221'); is(r.payer, 'Y', 'default: you pay');
// 110 overnights: sole custody (joint needs 111). You pay line 7: 37.5% of 1,442 = 540.75 -> $541.
r = calc({ incY: 3000, incO: 5000, kids: 2, nightsY: 110 });
is(r.type, 'sole', '110 overnights: sole'); is(r.amount, 541, '110: line 7 $541'); is(r.payer, 'Y', '110: you pay');
// 255 with you (110 with the other parent): sole, the other parent pays 62.5% of 1,442 = 901.25 -> $901.
r = calc({ incY: 3000, incO: 5000, kids: 2, nightsY: 255 });
is(r.type, 'sole', '255: sole'); is(r.payer, 'O', '255: other parent pays'); is(r.amount, 901, '255: $901');
// 254 with you: joint, the other parent has 111: 901.25 - 1 x .0027 x 1,442 (3.89) = 897.36 -> $897.
r = calc({ incY: 3000, incO: 5000, kids: 2, nightsY: 254 });
is(r.type, 'joint', '254: joint'); is(r.amount, 897, '254: $897'); is(r.payer, 'O', '254: other parent pays');
// Equal schedule (182.5): the lower-income parent (you, $3,000) counts 183, the other parent 182 and is worked:
// 901.25 - 20 x .0027 x 1,442 (77.87) - 52 x .0084 x 1,442 (.4368 -> 629.87) = 193.51 -> $194, other parent pays (as J05).
r = calc({ incY: 3000, incO: 5000, kids: 2, nightsY: 182.5 });
is(r.lesser, 'O', '182.5: the higher earner counts 182'); is(r.amount, 194, '182.5: $194'); is(r.payer, 'O', '182.5: other parent pays');
// Equal schedule, equal incomes $4,000 / $4,000, 1 child: 457.50 - 49.41 - 399.67 = 8.42 -> $8; no payer named.
r = calc({ incY: 4000, incO: 4000, nightsY: 182.5 });
is(r.amount, 8, 'equal schedule, equal incomes: $8'); is(r.payerUnknown, true, 'payer not named');
// Low income, sole: you $1,500 / $4,000, 1 child: 5,500 row 710; 27.3% -> 193.83 -> 194; table 1,491-1,500 one child 134 -> $134.
r = calc({ incY: 1500, incO: 4000 });
is(r.amount, 134, 'low income $134'); is(r.rule, 'low', 'low income table, lesser');
// Low income boundary: $2,450 is in the table, $2,451 is not. $2,450 / $2,451, 6 children: 4,901 row (4,901-5,000) 1,803;
// 50% / 50% -> 901.50 -> 902; low income 2,401-2,450 six children 1,008 > 902 -> $902 (S20); $2,451: no table -> $902.
r = calc({ incY: 2450, incO: 2451, kids: 6 });
is(r.line7.Y.lowAmount, 1008, '$2,450: low income table 1,008'); is(r.line7.O.lowAmount, null, '$2,451: above the low income table');
is(r.line7.Y.value, 902, '$2,450: $902'); is(r.line7.O.value, 902, '$2,451: $902');
// Zero incomes: both $0 -> base $0, low income table 0-50 = $30, shares "—".
r = calc({ incY: 0, incO: 0, kids: 3 });
is(r.amount, 30, '0 / 0 sole: $30'); is(r.share, null, '0 / 0: no shares'); is(r.payer, 'Y', '0 / 0: you pay');
r = calc({ incY: 0, incO: 0, kids: 3, nightsY: 150 });
is(r.type, 'joint', '0 / 0 joint'); is(r.amount, 0, '0 / 0 joint: $0 (81-6-206(2))'); is(r.payer, null, 'no payer');
r = calc({ incY: 0, incO: 0, kids: 2, arr: 'split', kidsY: 1 });
is(r.amount, 0, '0 / 0 split: $0'); is(r.payer, null, 'split no payer');
// One parent $0: you $0, other $5,000, 2 children: your share 0% -> $0; low income table 0-50 two children 30 -> $30 (S17 swapped).
r = calc({ incY: 0, incO: 5000, kids: 2 });
is(r.amount, 30, 'you $0: $30');
// Deductions larger than income: you $1,000 with $1,500 support ordered -> adjusted $0 (S18).
r = calc({ incY: 1000, incO: 3000, csY: 1500 });
is(r.agi.Y, 0, 'adjusted $0'); is(r.flags.includes('negativeY'), true, 'negative flag'); is(r.amount, 30, 'deductions > income: $30');
// Above the table: $60,000 / $50,000, 2 children: top row 8,356; 54.5% -> 4,554.02 -> $4,554 (S11).
r = calc({ incY: 60000, incO: 50000, kids: 2 });
is(r.above, true, 'above the table'); is(r.amount, 4554, 'above: $4,554 at least');
r = calc({ incY: 1e9, incO: 1e9, kids: 6 });
is(r.above, true, '1e9 above'); is(r.amount, 6736, '1e9: 50% of 13,472 = $6,736');
// Add-ons: sole, you pay $541 (S01). Other parent pays $600 child care -> you owe half, $300 -> $841.
r = calc({ incY: 3000, incO: 5000, kids: 2, careO: 600 });
eq(r.total, 841, 'add-ons: 541 + 300'); is(r.totalPayer, 'Y', 'you pay');
// You pay $1,500 child care: the other parent owes $750 -> 541 - 750 = -209 -> the other parent pays $209, never a negative amount.
r = calc({ incY: 3000, incO: 5000, kids: 2, careY: 1500 });
eq(r.total, 209, 'add-ons: 541 - 750'); is(r.totalPayer, 'O', 'other parent pays');
// Premium halves to the cent: other parent pays $125.25 -> half $62.63 (rounded up) -> 541 + 62.63 = 603.63.
r = calc({ incY: 3000, incO: 5000, kids: 2, insO: 125.25 });
eq(r.total, 603.63, 'premium half to the cent');
// Split with all children in one home: flagged.
r = calc({ incY: 4000, incO: 3000, kids: 2, arr: 'split', kidsY: 0 });
is(r.flags.includes('splitNotSplit'), true, 'split with 0 children here: flagged');
// Other children: you $3,000 with 1 child at home whose other parent earns $2,000 (S21): 5,000 row 668; 60% -> 400.80 -> $401.
r = calc({ incY: 3000, incO: 5000, kids: 2, ocY: 1, ocIncY: 2000 });
is(r.oc.Y.line7, 401, 'other children worksheet $401'); is(r.agi.Y, 2599, 'adjusted 2,599'); is(r.amount, 489, 'S21: $489');
// Other children, with their other parent's income after earlier-ordered support (form 1023FA lines 2b-2c; review 12 M3):
// you $3,000 + other parent of that child $2,000 - $500 support = $1,500: combined 4,500 row (4,401-4,500) one child 624;
// your share 3,000 / 4,500 = 66.7% -> 624 x .667 = 416.21 -> $416 on line 2d. Main worksheet, 2 children, 150 overnights:
// 3,000 - 416 = 2,584; combined 7,584 row (7,501-7,600) 1,429; 2,584 / 7,584 = 34.07% -> 34.1% -> 487.29;
// 1,429 x .054 = 77.17; 1,429 x .168 = 240.07; 487.29 - 77.17 - 240.07 = 170.05 -> $170, you pay.
r = calc({ incY: 3000, incO: 5000, kids: 2, nightsY: 150, ocY: 1, ocIncY: 1500 });
is(r.oc.Y.line7, 416, '1023FA line 7 $416'); is(r.agi.Y, 2584, 'adjusted 2,584'); is(r.amount, 170, 'award $170'); is(r.payer, 'Y', 'you pay');
// The $30 minimum on the other children worksheet (1023.5FA line 7 "may not be less than $30"): you $200, their other parent $0,
// 1 child: combined $200, no table amount -> low income table 151-750 one child $30.
is(ut.otherChildren(200, 0, 1).line7, 30, 'other children worksheet: $30 minimum');
// Blank income: no result.
is(calc({ incY: '', incO: 3000 }).error, 'income', 'blank income');
// Row lookup at the boundaries: combined 2,000 -> 366 (1,951-2,000); 2,001 -> 385; 1,950 -> $0.
is(ut.base(2000, 1).amount, 366, '2,000 -> 366'); is(ut.base(2001, 1).amount, 385, '2,001 -> 385'); is(ut.base(1950, 1).amount, 0, '1,950 -> $0');
is(ut.base(2250, 4).amount, 0, '2,250, 4 children: empty cell -> $0');
// Shares: 247 / 1,753 -> 12.35% / 87.65%: the smaller rounded up, 12.4% / 87.6% (S24); swapped the same.
is(ut.shares(247, 1753).join(), '124,876', '12.4 / 87.6'); is(ut.shares(1753, 247).join(), '876,124', 'swapped');

console.log(`ok: ${n} checks passed`);
