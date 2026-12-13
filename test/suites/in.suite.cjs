// Ported from supportkept.com tests/calc.test.js (its in section) at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Unit tests for the calculators. Run: node tests/calc.test.js
// Expected values come from the primary sources cited on each page (statute text, official schedules, worksheets and
// tax tables) or are worked by hand from that text, step by step, in the comments. Never from our own code's output.
const assert = require('assert');
const c = require('../../dist/index.cjs').helpers;
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }

// ---------- Indiana, Child Support Rules and Guidelines (effective January 1, 2024), weekly amounts ----------
const ind = require('../../dist/index.cjs').engine('in');
is(ind.data.schedule.length, 911, 'IN schedule rows $100-$9,200');
is(ind.data.schedule[0].join(' '), '100 12 18 22 24 25 27 29 31', 'IN first row');
is(ind.data.schedule[910].join(' '), '9200 745 1050 1208 1353 1488 1622 1752 1875', 'IN last row');
// Guideline 3C commentary example: prior-born child, other parent's income unknown, gross $400 -> 1 child $68.00, 2 children $88.00
is(ind.schedule(400, 1).amount, 68, 'IN G3C example: $400, 1 child = $68'); is(ind.schedule(400, 2).amount, 88, 'IN G3C example: $400, 2 children = $88');
// Guideline 6 official example: custodial $850, noncustodial $600, 3 children; overnights 56, 120 and 180 ->
// credits $28.95, $134.94 and $206.95 (CWAI $1,450 -> $444; NCP share 600/1,450 = 41.38%)
for (const [nights, credit] of [[56, 28.95], [120, 134.94], [180, 206.95]]) {
  const x = ind.calc({ incA: 600, incB: 850, kids: 3, nightsA: nights });
  is(x.ncp, 'A', 'IN NCP is the parent with fewer overnights');
  eq(x.pt.credit, credit, `IN G6 official example: ${nights} overnights credit $${credit}`);
}
eq((28.95 + 134.94 + 206.95) / 3, 123.61, 'IN G6 example average credit $123.61', 0.005);
// Table PT edges: 51 nights -> no credit; 52 -> 0.063/0.011
eq(ind.calc({ incA: 600, incB: 850, kids: 3, nightsA: 51 }).pt.credit, 0, 'IN 51 overnights: no credit');
eq(ind.ptFactors(52).total, 0.063, 'IN 52 overnights factor');
// Worksheet, by hand: father (NCP) $600, mother $850, 3 children, no overnights: line 6 = 41.38% x $444 = $183.73
eq(ind.calc({ incA: 600, incB: 850, kids: 3, nightsA: 0 }).amount, 183.73, 'IN worksheet line 6/8');
// With 120 overnights: 183.73 - 134.94 = $48.79
eq(ind.calc({ incA: 600, incB: 850, kids: 3, nightsA: 120 }).amount, 48.79, 'IN line 8 with parenting time credit');
// Father (NCP) $1,000, mother $500, 2 children, 98 overnights; mother pays child care $100/week, father pays the children's
// premium $30/week: CWAI 1,500 -> $360; line 5 = 360 + 100 + 30 = 490; father 66.67% -> 326.68; credit (96-100 nights:
// 0.253/0.158): 91.08 - 0.6667 x 56.88 (37.92) = 53.16; line 8 = 326.68 - 30 - 53.16 = $243.52
let ix = ind.calc({ incA: 1000, incB: 500, kids: 2, nightsA: 98, care: 100, careBy: 'B', health: 30, healthBy: 'A' });
eq(ix.line5, 490, 'IN line 5'); eq(ix.pt.credit, 53.16, 'IN credit at 98 overnights'); eq(ix.amount, 243.52, 'IN line 8 with add-ons');
// Equal time (Guideline 6: 181-183 overnights), mother pays controlled expenses, so father gets the credit:
// father $500, mother $1,500, 1 child, father 182 nights: CWAI 2,000 -> $274; father 25% -> 68.50; credit (181-183:
// 0.682/0.505): 186.87 - 0.25 x 138.37 (34.59) = 152.28; line 8 = -83.78 -> the mother pays the father $83.78
ix = ind.calc({ incA: 500, incB: 1500, kids: 1, nightsA: 182, controlled: 'B' });
is(ix.equal, true, 'IN equal time'); eq(ix.pt.credit, 152.28, 'IN equal-time credit'); is(ix.payer, 'B', 'IN custodial parent pays'); eq(ix.amount, 83.78, 'IN negative line 8');
// Nearest row (Guideline 3D): $1,454 -> $1,450 row; $1,456 -> $1,460 row
is(ind.schedule(1454, 3).row, 1450, 'IN nearest row down'); is(ind.schedule(1455, 3).row, 1460, 'IN midpoint rounds up (our convention)'); is(ind.schedule(1455, 3).tie.row, 1450, 'IN midpoint reports the lower row'); is(ind.schedule(1456, 3).row, 1460, 'IN nearest row up');
// Under $100 combined: case by case (Guideline 2); over $9,200: 8.1% of income for one child -> $10,000 x 8.1% = $810
is(ind.calc({ incA: 50, incB: 40, kids: 1, nightsA: 0 }).below, true, 'IN under $100 is case by case');
eq(ind.schedule(10000, 1).amount, 810, 'IN over $9,200, 1 child');
let neg = ind.calc({ incA: 500, incB: 2000, kids: 1, nightsA: 98 });
is(neg.payer, null, 'IN no order against the custodial parent'); eq(neg.amount, 0, 'IN negative line 8 outside equal time is $0'); is(neg.negative < 0, true, 'IN negative flagged');
// Shaded low-income cells: $600 with 1 child is shaded (to $660); $700 is not
is(ind.schedule(600, 1).shaded, true, 'IN shaded cell'); is(ind.schedule(700, 1).shaded, false, 'IN unshaded cell');

// Indiana Guideline 3C commentary: subsequent children credit $500 x .097 = $48.50 (2 children); custodial $300 x .065 = $19.50;
// prior-born child without an order, other parent's income unknown: $400 gross -> $68 (1 child) deducted
eq(ind.adjust(500, { later: 2 }).l1A, 48.5, 'IN G3C example: $500 x .097'); eq(ind.adjust(300, { later: 1 }).l1A, 19.5, 'IN G3C example: $300 x .065');
eq(ind.adjust(400, { priorKids: 1 }).l1C, 68, 'IN G3C example: $68 for one prior-born child'); eq(ind.adjust(400, { priorKids: 1 }).wai, 332, 'IN weekly adjusted income after 1C');
// Note 10: near-equal time (175 nights) - headline $0 but the amount the custodial parent would pay is reported:
// weekly $300 and $2,000, 1 child, 175 nights -> $139.10
let ne = ind.calc({ incA: 300, incB: 2000, kids: 1, nightsA: 175 });
eq(ne.amount, 0, 'IN 175 nights headline $0'); eq(-ne.negative, 139.10, 'IN 175 nights: custodial parent would pay $139.10 if near equal');

console.log(`ok: ${n} checks passed`);
