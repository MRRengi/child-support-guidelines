// Ported from supportkept.com tests/calc.test.js (its ca section) at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Unit tests for the calculators. Run: node tests/calc.test.js
// Expected values come from the primary sources cited on each page (statute text, official schedules, worksheets and
// tax tables) or are worked by hand from that text, step by step, in the comments. Never from our own code's output.
const assert = require('assert');
const c = require('../../dist/index.cjs').helpers;
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }

// ---------- California, Cal. Fam. Code §4055 (operative September 1, 2024) ----------
const ca = require('../../dist/index.cjs').engine('ca');
// The statute's own example, §4055(b)(3): H% 20%, TN $1,000 -> K = (1 + 0.20) x (0.165 + 1,000/82,857), "or 0.21";
// and H% 80% gives the same K, (2 - 0.80) x the same fraction.
eq(1.2 * ca.kFraction(1000), 0.21, 'CA statute K example, H% 20%', 0.005);
let k = ca.calc({ netA: 600, netB: 400, kids: 1, timeA: 20 });
eq(k.K, 1.2 * (0.165 + 1000 / 82857), 'CA K, H% 20%', 1e-12);
k = ca.calc({ netA: 600, netB: 400, kids: 1, timeA: 80 });
eq(k.K, 1.2 * (0.165 + 1000 / 82857), 'CA K, H% 80%', 1e-12);
// Judicial Council, Invitation to Comment SP26-01, Exhibit 23: HN $6,000, LN $4,000, TN $10,000, H% 20%:
// K = 0.25 x 1.2 = 0.30; CS = 0.30 x [6,000 - 0.20 x 10,000] = $1,200
let cr = ca.calc({ netA: 6000, netB: 4000, kids: 1, timeA: 20 });
eq(cr.K, 0.30, 'CA SP26-01 K'); eq(cr.basic, 1200, 'CA SP26-01 example: $1,200'); is(cr.payer, 'A', 'CA high earner pays');
// SP26-01, Exhibit 24, low-income adjustment: obligor net $2,500, other parent $0, no timesharing ->
// CS = (0.165 + 2,500/82,857) x 2,500 = $487.93 ("$488"); reduced by up to 487.93 x 429/2,929 = $71.46 ("$71")
// to 487.93 x 2,500/2,929 = $416.47 (the Judicial Council rounds each step: "$417").
cr = ca.calc({ netA: 2500, netB: 0, kids: 1, timeA: 0 });
eq(cr.raw, 487.93, 'CA SP26-01 LIA example: CS $488', 0.01);
eq(cr.lia.maxReduction, 71.46, 'CA LIA maximum reduction ($71)', 0.01);
eq(cr.basic, 416.47, 'CA LIA presumed (lowest) amount ($417 rounded)', 0.01);
// At the threshold exactly there is no adjustment ("less than"); at $0 net the order can be $0 (SP26-01).
is(ca.calc({ netA: 2929, netB: 0, kids: 1, timeA: 0 }).lia, undefined, 'CA no LIA at exactly $2,929');
// K brackets at their edges (§4055(b)(3)): 2,900 -> 0.165 + 2,900/82,857; 5,000 -> 0.131 + 5,000/42,149;
// 10,000 -> 0.25; 15,000 -> 0.10 + 1,499/15,000; 20,000 -> 0.12 + 1,200/20,000 = 0.18
eq(ca.kFraction(2900), 0.165 + 2900 / 82857, 'CA K at 2,900', 1e-12);
eq(ca.kFraction(5000), 0.131 + 5000 / 42149, 'CA K at 5,000', 1e-12);
eq(ca.kFraction(10000), 0.25, 'CA K at 10,000', 1e-12);
eq(ca.kFraction(15000), 0.10 + 1499 / 15000, 'CA K at 15,000', 1e-12);
eq(ca.kFraction(20000), 0.18, 'CA K at 20,000', 1e-12);
// Time over 50%: factor 2 - H%. High earner with 60%: HN 6,000, TN 10,000 -> K = 0.25 x 1.4 = 0.35;
// CS = 0.35 x (6,000 - 6,000) = 0. With 70%: 0.25 x 1.3 x (6,000 - 7,000) = -325 -> the low earner pays $325.
cr = ca.calc({ netA: 6000, netB: 4000, kids: 1, timeA: 60 });
is(cr.payer, null, 'CA 60% time, 60% income: no support');
cr = ca.calc({ netA: 6000, netB: 4000, kids: 1, timeA: 70 });
is(cr.payer, 'B', 'CA negative result: low earner pays'); eq(cr.basic, 325, 'CA negative result amount');
// §4055(b)(4) multipliers: SP26-01 family with 3 children -> 1,200 x 2 = 2,400; 6 children x 2.625 (the statute,
// not the 2.65 misprinted in SP26-01) = 3,150; 10 children x 2.86 = 3,432
eq(ca.calc({ netA: 6000, netB: 4000, kids: 3, timeA: 20 }).basic, 2400, 'CA 3 children x 2');
eq(ca.calc({ netA: 6000, netB: 4000, kids: 6, timeA: 20 }).basic, 3150, 'CA 6 children x 2.625');
eq(ca.calc({ netA: 6000, netB: 4000, kids: 10, timeA: 20 }).basic, 3432, 'CA 10 children x 2.86');
// §4061: add-ons in proportion to net income, the payer's reduced by basic support. SP26-01 family, child care $500
// paid by B: A's adjusted 6,000 - 1,200 = 4,800, B 4,000 -> A's share 4,800/8,800 = 54.545%; A owes B $272.73
cr = ca.calc({ netA: 6000, netB: 4000, kids: 1, timeA: 20, care: 500, careBy: 'B' });
eq(cr.addons.shareA, 4800 / 8800, 'CA add-on share', 1e-12); eq(cr.addons.owedA, 272.73, 'CA add-on owed');
eq(cr.total, 1472.73, 'CA basic + add-on reimbursement'); is(cr.totalPayer, 'A', 'CA total payer');

console.log(`ok: ${n} checks passed`);
