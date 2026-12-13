// Ported from supportkept.com tests/calc.test.js (its tx section) at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Unit tests for the calculators. Run: node tests/calc.test.js
// Expected values come from the primary sources cited on each page (statute text, official schedules, worksheets and
// tax tables) or are worked by hand from that text, step by step, in the comments. Never from our own code's output.
const assert = require('assert');
const c = require('../../dist/index.cjs').helpers;
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }

// ---------- Texas, Tex. Fam. Code ch. 154 and the OAG 2026 Tax Charts ----------
const tx = require('../../dist/index.cjs').engine('tx');
const TXD = require('../fixtures/tools-data/tx.json');
// Every row of both 2026 tax charts (parsed from the OAG PDF by tools/fetch_tx.py): our net income within 1 cent.
for (const [type, rows] of [['employed', TXD.employed], ['self', TXD.selfEmployed]]) {
  let exact = 0;
  is(rows.length > 150, true, `TX ${type} chart has its rows`);
  for (const row of rows) {
    const x = tx.netIncome(row.gross, type);
    eq(x.net, row.net, `TX ${type} chart row ${row.gross}`, 0.0101);
    if (Math.abs(x.net - row.net) < 0.005) exact++;
  }
  is(exact / rows.length > 0.97, true, `TX ${type}: at least 97% of rows exact to the cent (${exact}/${rows.length})`);
}
// The charts' own worked examples (footnotes, 2026 Tax Charts):
// employed $72,000 a year ($6,000/mo): income tax $7,010 a year = $584.17 a month; $132,000 ($11,000/mo): $1,701.17
eq(tx.netIncome(6000, 'employed').fit, 584.17, 'TX OAG example: employed $6,000 income tax');
eq(tx.netIncome(11000, 'employed').fit, 1701.17, 'TX OAG example: employed $11,000 income tax');
// $15,375 a month is the Social Security maximum: $953.25
eq(tx.netIncome(15375, 'employed').ss, 953.25, 'TX OAG: maximum monthly Social Security tax');
// self-employed $72,000 ($6,000/mo): SS $687.08, Medicare $160.69, income tax $490.91 a month
let se = tx.netIncome(6000, 'self');
eq(se.ss, 687.08, 'TX OAG example: self-employed SS'); eq(se.medicare, 160.69, 'TX OAG example: self-employed Medicare'); eq(se.fit, 490.91, 'TX OAG example: self-employed income tax');
// self-employed $201,600 ($16,800/mo): SS capped at $1,906.50; Medicare $449.93
se = tx.netIncome(16800, 'self');
eq(se.ss, 1906.5, 'TX OAG example: self-employed SS at the base'); eq(se.medicare, 449.93, 'TX OAG example: self-employed Medicare at $16,800');
// The minimum-wage row ($1,256.67 = $7.25 x 40 x 52 / 12): net $1,160.54
eq(tx.netIncome(1256.67, 'employed').net, 1160.54, 'TX minimum wage row');
// The cap: $15,713.51 employed gross is the point where net resources reach $11,700 (chart footnote *****)
eq(tx.netIncome(15713.51, 'employed').net, 11700, 'TX gross at the cap, employed');
eq(tx.netIncome(16890.74, 'self').net, 11700, 'TX gross at the cap, self-employed');

// Guideline percentages, §154.125(b): $5,000 employed -> chart net $4,199.17; 1 child 20% = $839.83; 3 children 30% = $1,259.75
let t = tx.calc({ gross: 5000, type: 'employed', kids: 1 });
eq(t.net, 4199.17, 'TX $5,000 net resources'); eq(t.pct, 20, 'TX 1 child 20%'); eq(t.support, 839.83, 'TX $5,000, 1 child');
eq(tx.calc({ gross: 5000, type: 'employed', kids: 3 }).support, 1259.75, 'TX $5,000, 3 children');
// 6+ children: "not less than the amount for 5 children" -> 40%
eq(tx.calc({ gross: 5000, type: 'employed', kids: 6 }).pct, 40, 'TX 6 children 40%');
// §154.125(c) low income: net under $1,000 -> 15% for one child. $1,000 gross -> net $923.50 -> 15% = $138.53 (138.525)
t = tx.calc({ gross: 1000, type: 'employed', kids: 1 });
is(t.low, true, 'TX low-income schedule under $1,000 net'); eq(t.pct, 15, 'TX low-income 1 child'); eq(t.support, 138.53, 'TX low-income amount');
// Exactly $1,000 net is not "less than $1,000": the regular 20% applies (union dues bring $1,100 gross, net $1,015.85, to $1,000.00)
t = tx.calc({ gross: 1100, type: 'employed', kids: 1, union: 15.85 });
eq(t.net, 1000, 'TX net exactly $1,000'); is(t.low, false, 'TX $1,000 is not low income'); eq(t.support, 200, 'TX $1,000 x 20%');
// The cap, §154.125(a)/§154.126(a): $20,000 employed gross -> net above $11,700 -> 20% of $11,700 = $2,340
t = tx.calc({ gross: 20000, type: 'employed', kids: 1 });
is(t.overCap, true, 'TX over the cap'); eq(t.support, 2340, 'TX capped at $11,700 x 20%');
// §154.129(a) multiple families: 2 children before the court, 1 other child -> 22.50%; $5,000 gross -> 4,199.17 x 22.5% = $944.81
t = tx.calc({ gross: 5000, type: 'employed', kids: 2, other: 1 });
eq(t.pct, 22.5, 'TX 154.129 table 2 + 1'); eq(t.support, 944.81, 'TX 154.129 amount');
eq(tx.calc({ gross: 5000, type: 'employed', kids: 7, other: 7 }).pct, 32, 'TX 154.129 table 7 + 7');
// §154.129(b) low-income table: 1 child, 2 other children -> 12.50%
eq(tx.calc({ gross: 900, type: 'employed', kids: 1, other: 2 }).pct, 12.5, 'TX 154.129(b) low-income table');
// §154.062(d)(5): health insurance the obligor pays for the child is deducted: $5,000 gross, $200 premium -> net 3,999.17 x 20% = $799.83
eq(tx.calc({ gross: 5000, type: 'employed', kids: 1, health: 200, healthBy: 'obligor' }).support, 799.83, 'TX obligor-paid insurance deducted');
// §154.182(b-1): obligee covers the child -> obligor adds the actual cost up to 9% of gross resources ($5,000 -> $450),
// and that medical support, ordered under §154.182, is deducted from net resources (§154.062(d)(5)):
// net 4,199.17 - 300 = 3,899.17 x 20% = 779.83; total 779.83 + 300 = $1,079.83
t = tx.calc({ gross: 5000, type: 'employed', kids: 1, health: 300, healthBy: 'obligee' });
eq(t.medical, 300, 'TX medical support actual cost'); eq(t.support, 779.83, 'TX medical support deducted from net'); eq(t.total, 1079.83, 'TX support + medical');
// §154.129 applies only at or below the cap; above it, §154.128: $30,000 employed gross, 1 child in the case, 1 other ->
// all 2 children: 25% x 11,700 = 2,925; credit 2,925 / 2 x 1 = 1,462.50; adjusted net still over the cap -> 20% x 11,700 = $2,340
t = tx.calc({ gross: 30000, type: 'employed', kids: 1, other: 1 });
is(!!t.method128, true, 'TX over the cap with other children uses 154.128'); eq(t.method128.credit, 1462.5, 'TX 154.128 credit'); eq(t.support, 2340, 'TX 154.128 amount');
t = tx.calc({ gross: 5000, type: 'employed', kids: 1, health: 600, healthBy: 'obligee' });
eq(t.medical, 450, 'TX medical support capped at 9%'); is(t.medicalCapped, true, 'TX medical cap flag');
// §154.1825(d): dental, cap 1.5% of gross resources ($5,000 -> $75)
eq(tx.calc({ gross: 5000, type: 'employed', kids: 1, dental: 100, dentalBy: 'obligee' }).dentalSupport, 75, 'TX dental capped at 1.5%');

console.log(`ok: ${n} checks passed`);
