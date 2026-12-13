// Ported from supportkept.com tests/wi.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Wisconsin calculator tests. Run: node tests/wi.test.js
// Sources (saved in sources/wisconsin/): Wis. Admin. Code ch. DCF 150 (Register November 2024 No. 827) with its notes, which
// print worked examples; DCF 150 Appendix C (2026 federal poverty guidelines, effective March 1, 2026); the DCF Worksheets
// and Calculators page (examples) and worksheets (June 2024); HHS 2026 poverty guidelines. Expected values are quoted from
// those documents or worked by hand in the comments, never taken from this code's output.
// Every printed example in DCF 150 and on the DCF page is reproduced below, with three caveats: the equivalent-care note rounds
// the time shares to whole percents and then subtracts wrongly ($663.75 - $307.50 printed as $367.50; correct $356.25; with
// unrounded shares $361.87); the serial-family note prints $325.12 for 325.125; DCF's split example rounds lines to dollars.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const wi = require('../../dist/index.cjs').engine('wi');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = wi.data, R = D.appC.rows;
// Official examples are percentage-standard examples: the low/high-income options are off unless a test says otherwise.
const calc = (o) => wi.calc(Object.assign({ plan: 'same', eqA: 0, eqB: 0, low: false, high: false, today: '2026-11-11' }, o));
const both = (o) => calc(Object.assign({ low: true, high: true }, o));

// ---------- Data (DCF 150.035(2), 150.04(3) notes, 150.04(5), Appendix C) ----------
is(D.pct.join(' '), '17 25 29 31 34', '150.035(2): "17% ... 25% ... 29% ... 31% ... 34% for 5 or more children"');
is([D.proRata['2'], D.proRata['3'], D.proRata['4'], D.proRata['5']].join(' '), '12.5 9.67 7.75 6.8', 'pro rata notes "12.5% ... 9.67% ... 7.75% ... 6.8% for each child"');
is(D.high.mid.join(' '), '14 20 23 25 27', '150.04(5)(c) "14% ... 20% ... 23% ... 25% ... 27%"');
is(D.high.top.join(' '), '10 15 17 19 20', '150.04(5)(d) "10% ... 15% ... 17% ... 19% ... 20%"');
is(D.high.from + ' ' + D.high.to, '7000 12500', '$7,000 and $12,500');
is(D.shared.days + ' ' + D.shared.pct + ' ' + D.shared.multiplier, '92 25 1.5', '"at least 25 percent or 92 days"; "by 150%"');
is(R.length, 29, 'Appendix C 2026: 29 rows');
is(JSON.stringify(R[0]), '[998,[11.22,16.5,19.14,20.46,22.44],[112,165,191,204,224]]', 'first row "$998.00 11.22% $112 16.50% $165 19.14% $191 20.46% $204 22.44% $224"');
is(JSON.stringify(R[14]), '[1500,[14.11,20.75,24.07,25.73,28.22],[212,311,361,386,423]]', 'row "$1,500.00": 14.11% $212 ... 28.22% $423');
is(JSON.stringify(R[27]), '[1995,[16.79,24.7,28.65,30.62,33.59],[335,493,572,611,670]]', 'row "$1,995.00": 16.79% $335 ... 33.59% $670');
is(JSON.stringify(R[28]), '[2031,[17,25,29,31,34],[345,508,589,630,691]]', 'last row "$2,031.00": 17.00% $345 ... 34.00% $691');
is(D.appC.effective, '2026-03-01', '"Effective March 1, 2026"'); is(D.appC.nextEdition, '2027-03-01', '"effective March 1, 2027"');
// HHS 2026: one person $15,960. 75% / 12 = 997.50 (first row $998); 150% / 12 = 1,995 (row $1,995).
eq(15960 * 0.75 / 12, 997.5, '75% of the 2026 guideline'); is(R[0][0], 998, 'first row = $997.50 rounded up'); eq(15960 * 1.5 / 12, R[27][0], '150% row');

// ---------- WI-O1: DCF 150.035(1) note (and the DCF tools page): shared placement ----------
// "Parent A: $2,000 ... 219 days a year or 60%. Parent B: $3,000 ... 146 days a year or 40%." "$2,000 X 25% = $500 / $3,000 X
// 25% = $750"; "$500 X 150% = $750 $750 X 150% = $1125"; "$750 X 40% = $300 / $1125 X 60% = $675"; "$675 - $300 = $375".
let r = calc({ kids: 2, incA: 2000, incB: 3000, nightsA: 219 });
is(r.mode, 'shared', 'WI-O1 shared placement'); eq(r.placement.shareA, 0.6, 'WI-O1 219/365 = 60%');
eq(r.line2.A, 500, 'WI-O1 A $500'); eq(r.line2.B, 750, 'WI-O1 B $750'); eq(r.line3.A, 750, 'WI-O1 A $750'); eq(r.line3.B, 1125, 'WI-O1 B $1125');
eq(r.line4.A, 300, 'WI-O1 A $300'); eq(r.line4.B, 675, 'WI-O1 B $675'); is(r.payer, 'B', 'WI-O1 Parent B pays'); eq(r.amount, 375, 'WI-O1 $375');
is(r.capped, false, 'WI-O1 $375 < B\'s designated $750');
// Same with the options on: neither income is in the low- or high-income range ($2,000 > $1,995 row uses the full 25%).
eq(both({ kids: 2, incA: 2000, incB: 3000, nightsA: 219 }).amount, 375, 'WI-O1 with options on');

// ---------- WI-O2: equivalent care note ----------
// "Parent A ... 271 days ... Parent B ... 94 days ... also provides day care 4 days a week from 3 pm - 9 pm and Provides dinner
// ... 46 weeks per year. (4) 6 hour blocks per week = 2 overnights X 46 weeks= 92 overnights per year Total number of overnights
// = 457 (271 + 94 + 92) Parent A = 59% Parent B = 41%"; "$750 X 41% = $307.50 / $1125 X 59% = $663.75"; "$663.75 - $307.50 =
// $367.50" (a slip: the difference is $356.25). The note rounds 186/457 = .407 to 41%. Unrounded: 750 x 186/457 = 305.2516, 1125 x 271/457 = 667.1225, offset
// 361.8709 -> $361.87; the DCF shared-placement calculator returned 361.870897... (research/wi-data.json).
r = calc({ kids: 2, incA: 2000, incB: 3000, nightsA: 271, eqB: 92 });
is(r.placement.total, 457, 'WI-O2 total 457'); is(r.placement.timeB, 186, 'WI-O2 B 94 + 92'); is(r.mode, 'shared', 'WI-O2 shared');
eq(r.amount, 361.87, 'WI-O2 unrounded shares $361.87 (DCF calculator)'); is(r.payer, 'B', 'WI-O2 B pays');
// The printed arithmetic with the note's rounded shares:
// Printing error in the note: "$663.75 - $307.50 = $367.50", but 663.75 - 307.50 = 356.25. We test the correct math.
eq(750 * 0.41, 307.5, 'WI-O2 printed $307.50'); eq(1125 * 0.59, 663.75, 'WI-O2 printed $663.75'); eq(663.75 - 307.5, 356.25, 'WI-O2 correct offset with rounded shares $356.25');
// Engine with exactly 59% / 41% shares (no equivalent care, 365 x .59 = 215.35 overnights with A): $356.25.
eq(calc({ kids: 2, incA: 2000, incB: 3000, nightsA: 365 * 0.59 }).amount, 356.25, 'WI-O2 with the note\'s 59/41 shares');

// ---------- WI-O3: child's Social Security benefit, 150.03(5)(b) note ----------
// "Parent A has placement 146 days or 40% ... Parent B ... 219 days or 60% ... Parent A $2000 ... Parent B $2500 ... Parent B
// receives a $1000 per month child's benefit"; "$500 X 150% = $750 $625 X 150% = $937.50"; "$750 X 60% = $450"; "$937.50 X
// 40% = $375"; "$1,000 X 40% = $400"; "$375 + $400 = $775"; "$775 - $450 = $325 (Parent B)".
r = calc({ kids: 2, incA: 2000, incB: 2500, nightsA: 146, benefit: 1000, benefitTo: 'B' });
eq(r.line4.A, 450, 'WI-O3 A $450'); eq(r.benefit.added, 400, 'WI-O3 $400'); eq(r.line4.B, 775, 'WI-O3 B $775');
is(r.payer, 'B', 'WI-O3 B pays'); eq(r.amount, 325, 'WI-O3 $325');

// ---------- WI-O4: serial family, 150.04(1) note ----------
// "$3000 ... existing support order of $450 ... remarries and has two children ... intact family ... adjudicated the father in
// 2008 for a child": "$3000 - 450 $2550"; "$2550 x .25 $637.50"; "$2550 - 637.50 $1912.50"; "$1912.50 x .17 $325.12".
// 1912.50 x .17 = 325.125 exactly; the note prints $325.12, our half-up rounding gives $325.13 (same to the dollar).
r = calc({ kids: 1, incA: 3000, incB: 0, nightsA: 0, orderA: 450, intactA: 2, firstA: 'order' });
eq(r.ser.A.steps[0][2], 2550, 'WI-O4 first adjusted $2550'); eq(r.ser.A.intactAmt, 637.5, 'WI-O4 $637.50'); eq(r.ser.A.adj, 1912.5, 'WI-O4 $1912.50');
is(r.mode, 'sole', 'WI-O4 sole'); is(r.payer, 'A', 'WI-O4 A pays'); eq(r.amount, 325.125, 'WI-O4 $325.12 printed (325.125)', 0.0051);
is(Math.round(r.amount), 325, 'WI-O4 to the dollar');
// Order of obligations matters: with the children at home first, 3000 x .25 = 750, 3000 - 750 = 2250, - 450 = 1800, x .17 = 306.
eq(calc({ kids: 1, incA: 3000, incB: 0, nightsA: 0, orderA: 450, intactA: 2, firstA: 'intact' }).amount, 306, 'intact first: $306');

// ---------- WI-O5: split placement, 150.04(3) note ----------
// "3 children ... Parent A has placement of 2 children and Parent B ... one child ... A ... $2,000 ... B ... $3,000"; "Parent A:
// 2,000 X 9.67% ... = 193.40"; "Parent B: 3,000 X 19.34% ... = 580.20"; "Parent B is the payer. Obligation following offset = 386.80".
r = calc({ kids: 3, incA: 2000, incB: 3000, nightsA: 0, plan: 'split', fullA: 2, fullB: 1 });
is(r.mode, 'split', 'WI-O5 split'); eq(r.splitPart.A, 193.4, 'WI-O5 A 193.40'); eq(r.splitPart.B, 580.2, 'WI-O5 B 580.20');
is(r.payer, 'B', 'WI-O5 B pays'); eq(r.amount, 386.8, 'WI-O5 386.80');

// ---------- WI-O6: split and shared combined, 150.04(6)(b) note ----------
// "Parent A: 2 children full time 1 child 30% $2,000/month income / Parent B: 1 child 70% $3,000/month income"; "2,000 x 9.67% ...
// = 193.40 x 1.5 (150%) =290.10 x 70% ... = 203.07"; "3,000 x 19.34% ... = 580.20"; "3,000 x 9.67% ... = 290.10 x 1.5 (150%) =
// 435.15 x 30% ... = 130.55"; "130.55 ... + 580.20 ... = 710.75"; "Total obligation following offset = $507.68".
// 30% of 365 = 109.5 overnights with A. 435.15 x .3 = 130.545; 710.745 - 203.07 = 507.675 -> 507.68.
r = calc({ kids: 3, incA: 2000, incB: 3000, nightsA: 109.5, plan: 'split', fullA: 2, fullB: 0 });
is(r.nShared, 1, 'WI-O6 one shared child'); eq(r.sharedPart.A, 203.07, 'WI-O6 A 203.07'); eq(r.sharedPart.B, 130.545, 'WI-O6 B 130.55', 0.0051);
eq(r.splitPart.B, 580.2, 'WI-O6 B 580.20'); eq(r.total.B, 710.745, 'WI-O6 B 710.75', 0.0051); is(r.payer, 'B', 'WI-O6 B pays'); eq(r.amount, 507.68, 'WI-O6 $507.68');
is(r.capped, false, 'WI-O6 below B\'s 29% ($870)');

// ---------- WI-O7: shared placement and serial family, 150.04(6)(c) note ----------
// "Parent A: $2000 ... 219 days ... 60% ... a child from a previous relationship living with him or her / Parent B: $3000 ...
// 146 days ... 40%"; "first legal obligation ... intact family = 17% $340"; "$2000 -340 ... $1660"; "$1,660 X 25% = $415";
// "$415 X 150% = $622.50"; "$622.50 X 40% = $249"; "$3,000 X 25% = $750 / $750 X 150% = $1,125 $1125 X 60% = $675";
// "$675 - $249 = $426".
r = calc({ kids: 2, incA: 2000, incB: 3000, nightsA: 219, intactA: 1 });
eq(r.ser.A.intactAmt, 340, 'WI-O7 $340'); eq(r.ser.A.adj, 1660, 'WI-O7 $1660'); eq(r.line2.A, 415, 'WI-O7 $415'); eq(r.line3.A, 622.5, 'WI-O7 $622.50');
eq(r.line4.A, 249, 'WI-O7 $249'); eq(r.line4.B, 675, 'WI-O7 $675'); is(r.payer, 'B', 'WI-O7 B pays'); eq(r.amount, 426, 'WI-O7 $426');
// With the options ticked, each parent whose income is in a range gets that rate (our reading, review 10 M2): A's $1,660 is in
// the Appendix C row "up to $1,680", 2 children 22.27%: 1,660 x .2227 = 369.682 x 1.5 = 554.523 x 40% = 221.809; 675 - 221.809
// = 453.19. The code's example is a percentage-standard example (options off: $426 above).
r = both({ kids: 2, incA: 2000, incB: 3000, nightsA: 219, intactA: 1 });
is(r.special.A, 'low', 'WI-O7 options on: A low-income rate'); is(r.special.B, null, 'B standard'); eq(r.amount, 453.19, 'WI-O7 options on: $453.19');

// ---------- WI-O8: DCF high-income example ----------
// "A parent has an income of $14,000/month and supports two children": "$7,000 x 25% = $1,750"; "$5,500 x 20% = + $1,100";
// "$1,500 x 15% = + $225"; "= $3,075/month".
r = calc({ kids: 2, incA: 14000, incB: 0, nightsA: 0, high: true });
is(r.des.kind, 'high', 'WI-O8 high-income'); eq(r.des.tiers[0], 1750, 'WI-O8 $1,750'); eq(r.des.tiers[1], 1100, 'WI-O8 $1,100'); eq(r.des.tiers[2], 225, 'WI-O8 $225');
eq(r.amount, 3075, 'WI-O8 $3,075'); eq(calc({ kids: 2, incA: 14000, incB: 0, nightsA: 0 }).amount, 3500, 'high option off: 25% = $3,500');
// DCF calculator run (hi-inc-calc.xlt): 1 child, $9,000 -> 1190 + 280 = 1470.
eq(calc({ kids: 1, incA: 9000, incB: 0, nightsA: 0, high: true }).amount, 1470, 'DCF calculator run $9,000 1 child: $1,470');
// Tier edges, by hand: exactly $7,000 -> 7,000 x 17% = 1,190 (no reduced part); $12,500, 5 children -> 7,000 x 34% + 5,500 x 27%
// = 2,380 + 1,485 = 3,865; $20,000, 5 children -> 3,865 + 7,500 x 20% = 5,365.
eq(calc({ kids: 1, incA: 7000, incB: 0, nightsA: 0, high: true }).amount, 1190, '$7,000: $1,190');
eq(calc({ kids: 5, incA: 12500, incB: 0, nightsA: 0, high: true }).amount, 3865, '$12,500, 5 children: $3,865');
eq(calc({ kids: 7, incA: 20000, incB: 0, nightsA: 0, high: true }).amount, 5365, '$20,000, 7 children (5 or more): $5,365');

// ---------- WI-O9: DCF serial-family example ----------
// "Monthly Income for Child Support $2,500 / Support order for the 2 older children - $625 / Adjusted income for younger child =
// $1,875 / Percentage standard for 1 child x 17% / Estimated support amount for 1 younger child $318.75".
r = calc({ kids: 1, incA: 2500, incB: 0, nightsA: 0, orderA: 625 });
eq(r.ser.A.adj, 1875, 'WI-O9 $1,875'); eq(r.amount, 318.75, 'WI-O9 $318.75');

// ---------- WI-O10: DCF split example ----------
// "Parent A - Monthly income of $3,000 and has placement of 2 children / Parent B - ... $2,800 ... 1 child"; "x 9.67% x 19.34%";
// "= $290 = $542"; "$542 - $290 = $252". Unrounded: 3,000 x 9.67% = 290.10; 2,800 x 19.34% = 541.52; 541.52 - 290.10 = 251.42.
r = calc({ kids: 3, incA: 3000, incB: 2800, nightsA: 0, plan: 'split', fullA: 2, fullB: 1 });
eq(r.splitPart.A, 290.1, 'WI-O10 A 290.10 ($290)'); eq(r.splitPart.B, 541.52, 'WI-O10 B 541.52 ($542)'); eq(r.amount, 251.42, 'WI-O10 $251.42 (page rounds to $252)');
is(Math.round(r.splitPart.B) - Math.round(r.splitPart.A), 252, 'WI-O10 the page\'s whole-dollar arithmetic $252');

// ---------- Derived cases (research/WI.md section 12, by hand) ----------
eq(calc({ kids: 1, incA: 4000, incB: 0, nightsA: 0 }).amount, 680, 'WI-D1 17% of $4,000');
r = both({ kids: 2, incA: 1500, incB: 0, nightsA: 0 });   // row "up to $1,500": 20.75%; 1,500 x .2075 = 311.25; printed $311
is(r.des.kind, 'low', 'WI-D2 low'); is(r.des.row.upTo, 1500, 'WI-D2 row $1,500'); eq(r.amount, 311.25, 'WI-D2 $311.25'); is(r.des.rowAmount, 311, 'WI-D2 printed $311');
r = both({ kids: 2, incA: 15000, incB: 5000, nightsA: 146 });   // 3,225 x 1.5 x 60% = 2,902.50; 1,250 x 1.5 x 40% = 750
eq(r.line4.A, 2902.5, 'WI-D3 A'); eq(r.line4.B, 750, 'WI-D3 B'); is(r.payer, 'A', 'WI-D3 A pays'); eq(r.amount, 2152.5, 'WI-D3 $2,152.50');
r = calc({ kids: 1, incA: 5000, incB: 3000, nightsA: 91 });
is(r.mode, 'sole', 'WI-D4a 91 nights: not shared'); is(r.payer, 'A', 'WI-D4a A pays'); eq(r.amount, 850, 'WI-D4a $850');
r = calc({ kids: 1, incA: 5000, incB: 3000, nightsA: 92 });     // 1,275 x 273/365 = 953.6301; 765 x 92/365 = 192.8219
is(r.mode, 'shared', 'WI-D4b 92 nights: shared'); eq(r.line4.A, 953.63, 'WI-D4b A', 0.006); eq(r.line4.B, 192.82, 'WI-D4b B', 0.006); eq(r.amount, 760.81, 'WI-D4b $760.81');
r = calc({ kids: 1, incA: 6000, incB: 0, nightsA: 100 });       // 1,530 x 265/365 = 1,110.82 > 1,020
eq(r.offset, 1110.82, 'WI-D5 offset', 0.006); is(r.capped, true, 'WI-D5 capped'); eq(r.amount, 1020, 'WI-D5 lesser of: $1,020');
r = both({ kids: 1, incA: 2200, incB: 0, nightsA: 0, orderA: 400 });   // 1,800 -> row up to $1,824: 15.97% -> 287.46
eq(r.ser.A.adj, 1800, 'WI-D6 $1,800'); is(r.des.row.upTo, 1824, 'WI-D6 row $1,824'); eq(r.amount, 287.46, 'WI-D6 $287.46');
eq(calc({ kids: 2, incA: 3000, incB: 0, nightsA: 0, benefit: 300, benefitTo: 'B' }).amount, 450, 'WI-D7 benefit to payee: 750 - 300');
eq(calc({ kids: 2, incA: 3000, incB: 0, nightsA: 0, benefit: 900, benefitTo: 'B' }).amount, 0, 'WI-D7 no reimbursement: $0');
eq(calc({ kids: 2, incA: 3000, incB: 0, nightsA: 0, benefit: 900, benefitTo: 'A' }).amount, 900, '150.03(5)(a) payer receives: greater of 750 and 900');

// ---------- Thresholds and edges ----------
// 25% / 92 days: 92/365 = 25.2%; 91 = 24.9%.
is(calc({ kids: 2, incA: 3000, incB: 3000, nightsA: 273 }).mode, 'shared', '273 nights with A leaves 92 with B: shared');
is(calc({ kids: 2, incA: 3000, incB: 3000, nightsA: 274 }).mode, 'sole', '274 nights with A leaves 91 with B: sole');
is(calc({ kids: 2, incA: 3000, incB: 3000, nightsA: 274 }).payer, 'B', '... and B pays');
// Equivalent care: 100 overnights of 457 = 21.9% but 92 days or more -> shared under the literal "or" (our reading).
r = calc({ kids: 1, incA: 3000, incB: 3000, nightsA: 100, eqB: 92 });
is(r.placement.total, 457, 'total 457'); is(r.mode, 'shared', '100 of 457: met by the 92-day count'); is(r.placement.byDaysOnly, true, 'flagged');
// Appendix C boundaries (low option on, 1 child): $997.99 below the table -> standard 17% shown (169.66) with the court note;
// $998 -> 11.22% = 111.98 (row prints $112); $998.01 -> next row 11.43% = 114.07; $1,995 -> 16.79% = 334.96; $2,031 -> 17% = 345.27
// (full rate, treated as standard); $2,031.01 -> standard.
r = both({ kids: 1, incA: 997.99, incB: 0, nightsA: 0 }); is(r.des.kind, 'below', '$997.99 below Appendix C'); eq(r.amount, 169.66, '$997.99 x 17% (reference line only)');
is(r.setByCourt, true, '$997.99: headline "Set by the court" (150.04(4)(a))');
is(calc({ kids: 1, incA: 997.99, incB: 0, nightsA: 0 }).setByCourt, undefined, 'option off: the standard is the headline');
is(both({ kids: 1, incA: 998, incB: 0, nightsA: 0 }).setByCourt, undefined, '$998: in the table, an amount');
r = both({ kids: 1, incA: 998, incB: 0, nightsA: 0 }); is(r.des.kind, 'low', '$998 in row 1'); eq(r.amount, 111.98, '$998 x 11.22%'); is(r.des.rowAmount, 112, 'row 1 prints $112');
eq(both({ kids: 1, incA: 998.01, incB: 0, nightsA: 0 }).amount, 114.07, '$998.01 -> row $1,033 at 11.43%');
eq(both({ kids: 1, incA: 1995, incB: 0, nightsA: 0 }).amount, 334.96, '$1,995 -> 16.79%');
r = both({ kids: 1, incA: 2031, incB: 0, nightsA: 0 }); is(r.des.kind, 'standard', '$2,031 row is the full 17%'); eq(r.amount, 345.27, '$2,031 x 17%');
eq(both({ kids: 5, incA: 1000, incB: 0, nightsA: 0 }).amount, 228.5, '5 children $1,000 -> row $1,033 at 22.85% = 228.50');
eq(both({ kids: 6, incA: 1000, incB: 0, nightsA: 0 }).amount, 228.5, '6 children use the five-children column');
// Zero incomes: a percentage of $0 is $0, never NaN.
r = both({ kids: 2, incA: 0, incB: 0, nightsA: 0 }); is(r.amount, 0, '0/0 sole: $0'); is(r.des.kind, 'below', '0/0: below Appendix C'); is(r.setByCourt, true, '0/0 options on: set by the court');
is(calc({ kids: 2, incA: 0, incB: 0, nightsA: 0 }).setByCourt, undefined, '0/0 options off: $0 under the percentage');
r = calc({ kids: 2, incA: 0, incB: 0, nightsA: 182.5 }); is(r.amount, 0, '0/0 shared: $0'); is(r.payer, null, '0/0 shared: neither pays');
r = calc({ kids: 2, incA: 0, incB: 4000, nightsA: 100 });   // B: 1,000 x 1.5 x 100/365 = 410.96; A: 0 -> B pays 410.96 (< 1,000)
is(r.payer, 'B', '0/4000 shared: B pays'); eq(r.amount, 410.96, '0/4000 shared 100 nights: $410.96');
// Earlier support larger than income -> $0 income for this order.
r = calc({ kids: 1, incA: 500, incB: 0, nightsA: 0, orderA: 800 }); is(r.ser.A.adj, 0, 'order > income -> $0'); is(r.amount, 0, '... $0'); is(r.ser.A.zeroed, true, 'flagged');
// Errors: blank income or nights; split counts above the number of children.
is(calc({ kids: 1, incA: '', incB: 0, nightsA: 0 }).error, 'income', 'blank income'); is(calc({ kids: 1, incA: 1, incB: 0, nightsA: '' }).error, 'nights', 'blank nights');
is(calc({ kids: 2, incA: 1, incB: 1, nightsA: 0, plan: 'split', fullA: 2, fullB: 1 }).error, 'split', 'split counts too high');
// Split with every child on one side is sole placement; a shared child below 25% goes to the parent with more time.
is(calc({ kids: 2, incA: 3000, incB: 1000, nightsA: 0, plan: 'split', fullA: 0, fullB: 2 }).mode, 'sole', 'split 0/2 -> sole');
r = calc({ kids: 3, incA: 3000, incB: 3000, nightsA: 300, plan: 'split', fullA: 1, fullB: 1 });
is(r.nShared, 0, 'shared child below 25%'); is(r.fullA, 2, '... counted with A'); is(r.flags.includes('sharedNotMet'), true, '... flagged');
// Six or more children in split placement: 34 / 6 = 5.666 -> 5.67% (our rounding).
eq(wi.proRata(6), 5.67, 'pro rata 6 children 5.67%'); eq(wi.proRata(3), 9.67, 'pro rata 3 children 9.67%');
// Shared placement with the options ticked: each parent in a range gets that rate (review 10 M2: no cliff). 1 child, 182.5 nights
// each, A $20,000: 7,000 x 17% + 5,500 x 14% + 7,500 x 10% = 2,710 x 1.5 x .5 = 2,032.50.
// B $15,900: 1,190 + 770 + 3,400 x 10% = 2,300 x .75 = 1,725 -> $307.50; B $15,950: 2,305 x .75 = 1,728.75 -> $303.75;
// B $18,000: 2,510 x .75 = 1,882.50 -> $150; B $13,000: 2,010 x .75 = 1,507.50 -> $525.
eq(both({ kids: 1, incA: 20000, incB: 15900, nightsA: 182.5 }).amount, 307.5, 'old cliff, below side: $307.50');
eq(both({ kids: 1, incA: 20000, incB: 15950, nightsA: 182.5 }).amount, 303.75, 'old cliff, above side: $303.75');
r = both({ kids: 1, incA: 20000, incB: 18000, nightsA: 182.5 }); is(r.special.A + ' ' + r.special.B, 'high high', 'both high'); eq(r.amount, 150, '$150');
eq(both({ kids: 1, incA: 20000, incB: 13000, nightsA: 182.5 }).amount, 525, '$20,000 / $13,000: $525');
// Review 10 L1: 'below' is not a reduced rate. A $900 (below), B $0, 1 child, 100 nights: no "combine" path; A pays and the court
// sets it: 153 x 1.5 x 265/365 = 166.62, more than A's 17% (153), so the lesser of is 153 (reference).
r = both({ kids: 1, incA: 900, incB: 0, nightsA: 100 }); is(r.special, undefined, '$900: no combine path'); is(r.setByCourt, true, '$900 payer: set by the court'); eq(r.offset, 166.62, 'offset $166.62', 0.006); eq(r.amount, 153, 'reference $153 (lesser of)');
// A $1,500 (low, 20.75%), B $950 (below -> standard 25%), 2 children, 211.7 nights with A: shares .58 / .42.
// A: 311.25 x 1.5 x .42 = 196.09; B: 237.50 x 1.5 x .58 = 206.63; B pays 10.54, below the table -> set by the court.
r = both({ kids: 2, incA: 1500, incB: 950, nightsA: 211.7 });
is(r.special.A + ' ' + r.special.B, 'low null', 'only A reduced'); is(r.payer, 'B', 'B pays'); eq(r.amount, 10.54, 'reference $10.54'); is(r.setByCourt, true, 'B below: set by the court');
// Review 10 M1: pure split has no "lesser of" step and no low/high-income reduction. 5 children, 4 full-time with A, 1 with B;
// A $0; B $1,000 -> 1,000 x 6.8% x 4 = 272.00; B $20,000 -> 20,000 x 27.2% = 5,440.00.
r = both({ kids: 5, incA: 0, incB: 1000, nightsA: 0, plan: 'split', fullA: 4, fullB: 1 });
eq(r.amount, 272, 'pure split low range: $272'); is(r.capped, undefined, 'no cap'); is(r.flags.includes('splitSpecial'), true, 'note: not combined');
eq(both({ kids: 5, incA: 0, incB: 20000, nightsA: 0, plan: 'split', fullA: 4, fullB: 1 }).amount, 5440, 'pure split high range: $5,440');
// Split plus shared with a low-income payer, 150.04(6)(b)4. "may be the lesser of ... or under sub. (4)": 3 children, A $0 with 2
// full-time, 1 shared 30% / 70%, B $1,100: 1,100 x 19.34% = 212.74; 1,100 x 9.67% = 106.37 x 1.5 x 30% = 47.87; total 260.61;
// cap 29% = 319; Appendix C row "up to $1,104", 3 children 20.20%: 222.20 -> $222.20. Option off: $260.61.
r = both({ kids: 3, incA: 0, incB: 1100, nightsA: 109.5, plan: 'split', fullA: 2, fullB: 0 });
eq(r.offset, 260.61, 'split+shared offset 260.61', 0.006); is(r.flags.includes('splitLow'), true, 'low-income lesser of'); eq(r.amount, 222.2, '$222.20');
eq(calc({ kids: 3, incA: 0, incB: 1100, nightsA: 109.5, plan: 'split', fullA: 2, fullB: 0 }).amount, 260.61, 'option off: $260.61');
// Variable costs split by placement: $500 at 60/40 -> $300 / $200.
r = calc({ kids: 2, incA: 2000, incB: 3000, nightsA: 219, variable: 500 }); eq(r.variable.A, 300, 'variable A $300'); eq(r.variable.B, 200, 'variable B $200');
is(calc({ kids: 2, incA: 2000, incB: 3000, nightsA: 0, variable: 500 }).flags.includes('variableSole'), true, 'variable costs not used in sole placement');
// Appendix C edition in force on the user's date.
// Review 10 L2: the note only after March 1, 2027 and only when Appendix C matters (option on, payer in or below the table).
is(both({ kids: 1, incA: 1500, incB: 1, nightsA: 0, today: '2027-02-28' }).flags.includes('appCStale'), false, 'Feb 28, 2027: 2026 edition in force');
is(both({ kids: 1, incA: 1500, incB: 1, nightsA: 0, today: '2027-03-01' }).flags.includes('appCStale'), true, 'Mar 1, 2027: may be out of date');
is(both({ kids: 1, incA: 9000, incB: 1, nightsA: 0, today: '2027-03-01' }).flags.includes('appCStale'), false, 'high income: no Appendix C note');
is(calc({ kids: 1, incA: 1500, incB: 1, nightsA: 0, today: '2027-03-01' }).flags.includes('appCStale'), false, 'option off: no note');

console.log(`ok: ${n} checks passed`);
