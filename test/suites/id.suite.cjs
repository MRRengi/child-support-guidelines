// Ported from supportkept.com tests/id.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Idaho calculator tests. Run: node tests/id.test.js
// Sources (sources/idaho/, see its README): Idaho Rules of Family Law Procedure Rule 120 (Idaho Child Support Guidelines), read
// live from isc.idaho.gov on 2026-11-12 (history: adopted July 1, 2021; amended effective July 1, 2022 and, by the order of
// June 3, 2025, effective July 1, 2025), Forms 6 and 7, and the three "Federal and Idaho Income Tax Benefit - per Exemption"
// tables. Official examples: Rule 120(i)(3)(B) ($25,000 and $10,000 a year, two children: $709, the payer pays $506) and
// endnote 3 (Bob: $1,800 a month, one child of another relationship at home: $312 deducted, $1,488). Idaho has no official
// online calculator that we could find, so every other expected value is worked by hand in the comments, never taken from
// this code's output.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const id = require('../../dist/index.cjs').engine('id');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = id.data;
const calc = (o) => id.calc(Object.assign({ per: 'year', kids: 2, arr: 'time', nightsY: 52 }, o));

// ---------- The schedule (Rule 120(i)(1)), cells as printed ----------
is(JSON.stringify(D.brackets['1'].slice(0, 2)), JSON.stringify([[10000, 18, 150], [10000, 17, 142]]), 'one child: "18% of the first $10,000 ... 150 1,800", "17% of the next $10,000 ... 142"');
is(JSON.stringify(D.brackets['2'].slice(0, 4)), JSON.stringify([[10000, 26, 217], [10000, 25, 208], [10000, 23, 192], [10000, 22, 183]]), 'two children 26/25/23/22%: 217, 208, 192, 183');
is(JSON.stringify(D.brackets['3'][5]), JSON.stringify([20000, 20, 333]), 'three children "20% of the next $20,000 ... 333 4,000"');
is(JSON.stringify(D.brackets['4'][6]), JSON.stringify([20000, 18, 300]), 'four children "18% of the next $20,000 ... 300 3,600"');
is(JSON.stringify(D.brackets['5'][9]), JSON.stringify([20000, 15, 250]), 'five children "15% of the next $20,000 ... 250 3,000"');
for (const k of ['1', '2', '3', '4', '5']) {
  const B = D.brackets[k];
  is(B.length, 11, k + ' children: 10 brackets to $150,000 and the open one');
  is(B.reduce((s, b) => s + b[0], 0), 440000, k + ' children: brackets reach $440,000');
  is(B[10][1], B[9][1], k + ' children: the last rate continues to $440,000');
  B.slice(0, 10).forEach((b, j) => is(b[2], Math.round(b[0] * b[1] / 1200), `${k} children bracket ${j + 1}: printed monthly = yearly / 12 rounded`));
}
is(D.top, 440000, '"Income over $440,000"'); is(D.sharedPct, 25, '"more than 25% of the overnights"'); is(D.multiplier, 1.5, '"multiplied by 1.5"');
is(D.minimumPerChild, 50, '"at least $50.00 per month per child"'); is(D.maxKids, 5, 'schedules for one to five children');

// ---------- Tax benefit tables (cells read from the PDFs; checked by eye on the rendered single-no-custody page 1) ----------
const T = (t, lo) => D.tax[t].find((r) => r[0] === lo);
is(JSON.stringify(T('singleNoCustody', 10000)), JSON.stringify([10000, 12000, 1263, 13, 0, 0, 0]), 'single, no custody "$10,000 $12,000 $1,263 $13 $0 $0 $0"');
is(JSON.stringify(T('singleNoCustody', 24000)), JSON.stringify([24000, 26000, 2205, 2205, 931, 50, 0]), '"$24,000 $26,000 $2,205 $2,205 $931 $50 $0"');
is(JSON.stringify(T('singleNoCustody', 46000)), JSON.stringify([46000, 200000, 2205, 2205, 2205, 2205, 2205]), '"$46,000 $200,000 $2,205 ..."');
is(JSON.stringify(T('singleNoCustody', 400000)), JSON.stringify([400000, 600000, 205, 205, 205, 205, 205]), 'last row "$400,000 $600,000 $205 ..."');
is(JSON.stringify(T('singleCustody', 8000)), JSON.stringify([8000, 10000, 975, 0, 0, 0, 0]), 'single, has custody "$8,000 $10,000 $975 $0 ..."');
is(JSON.stringify(T('remarried', 20000)), JSON.stringify([20000, 22000, 1400, 1313, 63, 0, 0]), 'remarried "$20,000 $22,000 $1,400 $1,313 $63 $0"');
is(D.tax.remarried.filter((r) => r[0] === 532000).length, 1, 'remarried $532,000-$534,000 printed twice in the PDF, kept once');
for (const t of ['remarried', 'singleNoCustody', 'singleCustody']) {
  is(D.tax[t][0][0], 4000, t + ': first row from $4,000');
  is(D.tax[t][D.tax[t].length - 1][1], 600000, t + ': last row to $600,000');
  is(D.tax[t].every((r, j) => j === 0 || r[0] === D.tax[t][j - 1][1]), true, t + ': rows continuous');
}

// ---------- Official example 1: Rule 120(i)(3)(B) ----------
// "$25,000 a year and the other parent $10,000 ... two-child 26% rate ($217 per month) ... 25% rate ($208 per month) ... 23%
// rate ($192 per month), and $5,000 at the two-child 22% rate ($92 per month), for a total child support obligation of $709 per
// month ... 10,000/35,000 and 25,000/35,000 ... would pay 71%, $506 per month". $709 x 25/35 = $506.43 -> $506.
let r = calc({ incY: 25000, incO: 10000 });
is(r.type, 'standard', 'R120 example: 52 overnights (14%) -> standard worksheet');
is(r.basic, 709, 'R120 example: $709 basic obligation');
is(JSON.stringify(r.parts.map((p) => p[3])), JSON.stringify([217, 208, 192, 92]), 'R120 example: $217 + $208 + $192 + $92');
eq(r.share.Y, 25000 / 35000, 'R120 example: share 25,000/35,000', 1e-12);
is(r.line4.Y, 50643, 'R120 example: line 4 $506.43');
is(r.amount, 506, 'R120 example: "$506 per month"'); is(r.payer, 'Y', 'R120 example: the $25,000 parent pays');
r = calc({ incY: 10000, incO: 25000, nightsY: 313 });
is(r.amount, 506, 'R120 example, roles swapped: $506'); is(r.payer, 'O', 'R120 example, roles swapped: the other parent pays');
r = calc({ per: 'month', incY: 2083.33, incO: 833.33 });
is(r.basic, 709, 'R120 example entered monthly: 24,999.96 + 9,999.96, the last part 22% x 4,999.92 / 12 = 91.67 -> $92, $709');
is(r.amount, 506, 'R120 example entered monthly: $506');
// (i)(3)(A): "Parent A has 52 overnights. This is 14% of the overnights in a year."
is(Math.round(calc({ incY: 1, incO: 1 }).pct.Y * 100), 14, '52 overnights = 14%');

// ---------- Official example 2: endnote 3 (Bob) ----------
// "If Bob's gross income is $1,800 per month, the child support which he would have to pay for the child of his first
// relationship is $312, so that Bob's monthly gross income would be reduced from $1,800 to $1,488." One child, $21,600 a year:
// $150 + $142 + 15% x 1,600 / 12 = $20 -> $312.
r = calc({ per: 'month', incY: 1800, incO: 0, ocY: 1, kids: 2, nightsY: 0 });
is(r.oc.Y.monthly, 312, 'Bob: $312 for the child at home'); eq(r.g.Y / 12, 1488, 'Bob: income counts as $1,488');
is(id.basic(21600, 1).monthly, 312, 'one-child schedule at $21,600 a year: $312');
// Bob's two children with Alice, Alice's income $0 (not in the rule; worked here): $17,856 a year, two children:
// $217 + 25% x 7,856 / 12 = 163.67 -> $164, $381; Bob 100% -> $381.
is(r.basic, 381, 'Bob, two children, Alice $0: $217 + $164 = $381'); is(r.amount, 381, 'Bob pays $381');

// ---------- Shared custody threshold: more than 25% with each parent ----------
// 91/365 = 24.93% -> standard; 92/365 = 25.21% -> shared.
is(calc({ incY: 25000, incO: 10000, nightsY: 91 }).type, 'standard', '91 overnights: standard');
r = calc({ incY: 25000, incO: 10000, nightsY: 92 });
is(r.type, 'shared', '92 overnights: shared');
// you: 5/7 x 709 x 1.5 x 273/365 = 759.642857 x 0.747945 = 568.1712 -> 568.17; other: 2/7 x 1,063.50 x 92/365 = 303.857143 x
// 0.252055 = 76.5887 -> 76.59; 568.17 - 76.59 = 491.58 -> $492, below your standard $506.43.
is(r.ob.Y, 56817, '92 overnights: your obligation $568.17'); is(r.ob.O, 7659, 'other parent $76.59');
is(r.amount, 492, '92 overnights: $492'); is(r.capped, false, 'not capped');
is(calc({ incY: 25000, incO: 10000, nightsY: 274 }).type, 'standard', 'other parent 91 overnights: standard');
is(calc({ incY: 25000, incO: 10000, nightsY: 274 }).payer, 'O', 'other parent 91 overnights: other parent pays');
is(calc({ incY: 25000, incO: 10000, nightsY: 273 }).type, 'shared', 'other parent 92 overnights: shared');

// $60,000 / $40,000, two children, 146 overnights with you (40%): combined $100,000: 217+208+192+183+167 = 967 (to $50,000)
// + 283 + 217 (to $90,000) + 9% x 10,000 / 12 = 75 -> $1,542. You .6 x 1,542 x 1.5 x .6 = 832.68; other .4 x 1,542 x 1.5 x .4 =
// 370.08; 462.60 -> $463.
r = calc({ incY: 60000, incO: 40000, nightsY: 146 });
is(r.basic, 1542, '$100,000, two children: $1,542'); is(r.ob.Y, 83268, 'you $832.68'); is(r.ob.O, 37008, 'other $370.08');
is(r.amount, 463, 'shared 60/40 at 40% time: $463'); is(r.payer, 'Y', 'you pay');
r = calc({ incY: 40000, incO: 60000, nightsY: 219 });
is(r.amount, 463, 'roles swapped: $463'); is(r.payer, 'O', 'roles swapped: other parent pays');
// Equal incomes and 182/183 overnights: you .5 x B x 1.5 x 183/365, other .5 x B x 1.5 x 182/365; $60,000 / $60,000, one child:
// $120,000: 642 (to $50,000) + 200 + 150 + 100 (to $110,000) + 5% x 10,000 / 12 = 41.67 -> 42; B = $1,134. You 850.50 x 183/365 =
// 426.4192 -> 426.42; other 850.50 x 182/365 = 424.0890 -> 424.09; 2.33 -> $2, you pay.
r = calc({ incY: 60000, incO: 60000, kids: 1, nightsY: 182 });
is(r.basic, 1134, '$120,000, one child: $1,134'); is(r.amount, 2, 'equal incomes, 182 overnights with you: $2'); is(r.payer, 'Y', 'you pay $2');
r = calc({ incY: 60000, incO: 60000, kids: 1, nightsY: 183 });
is(r.amount, 2, 'equal incomes, 183 with you: $2'); is(r.payer, 'O', 'other parent pays');
is(r.flags.includes('payerMajority'), false, 'payer has 182 overnights: not over half');
// The cap: "In no event will a parent be required to pay more support than ... all children were residing with the other parent."
// You $100,000, other $0, one child, 92 overnights with you: B = 642 + 200 + 150 + 6% x 10,000 / 12 = 50 -> $1,042; your
// obligation 1 x 1,042 x 1.5 x 273/365 = 1,169.06 > your standard $1,042 -> $1,042.
r = calc({ incY: 100000, incO: 0, kids: 1, nightsY: 92 });
is(r.basic, 1042, '$100,000, one child: $1,042'); is(r.capped, true, 'capped at the standard amount'); is(r.amount, 1042, 'cap: $1,042');
// A payer with more than half the overnights: you $30,000 with 200 overnights, other $9,000, one child. $39,000: 150 + 142 +
// 125 + 14% x 9,000 / 12 = 105 -> $522; x 1.5 = 783. You (share 30/39 = .769231) owe for the 165 overnights with the other
// parent: .769231 x 783 x 165/365 = 272.28; the other parent (.230769) for your 200: .230769 x 783 x 200/365 = 99.01;
// 173.27 -> $173, you pay.
r = calc({ incY: 30000, incO: 9000, kids: 1, nightsY: 200 });
is(r.basic, 522, '$39,000, one child: $522'); is(r.ob.Y, 27228, 'you $272.28'); is(r.ob.O, 9901, 'other $99.01');
is(r.amount, 173, '$173'); is(r.payer, 'Y', 'you pay'); is(r.flags.includes('payerMajority'), true, 'payer has over half the overnights: flagged');

// ---------- Split custody (120(i)(6)) ----------
// The rule's pattern: three children, two with one parent, one with the other: one pair x 1.5, the other child once.
// $60,000 / $40,000, one child with you, two with the other parent: $100,000, three children: 250+242+225+217+200 = 1,134 +
// 333 + 267 + 12% x 10,000 / 12 = 100 -> $1,834. Per child: you .6 x 1,834 / 3 = 366.80, other .4 x 1,834 / 3 = 244.5333.
// You owe for the two children with the other parent: 366.80 x (1.5 + 1) = 917.00; other for one child with you: 244.5333 x 1.5 =
// 366.80; 550.20 -> $550.
r = calc({ incY: 60000, incO: 40000, kids: 3, arr: 'split', kidsY: 1 });
is(r.basic, 1834, '$100,000, three children: $1,834'); is(r.units.Y, 2.5, 'two children with the other parent: 1.5 + 1');
is(r.units.O, 1.5, 'one child with you: 1.5'); is(r.ob.Y, 91700, 'you $917.00'); is(r.ob.O, 36680, 'other $366.80');
is(r.amount, 550, 'split: $550'); is(r.payer, 'Y', 'split: you pay');
// Form 7 line 6 read literally (x 1.5 for every split child) would give 366.80 x 3 = 1,100.40 - 366.80 = $734; we follow the
// rule's 120(i)(6)(B) example (x 1.5 for one child in each home), so not $734.
n++; assert.notStrictEqual(r.amount, 734, 'split follows the rule, not Form 7 line 6 read literally');
r = calc({ incY: 40000, incO: 60000, kids: 3, arr: 'split', kidsY: 2 });
is(r.amount, 550, 'split, roles swapped: $550'); is(r.payer, 'O', 'split, roles swapped');
r = calc({ incY: 50000, incO: 50000, kids: 2, arr: 'split', kidsY: 1 });
is(r.amount, 0, 'split one each, equal incomes: $0'); is(r.payer, null, 'no payer');
r = calc({ incY: 50000, incO: 50000, kids: 2, arr: 'split', kidsY: 0 });
is(r.type, 'standard', 'split with no child with you: standard'); is(r.payer, 'Y', 'you pay');
is(r.flags.includes('splitNotSplit'), true, 'flagged');
// Split cap: you $90,000, other $0, two children, one each: B at $90,000 = 967 + 283 + 217 = $1,467; you 1,467/2 x 1.5 =
// 1,100.25 < 1,467: no cap -> $1,100.
r = calc({ incY: 90000, incO: 0, kids: 2, arr: 'split', kidsY: 1 });
is(r.basic, 1467, '$90,000, two children: $1,467'); is(r.amount, 1100, 'split one each, other parent $0: $1,100');

// ---------- Minimum: "at least $50.00 per month per child" (standard worksheet) ----------
r = calc({ incY: 3000, incO: 0, kids: 1, nightsY: 0 });
is(r.formula, 45, '$3,000 a year, one child: 18% x 3,000 / 12 = $45'); is(r.amount, 50, 'raised to $50'); is(r.rule, 'minimum', 'minimum');
r = calc({ incY: 6000, incO: 0, kids: 1, nightsY: 0 });
is(r.amount, 90, '$6,000 a year, one child: $90, above the minimum'); is(r.rule, 'share', 'no minimum');
r = calc({ incY: 0, incO: 30000, kids: 2, nightsY: 0 });
is(r.amount, 100, 'payer $0, two children: $100'); is(r.payer, 'Y', 'you pay');
r = calc({ incY: 0, incO: 0, kids: 3, nightsY: 0 });
is(r.share, null, 'both $0: shares undefined'); is(r.basic, 0, 'both $0: basic $0'); is(r.amount, 150, 'both $0, three children: $150 presumed');
r = calc({ incY: 0, incO: 0, kids: 1, nightsY: 182 });
is(r.type, 'shared', 'both $0, shared'); is(r.amount, 0, 'both $0, shared: $0 (minimum not applied after the offset)'); is(r.payer, null, 'no payer');
is(r.minimum, 50, 'the $50 figure is kept for the note');

// ---------- Above $440,000 (120(i)(7)) and schedule totals ----------
// One child, first $440,000: printed 150+142+125+117+108+200+150+100+83+83 = 1,258 (the rule prints 1,258 / 15,100 as the total
// of the first $150,000) + 5% x 290,000 / 12 = 1,208.33 -> 1,208: $2,466.
is(id.basic(150000, 1).monthly, 1258, 'one child at $150,000: 1,258 as printed');
is(id.basic(149999, 1).monthly, 1258, 'one child just below $150,000: brackets added, 1,175 + 5% x 19,999 / 12 = 83.33 -> 83: 1,258');
is(id.basic(150000, 2).monthly, 1883, 'two children at $150,000: 1,883 as printed');
is(id.basic(150000, 3).monthly, 2300, 'three children at $150,000: 2,300 as printed');
// four and five children: the sum of the printed monthly amounts is 2,593 and 2,884, but the rule prints 2,592 and 2,883 as
// the total for the first $150,000 (yearly 31,100 and 34,600 / 12); from $150,000 up the printed total governs.
is(id.basic(150000, 4).monthly, 2592, 'four children at $150,000: the printed total 2,592');
is(id.basic(150000, 5).monthly, 2883, 'five children at $150,000: the printed total 2,883');
// four children at $200,000: 2,592 + 13% x 50,000 / 12 = 541.67 -> 542: $3,134
is(id.basic(200000, 4).monthly, 3134, 'four children at $200,000: 2,592 + 542 = $3,134');
// below $150,000 the brackets are added as printed: four children at $140,000: nine brackets to $130,000, 275 + 267 + 250 +
// 242 + 225 + 367 + 300 + 233 + 217 = 2,376, + 13% x 10,000 / 12 = 108.33 -> 108: 2,484
is(id.basic(140000, 4).monthly, 2484, 'four children at $140,000: 2,376 + 108 = $2,484');
r = calc({ incY: 440000, incO: 0, kids: 1, nightsY: 0 });
is(r.basic, 2466, '$440,000, one child: $2,466'); is(r.above, false, 'exactly $440,000: not above');
r = calc({ incY: 500000, incO: 100000, kids: 1, nightsY: 0 });
is(r.basic, 2466, 'above $440,000: first $440,000 only'); is(r.above, true, 'flagged above');
// shares from the actual incomes: 500/600 x 2,466 = 2,055.00
is(r.amount, 2055, 'above $440,000: 5/6 x $2,466 = $2,055');

// ---------- More than five children ----------
r = calc({ incY: 50000, incO: 0, kids: 6, nightsY: 0 });
is(r.col, 5, '6+: five-child schedule'); is(r.flags.includes('morethan5'), true, '6+ flagged');
// five children to $50,000: 300+292+275+267+250 = $1,384
is(r.basic, 1384, 'five children at $50,000: $1,384'); is(r.minimum, 300, '6 children: $300 presumed minimum figure');

// ---------- Deductions (120(f)) ----------
// $30,000 a year, $6,000 of support paid elsewhere -> $24,000; other parent $12,000; two children: $36,000: 217+208+192 +
// 22% x 6,000 / 12 = 110 -> $727; you 24/36 x 727 = 484.67 -> $485.
r = calc({ incY: 30000, incO: 12000, dedY: 6000, nightsY: 0 });
is(r.g.Y, 24000, 'Guidelines Income $24,000'); is(r.basic, 727, '$36,000, two children: $727'); is(r.amount, 485, '$485');
r = calc({ per: 'month', incY: 2500, incO: 1000, dedY: 500, nightsY: 0 });
is(r.g.Y, 24000, 'same entered monthly: $2,000 x 12'); is(r.amount, 485, 'monthly entry: $485');
r = calc({ incY: 5000, incO: 20000, dedY: 9000 });
is(r.g.Y, 0, 'deductions above income: $0'); is(r.flags.includes('negativeY'), true, 'negative flagged');

// ---------- Child care and insurance (120(g)(1), (g)(4)) ----------
// Example 1 plus child care $300 paid by the other parent and a $100 premium paid by you: you owe 5/7 x 300 = 214.2857 -> 214.29,
// the other parent owes 2/7 x 100 = 28.5714 -> 28.57; net 185.72; total 506 + 185.72 = $691.72.
r = calc({ incY: 25000, incO: 10000, careO: 300, insY: 100 });
is(r.addonNet, 18572, 'add-ons: you owe $185.72'); eq(r.total, 691.72, 'total $691.72'); is(r.totalPayer, 'Y', 'you pay');
r = calc({ incY: 0, incO: 0, kids: 1, nightsY: 0, careO: 100 });
is(r.addonNet, 0, 'no income: add-ons not divided'); is(r.flags.includes('addonsNoShares'), true, 'flagged');

// ---------- Tax benefit (120(g)(3), Form 6 line 6c) ----------
// Example 1, two children under 17, you single without custody, the other parent single with custody. Your $25,000: row
// $24,000-$26,000, 2,205 + 2,205 = $4,410; other parent $10,000: row $8,000-$10,000, 975 + 0 = $975. You have the greater benefit
// and claim; the other parent gets 2/7 of 4,410 / 12 = 367.50 -> 105.00. Total 506 + 105 = $611.
r = calc({ incY: 25000, incO: 10000, taxKids: 2, taxY: 'singleNoCustody', taxO: 'singleCustody', claim: 'auto' });
is(r.taxB.Y.amount, 4410, 'your benefit $4,410'); is(r.taxB.O.amount, 975, 'other parent $975'); is(r.claimant, 'Y', 'you claim');
is(r.taxNet, 10500, 'you owe $105.00'); eq(r.total, 611, 'total $611');
// By agreement the other parent claims: 975 / 12 = 81.25 x 5/7 = 58.0357 -> 58.04 credited to you: 506 - 58.04 = $447.96.
r = calc({ incY: 25000, incO: 10000, taxKids: 2, taxY: 'singleNoCustody', taxO: 'singleCustody', claim: 'O' });
is(r.taxNet, -5804, 'other parent claims: credit $58.04'); eq(r.total, 447.96, 'total $447.96');
is(id.taxBenefit('singleCustody', 4000, 2).amount, 0, 'income $4,000: no row ("greater than $4,000"), $0');
is(id.taxBenefit('singleCustody', 4001, 1).amount, 375, '$4,001: $375');
is(id.taxBenefit('remarried', 700000, 5).above, true, 'above $600,000: last row, flagged');
is(id.taxBenefit('remarried', 700000, 5).amount, 205 * 4 + 255, 'remarried last row: 205 x 4 + 255');
r = calc({ incY: 25000, incO: 10000, taxKids: 0, taxY: 'singleNoCustody', taxO: 'singleCustody' });
is(r.taxB, undefined, 'taxKids 0: no tax benefit line'); is(r.total, 506, 'total unchanged');
// Tables from the overnights (review 13, MEDIUM-1): $31,000 / $31,000, three children, 300 overnights with you. The other
// parent (65 overnights) pays: $62,000, three children: 1,134 (to $50,000) + 20% x 12,000 / 12 = 200 -> $1,334; half = $667.
// Tax, row $30,000-$32,000: you single with custody 2,205 + 2,190 + 1,508 = $5,903; the other parent single without custody
// 2,205 x 3 = $6,615; the other parent claims and owes you .5 x 6,615 / 12 = 275.625 -> 275.63. Total to you $942.63.
r = calc({ incY: 31000, incO: 31000, kids: 3, nightsY: 300, taxKids: 3 });
is(r.taxTab.Y, 'singleCustody', 'auto: you (more overnights) has custody'); is(r.taxTab.O, 'singleNoCustody', 'auto: other parent no custody');
is(r.taxB.Y.amount, 5903, 'your benefit $5,903'); is(r.taxB.O.amount, 6615, 'other parent $6,615'); is(r.claimant, 'O', 'other parent claims');
is(r.amount, 667, 'support $667 to you'); eq(r.total, 942.63, 'total $942.63'); is(r.totalPayer, 'O', 'the other parent pays');
is(r.taxTabOdd.length, 0, 'no contradicting choice');
r = calc({ incY: 31000, incO: 31000, kids: 3, nightsY: 300, taxKids: 3, taxY: 'singleNoCustody', taxO: 'singleCustody' });
is(r.taxTabOdd.join(), 'Y,O', 'tables chosen against the overnights are flagged for the note');
r = calc({ incY: 31000, incO: 31000, kids: 3, arr: 'split', kidsY: 1, taxKids: 3 });
is(r.taxTab.Y + r.taxTab.O, 'singleCustodysingleCustody', 'split: both parents have custody');

// ---------- Role swap: the same family gives the same result whichever parent is "you" ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tabs = ['singleCustody', 'singleNoCustody', 'remarried', 'auto'];
for (let t = 0; t < 400; t++) {
  const a = Math.round(rnd() * 200000), b = Math.round(rnd() * 120000), kids = 1 + Math.floor(rnd() * 6), split = rnd() < 0.25;
  const ny = Math.floor(rnd() * 366), ky = Math.floor(rnd() * (kids + 1));
  const o = { incY: a, incO: b, kids, arr: split ? 'split' : 'time', nightsY: ny, kidsY: ky, dedY: rnd() < 0.3 ? 3000 : 0, ocO: rnd() < 0.3 ? 1 : 0,
    careY: rnd() < 0.3 ? 200 : 0, insO: rnd() < 0.3 ? 80 : 0, taxKids: rnd() < 0.4 ? Math.ceil(rnd() * kids) : 0, taxY: tabs[t % 4], taxO: tabs[(t + 1) % 4], claim: ['auto', 'Y', 'O'][t % 3] };
  const s = { incY: b, incO: a, kids, arr: o.arr, nightsY: 365 - ny, kidsY: kids - ky, dedO: o.dedY, ocY: o.ocO, careO: o.careY, insY: o.insO,
    taxKids: o.taxKids, taxY: o.taxO, taxO: o.taxY, claim: o.claim === 'Y' ? 'O' : o.claim === 'O' ? 'Y' : 'auto' };
  const r1 = calc(o), r2 = calc(s);
  const flip = (p) => (p === 'Y' ? 'O' : p === 'O' ? 'Y' : null);
  is(r1.amount, r2.amount, `swap ${t}: same support`);
  is(r1.payer, flip(r2.payer), `swap ${t}: payer flips`);
  is(r1.totalSigned + r2.totalSigned, 0, `swap ${t}: same total, other direction`);
  is([r1.amount, r1.total].every((x) => Number.isFinite(x) && x >= 0), true, `swap ${t}: finite, not negative`);
}

// ---------- Edge inputs ----------
is(calc({ incY: '', incO: 1000 }).error, 'income', 'blank income: no result');
is(calc({ incY: 1000, incO: 1000, nightsY: '' }).error, 'nights', 'blank overnights: no result');
r = calc({ incY: 1e9, incO: 1e9, kids: 6, careY: 1e9, insO: 1e9, taxKids: 6 });
is([r.amount, r.total, r.basic].every(Number.isFinite), true, '1e9 inputs: finite');
r = calc({ incY: -5, incO: 'abc', nightsY: 400 });
is(r.g.Y, 0, 'negative income counts as 0'); is(r.nights.Y, 365, 'overnights above 365 count as 365');

console.log(`ok: ${n} checks passed`);
