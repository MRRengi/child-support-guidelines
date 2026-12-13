// Ported from supportkept.com tests/az.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Tests for the Arizona calculator (site/assets/az.js). Run: node tests/az.test.js
// Source: Arizona Child Support Guidelines, effective January 1, 2022, as revised September 21, 2022 (Arizona Supreme
// Court Administrative Order 2022-116; sources/arizona/AO2022-116-child-support-guidelines-2022.pdf) and the official
// Arizona Child Support Calculator v2.2.0 (sources/arizona/cs_calculator-v2.2.0.xlsx), whose method az.js follows:
// shares = ROUND(income / combined, 4); each share to the cent with banker's rounding; over-12 and parenting time
// adjustments unrounded; parenting time % x (basic + over-12) (Guidelines V.D as revised); SSR = 0.8 x wage x 40 x 52 / 12.
// Expected values are the printed guideline figures or are worked by hand from them in the comments, never copied from
// az.js output. Where a printed example rounds differently from the calculator, both are shown.
const assert = require('assert');
const az = require('../../dist/index.cjs').engine('az');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }

const S = az.data.schedule;
const SSR_2021 = 0.8 * 12.15 * 40 * 52 / 12;   // 1,684.80: the guideline examples' "$1,685" (VIII.D.1)

// ---------- Schedule of Basic Support Obligations (PDF pp. 45-58) ----------
is(S.length, 586, 'schedule rows $750-$30,000');
is(S[0].join(' '), '750 159 243 293 328 360 392', 'first row as printed');
is(S[585].join(' '), '30000 2572 3911 4723 5276 5803 6308', 'last row as printed');
// Cells quoted in the guideline text itself:
is(az.schedule(3000, 1).amount, 574, 'II.B.2.d: $3,000, 1 child = $574');
is(az.schedule(2106, 1).amount, 413, 'II.B.2.f Ex.1: $2,106 -> $413');
is(az.schedule(2600, 2).amount, 765, 'II.B.2.f Ex.2: $2,600, 2 children = $765');
is(az.schedule(6000, 2).amount, 1429, 'V.D: $6,000, 2 children = $1,429');
is(az.schedule(8000, 2).amount, 1622, 'V.E: $8,000, 2 children = $1,622');
is(az.schedule(6000, 1).amount, 953, 'V.F: $6,000, 1 child = $953');
is(az.schedule(5400, 1).amount, 914, 'VIII.D.3: $5,400, 1 child = $914');
is(az.schedule(7000, 1).amount, 1031, 'X.A.2: $7,000, 1 child = $1,031');
is(az.schedule(9000, 1).amount, 1188, 'X.A.2.b: $9,000, 1 child = $1,188');
is(az.schedule(5000, 1).amount, 883, 'XII.C: $5,000, 1 child = $883');
// III.A.1.a: "$8,125, which is exactly between $8,100 and $8,150. Round up to ... $8,150"
is(az.schedule(8125, 1).row, 8150, 'III.A.1.a: exactly halfway rounds up');
is(az.schedule(8124.99, 1).row, 8100, 'III.A.1: just under halfway uses the lower row (closest)');
is(az.schedule(8140, 1).row, 8150, 'III.A.1: the closest row, even when above the income');
// Edges: $750 is the first row; below it the calculator uses 0 (MinCAGI); above $30,000 the $30,000 row (III.A.1.c)
is(az.schedule(750, 1).amount, 159, '$750 first row');
is(az.schedule(749.99, 1).amount, 0, 'under $750: 0, as in the calculator');
is(az.schedule(749.99, 1).below, true, 'under $750 flagged');
is(az.schedule(30000, 6).amount, 6308, '$30,000, 6 children');
is(az.schedule(30024.99, 1).amount, 2572, 'just above $30,000 rounds to the $30,000 row');
is(az.schedule(45000, 3).amount, 4723, 'III.A.1.c: above $30,000 uses the $30,000 amount');
is(az.schedule(45000, 3).above, true, 'above $30,000 flagged');
is(az.schedule(30000, 3).above, false, '$30,000 exactly is on the schedule');
// III.A.1.b: more than 6 children -> the 6-children amount
is(az.schedule(6000, 8).amount, 2270, 'more than 6 children uses the 6-children column');

// ---------- Parenting Time Table (V.D) at every boundary ----------
[[0, 0], [19, 0], [20, 0.025], [34, 0.025], [35, 0.05], [49, 0.05], [50, 0.075], [69, 0.075], [70, 0.10], [84, 0.10],
 [85, 0.15], [99, 0.15], [100, 0.175], [114, 0.175], [115, 0.20], [129, 0.20], [130, 0.25], [142, 0.25], [143, 0.325],
 [152, 0.325], [153, 0.40], [163, 0.40], [164, 0.50], [182.5, 0.50]].forEach(([d, p]) => eq(az.ptPercent(d), p, `PT table ${d} days`, 1e-12));
// Days are rounded to a whole day first (calculator: VLOOKUP(ROUND(days, 0)))
eq(az.ptPercent(19.5), 0.025, '19.5 days rounds to 20', 1e-12);
eq(az.ptPercent(19.25), 0, '19.25 days rounds to 19', 1e-12);
// V.F Kyle/Micah: 182 days for 2 children -> average 91 days -> .15
eq(az.ptPercent(182 / 2), 0.15, 'V.F: 91 days -> .15', 1e-12);
// V.C day counting: "8:00 p.m. Thursday to 7:00 a.m. Monday" = 3 days + 11 hours = 3 1/2 days
eq(az.blockDays(3 * 24 + 11), 3.5, 'V.C Ex.1: 3 1/2 days');
eq(az.blockDays(2 * 24 + 17), 3, 'V.C Ex.2: Fri 3 pm - Mon 8 am = 3 days');
eq(az.blockDays(24 + 9), 1.5, 'V.C Ex.3: Sat noon - Sun 9 pm = 1 1/2 days');
eq(az.blockDays(4), 0.25, 'V.C.2.c: 3-5 hours = 1/4 day');
eq(az.blockDays(2), 0, 'V.C.2.d: under 3 hours counts only with routine expenses');
eq(az.blockDays(2, true), 0.25, 'V.C.2.d: under 3 hours with meals = 1/4 day');

// ---------- Self-support reserve (VIII) ----------
// 2026: the calculator's Arizona minimum wage $15.15: 0.8 x 15.15 x 40 x 52 / 12 = 25,209.60 / 12 = 2,100.80
eq(az.ssrAmount(), 2100.80, '2026 SSR at $15.15');
eq(SSR_2021, 1684.80, 'guideline examples: $12.15 -> $2,106 x .80 = $1,685 (1,684.80 unrounded)');
// VIII.D.1: share $400, income $2,106, reserve $1,685 -> 2,106 - 1,685 = 421 >= 400 -> "orders the Guidelines' child support of $400"
eq(az.selfSupport(2106, 400, 1685).amount, 400, 'VIII.D.1');
// VIII.D.2: share $500 -> "may reduce the Child Support Order to the resulting amount of $421"
eq(az.selfSupport(2106, 500, 1685).amount, 421, 'VIII.D.2');
is(az.selfSupport(2106, 500, 1685).applied, 'capped', 'VIII.D.2 flagged');
// Calculator: a test result under $1 orders nothing
eq(az.selfSupport(2101.79, 300, 2100.80).amount, 0, 'test result $0.99 -> 0');
eq(az.selfSupport(2101.80, 300, 2100.80).amount, 1, 'test result $1.00 -> $1');

// ---------- Small worked examples ----------
eq(az.annualize([[7000, 9]]), 5250, 'II.A.1.c: $7,000 x 9 / 12 = $5,250');
eq(az.grossUp(1000, 0.20), 1250, 'II.B.2.b: $1,000 maintenance at 20% tax -> $1,250');
eq(az.insuranceByDependents(270, 120, 3, 1), 50, 'III.B.3.b.ii: (270 - 120) / 3 = $50');
eq(az.insuranceByPersons(300, 4, 1), 75, 'III.B.3.b.iii: 300 / 4 = $75');
eq(az.annualize([[100, 9], [400, 3]]), 175, 'III.B.7: (900 + 1,200) / 12 = $175');
// III.B.2.b: "The Basic Child Support Obligation for 1 child, age 12, is $458. Add $46 ($458 x .10 = $45.80 or $46
// rounded) ... for a total of $504". $458 is the 1-child amount at the $2,350 row; the calculator keeps $45.80 (503.80).
let r = az.calc({ incA: 1400, incB: 950, kids: 1, older: 1, plan: 'B' });
is(r.basic, 458, 'III.B.2.b: basic $458');
eq(r.over12, 45.80, 'III.B.2.b: over-12 adjustment $45.80 (printed rounded to $46)');
eq(r.basic + r.over12, 503.80, 'III.B.2.b: $503.80 (printed $504)');
// III.B.2.c: "the Basic Child Support Obligation for 3 children is $810. If 1 of the 3 children is age 12 or over ...
// ($810 / 3 = $270) ... ($270 x .10 = $27), increasing the obligation to $837". $810 is the 3-children amount at $2,250.
r = az.calc({ incA: 1250, incB: 1000, kids: 3, older: 1, plan: 'B' });
is(r.basic, 810, 'III.B.2.c: basic $810'); eq(r.over12, 27, 'III.B.2.c: prorated $27'); eq(r.basic + r.over12, 837, 'III.B.2.c: $837');
// IV Cameron/Pat: 3,000 / 5,000 = .60
r = az.calc({ incA: 3000, incB: 2000, kids: 1, plan: 'B' });
eq(r.pct.A, 0.60, 'IV: Cameron 60%', 1e-12); eq(r.pct.B, 0.40, 'IV: Pat 40%', 1e-12);
// II.B.2.d: income $3,000 with 1 other child at home -> 3,000 - 574 = $2,426
r = az.calc({ incA: 3000, incB: 3000, otherA: 1, kids: 1, plan: 'B' });
is(r.otherDed.A, 574, 'II.B.2.d deduction'); eq(r.adj.A, 2426, 'II.B.2.d adjusted income $2,426');
// II.B.2.f Ex.1: "$2,106 - $1,685 = $421 ... divided by 2 ... $210.50"
let e = az.equitableShare(2106, 1, 1, 1685);
eq(e.available, 421, 'II.B.2.f Ex.1 available'); eq(e.perChild, 210.50, 'II.B.2.f Ex.1 $210.50');
// Ex.1 also: "Adjusted Child Support Income is only $1,693 ($2,106 - $413)"
eq(az.calc({ incA: 2106, incB: 3000, otherA: 1, kids: 1, plan: 'B' }).adj.A, 1693, 'II.B.2.f Ex.1 $1,693');
// II.B.2.f Ex.2: "$2,600 - $1,685 = $915 ... $915 / 4 = $228.75 ($229 rounded) per child ... adjustment ... $458"
// (the text prints "$1,852 ($2,600 - $765 = $1,835)"; 2,600 - 765 = 1,835)
e = az.equitableShare(2600, 2, 2, 1685);
eq(e.available, 915, 'II.B.2.f Ex.2 available'); eq(e.perChild, 228.75, 'II.B.2.f Ex.2 $228.75 per child');
eq(Math.round(e.perChild) * 2, 458, 'II.B.2.f Ex.2 $458 for two children');
eq(az.calc({ incA: 2600, incB: 3000, otherA: 2, kids: 2, plan: 'B' }).adj.A, 1835, 'II.B.2.f Ex.2 $1,835');

// ---------- Rounding the calculator uses ----------
eq(az.round4(4000 / 6000), 0.6667, '4-decimal share');
eq(az.bankers(1013.75), 1013.75, 'exact cents unchanged');
eq(az.bankers(476.2857), 476.29, 'even cent, fraction .57 rounds up');
eq(az.bankers(100.125), 100.12, 'banker\'s: half to even (down)');
eq(az.bankers(100.135), 100.14, 'banker\'s: half to even (up)');

// ---------- The guideline's worked examples, full calculation ----------
// V.E.1 Taylor (you, $5,000) / Kennedy ($3,000), 2 children, essentially equal time. Printed: 1,622 x .625 = 1,014;
// 1,622 x .5 = 811; 1,014 - 811 = $203. Calculator: 1,013.75 - 811 = 202.75 -> $203.
r = az.calc({ incA: 5000, incB: 3000, kids: 2, plan: 'equal' });
eq(r.share.A, 1013.75, 'V.E.1 Taylor share'); eq(r.pt.A, 811, 'V.E.1 adjustment $811');
is(r.payer, 'A', 'V.E.1 Taylor pays'); is(r.final, 203, 'V.E.1 $203');
// V.E.2 Hayden/Sasha: same, Hayden pays $400 insurance. Printed: 2,022 x .625 = 1,264 - 811 = 453 - 400 = $53.
// Calculator: 1,263.75 - 811 - 400 = 52.75 -> $53.
r = az.calc({ incA: 5000, incB: 3000, kids: 2, plan: 'equal', insA: 400 });
eq(r.combined, 2022, 'V.E.2 combined $2,022'); eq(r.pt.A, 811, 'V.E.2 adjustment on the basic obligation only');
is(r.payer, 'A', 'V.E.2 Hayden pays'); is(r.final, 53, 'V.E.2 $53');

// V.D Charlie ($4,000, 110 days) / Drew ($2,000), 2 children. PRINTED: "Charlie's proportionate share is 67%, or $957
// ($1,429 x .67 = $957) ... ($1,429 x .175 = $250) ... reducing Charlie's child support obligation to $707".
// The example rounds the share to 67%. Calculator method: 4,000 / 6,000 = .6667; 1,429 x .6667 = 952.7143 -> 952.71;
// 1,429 x .175 = 250.075; 952.71 - 250.075 = 702.635 -> $703.
r = az.calc({ incA: 4000, incB: 2000, kids: 2, plan: 'B', days: 110 });
eq(r.share.A, 952.71, 'V.D Charlie share'); eq(r.pt.A, 250.075, 'V.D adjustment'); eq(r.pt.B, 0, 'V.D no adjustment for Drew');
is(r.payer, 'A', 'V.D Charlie pays'); is(r.final, 703, 'V.D $703 (printed $707 with a 67% share)');

// V.F Parker ($2,000; 1 child lives with Parker) / Logan ($4,000; 2 children), two worksheets. Printed: 1,429 x .333 =
// $476; 953 x .667 = $635; "Logan pays $159". Calculator: 1,429 x .3333 = 476.2857 -> 476.29 -> $476;
// 953 x .6667 = 635.3651 -> 635.37 -> $635; 635 - 476 = $159.
// The example doesn't apply the self-support reserve test, so this check leaves it out.
let sp = az.split({ incA: 2000, incB: 4000, kidsA: 1, kidsB: 2, daysA: 0, daysB: 0, ssrOff: true });
eq(sp.withB.share.A, 476.29, 'V.F Parker owes on the 2 children'); eq(sp.withA.share.B, 635.37, 'V.F Logan owes on the 1 child');
is(sp.payer, 'B', 'V.F Logan pays'); is(sp.final, 159, 'V.F $159');
// With the 2026 reserve, Parker (2,000 - 2,100.80 < 1) owes nothing on Logan's worksheet, so Logan pays the full $635.
is(az.split({ incA: 2000, incB: 4000, kidsA: 1, kidsB: 2, daysA: 0, daysB: 0 }).final, 635, 'V.F with the 2026 reserve');

// VIII.D.3 Dakota ($1,400, no parenting time) / Alex ($4,000), 1 child. Printed: 1,400 / 5,400 = 25.93%; 914 x .2593 =
// $237; "$1,400 - $1,685 = $-237" (a misprint: 1,400 - 1,685 = -285) -> zero.
r = az.calc({ incA: 1400, incB: 4000, kids: 1, plan: 'B', days: 0, wage: 12.15 });
eq(r.pct.A, 0.2593, 'VIII.D.3 share 25.93%', 1e-12); eq(r.pre, 237.00, 'VIII.D.3 $237 before the test (914 x .2593 = 237.0002)');
eq(r.ssrTest, -284.80, 'VIII.D.3 test result (printed -237)'); is(r.final, 0, 'VIII.D.3 zero');
is(r.ssrApplied, 'zero', 'VIII.D.3 flagged');
is(az.calc({ incA: 1400, incB: 4000, kids: 1, plan: 'B', days: 0 }).final, 0, 'VIII.D.3 with the 2026 reserve: zero');

// X.A.2.a.i Rory ($4,000, 110 days) / Finley ($3,000), 1 child age 15. PRINTED: "$1,031 + $103 = $1,134 ... 57% of
// $1,134, or $646 ... ($1,134 x .175 = $198) ... Rory's share is $448". The example rounds the share to 57% and the
// over-12 adjustment to $103. Calculator: 1,031 x .10 = 103.10; 1,134.10 x .5714 = 648.02474 -> 648.02;
// 1,134.10 x .175 = 198.4675; 648.02 - 198.4675 = 449.5525 -> $450.
r = az.calc({ incA: 4000, incB: 3000, kids: 1, older: 1, plan: 'B', days: 110 });
eq(r.over12, 103.10, 'X.A.2.a.i over-12'); eq(r.share.A, 648.02, 'X.A.2.a.i share'); eq(r.pt.A, 198.4675, 'X.A.2.a.i adjustment on basic + over-12');
is(r.payer, 'A', 'X.A.2.a.i Rory pays'); is(r.final, 450, 'X.A.2.a.i $450 (printed $448 with a 57% share)');

// X.A.2.a.ii Quinn ($4,000) / Billie ($3,000), age 8, equal time; Quinn pays $250 insurance and $200 child care.
// PRINTED: "$1,481 x .57 = $844 ... $515.50 ... ($328.50 - $250 - $200 = $-121.50) ... Billie pays ... $121.50 ($122
// rounded)". Calculator: 1,481 x .5714 = 846.2434 -> 846.24; 846.24 - 515.50 - 450 = -119.26; Billie: 1,481 x .4286 =
// 634.7566 -> 634.76 - 515.50 = 119.26 -> Billie pays $119.
r = az.calc({ incA: 4000, incB: 3000, kids: 1, plan: 'equal', insA: 250, careA: 200 });
eq(r.combined, 1481, 'X.A.2.a.ii combined'); eq(r.pt.A, 515.50, 'X.A.2.a.ii adjustment');
eq(r.prop.A, -119.26, 'X.A.2.a.ii Quinn after costs'); eq(r.prop.B, 119.26, 'X.A.2.a.ii Billie');
is(r.payer, 'B', 'X.A.2.a.ii Billie pays'); is(r.final, 119, 'X.A.2.a.ii $119 (printed $122 with a 57% share)');

// X.A.2.b.i Leslie ($3,000, 145 days, pays $200 insurance) / Jamie ($6,000), 1 child age 15. PRINTED: "33% of $1,507,
// or $497 ... adjustment of $386 ... ($1,188 x .325 = $386 for 145 days) ... ($111 - $200 = $-89) ... Jamie is ordered to
// pay $89". Two differences: the rounded share, and the parenting time % applied to the basic $1,188 only; the revised
// V.D text ("COMBINATION OF THE Basic Child Support Obligation ... TOGETHER WITH THE OVER 12 ADJUSTMENT") and the
// calculator apply it to 1,188 + 118.80 = 1,306.80. Calculator: combined 1,506.80; 1,506.80 x .3333 = 502.21644 -> 502.22;
// 1,306.80 x .325 = 424.71; 502.22 - 424.71 - 200 = -122.49 -> Jamie pays $122.
r = az.calc({ incA: 3000, incB: 6000, kids: 1, older: 1, plan: 'B', days: 145, insA: 200 });
eq(r.combined, 1506.80, 'X.A.2.b.i combined'); eq(r.share.A, 502.22, 'X.A.2.b.i share'); eq(r.pt.A, 424.71, 'X.A.2.b.i adjustment');
eq(r.prop.A, -122.49, 'X.A.2.b.i Leslie after costs');
is(r.payer, 'B', 'X.A.2.b.i Jamie (more time) pays'); is(r.reversed, true, 'X.A.2.b.i reversed');
is(r.final, 122, 'X.A.2.b.i $122 (printed $89 with 33% and PT on basic only)');

// X.A.2.b.ii Reese ($5,000, pays $500 insurance) / Blake ($4,000), 1 child age 15, equal time. PRINTED: "$1,807 x .5555
// = $1,003.78 or $1,004 ... adjustment of $594 ... ($1,188 x .50) ... ($410 - $500 = $-90) ... Blake is ordered to pay
// $90". Same two differences. Calculator: combined 1,806.80; 5,000 / 9,000 = .5556; 1,806.80 x .5556 = 1,003.85808 ->
// 1,003.86; 1,306.80 x .5 = 653.40; 1,003.86 - 653.40 - 500 = -149.54; Blake: 1,806.80 x .4444 = 802.94192 -> 802.94 -
// 653.40 = 149.54 -> Blake pays $150.
r = az.calc({ incA: 5000, incB: 4000, kids: 1, older: 1, plan: 'equal', insA: 500 });
eq(r.share.A, 1003.86, 'X.A.2.b.ii Reese share'); eq(r.pt.A, 653.40, 'X.A.2.b.ii adjustment'); eq(r.prop.B, 149.54, 'X.A.2.b.ii Blake');
is(r.payer, 'B', 'X.A.2.b.ii Blake pays'); is(r.final, 150, 'X.A.2.b.ii $150 (printed $90 with .5555 and PT on basic only)');

// XII.C third-party caregiver: Charlie $3,000 / Drew $2,000, 1 child with a grandparent who pays $250 child care.
// Printed: 883 + 250 = 1,133; "$1,133 x .60 = $679.80 or $680"; "$1,133 x .40 = $453.20 or $453". The example doesn't
// apply the self-support reserve test, so this check leaves it out (the calculator's "Not Applied" box).
r = az.calc({ incA: 3000, incB: 2000, kids: 1, plan: 'third', caregiverCosts: 250, ssrOff: true });
eq(r.combined, 1133, 'XII.C combined'); is(r.each.A.final, 680, 'XII.C Charlie $680'); is(r.each.B.final, 453, 'XII.C Drew $453');
// With the 2026 reserve: Drew 2,000 - 2,100.80 < 1 -> 0; Charlie 3,000 - 2,100.80 = 899.20 >= 679.80 -> $680
r = az.calc({ incA: 3000, incB: 2000, kids: 1, plan: 'third', caregiverCosts: 250 });
is(r.each.A.final, 680, 'XII.C with SSR: Charlie'); is(r.each.B.final, 0, 'XII.C with SSR: Drew'); is(r.each.B.applied, 'zero', 'XII.C Drew flagged');

// ---------- Edges ----------
// 164 days (not "equal"): .50 to both parents, like equal time. Taylor/Kennedy incomes with Kennedy 164 days:
// Taylor 1,013.75 - 811 = 202.75 -> $203.
r = az.calc({ incA: 5000, incB: 3000, kids: 2, plan: 'A', days: 164 });
eq(r.pt.A, 811, '164 days: custodial parent also gets .50'); is(r.payer, 'A', '164 days: Taylor pays'); is(r.final, 203, '164 days $203');
// 163 days: .40 to the parent with less time only. You $4,000 / other $2,000 with you 163 days, 2 children:
// 952.71 - 1,429 x .40 (571.60) = 381.11 -> $381.
r = az.calc({ incA: 4000, incB: 2000, kids: 2, plan: 'B', days: 163 });
eq(r.pt.B, 0, '163 days: no adjustment for the parent with more time'); is(r.final, 381, '163 days $381');
// 19 vs 20 days: 952.71 - 0 = $953; 952.71 - 1,429 x .025 (35.725) = 916.985 -> $917
is(az.calc({ incA: 4000, incB: 2000, kids: 2, plan: 'B', days: 19 }).final, 953, '19 days: no adjustment');
is(az.calc({ incA: 4000, incB: 2000, kids: 2, plan: 'B', days: 20 }).final, 917, '20 days: 2.5%');
// Self-support reserve, 2026: payer $2,500 / other $2,500, 1 child, no time -> 5,000 row 883 x .5 = 441.50;
// 2,500 - 2,100.80 = 399.20 < 441.50 -> $399
r = az.calc({ incA: 2500, incB: 2500, kids: 1, plan: 'B', days: 0 });
eq(r.pre, 441.50, 'SSR edge: share'); eq(r.ssrTest, 399.20, 'SSR edge: test'); is(r.final, 399, 'SSR edge: capped at $399');
is(az.calc({ incA: 2500, incB: 2500, kids: 1, plan: 'B', days: 0, ssrOff: true }).final, 442, 'SSR not applied: $442 (441.50 rounds up)');
// Clearinghouse fee: under $8 nothing is ordered; $8 is ordered. Payer ACSI 2,108.80 -> test 8.00 caps a larger share at $8.
is(az.calc({ incA: 2108.80, incB: 5000, kids: 1, plan: 'B' }).final, 8, '$8.00 is ordered');
r = az.calc({ incA: 2108.79, incB: 5000, kids: 1, plan: 'B' });
eq(r.amount, 7.99, 'amount $7.99'); is(r.final, 0, 'under the $8 Clearinghouse fee: not imposed'); is(r.belowFee, true, 'below fee flagged');
// Zero income for the parent with less time: test result negative -> 0
is(az.calc({ incA: 0, incB: 4000, kids: 1, plan: 'B' }).final, 0, 'zero income pays 0');
is(az.calc({ incA: 0, incB: 0, kids: 1, plan: 'B' }).error, 'income', 'no income at all');
// Combined under $750: basic 0 (calculator)
r = az.calc({ incA: 400, incB: 300, kids: 1, plan: 'B' });
is(r.basic, 0, 'combined under $750: basic 0'); is(r.final, 0, 'combined under $750: 0');
// Above $30,000: $30,000 row. You $30,000 / other $10,000, 2 children: 3,911 x .75 = 2,933.25 -> $2,933
r = az.calc({ incA: 30000, incB: 10000, kids: 2, plan: 'B' });
is(r.basic, 3911, 'above $30,000 basic'); is(r.final, 2933, 'above $30,000 amount');
// 6 children, all over 12: 6,000 row 2,270 + 10% = 2,497; you 4,000/6,000 -> .6667 x 2,497 = 1,664.7299 -> 1,664.73 -> $1,665
r = az.calc({ incA: 4000, incB: 2000, kids: 6, older: 6, plan: 'B' });
eq(r.over12, 227, '6 children over 12: +10%'); is(r.final, 1665, '6 children over 12');
// Spousal maintenance and court-ordered support paid come off income: 5,000 - 1,000 - 500 = 3,500; with 2,500 -> 6,000
// row, 1 child 953 x (3,500/6,000 = .5833) = 555.8849 -> 555.88 -> $556
r = az.calc({ incA: 5000, incB: 2500, maintA: 1000, supportA: 500, kids: 1, plan: 'B' });
eq(r.adj.A, 3500, 'II.B.2.a/c deductions'); is(r.final, 556, 'deductions amount');
// Deductions larger than income count as $0
r = az.calc({ incA: 1000, incB: 3000, maintA: 1500, kids: 1, plan: 'B' });
eq(r.adj.A, 0, 'negative adjusted income counted as 0'); is(r.clamped.A, true, 'clamped flag');
// Other-children deduction: none when the parent's income is under $750 (calculator)
is(az.otherChildrenDeduction(749, 2), 0, 'no other-children deduction under $750');
is(az.otherChildrenDeduction(3000, 8), 1411, 'more than 6 other children: 6-children column');
// Reversed with no parenting time: you (less time, 0 days) $3,000 pay $1,000 insurance; other parent $3,000; 1 child.
// 6,000 row 953 + 1,000 = 1,953 x .5 = 976.50 - 1,000 = -23.50 -> the other parent pays $24 (X.A.2.b.i); the calculator
// would show $0 here.
r = az.calc({ incA: 3000, incB: 3000, kids: 1, plan: 'B', days: 0, insA: 1000 });
is(r.payer, 'B', 'negative result, no time: other parent pays'); is(r.final, 24, 'negative result amount'); is(r.noTimeReversed, true, 'flag');
// Children mostly with you: the other parent pays. You $2,500, other $3,500 with 0 days, 1 child: 6,000 row 953 x
// (3,500 / 6,000 = .5833) = 555.8849 -> 555.88 -> $556
r = az.calc({ incA: 2500, incB: 3500, kids: 1, plan: 'A', days: 0 });
is(r.payer, 'B', 'plan A: other parent pays'); is(r.final, 556, 'plan A amount');
// Equal time, equal incomes, no costs: nobody pays
is(az.calc({ incA: 3000, incB: 3000, kids: 1, plan: 'equal' }).payer, null, 'equal time and income: no one pays');

// ---------- Review batch 3 fixes ----------
// M3: the share is rounded once to 4 decimals, as DefinedNames!B26 does. You $3,614 / other $5,000, 2 children, mostly
// with the other parent: combined 8,614 -> $8,600 row, 2 children $1,696; 3,614 / 8,614 = 0.41954957 -> .4195 (not
// .4196); 1,696 x .4195 = 711.472 -> 711.47 -> $711.
r = az.calc({ incA: 3614, incB: 5000, kids: 2, plan: 'B', days: 0 });
is(r.basic, 1696, 'M3 basic'); eq(r.pct.A, 0.4195, 'M3 share rounded once', 1e-12); is(r.final, 711, 'M3 $711 as in the workbook');
eq(az.round4(0.354849797), 0.3548, 'round4 never rounds twice', 1e-12);
// M4: the parent with more time pays. You $1,425 (106 days, pay $610 insurance) / other $2,979 (pays $133 child care),
// 3 children, 2 over 12. Combined 4,404 -> $4,400 row, 3 children $1,472; over-12 2/3 x 10% x 1,472 = 98.1333;
// total 1,472 + 98.1333 + 610 + 133 = 2,313.1333; your share .3236 -> 748.5299 -> 748.53; parenting time .175 x
// 1,570.1333 = 274.7733; 748.53 - 274.7733 - 610 = -136.2433 -> the other parent pays 136.24.
// Guideline reading (ours): their test result 2,979 - 2,100.80 = 878.20 is more than 136.24 -> $136.
// Workbook (B42/B44): their own share 1,564.60 - 133 = 1,431.60 is more than 878.20, so 1,431.60 - 878.20 = 553.40 comes
// off 136.24 -> below 0 -> $0.
r = az.calc({ incA: 1425, incB: 2979, kids: 3, older: 2, plan: 'B', days: 106, insA: 610, careB: 133 });
is(r.payer, 'B', 'M4 other parent pays'); eq(r.pre, 136.24, 'M4 amount owed'); is(r.final, 136, 'M4 guideline reading $136');
is(r.workbook, 0, 'M4 the official calculator would show $0');
// Full-time minimum wage pay, for the II.A.4.b note: 15.15 x 40 x 52 / 12 = 2,626.00
eq(az.fullTimeMinWage(), 2626, 'full-time minimum wage pay');

console.log(`ok: ${n} checks passed`);
