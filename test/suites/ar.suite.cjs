// Ported from supportkept.com tests/ar.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Arkansas calculator tests. Run: node tests/ar.test.js
// Sources (sources/arkansas/, see its README): Administrative Order No. 10 as revised by In re Amendments to Administrative
// Order No. 10, 2022 Ark. 185 (October 6, 2022; live copy from opinions.arcourts.gov), with the Family Support Chart, the Child
// Support Worksheet and the Forms Addendum sample calculation; the chart PDF and the Administrative Office of the Courts'
// calculator script (Internet Archive copies of arcourts.gov, which times out from here).
// Official example: the Order's sample calculation (AR-O1, $412), reproduced line by line. The court's online calculator could
// not be run (arcourts.gov times out), so there are no official calculator runs; the cases it should be run on are listed in
// sources/arkansas/README.md. Every other expected value is worked by hand in the comments (research/ar-data.json AR-D1 to
// AR-D12 and the edges), with chart cells as printed in the chart, never taken from this code's output.
const assert = require('assert');
const ar = require('../../dist/index.cjs').engine('ar');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ar.data, S = D.schedule;
const row = (inc) => S.find((r) => r[0] === inc);
const calc = (o) => ar.calc(Object.assign({ kids: 1, arr: 'O' }, o));
// role swap: the same family with "you" and "the other parent" exchanged
const swap = (o) => {
  const s = {}; for (const [k, v] of Object.entries(o)) {
    if (/Y$/.test(k)) s[k.replace(/Y$/, 'O')] = v; else if (/O$/.test(k)) s[k.replace(/O$/, 'Y')] = v; else s[k] = v;
  }
  const arr = o.arr || 'O';
  s.arr = arr === 'O' ? 'Y' : arr === 'Y' ? 'O' : arr;
  if (o.alimBy) s.alimBy = o.alimBy === 'Y' ? 'O' : 'Y';
  return s;
};
const flip = (p) => (p === 'Y' ? 'O' : p === 'O' ? 'Y' : null);
function both(o, amount, payer, msg) {
  const r = calc(o), s = calc(swap(o));
  is(r.amount, amount, msg); is(r.payer, payer, msg + ' (payer)');
  is(s.amount, amount, msg + ' (roles swapped)'); is(s.payer, flip(payer), msg + ' (roles swapped, payer)');
  return r;
}

// ---------- The chart (cells as printed in the Family Support Chart) ----------
is(S.length, 580, '580 rows: 1-1050, then 1,100 to 30,000 by 50');
is(S[0].join(' '), '1050 125 125 125 125 125 125', '"1-1050 125 125 125 125 125 125"');
is(row(1100).join(' '), '1100 140 142 144 146 148 150', '"1100 140 142 144 146 148 150"');
is(row(1250).join(' '), '1250 211 249 252 256 259 263', '"1250 211 249 252 256 259 263"');
is(row(3000)[1], 469, '$3,000 one child 469 (the sample: "$469 for the parties\' one child")');
is(row(7500).join(' '), '7500 939 1340 1605 1793 1972 2143', '"7500 939 1340 1605 1793 1972 2143"');
is(row(30000).join(' '), '30000 1952 2660 3145 3513 3866 4202', 'last row "30000 1952 2660 3145 3513 3866 4202"');
is(D.shadedTo.slice(1).join(' '), '1150 1350 1500 1600 1700 1800', 'blue shaded area: last shaded row for 1-6 children');
is(D.ssr, 900, '"Self-Support Reserve = $900/month"'); is(D.minimum, 125, '"Minimum Order = $125 per month"');
is(D.top, 30000, '"up to $30,000.00 per month"'); is(D.sharedNights, 141, '"at least 141 overnights"');
is(D.effective, '2022-10-06', '2022 Ark. 185'); is(D.chartEffective, '2020-07-01', 'chart required July 1, 2020');
let rising = true;
for (let k = 1; k < S.length; k++) for (let c = 1; c <= 6; c++) if (S[k][c] < S[k - 1][c]) rising = false;
is(rising, true, 'every column rises with income');

// ---------- Lookup: row at or below (as the court calculator's script), shaded flag ----------
let t = ar.table(5040, 1); is(t.row, 5000, '$5,040 -> $5,000 row'); is(t.amount, 737, '$5,000 row one child 737'); is(t.next.row, 5050, 'next row named'); is(t.next.amount, 743, '$5,050 row 743');
t = ar.table(5000, 1); is(t.next, undefined, 'exactly on a row: no neighbour');
t = ar.table(0, 3); is(t.row, 1050, '$0 -> the 1-1050 row'); is(t.amount, 125, '125'); is(t.shaded, true, 'shaded');
t = ar.table(1099.99, 1); is(t.row, 1050, '$1,099.99 -> the 1-1050 row');
t = ar.table(1199.99, 1); is(t.row, 1150, '$1,199.99 -> 1,150 row'); is(t.shaded, true, 'one child: 1,150 row is shaded');
t = ar.table(1200, 1); is(t.shaded, false, 'one child: 1,200 row is not shaded');
is(ar.table(1350, 2).shaded, true, 'two children 1,350 shaded'); is(ar.table(1400, 2).shaded, false, 'two children 1,400 not shaded');
is(ar.table(1500, 3).shaded, true, 'three 1,500 shaded'); is(ar.table(1550, 3).shaded, false, 'three 1,550 not');
is(ar.table(1600, 4).shaded, true, 'four 1,600 shaded'); is(ar.table(1650, 4).shaded, false, 'four 1,650 not');
is(ar.table(1700, 5).shaded, true, 'five 1,700 shaded'); is(ar.table(1750, 5).shaded, false, 'five 1,750 not');
is(ar.table(1800, 6).shaded, true, 'six 1,800 shaded'); is(ar.table(1850, 6).shaded, false, 'six 1,850 not');
t = ar.table(30000, 2); is(t.above, undefined, '$30,000 is in the chart'); is(t.amount, 2660, '$30,000 two children');
t = ar.table(30000.01, 2); is(t.above, true, 'above $30,000'); is(t.amount, 2660, 'the highest amount');
is(ar.table(4000, 9).amount, 1451, 'nine children use the six column (1,451 at $4,000)');

// ---------- AR-O1: the Order's sample calculation (Forms Addendum; also the July 2020 sample PDF) ----------
// "Payor parent earns $2,000 and (payee parent earns $1,000 ... $469 for the parties' one child ... 66.66% of $469 is $312.67
// (payor parent), and 33.33% of $469 is $156.33 ... 66.66% of $300 is $200 (payor parent), and 33.33% of $300 is $100 ...
// Payor parent ($312.67 plus $200) has a total child-support obligation of $512.67, and payee parent ($156.33 plus $100) has a
// total child-support obligation of $256.33 ... Payor has a presumed child-support order of $412.67, which shall be rounded
// down to $412." (The printed percentages are truncated; the amounts are exact thirds: 66.66% x 469 would be 312.64.)
let r = both({ incY: 2000, incO: 1000, healthY: 100, careO: 200 }, 412, 'Y', 'AR-O1 sample: $412');
eq(r.ws.line4, 469, 'O1 line 4'); eq(r.ws.line5.Y, 312.67, 'O1 line 5 payor'); eq(r.ws.line5.O, 156.33, 'O1 line 5 payee');
eq(r.ws.line9total, 300, 'O1 line 9'); eq(r.ws.line10.Y, 200, 'O1 line 10 payor'); eq(r.ws.line10.O, 100, 'O1 line 10 payee');
eq(r.ws.line11.Y, 512.67, 'O1 line 11 payor'); eq(r.ws.line11.O, 256.33, 'O1 line 11 payee'); eq(r.ws.line12, 100, 'O1 line 12');
eq(r.ws.raw13, 412.67, 'O1 line 13 before rounding down');

// ---------- Hand-worked cases (research/ar-data.json) ----------
// AR-D1: 5,000 / 2,500, 2 children: 7,500 row 1,340; 2/3 -> 893.333 -> 893.33 -> $893.
r = both({ incY: 5000, incO: 2500, kids: 2 }, 893, 'Y', 'AR-D1'); eq(r.ws.line5.Y, 893.33, 'D1 line 5');
// AR-D2: 3,210 / 1,830: 5,040 -> row 5,000 = 737; 3210/5040 = 0.636905 -> 469.399 -> 469.40 -> $469.
r = both({ incY: 3210, incO: 1830 }, 469, 'Y', 'AR-D2'); eq(r.ws.line5.Y, 469.40, 'D2 line 5');
// AR-D3: payor 1,100 alone -> row 1,100 one child 140, shaded: payor only, child care not used -> $140.
r = both({ incY: 1100, incO: 3000, careO: 200 }, 140, 'Y', 'AR-D3 shaded'); is(r.ws.low, true, 'D3 low'); is(r.ws.minimum, false, 'D3 not under $900');
// Inside the last shaded row: 1,180 -> row 1,150 = 175, shaded (the court script's "<= 1150" would treat it as unshaded).
both({ incY: 1180, incO: 3000 }, 175, 'Y', '1,180 one child: shaded 1,150 row 175');
// First unshaded row, one child: 1,200 / 3,000 -> 4,200 row 637 x 1200/4200 = 182.000 -> $182.
both({ incY: 1200, incO: 3000 }, 182, 'Y', '1,200 one child: combined, 637 x 2/7 = 182');
// The shaded amount is not multiplied by a share: 1,000 / 1,000 -> $125 (the court script would give 50% of 125).
both({ incY: 1000, incO: 1000 }, 125, 'Y', '1,000 / 1,000: $125');
// AR-D4: payor 800 < 900 -> presumptive minimum $125.
r = both({ incY: 800, incO: 4000, kids: 3 }, 125, 'Y', 'AR-D4 minimum'); is(r.ws.minimum, true, 'D4 under $900');
// AR-D5: 0 / 0 -> payor under $900 -> $125.
r = both({ incY: 0, incO: 0 }, 125, 'Y', 'AR-D5 $0/$0'); is(r.ws.minimum, true, 'D5 minimum');
both({ incY: 0, incO: 6000 }, 125, 'Y', 'payor $0, payee $6,000: $125');
// Payee $0: 6,000 row one child 815 x 100% = $815.
both({ incY: 6000, incO: 0 }, 815, 'Y', 'payee $0: 815');
// AR-D6: two children, payor 1,400 alone is not shaded: 2,800 row 646 x 50% = 323.00 -> $323; at 1,399.99 the 1,350 row 320 is shaded.
both({ incY: 1400, incO: 1400, kids: 2 }, 323, 'Y', 'AR-D6 first unshaded row');
both({ incY: 1399.99, incO: 1400, kids: 2 }, 320, 'Y', '1,399.99 two children: shaded 320');
// AR-D7: 25,000 / 10,000: above 30,000 -> highest amount 1,952; 25/35 -> 1,394.286 -> 1,394.29 -> $1,394 (at least).
r = both({ incY: 25000, incO: 10000 }, 1394, 'Y', 'AR-D7 above the chart'); is(r.ws.above, true, 'D7 above');
// Exactly 30,000 combined is in the chart: 20,000 / 10,000, 1 child: 1,952 x 2/3 = 1,301.333 -> $1,301, not above.
r = both({ incY: 20000, incO: 10000 }, 1301, 'Y', '30,000 combined'); is(r.ws.above, false, '30,000 not above');
// AR-D8: equal time 6,000 / 4,000, 2 children, child care 400 (higher earner), insurance 200 (other): 1,501; 900.60 - 600.40
// = 300.20; line 10 higher earner 0.6 x 600 = 360.00 minus 400 paid = -40.00; 260.20 -> $260 paid by the higher earner.
r = both({ incY: 6000, incO: 4000, kids: 2, arr: 'equal', careY: 400, healthO: 200 }, 260, 'Y', 'AR-D8 equal time');
eq(r.ws.offset, 300.20, 'D8 offset'); eq(r.ws.adjust, -40, 'D8 adjustment');
// Equal time, the adjustment flips the payer: 5,000 / 4,000, 1 child, lower earner pays nothing, higher earner pays care 1,500:
// 9,000 row 1,020; 5/9 -> 566.67, 4/9 -> 453.33; offset 113.34; line 10 higher 5/9 x 1,500 = 833.33 - 1,500 = -666.67;
// 113.34 - 666.67 = -553.33 -> the lower earner pays $553.
both({ incY: 5000, incO: 4000, arr: 'equal', careY: 1500 }, 553, 'O', 'equal time, the lower earner pays after the adjustment');
// Equal time, equal incomes, no costs: $0, no payer.
both({ incY: 3000, incO: 3000, kids: 2, arr: 'equal' }, 0, null, 'equal time, equal incomes: $0');
// Equal incomes, you pay child care 600: 6,000 row; shares 50%; line 10 each 300; adjustment ((300-600) - (300-0))/2 = -300
// -> the other parent pays $300.
both({ incY: 3000, incO: 3000, arr: 'equal', careY: 600 }, 300, 'O', 'equal incomes, care paid by one parent');
// Equal time, both $0: no payer, $0.
both({ incY: 0, incO: 0, arr: 'equal' }, 0, null, 'equal time 0/0');
// Equal time, higher earner in the shaded area (note 63): V.2's deduction on the shaded cell at the higher earner's income:
// 1,000 / 600, 1 child: 1-1050 cell 125; 125 x 1000/1600 = 78.125 -> 78.13, 125 x 600/1600 = 46.875 -> 46.88; 31.25 -> $31.
// The "income alone, no offset" reading of II.3 is kept on its own line: $125.
r = both({ incY: 1000, incO: 600, arr: 'equal' }, 31, 'Y', 'equal time, low income: offset of the shaded cell $31');
is(r.ws.lowEq, true, 'equal low'); is(r.alt.amount, 125, 'II.3 reading line $125');
// AR-D9: split, you 4,000 with 1 child, other 3,000 with 2: you owe 1,274 x 4/7 = 728.00 -> 728; other owes 891 x 3/7 =
// 381.857 -> 381.86 -> 381; you pay 347.
r = both({ incY: 4000, incO: 3000, arr: 'split', kidsY: 1, kidsO: 2 }, 347, 'Y', 'AR-D9 split');
is(r.wsYpays.amount, 728, 'D9 you owe'); is(r.wsOpays.amount, 381, 'D9 other owes');
// Split with add-ons entered: not used (the inputs don't say which household).
is(calc({ incY: 4000, incO: 3000, arr: 'split', kidsY: 1, kidsO: 2, careO: 500 }).amount, 347, 'split ignores add-ons');
// Split, low income on one side: you 1,000 with 1 child, other 5,000 with 1: you owe shaded 125; other owes 815 x 5/6 =
// 679.17 -> 679; other pays 679 - 125 = 554.
both({ incY: 1000, incO: 5000, arr: 'split', kidsY: 1, kidsO: 1 }, 554, 'O', 'split with a shaded worksheet');
// AR-D10: alimony 500 paid by the payor: 4,500 / 2,000; 6,500 row 847 x 0.692308 = 586.385 -> 586.38 -> $586.
r = both({ incY: 5000, incO: 1500, alim: 500, alimBy: 'Y' }, 586, 'Y', 'AR-D10 alimony moved'); is(r.alimApplied, true, 'D10 applied');
eq(r.line2.Y, 4500, 'D10 payor line 2'); eq(r.line2.O, 2000, 'D10 payee line 1 + alimony');
// Alimony paid by the payee to the payor: not moved (III.5 covers the parent who pays both); 5,000 / 1,500 -> 6,500 row 847 x
// 10/13 = 651.538 -> 651.54 -> $651.
r = both({ incY: 5000, incO: 1500, alim: 500, alimBy: 'O' }, 651, 'Y', 'alimony paid by the payee: not moved'); is(r.alimApplied, false, 'not applied');
// AR-D11: court-ordered support 600 for another child: 3,400 / 2,000; 5,400 row 785 x 0.629630 = 494.259 -> $494.
both({ incY: 4000, incO: 2000, supY: 600 }, 494, 'Y', 'AR-D11 line 1a');
// Deductions larger than income: line 2 counts as 0 -> payor under $900 -> $125.
r = both({ incY: 500, incO: 3000, supY: 800 }, 125, 'Y', 'line 2 below 0 -> $125'); eq(r.line2.Y, 0, 'line 2 floored');
// AR-D12: payor's own child care 1,000 > line 11 907.50 -> line 13 -92.50 -> $0, no payer.
r = both({ incY: 3000, incO: 3000, careY: 1000 }, 0, null, 'AR-D12 negative line 13'); is(r.ws.negative, true, 'D12 negative');
// Medical costs are split like the others: 4,000 / 2,000, other pays 150 medical: 6,000 row 815 x 2/3 = 543.33; line 10
// 2/3 x 150 = 100.00; 643.33 -> $643.
both({ incY: 4000, incO: 2000, medO: 150 }, 643, 'Y', 'extraordinary medical');
// Children with you: the other parent pays (same family as D1 seen from the other side).
both({ incY: 2500, incO: 5000, kids: 2, arr: 'Y' }, 893, 'O', 'children with you');
// Rounding down, not to nearest: 4,000 / 2,500, 1 child: 6,500 row 847 x 8/13 = 521.231 -> 521.23 -> $521; and
// 2,999 / 1,000: combined 3,999 -> row 3,950 one child 606 (chart); 606 x 2999/3999 = 454.462 -> 454.46 -> $454.
both({ incY: 4000, incO: 2500 }, 521, 'Y', '6,500 one child 521.23 -> 521');
r = both({ incY: 2999, incO: 1000 }, 454, 'Y', '3,999 combined -> 3,950 row, 454.46 -> 454');
is(r.ws.sched.row, 3950, '3,999 -> 3,950 row'); is(row(3950)[1], 606, '3,950 row one child 606');
// 141 overnights flag is a note only.
// 141+ overnights is a note only: 2,000 / 1,000, no add-ons: 469 x 2/3 = 312.67 -> $312, unchanged.
is(calc({ incY: 2000, incO: 1000, n141: true }).amount, 312, '141+ overnights: worksheet amount unchanged');
is(calc({ incY: 2000, incO: 1000, n141: true }).n141, true, '141 flag carried');
// Six or more children: 6 column. 8,000 / 2,000, 6 kids: 10,000 row 2,407 x 0.8 = 1,925.60 -> $1,925.
both({ incY: 8000, incO: 2000, kids: 6 }, 1925, 'Y', 'six children');
// Missing income
is(calc({ incY: '', incO: 1000 }).error, 'income', 'blank income -> error');
// Huge incomes: no NaN
r = calc({ incY: 1e9, incO: 1e9, kids: 3 }); is(Number.isFinite(r.amount), true, '1e9 finite'); is(r.amount, 1572, '1e9 / 1e9: 3,145 x 50% = 1,572.50 -> 1,572');

// ---------- Review 12: share rounding (M1), equal time with a shaded higher earner (M2), the $900 edge (L6) ----------
// M1: exact shares, as the Order's sample ("66.66% of $469 is $312.67": only exact thirds give 312.67). $1,500 / $3,000, 1 child:
// 4,500 row 675 (chart); 1/3 x 675 = 225.00 -> $225. The court script rounds the share to 33.33%: 0.3333 x 675 = 224.9775 ->
// 224.98 -> $224; courtFigure() reproduces that and the page names it.
r = both({ incY: 1500, incO: 3000 }, 225, 'Y', 'M1 $1,500 / $3,000: exact shares $225'); is(row(4500)[1], 675, '4,500 row 675');
is(r.court.amount, 224, 'M1 court script figure $224 (33.33%)'); is(r.court.payer, 'Y', 'M1 court payer');
// The sample on the court script: 66.67% -> line 5 312.68, line 10 200.01, line 11 512.69 - 100 -> $412 too.
is(calc({ incY: 2000, incO: 1000, healthY: 100, careO: 200 }).court.amount, 412, 'sample on the court script: $412');
// More script figures (hand-worked with 0.01% shares): $1,700 / $500: 2,200 row 352; ours 352 x 17/22 = 272.00 -> 272;
// script 77.27% x 352 = 271.99 -> 271.
r = calc({ incY: 1700, incO: 500 }); is(row(2200)[1], 352, '2,200 row 352'); is(r.amount, 272, '$1,700 / $500 ours 272'); is(r.court.amount, 271, 'script 271');
// Shaded area, script figures: share x shaded cell. $1,100 / $3,000: 26.83% x 140 = 37.56 -> 37; $1,000 / $1,000: 50% x 125 =
// 62.50 -> 62; $800 / $4,000, 3 children: 16.67% x 125 = 20.84 -> 20; payor $0 is not shaded in the script: share 0 -> $0;
// $1,180 / $3,000: the script's "<= 1150" sends it to the combined worksheet: 4,180 -> row 4,150 631 x 28.23% = 178.13 -> 178.
[[{ incY: 1100, incO: 3000 }, 140, 37], [{ incY: 1000, incO: 1000 }, 125, 62], [{ incY: 800, incO: 4000, kids: 3 }, 125, 20],
 [{ incY: 0, incO: 6000 }, 125, 0], [{ incY: 1180, incO: 3000 }, 175, 178]].forEach(([o, ours, court]) => {
  const x = calc(o); is(x.amount, ours, JSON.stringify(o) + ' ours'); is(x.court.amount, court, JSON.stringify(o) + ' court script');
});
is(row(4150)[1], 631, '4,150 row 631');
// Note 63: approximately equal time with the higher earner in the shaded area. Headline = what the court calculator's script
// does: if the higher earner's income is > 0 and <= the last shaded row (its minValues), line 4 is the chart at that income
// alone, each parent's income share of it is line 5, the smaller is subtracted from the larger, add-ons are not used (II.3);
// otherwise the full equal-time worksheet. The expected values below are the script's figures (port of the saved script,
// sources/arkansas/aoc-calculator-childsupp-js-ia20260222125638.js). The court calculator itself couldn't be run: arcourts.gov
// doesn't load from here. Hand-worked with exact shares (same dollars as the script's 0.01% shares here):
// 2 children, $1,350 / $1,000: 1,350 row 320; 320 x 1350/2350 = 183.83, 320 x 1000/2350 = 136.17; 47.66 -> $47 (script $47).
// $1,399 / $1,000: above the script's 1,350 limit -> combined 2,399 -> 2,350 row 549; 549 x 1399/2399 = 320.15, x 1000/2399 =
// 228.85; 91.30 -> $91 (script $91). $1,400 / $1,000: 2,400 row 560; 326.67 - 233.33 = 93.34 -> $93 (script $93).
// 1 child, $1,100 / $1,000: 1,100 row 140; 73.33 - 66.67 = 6.66 -> $6 (script $6). $800 / $700: 125; 66.67 - 58.33 = 8.34 -> $8.
is(row(1350)[2], 320, '1,350 row two children 320'); is(row(2350)[2], 549, '2,350 row two children 549'); is(row(2400)[2], 560, '2,400 row 560');
[[{ incY: 1350, incO: 1000, kids: 2 }, 47, 320], [{ incY: 1399, incO: 1000, kids: 2 }, 91, 320], [{ incY: 1400, incO: 1000, kids: 2 }, 93, undefined],
 [{ incY: 1100, incO: 1000 }, 6, 140], [{ incY: 800, incO: 700 }, 8, 125]].forEach(([o, amt, alt]) => {
  const x = both(Object.assign({ arr: 'equal' }, o), amt, 'Y', 'note 63 equal time ' + JSON.stringify(o));
  is(x.court.amount, amt, 'note 63 script figure ' + JSON.stringify(o));
  is(x.alt ? x.alt.amount : undefined, alt, 'note 63 II.3 reading line ' + JSON.stringify(o));
});
// Add-ons are not used in the shaded equal-time case: $1,100 / $1,000 with child care 300 -> still $6.
is(calc({ incY: 1100, incO: 1000, arr: 'equal', careY: 300 }).amount, 6, 'shaded equal time: add-ons not used');
// Just above the shaded row: $1,200 / $1,000, equal: 2,200 row 352; 0.54545 x 352 = 192.00, 0.45455 x 352 = 160.00; offset
// 32.00 -> $32 (the script gives $32 too).
r = both({ incY: 1200, incO: 1000, arr: 'equal' }, 32, 'Y', 'equal time just above the shaded row: $32'); is(r.court.amount, 32, 'script $32');
// Equal time where the script's share rounding differs: $14,286 / $5,915, 2 children -> ours $914, script $915 (review 12 port).
r = calc({ incY: 14286, incO: 5915, kids: 2, arr: 'equal' }); is(r.amount, 914, 'equal 14,286 / 5,915 ours'); is(r.court.amount, 915, 'script 915');
// L6: exactly $900 is not "less than $900.00": minimum flag off, still the 1-1050 cell 125 (shaded); $899.99 -> minimum flag on.
r = both({ incY: 900, incO: 3000 }, 125, 'Y', '$900: shaded 1-1050 cell'); is(r.ws.minimum, false, '$900 not under $900');
r = both({ incY: 899.99, incO: 3000 }, 125, 'Y', '$899.99: minimum'); is(r.ws.minimum, true, '$899.99 under $900');

console.log(`ok: ${n} checks passed`);
