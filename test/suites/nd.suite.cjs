// Ported from supportkept.com tests/nd.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// North Dakota calculator tests. Run: node tests/nd.test.js
// Sources (sources/north-dakota/, see its README; ndlegis.gov and hhs.nd.gov time out from here, so every file is a labelled
// Internet Archive capture of the official URL): N.D. Admin. Code chapter 75-02-04.1 (amended effective July 1, 2023; the
// schedule of 75-02-04.1-10 amended effective January 1, 2019), the Department of Health and Human Services' Guidelines
// Calculator workbook (its formulas give the rounding conventions where the rule is silent; it runs only with macros, so it
// was read, not run) and the Department's Informational Communications IC-CO-15-01 (the one numbered example, below under
// OFFICIAL EXAMPLE) and IC-CO-00-09 (extended parenting time before the split custody offset). The rule prints no numeric
// example. Every other expected value is worked by hand in the comments from the rule's words and the schedule, never
// taken from this code's output.
const assert = require('assert');
const nd = require('../../dist/index.cjs').engine('nd');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = nd.data;
const calc = (o) => nd.calc(Object.assign({ kids: 1, mode: 'gross', care: 'O', incY: 0, incO: 0 }, o));
const net = (o) => calc(Object.assign({ mode: 'net' }, o));

// ---------- Data (read from the rule and the workbook by tools/fetch_nd.py) ----------
is(D.rows.length, 243, '-10: rows "800 or less", 900, ..., 24900, "25000 or more"');
is(JSON.stringify(D.rows[0]), '[800,0,0,0,0,0,0]', '-10 "800 or less 0 0 0 0 0 0"');
is(JSON.stringify(D.rows[1]), '[900,90,126,171,198,234,261]', '-10 "900 90 126 171 198 234 261"');
is(JSON.stringify(D.rows[242]), '[25000,3500,4250,5000,5500,6000,6500]', '-10 "25000 or more 3500 4250 5000 5500 6000 6500"');
is(JSON.stringify(D.rows[(4100 - 800) / 100]), '[4100,764,1159,1383,1539,1658,1752]', '-10 row 4100');
is(D.tax.std + '/' + D.tax.ssBase + '/' + D.tax.stateRate, '15750/176100/0.11', 'workbook Rates G5, G17, O18 (2025 IRS figures; -01(6)(b) 11%)');
is(D.ext.over + '/' + D.ext.factor, '100/0.32', '-08.1(1) "exceed an annual total of one hundred overnights"; (2)(c) ".32"');

// ---------- The schedule and the $100 rounding (-02(5), -10) ----------
is(nd.row(849), 800, '$849 rounds down to $800'); is(nd.row(850), 900, '$850 ("fifty dollars or more") rounds up to $900');
is(nd.schedule(849, 1).amount, 0, '"800 or less": $0'); is(nd.schedule(850, 1).amount, 90, '$900 row, one child: $90');
is(nd.schedule(0, 3).amount, 0, '$0 income: $0 for any number of children');
is(nd.schedule(4148, 1).amount, 764, '$4,148 -> row 4100 -> $764');
is(nd.schedule(24949, 1).amount, 3491, '$24,949 -> row 24900 -> $3,491');
is(nd.schedule(24950, 1).amount, 3500, '$24,950 -> "25000 or more" -> $3,500');
is(nd.schedule(80000, 6).amount, 6500, 'far above: the last row, six or more');
is(nd.schedule(4100, 9).amount, 1752, 'nine children use the six-or-more column');

// ---------- Net income from gross (-01(6), the workbook's Schedule 1) ----------
// $5,000 a month: $60,000 a year; taxable $60,000 - $15,750 = $44,250; tax-table row $44,250-$44,300, midpoint $44,275:
// $1,192.50 + 12% x ($44,275 - $11,925) = $5,074.50 -> $5,075; state 11% = $558.25 -> $558; FICA 7.65% = $4,590;
// net $60,000 - $5,075 - $558 - $4,590 = $49,777 / 12 = $4,148.08 -> $4,148 -> row 4100 -> one child $764.
let q = nd.netIncome({ inc: 5000, mode: 'gross' });
is(q.fed, 5075, '$5,000 federal'); is(q.state, 558, 'state'); is(q.fica, 4590, 'FICA'); is(q.net, 4148, 'net');
let r = calc({ incY: 5000, incO: 3000, nightsY: 73 });
is(r.amount, 764, 'one-child table family: $764'); is(r.payer, 'Y', 'you pay');
is(calc({ incY: 5000, incO: 9000 }).amount, 764, 'the other parent\'s income does not change the amount');
// $10,000 a month: taxable $104,250 (over $100,000: the rate schedule): $1,192.50 + $4,386 + $12,072.50 + 24% x $900 =
// $17,867; state $1,965.37 -> $1,965; FICA $9,180; net $120,000 - $29,012 = $90,988 / 12 = $7,582.33 -> $7,582 -> row 7600:
// one child $1,319.
q = nd.netIncome({ inc: 10000, mode: 'gross' });
is(q.fed, 17867, '$10,000 federal'); is(q.net, 7582, '$10,000 net'); is(calc({ incY: 10000 }).amount, 1319, '$10,000: $1,319');
// $25,000 a month: taxable $284,250: $57,231 to $250,525 + 35% x $33,725 = $69,034.75 -> $69,035; state $7,593.85 -> $7,594;
// FICA $176,100 x 6.2% + $300,000 x 1.45% + $100,000 x 0.9% = $16,168.20 -> $16,168; net $207,203 / 12 = $17,266.92 ->
// $17,267 -> row 17300 -> one child $2,688.
q = nd.netIncome({ inc: 25000, mode: 'gross' });
is(q.fed, 69035, '$25,000 federal'); is(q.fica, 16168, 'FICA with the wage base and 0.9%'); is(q.net, 17267, 'net');
is(calc({ incY: 25000 }).amount, 2688, '$25,000 gross: $2,688');
// Small incomes: $1,000 a month, taxable $12,000 - $15,750 < 0 -> $0 tax; FICA $918; net $11,082 / 12 = $923.50 -> $924 ->
// row 900 -> $90.
q = nd.netIncome({ inc: 1000, mode: 'gross' });
is(q.fed, 0, '$1,000 no federal tax'); is(q.net, 924, '$923.50 rounds up to $924'); is(calc({ incY: 1000 }).amount, 90, '$90');
// Deductions: $5,000 gross with $200 a month insurance for the children: $49,777 - $2,400 = $47,377 / 12 = $3,948.08 ->
// $3,948 -> row 3900 -> $733.
is(calc({ incY: 5000, insY: 200 }).amount, 733, 'insurance share deducted: $733');
is(calc({ incY: 1000, duesY: 2000 }).flags.includes('negativeY'), true, 'deductions over income: flagged, net $0');
is(calc({ incY: 1000, duesY: 2000 }).amount, 0, 'deductions over income: $0');
is(net({ incY: 4148.4 }).net.Y, 4148, 'net mode: to the dollar');

// ---------- Zero incomes ----------
r = calc({ incY: 0, incO: 0 });
is(r.amount, 0, 'both $0: $0'); is(r.payer, null, 'nobody pays');
is(calc({ incY: '', incO: 0 }).error, 'income', 'blank income asks for input');

// ---------- Extended parenting time (-08.1), steps rounded as the workbook's Schedule D ----------
// $764, 100 overnights: not over 100 -> $764.
is(calc({ incY: 5000, nightsY: 100 }).amount, 764, '100 overnights: no adjustment');
// 101: .32 x 101 = 32.32 -> 32; (365 - 32) / 365 = 0.912 -> 0.91; $764.00 x 0.91 = $695.24 -> $695.
r = calc({ incY: 5000, nightsY: 101 });
is(r.amount, 695, '101 overnights: $695'); is(r.p.Y.ob.ext.frac, 0.91, 'fraction 0.91');
// Two children, net $4,148: $1,159; 120 nights: $579.50 a child; 38.4 -> 38; 327/365 = 0.8959 -> 0.90; $521.55 x 2 = $1,043.10
// -> $1,043.
is(calc({ incY: 5000, kids: 2, nightsY: 120 }).amount, 1043, 'two children, 120 nights: $1,043');
// Three children, net $4,000 (net mode): $1,349; $449.666 -> $449.67; 182 nights: 58.24 -> 58; 307/365 = 0.841 -> 0.84;
// $449.67 x 0.84 = $377.7228 -> $377.72 x 3 = $1,133.16 -> $1,133 (exact: $1,349 x 306.76 / 365 = $1,133.75).
r = net({ incY: 4000, kids: 3, nightsY: 182 });
is(r.amount, 1133, 'three children, 182 nights: $1,133'); eq(r.p.Y.ob.ext.exact, 1349 * (365 - 182 * 0.32) / 365, 'exact figure shown');
is(net({ incY: 4000, kids: 3, nightsY: 250 }).flags.includes('nightsCapped'), true, 'more than 182: capped, flagged');
// The other parent pays, overnights with the other parent count.
is(net({ incO: 4000, kids: 3, care: 'Y', nightsO: 182, nightsY: 300 }).amount, 1133, 'roles swapped: $1,133');

// ---------- Multiple families (-06, -06.1) ----------
// Net $4,148, one child here, one child at home, two children in another family: home $764 (-06), other family $1,159,
// this case $764 (step 3); reduced $4,148 - $764 - $1,159 = $2,225 -> row 2200 -> $463 (step 4); ($764 + $463) / 2 = $613.50
// -> $614.
r = calc({ incY: 5000, homeY: 1, fam1Y: 2 });
is(r.amount, 614, 'multiple families: $614'); is(r.p.Y.ob.mf.reduced, 2225, 'reduced net $2,225');
// Two other families: net $4,148, two children here ($1,159); families of 1 ($764) and 3 ($1,383): reduced $2,001 -> row
// 2000, two children $562; ($1,159 + $562) / 2 = $860.50 -> $861.
is(calc({ incY: 5000, kids: 2, fam1Y: 1, fam2Y: 3 }).amount, 861, 'two other families: $861');
// The $1 floor of (4)(c): net $1,000, one child ($140), another family of three ($232): reduced $768 -> row 800 -> $0 ->
// counts as $1; ($140 + $1) / 2 = $70.50 -> $71. The workbook leaves the floor out: ($140 + $0) / 2 = $70.
r = net({ incY: 1000, fam1Y: 3 });
is(r.amount, 71, '(4)(c) floor: $71'); is(r.calcNoFloor, 70, 'workbook figure without the floor: $70');
// Multiple families before extended parenting time (-06.1(5)(b)): net $4,148, one child, one at home: reduced $3,384 ->
// row 3400 -> $653; ($764 + $653) / 2 = $708.50 -> $709; 101 nights: $709 x 0.91 = $645.19 -> $645.
is(calc({ incY: 5000, homeY: 1, nightsY: 101 }).amount, 645, 'multiple families then extended parenting time: $645');

// ---------- Split custody (-03) and equal residential responsibility (-08.2) ----------
// Net $4,100 and $2,000, three children, one with you: you owe for two ($1,159), the other parent for one ($431): $728.
r = net({ incY: 4100, incO: 2000, kids: 3, care: 'split', splitY: 1 });
is(r.amount, 728, 'split: $728'); is(r.payer, 'Y', 'you pay');
r = net({ incY: 2000, incO: 4100, kids: 3, care: 'split', splitY: 2 });
is(r.amount, 728, 'split, roles swapped: $728'); is(r.payer, 'O', 'the other parent pays');
// Split with extended parenting time (IC-CO-00-09: "The extended visitation adjustment ... must be completed prior to the
// split custody calculation"): you have 120 court-ordered overnights with the two children living with the other parent:
// $1,159 -> $579.50 a child x 0.90 = $521.55 x 2 = $1,043.10 -> $1,043; less the other parent's $431: $612.
r = net({ incY: 4100, incO: 2000, kids: 3, care: 'split', splitY: 1, nightsY: 120 });
is(r.amount, 612, 'split with extended time: $612'); is(r.payer, 'Y', 'you pay');
r = net({ incY: 2000, incO: 4100, kids: 3, care: 'split', splitY: 2, nightsO: 120 });
is(r.amount, 612, 'split with extended time, roles swapped: $612'); is(r.payer, 'O', 'the other parent pays');
// Equal: two children, $4,100 -> $1,159, $2,000 -> $562: $597.
r = net({ incY: 4100, incO: 2000, kids: 2, care: 'equal' });
is(r.amount, 597, 'equal: $597'); is(r.payer, 'Y', 'you pay');
is(net({ incY: 3000, incO: 3000, kids: 2, care: 'equal' }).payer, null, 'equal incomes, equal time: nobody pays');
is(net({ incY: 4100, incO: 2000, kids: 2, care: 'equal', nightsY: 150 }).p.Y.ob.ext, undefined, 'no extended time with equal responsibility');
is(net({ incY: 4100, incO: 2000, kids: 1, care: 'split', splitY: 1 }).care, 'Y', 'split with one child: basic, child with you');

// ---------- OFFICIAL EXAMPLE: the Department's IC-CO-15-01 (equal residential responsibility for some children) ----------
// "Mom has net income of $2,400 per month and Dad has net income of $3,200 per month." Equal time for two children, Mom
// primary for the third: "Mom owes Dad $676 per month for two children. Dad owes Mom $1,075 per month for three children.
// ... Dad paying the difference of $399 per month." The page can't enter this mix; the engine's obligation() can.
is(nd.obligation(2400, 2, null, null).amount, 676, 'IC-CO-15-01: Mom $676 for two children');
is(nd.obligation(3200, 3, null, null).amount, 1075, 'IC-CO-15-01: Dad $1,075 for three children');
is(nd.obligation(3200, 3, null, null).amount - nd.obligation(2400, 2, null, null).amount, 399, 'IC-CO-15-01: Dad pays $399');

// ---------- Role swap and monotonicity ----------
for (let k = 0; k < 300; k++) {
  const a = Math.round(Math.random() * 20000), b = Math.round(Math.random() * 20000), kids = 1 + Math.floor(Math.random() * 7);
  const nights = Math.floor(Math.random() * 183), mode = k % 2 ? 'gross' : 'net';
  const r1 = nd.calc({ incY: a, incO: b, mode, kids, care: 'O', nightsY: nights, homeY: k % 3, fam1Y: k % 4 });
  const r2 = nd.calc({ incY: b, incO: a, mode, kids, care: 'Y', nightsO: nights, homeO: k % 3, fam1O: k % 4 });
  is(r1.amount, r2.amount, `role swap ${a}/${b}/${kids}`);
  const s = 1 + Math.floor(Math.random() * (kids)), care = k % 2 ? 'split' : 'equal';
  const nA = Math.floor(Math.random() * 183), nB = Math.floor(Math.random() * 183);
  const r3 = nd.calc({ incY: a, incO: b, mode, kids, care, splitY: s, nightsY: nA, nightsO: nB });
  const r4 = nd.calc({ incY: b, incO: a, mode, kids, care, splitY: kids - s, nightsY: nB, nightsO: nA });
  is(r3.amount, r4.amount, `${care} role swap`);
}
let fuzzBad = 0;
for (let k = 0; k < 5000; k++) {
  const o = { incY: Math.random() * 40000, incO: Math.random() * 40000, mode: k % 2 ? 'gross' : 'net', kids: 1 + Math.floor(Math.random() * 12),
    care: ['O', 'Y', 'equal', 'split'][k % 4], nightsY: Math.random() * 400, nightsO: Math.random() * 400, splitY: Math.floor(Math.random() * 12),
    homeY: k % 5, fam1Y: k % 3, fam2O: k % 2, insY: Math.random() * 500 };
  const x = nd.calc(o);
  if (!(Number.isFinite(x.amount) && x.amount >= 0 && Number.isInteger(x.amount))) fuzzBad++;
}
is(fuzzBad, 0, '5,000 random inputs: whole, finite, never negative');
// Multiple families, the two readings of -02(5). The headline follows the Department's workbook (Schedule C G41: the
// dollar net income less the other amounts read on the $100 row), which can lower support as income rises. Net $1,730
// (row 1700): home $384, other family (two) $476, step 3 $384; reduced $870 -> row 900 -> $90; ($384 + $90) / 2 = $237.
// Net $1,750 (row 1800): home $400, family $505; reduced $845 -> row 800 -> $0, counted as $1; ($400 + $1) / 2 = $200.50
// -> $201. With the net income rounded to its $100 row first ("In applying the child support guidelines, an obligor's
// monthly net income ... must be rounded"): $1,700 - $384 - $476 = $840 -> $0 -> $1; ($384 + $1) / 2 = $192.50 -> $193;
// $1,800 - $400 - $505 = $895 -> row 900 -> $90; ($400 + $90) / 2 = $245. Both are shown (the other on its own line).
let a1 = net({ incY: 1730, homeY: 1, fam1Y: 2 }), a2 = net({ incY: 1750, homeY: 1, fam1Y: 2 });
is(a1.amount, 237, 'multiple families, net $1,730: $237 (workbook reading)'); is(a1.altRowFirst, 193, 'row-first reading $193');
is(a2.amount, 201, 'net $1,750: $201 (workbook reading)'); is(a2.altRowFirst, 245, 'row-first reading $245');
is(calc({ incY: 5000, homeY: 1, fam1Y: 2 }).altRowFirst, undefined, '$4,148 example: both readings give $614');
// Sweep: 186 multiple-family setups (1-6 children; 0-3 at home; one or two other families), net $0-$30,000 every $25 (every
// $50 rounding point): the row-first figure (or the headline where they agree) never falls as income rises, and wherever
// the headline falls the other reading is shown at that income or the one before.
{
  let altDrops = 0, unshown = 0, drops = 0;
  for (let kids = 1; kids <= 6; kids++) for (let home = 0; home <= 3; home++) for (const f of [[1], [2], [3], [1, 1], [2, 2], [3, 3], [1, 3], [0]]) {
    if (home === 0 && f[0] === 0) continue;
    let pH = -1, pA = -1, pR = null;
    for (let x = 0; x <= 30000; x += 25) {
      const r = nd.calc({ incY: x, incO: 0, mode: 'net', kids, care: 'O', homeY: home, fam1Y: f[0], fam2Y: f[1] || 0 });
      const a = r.altRowFirst !== undefined ? r.altRowFirst : r.amount;
      if (r.amount < pH) { drops++; if (r.altRowFirst === undefined && pR.altRowFirst === undefined) unshown++; }
      if (a < pA) altDrops++;
      pH = r.amount; pA = a; pR = r;
    }
  }
  is(altDrops, 0, 'row-first reading never falls'); is(unshown, 0, 'every headline drop shows the other reading');
  n++; assert.ok(drops > 0, 'the workbook reading does fall in places (shown with the other reading)');
}
for (const kids of [1, 2, 3, 6]) for (const extra of [{}, { nightsY: 101 }, { nightsY: 150 }, { nightsY: 182 }]) {
  let prev = -1;
  for (let g = 0; g <= 40000; g += 25) {
    const a = calc(Object.assign({ incY: g, kids }, extra)).amount;
    n++; assert.ok(a >= prev, `support fell as income rose: ${kids} children, ${JSON.stringify(extra)}, $${g}: ${a} < ${prev}`);
    prev = a;
  }
}

console.log(`ok: ${n} checks passed`);
