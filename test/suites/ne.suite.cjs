// Ported from supportkept.com tests/ne.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Nebraska calculator tests. Run: node tests/ne.test.js
// Sources (saved live in sources/nebraska/, see its README): Neb. Ct. R. §§ 4-201 to 4-222 (Nebraska Child Support Guidelines),
// Worksheets 1-6 and Table 1 ("January 2025"), the amendments of January 29, 2025 (Table 1, § 4-218) and January 28, 2026
// (§ 4-218 $1,330, effective January 1, 2026), and the Nebraska Department of Revenue's 2026 Form 1040N-ES.
// Official examples: §§ 4-206 to 4-208 (the $2,000 / three children example), § 4-203(C) (above $20,000) and Worksheet 6
// (imputed child care credit). Two of them have printing errors; the correct math is tested and the quote is given. There is no
// official state calculator that answers from here (the one the Judicial Branch links is a private, account-based tool), so
// every other expected value is worked by hand in the comments, never taken from this code's output.
const assert = require('assert');
const ne = require('../../dist/index.cjs').engine('ne');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ne.data, T = D.table;
const row = (x) => T.find((r) => r[0] === x);
const base = { incY: 0, incO: 0, kids: 1, care: 'O', taxMode: 'estimate' };
const calc = (o) => ne.calc(Object.assign({}, base, o));
const net = (o) => calc(Object.assign({ incomeMode: 'net' }, o));

// ---------- Table 1 (cells as printed in the January 2025 PDF) ----------
is(T.length, 391, '$500 to $20,000 by $50');
is(row(500).slice(1).join(' '), '50 50 50 50 50 50', 'first row');
is(row(1300).slice(1).join(' '), '50 50 50 50 50 50', '$1,300 row set to $50 by the January 29, 2025 amendment ("50 144" struck)');
is(row(1350).slice(1).join(' '), '169 237 270 287 294 304', '$1,350 row');
is(row(2000).slice(1).join(' '), '387 575 712 796 860 889', '$2,000 row (§§ 4-206, 4-208: $712, $575, $387)');
is(row(2400).slice(1).join(' '), '464 687 851 951 1046 1137', '$2,400 row (bottom of page 1)');
is(row(20000).slice(1).join(' '), '2282 3220 3732 4169 4586 4985', '$20,000 row (§ 4-203(C): "the schedule amount at $20,000 is $2,282")');
is(D.ssr, 1330, '§ 4-218 $1,330 (2026)'); is(D.effective, '2026-01-01', 'effective January 1, 2026');
is(D.minFlat + '/' + D.minPct, '50/0.1', '§ 4-209'); is(D.jointOver + '/' + D.jointLo, '142/109', '§ 4-212');
is(D.aboveRates.slice(1).join(' '), '0.1 0.1 0.1 0.12 0.13 0.14', '§ 4-203(C) percentages');
is(D.careThreshold.slice(1).join(' '), '2600 3100 3400 3550 3650 3800', '§ 4-214 thresholds');

// ---------- Lookups ----------
is(ne.table(2000, 3).amount, 712, '§ 4-206: "$2,000 and there were three children, we would find $712"');
is(ne.table(2049.99, 3).amount, 712, 'between rows: the row at or below (our convention)');
is(ne.table(2049.99, 3).next.amount, 730, 'next row shown');
is(ne.table(2050, 3).amount, 730, 'on a row');
is(ne.table(300, 2).amount, 50, 'below $500: the $500 row');
is(ne.table(0, 1).amount, 50, '$0: the $500 row');
is(ne.table(20000, 1).amount, 2282, '$20,000 exactly is on the table');
is(ne.table(20000.01, 1).above, true, 'above $20,000');
is(ne.table(1e6, 9).kids, 6, 'more than six children: the six-children column');

// ---------- Official example, §§ 4-206 to 4-208 ----------
// "if F had a monthly net income of $1,500 and M had a monthly income of $500, each parent's monthly share would be $534 for F
// (.75 times $712) and $178 for M (.25 times $712)"; § 4-208: "$431.25 (.75 times $575) when there are two children, and $290.25
// (.75 times $387) when there is one child". The example ignores § 4-218: $1,500 - $534 = $966 < $1,330, so today F pays
// $1,500 - $1,330 = $170, more than the § 4-209 minimum (greater of $50 and 10% x $1,500 = $150).
let r = net({ incY: 1500, incO: 500, kids: 3 });
eq(r.share.Y, 0.75, 'F 75%'); eq(r.line7, 712, 'line 7 $712'); eq(r.line10.Y, 534, 'F $534'); eq(r.line10.O, 178, 'M $178');
is(r.lim.applies, true, '§ 4-218 applies'); eq(r.lim.min, 150, 'minimum $150'); is(r.amount, 170, 'today: $170'); is(r.payer, 'Y', 'F pays');
eq(net({ incY: 1500, incO: 500, kids: 2 }).line10.Y, 431.25, '§ 4-208 two children $431.25');
eq(net({ incY: 1500, incO: 500, kids: 1 }).line10.Y, 290.25, '§ 4-208 one child $290.25');
is(JSON.stringify(r.ws4), JSON.stringify([[2, 170], [1, 170]]), 'Worksheet 4 amounts after § 4-218');
r = net({ incY: 500, incO: 1500, kids: 3, care: 'Y' });
is(r.amount, 170, 'role swap: same $170'); is(r.payer, 'O', 'role swap: the other parent pays');

// ---------- Official example, § 4-203(C), above $20,000 ----------
// "if the combined net parental income is $30,000 monthly and there is one child, the schedule amount at $20,000 is $2,282. Ten
// percent of the net income above $20,000 is $2,000 ($20,000 times .10). Therefore, the basic obligation is $4,282 ($2,282 plus
// $2,000). If the obligor's share of the total net income is 85 percent, the obligor's share of the support is $3,640."
// Printing error: 10% of the $10,000 above $20,000 is $1,000, so the basic obligation is $3,282 and 85% of it is $2,789.70 =
// $2,790. The least the guidelines allow (the amount at $20,000): 85% x $2,282 = $1,939.70 = $1,940.
r = net({ incY: 25500, incO: 4500 });
eq(r.t.base, 2282, '$2,282 at $20,000'); eq(r.t.extra, 1000, '10% of $10,000'); eq(r.t.amount, 3282, 'basic obligation $3,282');
eq(r.share.Y, 0.85, '85%'); is(r.amount, 2790, '$2,790'); is(r.floor, 1940, 'floor $1,940'); is(r.above, true, 'above');
// Four children, all income one parent's: $4,169 + 12% x $10,000 = $5,369; floor $4,169.
r = net({ incY: 30000, incO: 0, kids: 4 });
is(r.amount, 5369, 'four children above $20,000'); is(r.floor, 4169, 'floor four children');
// Six children: $4,985 + 14% x $5,000 = $5,685 (our reading: 14% of the excess).
is(net({ incY: 25000, incO: 0, kids: 6 }).amount, 5685, 'six children, 14% of the excess');

// ---------- Official example, Worksheet 6 ----------
// "if Monthly Childcare Expenses (line 4) are $400, line 5 would be $100 ($400 x 0.25 = $100) ... If there is one child, the lesser
// of line 5 and $62.50 would be $62.50 ... the net childcare expenses ... would be $337.50". For two or more children the worksheet
// says "the lesser of line 5 and $100 would be $100 ... $300", using the one-child line 5; § 4-214 says "20 percent of the childcare
// expense, not to exceed $100 per month for two or more children": 20% x $400 = $80, net $320 (the rule's math, tested).
let c = ne.childCare(400, 1, 3000, 1);
eq(c.credit, 62.5, 'one child: $62.50'); eq(c.net, 337.5, 'net $337.50');
c = ne.childCare(400, 2, 4000, 1); eq(c.credit, 80, 'two children: 20% x $400 = $80'); eq(c.net, 320, 'net $320');
eq(ne.childCare(600, 3, 4000, 1).credit, 100, 'cap $100'); eq(ne.childCare(200, 1, 3000, 1).credit, 50, '25% x $200 = $50');
is(ne.childCare(400, 1, 2600, 1).credit, 0, '§ 4-214 "above $2,600": exactly $2,600 gets no credit (Worksheet 6 asks "less than"; the rule)');
is(ne.childCare(400, 1, 2600.01, 1).credit, 62.5, 'above $2,600');
is(ne.childCare(400, 6, 3800, 1).credit, 0, 'six children at $3,800: none'); is(ne.childCare(400, 6, 3801, 1).credit, 80, 'six children above $3,800');

// ---------- Tax estimate (hand-worked) ----------
// $4,000 single, 1 exemption: federal (48,000 - 16,100 = 31,900): 1,240 + 19,500 x 12% = 3,580 -> $298.33; Nebraska (48,000 -
// 8,850 = 39,150): 825.71 + 14,390 x 4.55% = 1,480.455 - 176 = 1,304.455 -> 1,304.46 / 12 = $108.71; FICA 7.65% = $306.00.
let t = ne.taxes(4000, 'single', 1);
eq(t.fed, 298.33, 'fed'); eq(t.state, 108.71, 'NE'); eq(t.fica, 306, 'FICA');
// $3,000 head of household, 2 exemptions: federal (36,000 - 24,150 = 11,850) x 10% = 1,185 -> $98.75; Nebraska (36,000 - 12,950 =
// 23,050): 189.42 + 15,350 x 3.51% = 728.205 - 352 = 376.205 -> 376.21 / 12 = $31.35.
t = ne.taxes(3000, 'hoh', 2); eq(t.fed, 98.75, 'hoh fed'); eq(t.state, 31.35, 'hoh NE'); eq(t.fica, 229.5, 'hoh FICA');
// $20,000 single (240,000 a year): federal 1,240 + 4,560 + 12,166 + 23,058 + 22,125 x 32% (7,080) = 48,104; Nebraska (231,150):
// 1,514.58 + 191,250 x 4.55% = 10,216.455 - 176 = 10,040.455 -> 10,040.46; FICA 184,500 x 6.2% + 240,000 x 1.45% + 40,000 x 0.9%
// = 11,439 + 3,480 + 360 = 15,279.
t = ne.taxes(20000, 'single', 1); eq(t.annual.fed, 48104, 'high fed'); eq(t.annual.state, 10040.46, 'high NE'); eq(t.annual.fica, 15279, 'high FICA');
eq(ne.taxes(800, 'hoh', 3).state, 0, 'Nebraska tax not below $0 (9,600 - 12,950 < 0)');
eq(ne.taxes(4000, 'mfs', 1).state, 108.71, 'MFS = single schedule and deduction');
// Nebraska schedule spot checks against the printed base amounts.
eq(ne.neTax(39900, 'single'), 1514.58, 'single at $39,900', 0.006); eq(ne.neTax(59160, 'hoh'), 2198.88, 'hoh at $59,160', 0.006);

// ---------- Calculator defaults: $4,000 / $3,000 gross, one child with the other parent ----------
// You: 4,000 - 298.33 - 108.71 - 306 = 3,286.96. Other parent (head of household, one child claimed): 3,000 - 98.75 - 31.35 -
// 229.50 = 2,640.40. Combined 5,927.36 -> row $5,900: $945. Your share 3,286.96 / 5,927.36 = 55.4539% -> $524.04 -> $524.
r = calc({ incY: 4000, incO: 3000 });
eq(r.p.Y.net, 3286.96, 'your net'); eq(r.p.O.net, 2640.4, 'other net'); eq(r.combined, 5927.36, 'combined');
is(r.t.row, 5900, 'row 5900'); eq(r.line10.Y, 524.04, 'line 10'); is(r.amount, 524, '$524'); is(r.payer, 'Y', 'you pay');
r = calc({ incY: 3000, incO: 4000, care: 'Y' }); is(r.amount, 524, 'role swap $524'); is(r.payer, 'O', 'role swap payer');

// ---------- § 4-218 and § 4-209 ----------
// NCP net $1,400, CP $6,000: combined 7,400 -> $1,048; 1,400 / 7,400 x 1,048 = $198.27; 1,400 - 198.27 < 1,330: allowed $70;
// minimum the greater of $50 and $140 -> $140.
r = net({ incY: 1400, incO: 6000 }); eq(r.line10.Y, 198.27, 'line 10'); is(r.lim.minUsed, true, 'minimum used'); is(r.amount, 140, '$140');
// The § 4-209 minimum stops the § 4-218 cut but never raises the amount above what it was before the cut (our reading; review 13
// H1). NCP net $1,200 alone: table $50 (combined at or below $1,300), line 10 $50; 1,200 < 1,330: allowed $0; the minimum
// (greater of $50 and $120) is above $50, so $50 stays; the note gives the $120 the court may order.
r = net({ incY: 1200, incO: 0 }); is(r.amount, 50, '$1,200 alone -> $50'); is(r.lim.minAbove, true, 'minimum $120 above, noted'); eq(r.lim.min, 120, '$120');
r = net({ incY: 0, incO: 1200, care: 'Y' }); is(r.amount, 50, 'role swap $50'); is(r.payer, 'O', 'role swap payer');
// Net $1,000 / $250: combined 1,250 -> $50 x 80% = $40; minimum $100 is above it -> $40.
is(net({ incY: 1000, incO: 250 }).amount, 40, '$1,000 / $250 -> $40');
// Both $0: no shares, line 10 $0 -> $0 (the $50 minimum is in the note). NCP $0: share 0% -> $0.
r = net({ incY: 0, incO: 0 }); is(r.amount, 0, 'both $0 -> $0'); is(r.share, null, 'shares undefined'); is(r.lim.minAbove, true, '$50 noted');
is(net({ incY: 0, incO: 3000 }).amount, 0, 'NCP $0 -> $0');
// Net $300 / $100: table $50, NCP 75% = $37.50; allowed $0; minimum $50 above -> $37.50 -> $38.
is(net({ incY: 300, incO: 100 }).amount, 38, 'below $500 -> $38');

// Worksheet 3 near equal time with low incomes (no cliff at $1,330 or at 182 / 183 days).
// $1,329 / $1,300, 1 child, 182 days with you: combined 2,629 -> row 2,600 $503; line 3 754.50; line 4 you 754.50 x 1,329/2,629 =
// 381.41, other 373.09; line 7 373.09 x 182/365 = 186.03; line 8 381.41 x 183/365 = 191.23; difference 5.20, you pay. 1,329 - 5.20
// < 1,330: allowed $0; the minimum $132.90 is above $5.20, so $5.20 stays -> $5.
r = net({ incY: 1329, incO: 1300, care: 'joint', daysY: 182 });
eq(r.line7, 186.03, 'W3 line 7'); eq(r.line8, 191.23, 'W3 line 8'); eq(r.line16, 5.2, 'W3 difference'); is(r.amount, 5, '$5'); is(r.payer, 'Y', 'you pay');
r = net({ incY: 1300, incO: 1329, care: 'joint', daysY: 183 }); is(r.amount, 5, 'role swap $5'); is(r.payer, 'O', 'role swap payer');
// $1,340 / $1,300, 182 days: 2,640 -> $503; line 4 382.97 / 371.53; line 7 371.53 x 182/365 = 185.26; line 8 382.97 x 183/365 = 192.01;
// 6.75; 1,340 - 6.75 >= 1,330: no limitation -> $7.
r = net({ incY: 1340, incO: 1300, care: 'joint', daysY: 182 }); eq(r.line16, 6.75, 'difference'); is(r.lim.applies, false, 'no limitation'); is(r.amount, 7, '$7');
// $1,000 / $1,000: 2,000 -> $387 x 1.5 = 580.50; 290.25 each; 182 days with you: line 7 290.25 x 182/365 = 144.73, line 8 290.25 x
// 183/365 = 145.52: you pay 0.79 -> $1. 183 days with you: the other parent pays $1.
r = net({ incY: 1000, incO: 1000, care: 'joint', daysY: 182 }); eq(r.line16, 0.79, 'difference'); is(r.amount, 1, '$1'); is(r.payer, 'Y', 'you pay');
r = net({ incY: 1000, incO: 1000, care: 'joint', daysY: 183 }); is(r.amount, 1, '$1'); is(r.payer, 'O', 'the other parent pays');

// Worksheet 2 with low incomes, 2 children, one with each parent.
// $1,300 / $1,250: 2,550 -> $729; per child 364.50; you owe 1,300/2,550 x 364.50 = 185.82; other 178.68; 7.14; 1,300 < 1,330: the
// minimum $130 is above 7.14 -> $7.
r = net({ incY: 1300, incO: 1250, kids: 2, care: 'split', splitY: 1 }); eq(r.line11, 7.14, 'W2 difference'); is(r.amount, 7, '$7'); is(r.payer, 'Y', 'you pay');
r = net({ incY: 1250, incO: 1300, kids: 2, care: 'split', splitY: 1 }); is(r.amount, 7, 'role swap $7'); is(r.payer, 'O', 'role swap payer');
// $1,350 / $1,250: 2,600 -> $743; per child 371.50; 192.89 - 178.61 = 14.28; 1,350 - 14.28 >= 1,330 -> $14.
r = net({ incY: 1350, incO: 1250, kids: 2, care: 'split', splitY: 1 }); eq(r.line11, 14.28, 'W2 difference'); is(r.amount, 14, '$14');

// Premium larger than what is left after the limitation (review 13 M2): net $1,200 / $3,000, 1 child, you pay $300: combined 4,200 ->
// $775 + 300 = 1,075 x 1,200/4,200 = 307.14; allowed $0; the cut stops at the minimum $120 (below 307.14); 120 - 300 < 0 -> $0.
r = net({ incY: 1200, incO: 3000, premY: 300 }); eq(r.lim.S, 120, 'obligation after the limitation'); is(r.amount, 0, '$0'); is(r.lim.negative, true, 'premium above it');

// NCP net $3,000, CP $1,000, 2 children: combined 4,000 -> $1,098 x 75% = $823.50; 3,000 - 823.50 = 2,176.50 >= 1,330: no limit.
r = net({ incY: 3000, incO: 1000, kids: 2 }); is(r.lim.applies, false, 'no limitation'); is(r.amount, 824, '$823.50 -> $824');
// NCP net $1,800, CP $1,000, 1 child: combined 2,800 -> row $2,800, $541 (Table 1 page 2) x 1,800/2,800 = $347.79;
// 1,800 - 347.79 = 1,452.21 >= 1,330: no limitation -> $348.
is(row(2800)[1], 541, 'cell 2,800 one child');
r = net({ incY: 1800, incO: 1000 }); is(r.lim.applies, false, 'no limitation at $1,800'); is(r.amount, 348, '$348');
// NCP net $1,500, CP $1,500, 1 child: combined 3,000 -> $580 x 50% = $290; 1,500 - 290 = 1,210 < 1,330: allowed $170; minimum
// $150 -> $170.
r = net({ incY: 1500, incO: 1500 }); is(r.lim.applies, true, 'limitation'); is(r.lim.minUsed, undefined, 'minimum not needed'); is(r.amount, 170, '$170');
// Same with child care $400 paid by the other parent ($1,500 entered, below $2,600: no credit): share $200; total 290 + 200 = 490
// > 170 allowed: support stays $170, child care cut to $0.
r = net({ incY: 1500, incO: 1500, careCost: 400 }); eq(r.cc.amount, 200, 'care share'); is(r.support, 170, 'support first'); is(r.careAdd, 0, 'care cut');
// NCP $2,000, CP $1,500, child care $600 (CP $1,500: no credit): combined 3,500 -> $671 x 4/7 = $383.43 support; care 600 x 4/7 =
// $342.86; together 726.29 leave less than $1,330 (allowed 670): support stays $383.43 -> $383, care cut to 286.57 -> $287.
r = net({ incY: 2000, incO: 1500, careCost: 600 }); is(r.support, 383, 'support kept'); is(r.careAdd, 287, 'care cut to the allowance'); is(r.amount, 670, 'total $670');

// ---------- Children's health insurance (lines 8-11) ----------
// Net 4,000 / 3,000, one child: combined 7,000 -> $1,010. Other parent pays $200: line 9 $1,210 x 4/7 = $691.43 -> $691.
is(net({ incY: 4000, incO: 3000, premO: 200 }).amount, 691, 'premium paid by the other parent');
// You pay $200: $691.43 - $200 = $491.43 -> $491.
is(net({ incY: 4000, incO: 3000, premY: 200 }).amount, 491, 'premium credit');
// You pay $2,000: line 9 $3,010 x 4/7 = $1,720 - $2,000 < 0 -> $0.
r = net({ incY: 4000, incO: 3000, premY: 2000 }); is(r.amount, 0, 'negative line 12 -> $0'); is(r.lim.negative, true, 'flag');

// ---------- Child care (§ 4-214) ----------
// Net 4,000 / 3,000, care $500 paid by the other parent (entered income $3,000 > $2,600): credit $62.50, net $437.50 x 4/7 = $250;
// support $1,010 x 4/7 = $577.14 -> $577; total $827.
r = net({ incY: 4000, incO: 3000, careCost: 500 }); eq(r.cc.amount, 250, 'care share'); is(r.support, 577, 'support'); is(r.amount, 827, 'total');

// ---------- Joint physical custody (§ 4-212, Worksheet 3) ----------
// Net 4,000 / 3,000, one child, you 200 days: line 3 = 1,010 x 1.5 = 1,515; line 4 you 865.71, other 649.29; line 7 (other to you)
// 649.29 x 200/365 = 355.78; line 8 (you to other) 865.71 x 165/365 = 391.35; you pay 35.57 -> $36.
r = net({ incY: 4000, incO: 3000, care: 'joint', daysY: 200 });
is(r.ws, 3, 'W3'); eq(r.line3, 1515, 'line 3'); eq(r.line7, 355.78, 'line 7'); eq(r.line8, 391.35, 'line 8'); is(r.amount, 36, '$36'); is(r.payer, 'Y', 'you pay');
r = net({ incY: 3000, incO: 4000, care: 'joint', daysY: 165 }); is(r.amount, 36, 'role swap W3'); is(r.payer, 'O', 'role swap W3 payer');
// 143 days for you (222 for the other parent): both exceed 142 -> W3. line 7 649.29 x 143/365 = 254.38; line 8 865.71 x 222/365 =
// 526.54; you pay 272.16 -> $272.
r = net({ incY: 4000, incO: 3000, care: 'joint', daysY: 143 }); is(r.ws, 3, '143 days: W3'); is(r.amount, 272, '$272');
// 142 days: one parent 109-142 -> the court's discretion; Worksheet 1 shown ($577.14 -> $577), Worksheet 3 alternative: line 7
// 649.29 x 142/365 = 252.60; line 8 865.71 x 223/365 = 528.91; 276.31 -> $276.
r = net({ incY: 4000, incO: 3000, care: 'joint', daysY: 142 });
is(r.ws, 1, '142 days: W1'); is(r.amount, 577, 'W1 $577'); is(r.alt3.amount, 276, 'W3 alternative $276'); is(r.flags.includes('jointDiscretion'), true, 'discretion');
r = net({ incY: 4000, incO: 3000, care: 'joint', daysY: 109 }); is(r.flags.includes('jointDiscretion'), true, '109 days: discretion');
r = net({ incY: 4000, incO: 3000, care: 'joint', daysY: 108 }); is(r.flags.includes('jointUnder'), true, '108 days: W1 only'); is(r.alt3, undefined, 'no W3');
r = net({ incY: 4000, incO: 3000, care: 'joint', daysY: 300 }); is(r.ws, 1, '300 days for you: other parent has 65'); is(r.payer, 'O', 'the other parent pays');
// Equal incomes, 182 / 183 days: line 4 equal (757.50 each at combined 8,000? no: net 3,500 each -> 7,000 -> 1,515 / 2 = 757.50);
// line 7 757.50 x 182/365 = 377.71; line 8 757.50 x 183/365 = 379.79; you pay 2.08 -> $2 (more than 142 days each, no limitation).
r = net({ incY: 3500, incO: 3500, care: 'joint', daysY: 182 }); is(r.amount, 2, 'near-equal time $2'); is(r.payer, 'Y', 'payer');

// ---------- Split custody (§ 4-211, Worksheet 2) ----------
// Net 4,000 / 3,000, three children, one with you: Table $1,776 / 3 = $592; you owe 4/7 x 592 x 2 = 676.57; other owes 3/7 x 592 =
// 253.71; you pay 422.86 -> $423.
r = net({ incY: 4000, incO: 3000, kids: 3, care: 'split', splitY: 1 });
is(r.ws, 2, 'W2'); eq(r.perChild, 592, 'per child'); eq(r.owes.Y, 676.57, 'you owe'); eq(r.owes.O, 253.71, 'other owes'); is(r.amount, 423, '$423');
r = net({ incY: 3000, incO: 4000, kids: 3, care: 'split', splitY: 2 }); is(r.amount, 423, 'role swap W2'); is(r.payer, 'O', 'role swap W2 payer');
r = net({ incY: 4000, incO: 3000, kids: 3, care: 'split', splitY: 0 }); is(r.flags.includes('splitNone'), true, 'split with none -> W1'); is(r.ws, 1, 'W1');

// ---------- Deductions ----------
// Gross $5,000: voluntary retirement $300 capped at 4% = $200; own insurance $400 capped at 5% = $250; mandatory $350 replaces it.
r = calc({ incY: 5000, incO: 3000, retVolY: 300, ownHealthY: 400 });
eq(r.p.Y.retire, 200, '4% cap'); eq(r.p.Y.ownHealth, 250, '5% cap'); is(r.p.Y.retireCapped, true, 'capped');
eq(calc({ incY: 5000, incO: 3000, retMandY: 350, retVolY: 300 }).p.Y.retire, 350, 'mandatory used, voluntary ignored');
r = calc({ incY: 1000, incO: 3000, priorY: 5000 }); eq(r.p.Y.net, 0, 'deductions above income -> $0'); is(r.flags.includes('negativeY'), true, 'flag');
// Taxes entered: gross 4,000 minus 500 + 100 + 300 = 3,100.
eq(calc({ incY: 4000, incO: 3000, taxMode: 'enter', fedY: 500, stateY: 100, ficaY: 300 }).p.Y.net, 3100, 'entered taxes');
// Automatic filing status: the parent the children live with claims them.
r = calc({ incY: 4000, incO: 3000, kids: 2 }); is(r.p.O.status + r.p.O.deps + r.p.Y.status + r.p.Y.deps, 'hoh2single0', 'auto status');
r = calc({ incY: 4000, incO: 3000, kids: 2, statusY: 'hoh', depsY: 1 }); is(r.p.Y.status + r.p.Y.deps, 'hoh1', 'chosen status');
is(calc({ incY: '', incO: 3000 }).error, 'income', 'blank income');

// ---------- Role swap fuzz: the same family gives the same result whichever parent is "you" ----------
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) {
  const a = Math.round(rnd() * 15000), b = Math.round(rnd() * 15000), kids = 1 + Math.floor(rnd() * 6);
  const pa = rnd() < 0.3 ? Math.round(rnd() * 400) : 0, pb = rnd() < 0.3 ? Math.round(rnd() * 400) : 0, cc = rnd() < 0.3 ? Math.round(rnd() * 900) : 0;
  const mode = rnd() < 0.5 ? 'net' : 'gross', care = ['O', 'joint', 'split'][Math.floor(rnd() * 3)];
  const days = Math.floor(rnd() * 366), sy = Math.floor(rnd() * (kids + 1));
  const x = calc({ incomeMode: mode, incY: a, incO: b, kids, care, daysY: days, splitY: sy, premY: pa, premO: pb, careCost: cc });
  const y = calc({ incomeMode: mode, incY: b, incO: a, kids, care: care === 'O' ? 'Y' : care, daysY: 365 - days, splitY: kids - sy, premY: pb, premO: pa, careCost: cc });
  is(x.amount, y.amount, `swap amount ${JSON.stringify([a, b, kids, mode, care, days, sy, pa, pb, cc])}`);
  is(x.payer === null ? null : (x.payer === 'Y' ? 'O' : 'Y'), y.payer, 'swap payer');
  assert.ok(isFinite(x.amount) && x.amount >= 0, 'finite, not negative');
}

console.log(`ok: ${n} checks passed`);
