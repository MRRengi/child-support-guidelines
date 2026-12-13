// Ported from supportkept.com tests/wa.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Washington calculator tests. Run: node tests/wa.test.js
// Sources (saved in sources/washington/): RCW 26.19.020 (economic table) and RCW 26.19.065/.071/.080 as amended by Laws of
// 2025 ch. 272 (effective January 1, 2026); Washington State Child Support Schedule "Effective January 1, 2026" with
// Instructions 06/2026 and Worksheets 06/2026 (courts.wa.gov). Table cells are quoted as printed; expected values are quoted
// from those documents or worked by hand in the comments, never taken from this code's output.
// Washington publishes step examples in the instructions (WA-O1 to WA-O8 in research/wa-data.json) but no complete
// worksheet; the DSHS calculator could not be run. Conventions where the instructions are silent (stated on the page):
// shares to three decimals as in every official example, money to the cent (half up), negative net income counts as $0.
const assert = require('assert');
const wa = require('../../dist/index.cjs').engine('wa');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = wa.data, S = D.schedule;
const calc = (o) => wa.calc(Object.assign({ payer: 'A', kids: 2 }, o));

// ---------- The economic table (RCW 26.19.020) ----------
is(S.length, 479, '479 rows: $2,200 to $50,000 by $100');
is(S[0].join(' '), '2200 477 367 298 250 220', 'first row "2200 477 367 298 250 220"');
is(S[478].join(' '), '50000 3916 3058 2692 2367 2157', 'last row "50000 3916 3058 2692 2367 2157"');
is(S[(6200 - 2200) / 100].join(' '), '6200 1061 804 644 540 475', '$6,200 row (two children 804, as in the instructions)');
is(S[(8500 - 2200) / 100][2], 994, '$8,500, two children: 994 (Allocation Standard example)');
is(S[(6300 - 2200) / 100][2], 809, '$6,300, two children: 809');
is(S[(5000 - 2200) / 100][1], 951, '$5,000, one child: 951');
is(D.ssr, 2394, 'self-support reserve: "As of January 13, 2026 ... $2,394"');
eq(15960 * 1.8 / 12, D.ssr, '180% of the 2026 guideline ($15,960) / 12');
is(D.minPerChild, 50, '"not less than $50 per child per month"');
is(D.maxKids, 5, 'the table stops at five children');

// ---------- Row rule: "Round down if the last two digits ... are 49 or less. Round up if ... 50 or more" ----------
is(wa.lookup(6249, 2).row, 6200, '$6,249 -> $6,200 row'); is(wa.lookup(6250, 2).row, 6300, '$6,250 -> $6,300 row');
is(wa.lookup(6249.99, 2).row, 6200, '$6,249.99 -> $6,200 row (last two digits 49)');
is(wa.lookup(2200, 1).perChild, 477, '$2,200 is the first row'); is(wa.lookup(2199.99, 1).below, true, '$2,199.99 is below the table');
is(wa.lookup(50000, 1).above, false, '$50,000 is in the table ("up to and including $50,000")');
is(wa.lookup(50000.01, 1).above, true, '$50,000.01 exceeds the table'); is(wa.lookup(50000.01, 1).perChild, 3916, 'above: the $50,000 amount');
is(wa.lookup(50049, 5).row, 50000, '$50,049 -> $50,000 row'); is(wa.lookup(80000, 3).perChild, 2692, '$80,000, 3 children: $50,000 row 2692');
is(wa.lookup(8000, 6).kids, 5, 'six children use the five-children column (the table stops at five)');

// ---------- Official examples (Instructions 06/2026; Definitions and Standards p. 4) ----------
// WA-O2/WA-O3: "Parent 1 makes $3,000 ... Parent 2 makes $3,200 ... 48.4% (3000 / 6200 = .4839 = 48.4%) ... 51.6%";
// "$804, $1,608 for both children ... Parent 1's basic child support obligation is $778.27 (1608 x .484 = $778.27) ...
// Parent 2's ... $829.73 (1608 x .516 = $829.73)." WA-O4: "For 8c, Parent 1's obligation is $606 (3000 - 2394 = $606)."
let r = calc({ incA: 3000, incB: 3200 });
is(r.line4, 6200, 'WA-O2 line 4'); is(r.line6.A, 0.484, 'WA-O2 Parent 1 48.4%'); is(r.line6.B, 0.516, 'WA-O2 Parent 2 51.6%');
is(r.table.perChild, 804, 'WA-O3 $804 per child'); is(r.line5, 1608, 'WA-O3 line 5 $1,608');
eq(r.line7.A, 778.27, 'WA-O3 line 7 Parent 1'); eq(r.line7.B, 829.73, 'WA-O3 line 7 Parent 2');
eq(r.line8.A.c, 606, 'WA-O4 line 8c Parent 1 $606');
// Line 9 "the lowest amount from line 7, 8a - 8d": min(778.27, 606) = 606; Parent 2: 3200 - 2394 = 806 < 829.73 -> 806.
eq(r.line9.A, 606, 'line 9 Parent 1'); eq(r.line9.B, 806, 'line 9 Parent 2');
eq(r.amount, 606, 'transfer payment, Parent 1 paying, no expenses: $606');
// WA-O1: "$8,500 and they have 2 children ... $994 per child, totaling $1,988 ... Parent 1 makes $3,500 ... Parent 2 makes
// $5,000 ... 41.2% ... 58.8% ... Parent 1's total support amount is $819.06 and Parent 2's ... $1,168.94."
r = calc({ incA: 3500, incB: 5000 });
is(r.line5, 1988, 'WA-O1 $1,988'); is(r.line6.A, 0.412, 'WA-O1 41.2%'); is(r.line6.B, 0.588, 'WA-O1 58.8%');
eq(r.line7.A, 819.06, 'WA-O1 Parent 1 $819.06'); eq(r.line7.B, 1168.94, 'WA-O1 Parent 2 $1,168.94');
eq(wa.r2(994 * 0.412), 409.53, 'WA-O1 per child $409.53'); eq(wa.r2(994 * 0.588), 584.47, 'WA-O1 per child $584.47');
// Both are above the reserve and 8c is higher than line 7 (3500 - 2394 = 1106 > 819.06; 2606 > 1168.94): line 9 = line 7.
eq(r.line9.A, 819.06, 'WA-O1 line 9 = line 7'); is(r.line8.A.c, undefined, 'WA-O1 8c not used (not less than line 7)');
// WA-O5: "Parent 1 has a third biological or legal child ... 606 / 3 = $202 ... For the 2 children in this case ... $404".
let L = wa.limits(3000, 778.27, 2, 1, false);
eq(L.boxes.d, 404, 'WA-O5 line 8d $404'); eq(L.line9, 404, 'WA-O5 line 9 = lowest = $404');
r = calc({ incA: 3000, incB: 3200, otherA: 1 }); eq(r.amount, 404, 'WA-O5 in the worksheet: transfer $404');
// WA-O6: "Parent A's income is $3,500 and their basic support obligation is $643 ... $1,106 is available (3500 - 2394) ...
// Divide $1,106 by all 5 children ... 221.20. Multiply $221.20 by the 2 children ... $442.40."
L = wa.limits(3500, 643, 2, 3, false);
eq(L.boxes.d, 442.40, 'WA-O6 line 8d $442.40'); eq(L.line9, 442.40, 'WA-O6 line 9'); is(L.boxes.c, undefined, 'WA-O6 8c (1,106) not less than 643');
// WA-O7: "$1,100 per month ... $532.40 (1100 x .484 = $532.40) and Parent 2's is $567.60 (1100 x .516 = $567.60)."
r = calc({ incA: 3000, incB: 3200, daycare: 600, daycareBy: 'B', uninsured: 500, uninsuredBy: 'B' });
eq(r.line13, 1100, 'WA-O7 line 13'); eq(r.line14.A, 532.40, 'WA-O7 Parent 1 $532.40'); eq(r.line14.B, 567.60, 'WA-O7 Parent 2 $567.60');
// WA-O8: "Parent 1's gross support obligation is $1,310.67 (778.27 + 532.40 = $1,310.67) ... Parent 2's ... $1,397.33".
// The example adds the line 7 figures; line 15 adds line 9, which with the 2026 reserve is $606 / $806 for these parents
// (WA-O4). Arithmetic only: 778.27 + 532.40 = 1,310.67 and 829.73 + 567.60 = 1,397.33.
eq(wa.r2(778.27 + 532.40), 1310.67, 'WA-O8 Parent 1 arithmetic'); eq(wa.r2(829.73 + 567.60), 1397.33, 'WA-O8 Parent 2 arithmetic');
// In the worksheet: line 15 = 606 + 532.40 = 1,138.40; Parent 1 pays none of the $1,100 -> line 17 = 1,138.40.
eq(r.line15.A, 1138.40, 'line 15 Parent 1 with the reserve'); eq(r.amount, 1138.40, 'transfer with the $1,100 expenses');
// Parent 2: 806 + 567.60 = 1,373.60 - credit 1,100 = 273.60 (shown on the worksheet, not paid).
eq(r.line17.B, 273.60, 'line 17 Parent 2');

// ---------- DERIVED cases (research/wa-data.json, worked by hand here) ----------
// WA-D1: default form values. You: 3,500 - 232.25 - 267.75 = 3,000.00; other: 3,700 - 216.95 - 283.05 = 3,200.00 -> as above: $606.
r = calc({ incA: 3500, taxA: 232.25, ficaA: 267.75, incB: 3700, taxB: 216.95, ficaB: 283.05 });
eq(r.line3.A, 3000, 'D1 net A'); eq(r.line3.B, 3200, 'D1 net B'); eq(r.amount, 606, 'D1 transfer $606');
// WA-D2: 6,000 and 4,000 -> 10,000 row, two children 1099 x 2 = 2,198; shares .600/.400; line 7 A = 1,318.80.
// 8c: 6,000 - 2,394 = 3,606 > 1,318.80, not used. Expenses 900 (B) + 150 (A) + 50 (B) = 1,100; A's share .6 x 1,100 = 660.
// Line 15 A = 1,318.80 + 660 = 1,978.80; credit 150 -> line 17 = 1,828.80.
r = calc({ incA: 6000, incB: 4000, daycare: 900, daycareBy: 'B', premium: 150, premiumBy: 'A', uninsured: 50, uninsuredBy: 'B' });
is(r.line5, 2198, 'D2 line 5'); eq(r.line7.A, 1318.80, 'D2 line 7'); eq(r.line14.A, 660, 'D2 line 14'); eq(r.line16.A, 150, 'D2 credit');
eq(r.amount, 1828.80, 'D2 transfer $1,828.80'); eq(r.line17.B, 369.20, 'D2 B: 879.20 + 440 - 950 = 369.20');
// WA-D3: payer net 2,000 < 2,394 -> 8b: $50 x 1 child = $50 (line 7 would be .4 x 951 = 380.40).
r = calc({ incA: 2000, incB: 3000, kids: 1 }); eq(r.line7.A, 380.40, 'D3 line 7'); eq(r.line8.A.b, 50, 'D3 8b'); eq(r.amount, 50, 'D3 transfer $50');
// WA-D4: combined 2,000 < 2,200 -> 8a: $50 x 2 = $100 for each parent; no table amount.
r = calc({ incA: 1200, incB: 800 }); is(r.line5, null, 'D4 no table amount'); eq(r.line8.A.a, 100, 'D4 8a'); eq(r.amount, 100, 'D4 transfer $100');
// WA-D5: combined 55,000 -> the $50,000 row, three children 2692 x 3 = 8,076; A's share 40,000/55,000 = .72727 -> .727;
// 8,076 x .727 = 5,871.252 -> 5,871.25. 8c 37,606 is not less. Above the table.
r = calc({ incA: 40000, incB: 15000, kids: 3 }); is(r.table.above, true, 'D5 above'); is(r.line5, 8076, 'D5 line 5'); eq(r.amount, 5871.25, 'D5 transfer');
// WA-D6: A 3,500 with 2 other children, B 3,000, 2 children. Combined 6,500 -> 819 x 2 = 1,638; A .538 (3,500/6,500 = .53846);
// line 7 = 1,638 x .538 = 881.244 -> 881.24; 8c 1,106 not less; 8d = 1,106 / 4 x 2 = 553 -> line 9 = 553.
r = calc({ incA: 3500, incB: 3000, otherA: 2 }); eq(r.line7.A, 881.24, 'D6 line 7'); eq(r.line8.A.d, 553, 'D6 8d'); eq(r.amount, 553, 'D6 transfer $553');
// WA-D7: A 3,000, B 9,000, 1 child; 12,000 row 1573; A .250 -> 393.25; A pays daycare 1,000: share 250, credit 1,000;
// 393.25 + 250 - 1,000 = -356.75 -> line 17 = $50 per child = 50.
r = calc({ incA: 3000, incB: 9000, kids: 1, daycare: 1000, daycareBy: 'A' });
eq(r.raw17.A, -356.75, 'D7 raw line 17'); eq(r.amount, 50, 'D7 line 17 floor $50');
// WA-D8 / D9: 6,249 -> 6,200 row (804 x 2 = 1,608), A 3,249/6,249 = .5199 -> .520 -> 836.16;
// 6,250 -> 6,300 row (809 x 2 = 1,618), .520 -> 841.36. 8c for A: 855 / 856 are not less than line 7.
eq(calc({ incA: 3249, incB: 3000 }).amount, 836.16, 'D8 $6,249'); eq(calc({ incA: 3250, incB: 3000 }).amount, 841.36, 'D9 $6,250');

// ---------- Edges the rule names ----------
// Net exactly at the reserve: 8c applies ("equal to or more"): 2,394 - 2,394 = 0 -> $50 per child.
r = calc({ incA: 2394, incB: 5000 }); is(r.line8.A.b, undefined, 'net = reserve: not 8b'); eq(r.line8.A.c, 100, 'net = reserve: 8c = $50 x 2'); eq(r.amount, 100, 'net = reserve: $100');
r = calc({ incA: 2393.99, incB: 5000 }); eq(r.line8.A.b, 100, 'one cent below the reserve: 8b'); eq(r.amount, 100, 'below reserve: $100');
// Just above: 2,500 - 2,394 = 106 > 100 -> 8c = 106 (line 7 = 7,500 row, two children 925 x 2 = 1,850 x .333 = 616.05).
r = calc({ incA: 2500, incB: 5000 }); eq(r.line8.A.c, 106, '8c $106'); eq(r.amount, 106, '$106');
// Combined exactly $2,200: in the table (first row), no 8a. 1,100 each: 367 x 2 = 734 x .5 = 367; 8b ($50 x 2) -> 100.
r = calc({ incA: 1100, incB: 1100 }); is(r.line8.A.a, undefined, '$2,200: no 8a'); is(r.line5, 734, '$2,200: line 5'); eq(r.amount, 100, '$2,200: $100');
// Zero income: below the reserve -> $50 per child. Both zero: shares 50/50, no table (combined 0 < 2,200).
r = calc({ incA: 0, incB: 4000, kids: 3 }); eq(r.amount, 150, 'zero income: $50 x 3');
r = calc({ incA: 0, incB: 0, daycare: 200, daycareBy: 'B' }); is(r.line6.A, 0.5, 'both zero: 50/50'); eq(r.amount, 200, 'both zero: 100 + 100 share of daycare');
// Five children: 10,000 row, five children 648 a child (printed) -> line 5 = 3,240.
r = calc({ incA: 6000, incB: 4000, kids: 5 }); is(r.line5, 3240, 'five children line 5 (648 x 5)'); is(r.kids, 5, 'five children');
is(calc({ incA: 6000, incB: 4000, kids: 6 }).kids, 5, 'six clamps to five');
// The other parent pays: B is the payer; A receives. 3,000 / 3,200 -> B pays 806.
r = calc({ incA: 3000, incB: 3200, payer: 'B' }); is(r.payer, 'B', 'payer B'); eq(r.amount, 806, 'other parent pays $806');
// Voluntary retirement capped at $5,000 a year = 416.67 a month; 4,000 - 600 entered -> 4,000 - 416.67 = 3,583.33.
r = calc({ incA: 4000, volA: 600, incB: 3000 }); eq(r.line3.A, 3583.33, 'voluntary retirement capped'); eq(r.volCapped.A, 600, 'cap flagged');
// Deductions above gross: net counts as 0.
r = calc({ incA: 1000, taxA: 1200, incB: 3000 }); is(r.line3.A, 0, 'negative net -> 0'); is(r.flags.indexOf('negativeA') >= 0, true, 'negative flagged');
// 45% (line 18): A 2,500 net: 0.45 x 2,500 = 1,125. With $1,500 daycare paid by B: 106 + .333 x 1,500 = 106 + 499.50 = 605.50 < 1,125.
r = calc({ incA: 2500, incB: 5000, daycare: 1500, daycareBy: 'B' }); eq(r.line18.A, 1125, 'line 18'); is(r.over45, false, 'under 45%');
// A 2,500, B 0: combined 2,500 row, two children 417 x 2 = 834, A's share 1.000 -> line 7 834; 8c 106 -> line 9 106.
// A's share of 1,100 daycare paid by B: 1,100 -> line 17 = 106 + 1,100 = 1,206 > 1,125 -> over45.
r = calc({ incA: 2500, incB: 0, daycare: 1100, daycareBy: 'B' }); eq(r.amount, 1206, '45% case amount'); is(r.over45, true, 'over 45% flagged');
// Blank income: error, not $0.
is(calc({ incA: '', incB: 3000 }).error, 'income', 'blank income');
// Half-cent rounding: 1,608 x .484 = 778.272 -> 778.27; r2 half up: 0.125 -> 0.13.
eq(wa.r2(0.125), 0.13, 'half a cent up', 1e-9); eq(wa.r3(0.4835), 0.484, 'half a thousandth up', 1e-12);

// ---------- Review fixes (batch 9) ----------
// Shares don't depend on who is "you": the higher-income parent's share is rounded, the other gets 1 minus it.
// 5,555 / 10,000 = .5555 -> .556 (half up); the other parent .444. Line 5: 10,000 row, two children 1099 x 2 = 2,198;
// the $4,445 parent pays 2,198 x .444 = 975.912 -> 975.91, whichever way the family is entered.
r = calc({ incA: 4445, incB: 5555 }); is(r.line6.B, 0.556, 'tie: higher share .556'); is(r.line6.A, 0.444, 'tie: lower .444'); eq(r.amount, 975.91, 'tie: you pay');
r = calc({ incA: 5555, incB: 4445, payer: 'B' }); is(r.line6.A, 0.556, 'tie swapped: higher .556'); eq(r.amount, 975.91, 'tie swapped: same amount');
r = calc({ incA: 5000, incB: 5000 }); is(r.line6.A, 0.5, 'equal incomes .500'); is(r.line6.B, 0.5, 'equal incomes .500');
// Line 8d in the instructions' order: per child to the cent, then times the children ("1106 / 5 = 221.20 ... x 2").
// You 3,394, other 3,200, 2 children, 1 other child: (3,394 - 2,394) / 3 = 333.33, x 2 = 666.66 (not 666.67).
// Line 7: 6,594 -> 6,600 row 830 x 2 = 1,660; your share 3,394 / 6,594 = .5147 -> .515 (higher income); 1,660 x .515 = 854.90 > 666.66.
r = calc({ incA: 3394, incB: 3200, otherA: 1 }); eq(r.line8.A.d, 666.66, '8d per child first'); eq(r.amount, 666.66, '8d transfer');

console.log(`ok: ${n} checks passed`);
