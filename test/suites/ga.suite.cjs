// Ported from supportkept.com tests/ga.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Georgia calculator tests. Run: node tests/ga.test.js
// Sources (saved in sources/georgia/): O.C.G.A. § 19-6-15 "Current through the 2025 Regular Session" (the 2026 text, with the
// BCSO table (o) and the Low-income Adjustment Table (p)); SB 454 (2024) Section 2 (effective dates); the Child Support
// Commission's Parenting Time Formula Tool V2.0 (official example, cached values in the xlsx); the CSC FAQ page (examples
// #14 and #19); and the official Georgia Child Support Calculator v2.1 bundle (lookup and rounding conventions read from its
// code: PC, OC, FC, RC, xS, Line 16 Math.round). Table cells are as printed in (o) and (p). Expected values are quoted from
// those sources or worked by hand in the comments, never taken from this code's output.
const assert = require('assert');
const ga = require('../../dist/index.cjs').engine('ga');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const S = ga.data.schedule, L = ga.data.lia;

// ---------- Tables ((o) and (p)) ----------
is(S.length, 785, 'GA 785 BCSO rows');
is(S[0].join(' '), '800 170 259 313 349 384 417', 'GA first BCSO row $800');
is(S[784].join(' '), '40000 3222 4736 5522 6168 6785 7375', 'GA last BCSO row $40,000');
is(L.length, 49, 'GA 49 LIA rows');
is(L[0].join(' '), '1550 295 372 388 403 419 434', 'GA first LIA row $1,550');
is(ga.data.liaMax.join(' '), '2450 2950 3350 3550 3750 3950', 'GA LIA last rows per column');
is(ga.data.liaPct.join(' '), '0.19 0.24 0.25 0.26 0.27 0.28', 'GA LIA "At or Below 1500" percentages');
is(L[48][6], 1774, 'GA LIA $3,950, 6 children = 1,774');
is(L[48][1], null, 'GA LIA $3,950, 1 child is blank');

// ---------- BCSO lookup, (b)(4) "most closely matched"; calculator PC(): nearest $50 row, $25 above goes up ----------
is(ga.bcso(824.99, 1).row, 800, 'GA $824.99 -> $800 row'); is(ga.bcso(824.99, 1).amount, 170, 'GA $800 row 1 child 170');
is(ga.bcso(825, 1).row, 850, 'GA $825 -> $850 row'); is(ga.bcso(825, 1).amount, 180, 'GA $850 row 1 child 180');
is(ga.bcso(6024.99, 1).row, 6000, 'GA $6,024.99 -> $6,000'); is(ga.bcso(6025, 1).amount, 1014, 'GA $6,025 -> $6,050 row, 1,014');
is(ga.bcso(6074.99, 1).row, 6050, 'GA $6,074.99 -> $6,050'); is(ga.bcso(6075, 1).row, 6100, 'GA $6,075 -> $6,100');
is(ga.bcso(799.99, 1).amount, 170, 'GA under $800 uses the $800 row'); is(ga.bcso(799.99, 1).below, true, 'GA under $800 flagged');
is(ga.bcso(40000, 2).above, false, 'GA $40,000 is the last row, not above');
// (i)(2)(A): over $40,000, "the highest amount allowed by the basic child support obligation table"
is(ga.bcso(40000.01, 2).amount, 4736, 'GA above $40,000: $40,000 row'); is(ga.bcso(40000.01, 2).above, true, 'GA above flagged');
is(ga.bcso(3000, 7).amount, 1381, 'GA 7 children use the 6-children column (calculator)');

// ---------- Official example GA-O1: CSC Parenting Time Formula Tool V2.0 ----------
// "Custodial Parent ... Parenting Days 265 ... BCSO 700"; "Noncustodial Parent ... Parenting Days 100 ... BCSO 800";
// sheet "Formula": (i) 100000.0000000002, (ii) 1143180.1763611003, (iii) 70000000.00000015, (iv) 914544141.0888802,
// (v) -844544141.0888801, (vi) -679.3417053680314, (vii) 120.6582946319686 = "Parenting Time Adjustment/Deviation Amount".
let p = ga.pta(100, 265, 800, 700);
eq(p.i, 100000, 'GA-O1 (i)', 1e-6); eq(p.ii, 1143180.1763611003, 'GA-O1 (ii)', 1e-6);
eq(p.iii, 70000000, 'GA-O1 (iii)', 1e-4); eq(p.iv, 914544141.0888802, 'GA-O1 (iv)', 1e-3);
eq(p.v, -844544141.0888801, 'GA-O1 (v)', 1e-3); eq(p.vi, -679.3417053680314, 'GA-O1 (vi)', 1e-9);
eq(p.amount, 120.6582946319686, 'GA-O1 PTA 120.66', 1e-9);
// "Generally, to be deducted from the noncustodial parent's obligation": 800 - 120.66 = 679.34
eq(800 - p.amount, 679.34, 'GA-O1 NCP after the adjustment');
is(ga.pta(0, 365, 800, 700).amount, 0, 'GA no court-ordered days: no adjustment');

// ---------- Official examples GA-O4 and GA-O5: CSC "Changes to the Georgia Child Support Calculator, effective 01/01/2026"
// (sources/georgia/csc-using-parenting-time-adj-and-low-income-adj-2026-01.pdf, worksheet screenshots) ----------
// Ex. 1, p. 1-2: "1. Monthly Gross Income $10,335.00 $6,250.00 $16,585.00"; "2. Monthly Adjusted Income" the same;
// "3. Pro Rata Shares of Combined Income 62.32% 37.68%"; "4. Basic Child Support Obligation (from the Table) $1,777.00";
// "5. Pro rata shares ... $1,107.43 $669.57"; Schedule C: custodial parent "Parenting Days: (Auto-calculated) 245",
// noncustodial parent "Parenting Days: 120", "Parenting Time Adjustment for Noncustodial Parent $255.46 / month";
// "6. Parenting Time Adjustment $-255.46"; "8. Adjusted Child Support Obligation $1,107.43 $414.11"; "10. Presumptive Amount of
// Child Support $1,107.43 $414.11". One child: the $16,600 row (16,585 is $15 from it) prints 1,777 in the 1-child column.
// You are the noncustodial parent (6,250, 120 days). Hand check: 120^2.5 = 157,744.10, 245^2.5 = 939,539.86;
// (157,744.10 x 1,107.43 - 939,539.86 x 669.57) / 1,097,283.96 + 669.57 = 255.459 -> line 6 = -255.46; 669.57 - 255.46 = 414.11.
let r = ga.calc({ incA: 6250, incB: 10335, kids: 1, daysA: 120 });
is(S[(16600 - 800) / 50].join(' ').split(' ')[1], '1777', 'CSC Ex. 1 table cell $16,600 / 1 child');
is(r.table.row, 16600, 'CSC Ex. 1 row'); is(r.l4, 1777, 'CSC Ex. 1 line 4 $1,777.00');
eq(r.pct.A, 37.68, 'CSC Ex. 1 line 3 37.68%'); eq(r.pct.B, 62.32, 'CSC Ex. 1 line 3 62.32%');
eq(r.l5.A, 669.57, 'CSC Ex. 1 line 5 $669.57'); eq(r.l5.B, 1107.43, 'CSC Ex. 1 line 5 $1,107.43');
eq(r.pt.amount, 255.46, 'CSC Ex. 1 line 6 PTA $255.46');
eq(r.l8.A, 414.11, 'CSC Ex. 1 line 8 $414.11'); eq(r.l10.A, 414.11, 'CSC Ex. 1 line 10 $414.11');
is(r.amount, 414, 'CSC Ex. 1 final, rounded to a whole dollar'); is(r.payer, 'A', 'CSC Ex. 1 the noncustodial parent pays');
// Ex. 2, p. 3: "2. Monthly Adjusted Income $800.00 $1,261.50 $2,061.50"; "3. ... 38.81% 61.19%"; "4. ... $399.00";
// "5. ... $154.85 $244.15"; "10. Presumptive Amount of Child Support $154.85 $244.15"; "11. Subtotal with Low Income Adjustment
// $152.00 $239.69"; "13. Subtotal $152.00 $239.69". Both columns are capped at 19% (one child): 19% x 800 = 152.00 and
// 19% x 1,261.50 = 239.685 -> 239.69. $2,061.50 -> the $2,050 row, 399 for one child. No parenting time adjustment shown.
r = ga.calc({ incA: 800, incB: 1261.5, kids: 1, daysA: 0 });
is(r.table.row, 2050, 'CSC Ex. 2 row'); is(r.l4, 399, 'CSC Ex. 2 line 4 $399.00');
eq(r.pct.A, 38.81, 'CSC Ex. 2 38.81%'); eq(r.pct.B, 61.19, 'CSC Ex. 2 61.19%');
eq(r.l5.A, 154.85, 'CSC Ex. 2 line 5 $154.85'); eq(r.l5.B, 244.15, 'CSC Ex. 2 line 5 $244.15');
eq(r.l11.A, 152.00, 'CSC Ex. 2 line 11 $152.00'); eq(r.l11.B, 239.69, 'CSC Ex. 2 line 11 $239.69');
is(r.amount, 152, 'CSC Ex. 2 final for the noncustodial parent');

// ---------- CSC FAQ examples ----------
// FAQ #19: "take the Basic Child Support Obligation amount of $1083 x 7% (.07), which equals $75.81"; $175 a month of special
// expenses -> $175 - $75.81 = $99.19 may be considered as a deviation. (The FAQ's $1,083 is from the pre-2024 table; the 7%
// rule is unchanged in 19-6-15(i)(2)(I)(ii).)
let sp = ga.specialExpenses(1083, 175);
eq(sp.threshold, 75.81, 'FAQ #19 7% of $1,083'); eq(sp.deviation, 99.19, 'FAQ #19 deviation $99.19');
// FAQ #14: "$150/month divided by three = $50/month per child, and then multiplied by two children = $100/Month"
eq(ga.premiumForChildren(150, 3, 2), 100, 'FAQ #14 premium for two of three children');

// ---------- Self-employment tax, (f)(5)(A); calculator OC(): 6.2% capped at $953.25 a month, plus 1.45% ----------
let se = ga.seTax(5000);
eq(se.oasdi, 310, 'GA SE 6.2% of 5,000'); eq(se.medicare, 72.5, 'GA SE 1.45% of 5,000');
eq(ga.seTax(15375).oasdi, 953.25, 'GA SE at the cap: 6.2% x 15,375 = 953.25'); is(ga.seTax(15375).capped, false, 'GA at the cap not flagged');
eq(ga.seTax(20000).oasdi, 953.25, 'GA SE above the cap: 1,240 -> 953.25'); eq(ga.seTax(20000).medicare, 290, 'GA SE Medicare not capped');
// Theoretical order, (f)(5)(C): gross 5,000, no SE tax, 1 other child: BCSO($5,000, 1) = 887; 75% = 665.25; 5,000 - 665.25 = 4,334.75
let ad = ga.adjusted(5000, 0, 0, 1);
is(ad.theo, 887, 'GA theoretical order BCSO 887'); eq(ad.theoCredit, 665.25, 'GA 75% = 665.25'); eq(ad.value, 4334.75, 'GA adjusted 4,334.75');
// Preexisting order: 5,000 - 400 paid = 4,600
eq(ga.adjusted(5000, 0, 400, 0).value, 4600, 'GA preexisting order deducted');

// ---------- Full worksheets (derived cases from research/ga-data.json, re-worked by hand here) ----------
// GA-D1: you 4,000, other parent 2,000, 1 child, no parenting time order (0 days with you).
// Combined 6,000 -> $6,000 row 1,009. Line 3: 4,000/6,000 = 66.67%, 33.33%. Line 5: 1,009 x .6667 = 672.6993 -> 672.70. Final 673.
r = ga.calc({ incA: 4000, incB: 2000, kids: 1, daysA: 0 });
is(r.l4, 1009, 'GA-D1 BCSO'); eq(r.pct.A, 66.67, 'GA-D1 66.67%'); eq(r.l5.A, 672.70, 'GA-D1 Line 5');
is(r.ncp, 'A', 'GA-D1 you are the noncustodial parent'); is(r.amount, 673, 'GA-D1 $673'); is(r.payer, 'A', 'GA-D1 you pay');
// GA-D2: same with 100 court-ordered days (the page's starting numbers). CP share 1,009 x .3333 = 336.30.
// (i) 100^2.5 = 100,000; (ii) 265^2.5 = 1,143,180.18; (iii) 100,000 x 336.30 = 33,630,000; (iv) 1,143,180.18 x 672.70 =
// 769,017,304.64; (v) = -735,387,304.64; (vi) / 1,243,180.18 = -591.537; (vii) PTA = 672.70 - 591.537 = 81.163.
// Line 8 = 672.70 - 81.163 = 591.537 -> 591.54; rounded 592.
r = ga.calc({ incA: 4000, incB: 2000, kids: 1, daysA: 100 });
eq(r.l5.B, 336.30, 'GA-D2 CP share'); eq(r.pt.amount, 81.163, 'GA-D2 PTA 81.16', 0.001); eq(r.l8.A, 591.54, 'GA-D2 Line 8');
is(r.amount, 592, 'GA-D2 $592');
// The same case from the other parent's side: 265 days with you, you earn 2,000 -> the other parent pays 592.
r = ga.calc({ incA: 2000, incB: 4000, kids: 1, daysA: 265 });
is(r.ncp, 'B', 'GA-D2 mirrored: other parent is NCP'); is(r.amount, 592, 'GA-D2 mirrored $592'); is(r.payer, 'B', 'GA-D2 mirrored payer');
// GA-D3: 6,000 / 3,000, 2 children, equal time. Combined 9,000 -> 1,807. 66.67% -> 1,807 x .6667 = 1,204.7269 -> 1,204.73;
// 33.33% -> 602.2731 -> 602.27. With equal days the PTA formula leaves (1,204.73 - 602.27) / 2 = 301.23 -> 301.
// (a)(9)(B): with equal time the custodial parent is the one with the lesser gross income, so the 6,000 earner is the NCP.
r = ga.calc({ incA: 6000, incB: 3000, kids: 2, daysA: 182.5 });
is(r.l4, 1807, 'GA-D3 BCSO'); is(r.ncp, 'A', 'GA-D3 higher earner is NCP'); eq(r.pt.amount, 903.5, 'GA-D3 PTA 903.50');
eq(r.l8.A, 301.23, 'GA-D3 Line 8'); is(r.amount, 301, 'GA-D3 $301');
// GA-D4: NCP 5,000, CP 3,000, 2 children, NCP 80 days; CP pays child care 600, NCP pays the premium 150.
// Combined 8,000 -> 1,723; 62.5% / 37.5%; Line 5: 1,076.875 -> 1,076.88 and 646.125 -> 646.13.
// PTA: 80^2.5 = 57,243.34; 285^2.5 = 1,371,235.82; (57,243.34 x 646.13 - 1,371,235.82 x 1,076.88) / 1,428,479.16 = -1,007.834;
// PTA = 1,076.88 - 1,007.834 = 69.046. Line 7 = 62.5% x 750 = 468.75. Line 8 = 1,076.88 - 69.046 + 468.75 = 1,476.584 -> 1,476.58.
// Line 9 = -150. Line 10 = 1,326.58 -> 1,327.
r = ga.calc({ incA: 5000, incB: 3000, kids: 2, daysA: 80, care: 600, careBy: 'B', health: 150, healthBy: 'A' });
eq(r.l5.A, 1076.88, 'GA-D4 Line 5'); eq(r.pt.amount, 69.046, 'GA-D4 PTA', 0.001); eq(r.l7.A, 468.75, 'GA-D4 Line 7');
eq(r.l8.A, 1476.58, 'GA-D4 Line 8'); eq(r.l10.A, 1326.58, 'GA-D4 Line 10'); is(r.amount, 1327, 'GA-D4 $1,327');
// GA-D5: NCP 1,400, CP 3,000, 1 child. 4,400 -> 796; 31.82%; 796 x .3182 = 253.2872 -> 253.29. LIA: 1,400 <= 1,500 ->
// 19% x 1,400 = 266, not lower -> 253.
r = ga.calc({ incA: 1400, incB: 3000, kids: 1, daysA: 0 });
eq(r.l5.A, 253.29, 'GA-D5 Line 5'); eq(r.liaUsed.cap, 266, 'GA-D5 LIA 19% = 266'); is(r.liaUsed.applies, false, 'GA-D5 LIA not lower');
is(r.amount, 253, 'GA-D5 $253');
// GA-D6: NCP 2,000, CP 2,500, 2 children. 4,500 -> 1,230; 44.44%; 546.612 -> 546.61. LIA table row $2,000, 2 children: 522.
r = ga.calc({ incA: 2000, incB: 2500, kids: 2, daysA: 0 });
eq(r.l5.A, 546.61, 'GA-D6 Line 5'); is(r.liaUsed.row, 2000, 'GA-D6 LIA row'); eq(r.l11.A, 522, 'GA-D6 Line 11'); is(r.amount, 522, 'GA-D6 $522');
// GA-D7: 35,000 + 15,000 = 50,000 > 40,000 -> $40,000 row 4,736 for 2; 70% -> 3,315.20 -> 3,315.
r = ga.calc({ incA: 35000, incB: 15000, kids: 2, daysA: 0 });
is(r.table.above, true, 'GA-D7 above the table'); eq(r.l5.A, 3315.20, 'GA-D7 Line 5'); is(r.amount, 3315, 'GA-D7 $3,315');
// GA-D8: 3,000 and 8,000, 1 child, equal time. 11,000 -> 1,389; 27.27% -> 378.78; 72.73% -> 1,010.22.
// (a)(9)(B): the 3,000 earner is the custodial parent, the 8,000 earner the NCP: (1,010.22 - 378.78) / 2 = 315.72 -> 316,
// paid by the 8,000 earner. (The research file labels the 3,000 earner NCP and gets -315.72, "CP pays $316": same payer, same amount.)
r = ga.calc({ incA: 3000, incB: 8000, kids: 1, daysA: 182.5 });
is(r.ncp, 'B', 'GA-D8 higher earner is NCP'); eq(r.l5.B, 1010.22, 'GA-D8 Line 5'); is(r.amount, 316, 'GA-D8 $316'); is(r.payer, 'B', 'GA-D8 higher earner pays');
// CP pays (b)(9)(B): NCP by days with the higher income. You 8,000 with 120 days, other parent 3,000 with 245 days.
// Line 5: 1,010.22 / 378.78. 120^2.5 = 157,744.10; 245^2.5 = 939,539.86; NCP after PTA = (939,539.86 x 1,010.22 -
// 157,744.10 x 378.78) / 1,097,283.96 = (949,141,959.84 - 59,750,308.90) / 1,097,283.96 = 810.54 -> you pay 811. And with the
// incomes swapped (you 3,000 with 120 days): (939,539.86 x 378.78 - 157,744.10 x 1,010.22) / 1,097,283.96 = 179.10 -> 179.
r = ga.calc({ incA: 8000, incB: 3000, kids: 1, daysA: 120 });
is(r.amount, 811, 'GA NCP 8,000 with 120 days pays 811');
r = ga.calc({ incA: 3000, incB: 8000, kids: 1, daysA: 120 });
is(r.amount, 179, 'GA NCP 3,000 with 120 days pays 179'); is(r.payer, 'A', 'GA lower earner NCP pays');
// Equal time and equal gross incomes: (a)(9)(C) the court decides; we treat you as the custodial parent (review M1).
// You 4,000, other parent 4,000 paying a 1,000 earlier order, 1 child, 182.5 days. Line 2: 4,000 / 3,000; combined 7,000 ->
// 1,078 ($7,000 row); 57.14% -> 615.9692 -> 615.97; 42.86% -> 462.0308 -> 462.03. NCP (other parent) owes
// (462.03 - 615.97) / 2 = -76.97 -> you pay $77.
r = ga.calc({ incA: 4000, incB: 4000, preB: 1000, kids: 1, daysA: 182.5 });
is(r.equalIncome, true, 'GA equal gross flagged'); is(r.cp, 'A', 'GA equal gross: you are custodial'); is(r.ncp, 'B', 'GA equal gross: other parent NCP');
is(r.l4, 1078, 'GA equal gross BCSO'); eq(r.l8.B, -76.97, 'GA equal gross Line 8'); is(r.amount, 77, 'GA equal gross $77'); is(r.payer, 'A', 'GA equal gross: you (custodial) pay');
// The expense credit flips the sign (review M2): you 3,000 (NCP, 0 days), other parent 1,000, 1 child, you pay 3,000 child care.
// 4,000 -> 733; 75% -> 549.75; Line 7 = 75% x 3,000 = 2,250; Line 8 = 2,799.75; Line 9 = -3,000; Line 10 = -200.25 -> the
// custodial parent pays you $200.
r = ga.calc({ incA: 3000, incB: 1000, kids: 1, daysA: 0, care: 3000, careBy: 'A' });
eq(r.l10.A, -200.25, 'GA expense credit Line 10'); is(r.payer, 'B', 'GA expense credit: custodial parent pays'); is(r.amount, 200, 'GA expense credit $200');
// Custodial parent pays: you (NCP) 2,000 with 180 days, other parent 10,000. 12,000 -> $12,000 row; shares 16.67% / 83.33%.
// Near-equal time makes the NCP column negative, so the custodial parent pays (b)(9)(B). $12,000 row, 1 child: 1,465;
// 1,465 x .1667 = 244.2155 -> 244.22; x .8333 = 1,220.7845 -> 1,220.78. 180^2.5 = 434,691.61, 185^2.5 = 465,510.33;
// (465,510.33 x 244.22 - 434,691.61 x 1,220.78) / 900,201.94 = (113,686,932.34 - 530,662,829.55) / 900,201.94 = -463.20
// -> the custodial parent pays $463.
r = ga.calc({ incA: 2000, incB: 10000, kids: 1, daysA: 180 });
is(r.l4, 1465, 'GA CP-pays BCSO'); eq(r.l8.A, -463.20, 'GA CP-pays Line 8'); is(r.amount, 463, 'GA CP-pays $463');
is(r.ncp, 'A', 'GA CP-pays case: you are NCP'); is(r.payer, 'B', 'GA CP-pays: the custodial parent pays'); n++; assert.ok(r.l16.A < 0, 'NCP column negative');
// GA-D9: NCP self-employed, 5,000 all SE income; CP 2,000; 1 child. Line 2 = 5,000 - 310 - 72.50 = 4,617.50; combined 6,617.50
// -> $6,600 row 1,052; 4,617.50 / 6,617.50 = 69.78%; 1,052 x .6978 = 734.0856 -> 734.09 -> 734.
r = ga.calc({ incA: 5000, seA: 5000, incB: 2000, kids: 1, daysA: 0 });
eq(r.l2.A, 4617.5, 'GA-D9 Line 2'); is(r.table.row, 6600, 'GA-D9 $6,600 row'); eq(r.pct.A, 69.78, 'GA-D9 69.78%'); is(r.amount, 734, 'GA-D9 $734');
// GA-D10: 1,200 and 1,200, 2 children. 2,400 -> 699; 50% -> 349.50; LIA 24% x 1,200 = 288 -> 288.
r = ga.calc({ incA: 1200, incB: 1200, kids: 2, daysA: 0 });
eq(r.l5.A, 349.5, 'GA-D10 Line 5'); eq(r.l11.A, 288, 'GA-D10 LIA 288'); is(r.amount, 288, 'GA-D10 $288');

// ---------- Low-income adjustment edges (i.1), (p); calculator xS() ----------
// At exactly the column's last row: calculator applies the LIA (excluded only if income > max); the statute says "less than".
// You 2,450, other parent 0, 1 child: 2,450 -> BCSO 468, 100% -> 468; LIA row 2,450 = 467 -> 467 (statute wording: 468).
r = ga.calc({ incA: 2450, incB: 0, kids: 1, daysA: 0 });
is(r.l5.A, 468, 'GA LIA at max: presumptive 468'); is(r.liaUsed.atMax, true, 'GA LIA at max flagged'); is(r.amount, 467, 'GA LIA at max: 467 (calculator)');
r = ga.calc({ incA: 2450.01, incB: 0, kids: 1, daysA: 0 });
is(r.liaUsed.inRange, false, 'GA $2,450.01: no LIA'); is(r.amount, 468, 'GA $2,450.01: 468');
// Between rows: nearest row, ties to the LOWER row (1,575 -> $1,550 row, 295 for 1 child); 1,575.01 -> $1,600 row (304).
is(ga.lia(1575, 1, 1000).row, 1550, 'GA LIA 1,575 -> $1,550 row'); eq(ga.lia(1575, 1, 1000).amount, 295, 'GA LIA 1,575 -> 295');
is(ga.lia(1575.01, 1, 1000).row, 1600, 'GA LIA 1,575.01 -> $1,600'); eq(ga.lia(1575.01, 1, 1000).amount, 304, 'GA LIA -> 304');
// At or below 1,500: percent of income. 1,500 x 19% = 285; 1,500.01 -> $1,550 row 295.
eq(ga.lia(1500, 1, 1000).amount, 285, 'GA LIA 1,500: 19% = 285'); eq(ga.lia(1500.01, 1, 1000).amount, 295, 'GA LIA 1,500.01: 295');
// 6 children at the last row $3,950: 1,774; at 3,950.01 none.
eq(ga.lia(3950, 6, 2000).amount, 1774, 'GA LIA 6 children $3,950'); is(ga.lia(3950.01, 6, 2000).applies, false, 'GA LIA 6 children above');
// Lesser of the two: a presumptive amount under the table amount stands.
is(ga.lia(2000, 2, 500).applies, false, 'GA LIA 522 not below 500');
// Zero income: no adjustment (calculator skips it); the parent's share is 0 anyway.
r = ga.calc({ incA: 0, incB: 3000, kids: 1, daysA: 0 });
is(r.amount, 0, 'GA NCP with no income: $0'); eq(r.pct.B, 100, 'GA other parent 100%');
is(ga.calc({ incA: 0, incB: 0, kids: 1, daysA: 0 }).error, 'zero', 'GA both zero: error');
// A blank income box is not $0: ask for it (review L7). "0" still counts as zero.
is(ga.calc({ incA: 3000, incB: '', kids: 1, daysA: 100 }).error, 'income', 'GA blank other income: error');
is(ga.calc({ incA: '', incB: 3000, kids: 1, daysA: 100 }).error, 'income', 'GA blank own income: error');
is(ga.calc({ incA: 3000, incB: '0', kids: 1, daysA: 100 }).error, undefined, 'GA "0" income is zero, not blank');
is(ga.calc({ incA: 1000, incB: 1000, kids: 1, daysA: '' }).error, 'days', 'GA empty days: error');

// ---------- Social Security / VA benefit on the NCP's record ((f)(3), (f)(3.1), (b)(10)): credited, never below 0 ----------
// Worked by hand from the statute and the 7/1/2024 BCSO table. The children's payment is NOT added to the parent's gross income:
// (f)(3)(B) adds "the countable social security benefits as specified in division (1)(A)(xiii)", which is the parent's own Title
// II disability or retirement benefit; the Commission's calculator guide (v2.1, p. 41) says of the children's payment "Payments
// made on behalf of a child are not income for a parent in this action", and its FAQ #10 puts the parent's own check on Schedule
// A line 31 and the child's check on the credit line only. So the incomes below are the parents' own incomes, unchanged.
// A $4,000 (NCP, 0 days), B $2,000, 1 child: combined $6,000 -> table row 6000, one child = $1,009. Line 3: 4,000/6,000 = 66.67%.
// Line 5: 1,009 x 66.67% = 672.6997 -> $672.70. No parenting time (0 days) and A's $4,000 is above the low-income range, so
// Line 13 = $672.70.
r = ga.calc({ incA: 4000, incB: 2000, kids: 1, daysA: 0, benefit: 200, benefitBy: 'A' });
is(r.l4, 1009, 'GA benefit case: table $1,009'); eq(r.pct.A, 66.67, 'GA benefit case: 66.67%');
is(r.l2.A, 4000, 'GA benefit not added to the NCP\'s income'); eq(r.l11.A, 672.7, 'GA benefit case: line 13 $672.70');
// (f)(3)(B): support greater than the benefit -> pay the excess: 672.70 - 200 = 472.70 -> $473.
is(r.amount, 473, 'GA benefit: 672.70 - 200 = 472.70 -> 473'); is(r.benefitApplied, 200, 'GA benefit credited $200');
// (f)(3)(C): support equal to or less than the benefit -> "no further child support shall be paid"; (D): the excess is kept.
r = ga.calc({ incA: 4000, incB: 2000, kids: 1, daysA: 0, benefit: 900, benefitBy: 'A' });
is(r.amount, 0, 'GA benefit larger than support: 0'); eq(r.benefitApplied, 672.7, 'GA benefit credit stops at the support');
// The credit is for a benefit "on the noncustodial parent's account" only: on the custodial parent's record -> 672.70 -> $673.
r = ga.calc({ incA: 4000, incB: 2000, kids: 1, daysA: 0, benefit: 200, benefitBy: 'B' });
is(r.amount, 673, 'GA benefit on the custodial parent\'s record: no credit'); is(r.l2.B, 2000, 'GA benefit not added to the custodial parent\'s income');

console.log(`ok: ${n} checks passed`);
