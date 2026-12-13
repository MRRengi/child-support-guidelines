// Ported from supportkept.com tests/al.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Alabama calculator tests. Run: node tests/al.test.js
// Sources (saved in sources/alabama/, Internet Archive captures of the official files; see its README): Rule 32, Ala. R.
// Jud. Admin., as amended effective June 1, 2023 (ja32.pdf); the Supreme Court of Alabama orders of January 14, 2022
// (schedule, Rule 32(C)(5)-(6), Form CS-42 Rev. 5/2022) and March 3, 2023 (Rule 32(C)(7), Form CS-42-S); and the AOC's
// Excel versions of Form CS-42 and CS-42-S (the official calculators), saved with sample inputs and their results.
// Official runs: AL-O1 and AL-O2 are the results Excel saved in those two workbooks (cached cell values, read by
// tools/fetch_al.py, which fails if they change). Rule 32 and its Comments have no numeric example of their own.
// Every other expected value is worked by hand in the comments (research/al-data.json, AL-D1 to AL-D12, and the edges),
// never taken from this code's output. Rounding: Rule 32(C)(3), "rounded to the nearest dollar, and all percentages shall be
// rounded to the nearest one percent"; halves away from zero, as Excel's ROUND in the AOC worksheets.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const al = require('../../dist/index.cjs').engine('al');
let n = 0;
function eq(actual, expected, msg, tol = 0.0001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = al.data, S = D.schedule;
const row = (inc) => S.find((r) => r[0] === inc);
const calc = (o) => al.calc(Object.assign({ custody: 'B' }, o));

// ---------- The schedule (order of Jan. 14, 2022, Appendix I; cells as printed) ----------
is(S.length, 596, '596 rows: "0-250", then $300 to $30,000 by $50');
is(S[0].join(' '), '0 52 80 96 107 118 128', 'first row "0-250 52 80 96 107 118 128"');
is(S[1].join(' '), '300 63 95 115 129 142 154', '"300 63 95 115 129 142 154"');
is(S[595].join(' '), '30000 2456 3599 4183 4672 5139 5586', 'last row "30000 2456 3599 4183 4672 5139 5586"');
is(row(2200).join(' '), '2200 414 629 759 848 932 1014', '$2,200 row');
is(row(2050).join(' '), '2050 388 590 712 795 874 950', '$2,050 row (top of p. 2)');
is(row(6000).join(' '), '6000 851 1271 1506 1682 1851 2012', '$6,000 row');
is(row(8500).join(' '), '8500 1049 1553 1823 2036 2240 2435', '$8,500 row');
is(row(29000).join(' '), '29000 2391 3509 4084 4562 5019 5455', '$29,000 row');
let rising = true;
for (let k = 1; k < S.length; k++) for (let c = 1; c <= 6; c++) if (S[k][c] < S[k - 1][c]) rising = false;
is(rising, true, 'every column rises with income');
// ---------- Numbers from the Rule ----------
is(D.ssr, 981, '(C)(5)(b) "The amount of the SSR, $981"'); is(D.availPct, 0.85, '(C)(5)(c) "85%"'); is(D.minLine12, 50, '(C)(5)(d) "$50 minimum"');
is(D.spcaMult, 1.5, '(C)(7)(b) "multiplied by 150%"'); is(D.spcaCredit, 0.5, 'CS-42-S Line 12 "50% of Line 5 Combined"');
is(D.top, 30000, 'top of the schedule'); is(D.maxKids, 6, 'six children'); is(D.effective, '2023-06-01', 'rule as amended effective June 1, 2023');
is(D.scheduleEffective, '2022-05-01', 'schedule effective May 1, 2022');

// ---------- Rows between amounts: Rule 32(C)(1) "less than halfway" -> lower; "halfway or more" -> higher ----------
is(al.schedule(0, 1).amount, 52, '$0: the "0-250" row'); is(al.schedule(250, 1).amount, 52, '$250: "0-250"');
is(al.schedule(274, 1).amount, 52, '$274: less than halfway to $300 -> "0-250"'); is(al.schedule(275, 1).amount, 63, '$275: halfway -> $300 row');
is(al.schedule(4024, 1).amount, 685, '$4,024 -> $4,000 row'); is(al.schedule(4025, 1).amount, 690, '$4,025 exactly halfway -> $4,050 row');
is(al.schedule(4049, 1).amount, 690, '$4,049 -> $4,050'); is(al.schedule(29990, 2).amount, 3599, '$29,990 -> $30,000 row');
is(al.schedule(30000, 1).above, undefined, '$30,000 is in the schedule'); is(al.schedule(30001, 1).above, true, '$30,001 is above it');
is(al.schedule(4025, 1).between.took, 'hi', 'between rows: the note names both rows');

// ---------- AL-O1: the AOC Form CS-42 Excel worksheet's saved results ----------
// Inputs in the workbook: Plaintiff 1,200, Defendant 1,000, 1 child, child care 20 paid by the Defendant, health-care
// coverage 100 paid by the Plaintiff. Saved results: L2 2200; L3 0.55/0.45; L4 414; L7 534; L8 294/240; L9 100/20;
// L10 194/220; L11 219/19; L12 186/50; L13 186/50.
const O1 = { incA: 1200, incB: 1000, kids: 1, careB: 20, healthA: 100 };
let r = calc(O1);
is(r.combined, 2200, 'O1 L2 combined'); is(r.line3.A, 55, 'O1 L3 plaintiff'); is(r.line3.B, 45, 'O1 L3 defendant');
is(r.line4, 414, 'O1 L4'); is(r.line7, 534, 'O1 L7'); is(r.line8.A, 294, 'O1 L8 plaintiff'); is(r.line8.B, 240, 'O1 L8 defendant');
is(r.line9.A, 100, 'O1 L9 plaintiff'); is(r.line9.B, 20, 'O1 L9 defendant'); is(r.line10.A, 194, 'O1 L10 plaintiff'); is(r.line10.B, 220, 'O1 L10 defendant');
is(r.line11, 219, 'O1 L11 plaintiff'); is(r.line12, 186, 'O1 L12 plaintiff'); is(r.line13, 186, 'O1 L13 plaintiff');
is(r.payer, 'A', 'O1: child with the other parent -> you pay'); is(r.amount, 186, 'O1: $186');
r = calc(Object.assign({}, O1, { custody: 'A' }));
is(r.payer, 'B', 'O1 defendant column'); is(r.line11, 19, 'O1 L11 defendant'); is(r.line12, 50, 'O1 L12 defendant ($50 minimum)'); is(r.amount, 50, 'O1 L13 defendant $50');
is(r.minimum, true, 'O1 defendant: the $50 note');

// ---------- AL-O2: the AOC Form CS-42-S Excel worksheet's saved results (same inputs) ----------
// Saved: L3 0.55/0.45; L4 414; L5 621; L8 100/20/120; L9 741; L10 408/333; L11 100/20; L12 311/311; L13 -3/2; L14 Defendant 2.
r = calc(Object.assign({}, O1, { custody: 'shared' }));
is(r.line3.A, 55, 'O2 L3'); is(r.line4, 414, 'O2 L4'); is(r.line5, 621, 'O2 L5 (1.5 x 414 = 621)'); is(r.costsCombined, 120, 'O2 L8 combined');
is(r.line9, 741, 'O2 L9'); is(r.line10.A, 408, 'O2 L10 plaintiff (407.55)'); is(r.line10.B, 333, 'O2 L10 defendant (333.45)');
is(r.line12.A, 311, 'O2 L12 (310.5 -> 311)'); is(r.line13.A, -3, 'O2 L13 plaintiff'); is(r.line13.B, 2, 'O2 L13 defendant');
is(r.payer, 'B', 'O2: the defendant (other parent) pays'); is(r.amount, 2, 'O2: $2');

// ---------- Hand-worked cases (research/al-data.json) ----------
// AL-D1 4,000 / 2,000, 2 children: 67% / 33%; L4 1271; L8 0.67 x 1271 = 851.57 -> 852; L12 0.85 x 3019 = 2566.15 -> 2566; L13 852.
r = calc({ incA: 4000, incB: 2000, kids: 2 });
is(r.line3.A, 67, 'D1 67%'); is(r.line4, 1271, 'D1 L4'); is(r.line8.B, 419, 'D1 other share 1271 - 852'); is(r.line12, 2566, 'D1 L12'); is(r.amount, 852, 'D1 $852');
// AL-D2 1,200 / 3,000, 1 child, care 300 by the other parent: 29%; L7 703 + 300 = 1003; L8 290.87 -> 291; L12 186.15 -> 186; L13 186.
r = calc({ incA: 1200, incB: 3000, kids: 1, careB: 300 });
is(r.line3.A, 29, 'D2 29%'); is(r.line7, 1003, 'D2 L7'); is(r.line10.A, 291, 'D2 L10'); is(r.line12, 186, 'D2 L12'); is(r.amount, 186, 'D2 $186 (SSR)'); is(r.ssrLimited, true, 'D2 SSR note');
// AL-D3 1,000 / 3,000: 25%; L4 685; L8 171.25 -> 171; L11 19; L12 16.15 -> 16 -> 50; L13 50.
r = calc({ incA: 1000, incB: 3000, kids: 1 });
is(r.line10.A, 171, 'D3 L10'); is(r.line12raw, 16, 'D3 85% of 19'); is(r.amount, 50, 'D3 $50 minimum');
// AL-D4 shared, 5,000 / 3,500, 2 children, health 200 by you, care 400 by the other parent: other 41.18% -> 41%, you 59%;
// L4 1553; L5 2329.5 -> 2330; L9 2930; L10 1728.7 -> 1729 and 1201.3 -> 1201; L12 1165; L13 364 / -364.
r = calc({ incA: 5000, incB: 3500, kids: 2, custody: 'shared', healthA: 200, careB: 400 });
is(r.line3.B, 41, 'D4 other 41%'); is(r.line5, 2330, 'D4 L5'); is(r.line9, 2930, 'D4 L9'); is(r.line10.A, 1729, 'D4 L10 you'); is(r.line10.B, 1201, 'D4 L10 other');
is(r.line12.A, 1165, 'D4 L12'); is(r.line13.A, 364, 'D4 L13 you'); is(r.line13.B, -364, 'D4 L13 other'); is(r.payer, 'A', 'D4 you pay'); is(r.amount, 364, 'D4 $364');
// AL-D5 25,000 / 10,000: 35,000 above $30,000 -> court's discretion; top-row reference 0.71 x 2456 = 1743.76 -> 1744.
r = calc({ incA: 25000, incB: 10000, kids: 1 });
is(r.above, true, 'D5 above the schedule'); is(r.line13, 1744, 'D5 top-row reference');
// AL-D6 3,000 with 1 other child at home / 2,000: imputed 551 (row 3000, 1 child); L2 2449; combined 4449 -> row 4450 (738);
// 55%; L8 405.9 -> 406; L12 1247.8 -> 1248; L13 406.
r = calc({ incA: 3000, incB: 2000, kids: 1, otherA: 1 });
is(r.imputed.A, 551, 'D6 imputed'); is(r.line2.A, 2449, 'D6 L2'); is(r.line4, 738, 'D6 L4 (4449 -> 4450 row)'); is(r.line3.A, 55, 'D6 55%'); is(r.amount, 406, 'D6 $406');
// AL-D7 5,000 - 500 support - 300 alimony = 4200 / 2,500: combined 6700 (898); 63%; 565.74 -> 566.
r = calc({ incA: 5000, incB: 2500, kids: 1, preA: 500, alimA: 300 });
is(r.line2.A, 4200, 'D7 L2'); is(r.line4, 898, 'D7 L4'); is(r.amount, 566, 'D7 $566');
// AL-D8 0 / 3,000: your share 0% -> $0.
r = calc({ incA: 0, incB: 3000, kids: 1 });
is(r.line3.A, 0, 'D8 0%'); is(r.amount, 0, 'D8 $0'); is(r.payer, 'A', 'D8 you are still the paying parent');
// AL-D9 2,500 / 1,525 -> 4,025, halfway -> 4,050 row (690); 62%; 427.8 -> 428. 2,500 / 1,524 -> 4,024 -> 685; 424.7 -> 425.
is(calc({ incA: 2500, incB: 1525, kids: 1 }).amount, 428, 'D9 $4,025 -> $428'); is(calc({ incA: 2500, incB: 1524, kids: 1 }).amount, 425, 'D9 $4,024 -> $425');
// AL-D10 D1 plus a $600 plan covering 4 people paid by you: 600 / 4 x 2 = 300; L7 1571; L8 1052.57 -> 1053; L10 753.
r = calc({ incA: 4000, incB: 2000, kids: 2, healthA: 600, peopleA: 4 });
is(r.health.A, 300, 'D10 children\'s part'); is(r.line7, 1571, 'D10 L7'); is(r.line8.A, 1053, 'D10 L8'); is(r.amount, 753, 'D10 $753');
// AL-D11 2,000 / 4,000, children with you: your 33.33% -> 33%; other's L8 1271 - 419 = 852; other pays 852.
r = calc({ incA: 2000, incB: 4000, kids: 2, custody: 'A' });
is(r.line8.A, 419, 'D11 your L8'); is(r.payer, 'B', 'D11 the other parent pays'); is(r.amount, 852, 'D11 $852');
// AL-D12 D1 plus 300 of benefits on your record: 852 - 300 = 552; 900 -> 0.
r = calc({ incA: 4000, incB: 2000, kids: 2, benA: 300 });
is(r.line13, 852, 'D12 L13'); is(r.amount, 552, 'D12 after benefits'); is(calc({ incA: 4000, incB: 2000, kids: 2, benA: 900 }).amount, 0, 'D12 benefits above the order -> $0');
is(calc({ incA: 4000, incB: 2000, kids: 2, benB: 300 }).amount, 852, 'benefits on the other (non-paying) parent\'s record: no credit');

// ---------- Self-support reserve edges (obligor with a large share: other parent at 0) ----------
// L2 981 -> L11 0 -> L12 50; L2 1039 -> 58 x .85 = 49.3 -> 49 -> 50; 1040 -> 50.15 -> 50; 1041 -> 51; 2000 -> 866.15 -> 866.
is(calc({ incA: 981, incB: 0, kids: 1 }).line12, 50, '$981: L12 $50'); is(calc({ incA: 1039, incB: 0, kids: 1 }).line12, 50, '$1,039: L12 $50');
is(calc({ incA: 1040, incB: 0, kids: 1 }).line12, 50, '$1,040: L12 $50'); is(calc({ incA: 1041, incB: 0, kids: 1 }).line12, 51, '$1,041: L12 $51');
// 1,041 / 0, 1 child: 100%; combined 1041 -> 1050 row 212; L13 min(212, 51) = 51.
is(calc({ incA: 1041, incB: 0, kids: 1 }).amount, 51, '$1,041 alone, 1 child -> $51');
is(calc({ incA: 500, incB: 0, kids: 1 }).amount, 50, '$500 alone: L11 0 -> $50 (L4 row 500 = 103 x 100% > 50)');
// Line 10 below $50 with Line 12 at $50: the lesser, Line 10. 1,000 / 9,000, 1 child: 10%; L4 row 10,000 1155; 115.5 -> 116 (half up).
r = calc({ incA: 1000, incB: 9000, kids: 1 });
is(r.line10.A, 116, '10% of 1155 = 115.5 -> 116'); is(r.amount, 50, 'Line 12 $50 is the lesser');
r = calc({ incA: 300, incB: 9700, kids: 1 });   // 3%; 34.65 -> 35; L12 50; lesser = 35
is(r.amount, 35, 'Line 10 under $50 -> Line 10 applies'); is(r.minimum, false, 'no $50 note when Line 10 is the lesser');

// ---------- Zero, negative and odd inputs ----------
r = calc({ incA: 0, incB: 0, kids: 1 });
is(r.line3, null, '0/0: no shares'); is(r.zero, true, '0/0 flagged'); is(r.amount, 0, '0/0 -> $0'); is(r.line4, 52, '0/0: schedule row 0-250 still read');
r = calc({ incA: 0, incB: 0, kids: 1, custody: 'shared' });
is(r.amount, 0, 'shared 0/0 -> $0'); is(r.payer, null, 'shared 0/0: neither pays');
r = calc({ incA: 1000, incB: 3000, kids: 1, preA: 1500 });
is(r.line2.A, 0, 'deductions above income -> L2 $0'); is(r.flags.includes('negativeA'), true, 'flagged'); is(r.amount, 0, '-> $0');
r = calc({ incA: 4000, incB: 2000, kids: 2, careA: 2000 });   // L7 3271; L8 2192 (0.67 x 3271 = 2191.57); L10 192
is(r.line10.A, 192, 'costs paid reduce Line 10'); r = calc({ incA: 4000, incB: 2000, kids: 2, careA: 3000 });   // L8 0.67 x 4271 = 2861.57 -> 2862 < 3000
is(r.line10.A, 0, 'Line 10 never below $0'); is(r.amount, 0, '-> $0'); is(r.flags.includes('line10zero'), true, 'Line 10 note');
is(calc({ incA: 4000, incB: 2000, kids: 2, healthA: 600, peopleA: 1 }).health.A, 600, 'people < children -> people = children (600 / 2 x 2)');
is(calc({ incA: '', incB: 2000, kids: 1 }).error, 'income', 'blank income -> error');
is(calc({ incA: 4000, incB: 2000, kids: 9 }).kids, 6, 'children capped at 6'); is(calc({ incA: -500, incB: 2000, kids: 1 }).line1.A, 0, 'negative income counts as 0');
is(calc({ incA: 1000.5, incB: 0, kids: 1 }).line1.A, 1001, 'income rounded to the nearest dollar, half up');
// Shared: both Line 13 negative -> $0. 1 / 0 ... use 100 / 100, 1 child: other 50% (exact), L4 52; L5 78; L9 78; L10 39/39; L12 39; L13 0/0 -> $0.
r = calc({ incA: 100, incB: 100, kids: 1, custody: 'shared' });
is(r.line13.A, 0, 'equal shared: L13 0'); is(r.amount, 0, 'equal shared -> $0'); is(r.payer, null, 'neither pays');
// 101 / 100, 1 child shared: other 100/201 = 49.75% -> 50%, you 50%; L4 52; L5 78; L10 39/39; L13 0/0 -> $0.
is(calc({ incA: 101, incB: 100, kids: 1, custody: 'shared' }).amount, 0, 'near-equal shared -> $0');
// 3 / 1, 1 child, shared: L4 52, L5 78, L12 39 each; other 25% -> L10 19.5 -> 20, you 75% -> 58.5 -> 59; L13 20 / -19; you pay 20.
r = calc({ incA: 3, incB: 1, kids: 1, custody: 'shared' });
is(r.line10.B, 20, 'shared halves rounded up'); is(r.amount, 20, 'shared small incomes: no $50 minimum, no SSR');
// Shared above the schedule: court decides.
is(calc({ incA: 20000, incB: 15000, kids: 1, custody: 'shared' }).above, true, 'shared above the schedule');

// ---------- Line 3 at an exact half percent (the AOC worksheets round one column) ----------
// 1 / 7: combined 8; your share 12.5%. CS-42 rounds the Plaintiff: 13% / 87%. CS-42-S rounds the Defendant: 87.5 -> 88%, you 12%.
r = calc({ incA: 1, incB: 7, kids: 1 }); is(r.line3.A, 13, 'CS-42 tie: plaintiff rounded up'); is(r.line3.B, 87, 'CS-42 tie: defendant the rest'); is(r.tie, true, 'tie flagged');
r = calc({ incA: 1, incB: 7, kids: 1, custody: 'shared' }); is(r.line3.B, 88, 'CS-42-S tie: defendant rounded'); is(r.line3.A, 12, 'CS-42-S tie: plaintiff the rest');
is(calc({ incA: 4000, incB: 2000, kids: 2 }).tie, false, 'no tie normally');
is(al.pct(5, 8).p, 63, '62.5% -> 63%'); is(al.pct(1, 3).p, 33, '33.33% -> 33%'); is(al.pct(2, 3).p, 67, '66.67% -> 67%');

console.log(`ok: ${n} checks passed`);
