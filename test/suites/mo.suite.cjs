// Ported from supportkept.com tests/mo.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Missouri calculator tests. Run: node tests/mo.test.js
// Sources (sources/missouri/): Supreme Court of Missouri order of March 4, 2025, effective January 1, 2026, adopting Civil
// Procedure Form No. 14, its Directions, Comments for Use and Examples ("Directions") and the 2024 Child Support Guideline
// Review Updated Schedule, as published by The Missouri Bar (attachments 3093a and 3093b). Schedule cells are as printed
// (quoted in the comments). Official examples in the Directions: Exhibits 1 and 2 (split custody, with the $402 net), the
// child care tax credit worksheet, the health insurance proration and the third-party custody proration; there is no
// official example of line 11, the low-income second calculation or line 2c, so those are worked by hand below
// (research/mo-data.json MO-D1 to MO-D10), never taken from this code's output.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mo = require('../../dist/index.cjs').engine('mo');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = mo.data, S = D.schedule;
const row = (inc) => S.find((r) => r[0] === inc);
const calc = (o) => mo.calc(Object.assign({ nights: 0 }, o));

// ---------- The schedule (2024 review, 18 pages) ----------
is(S.length, 775, '775 rows: 0-1300, then $1,350 to $40,000 by $50');
is(S[0].join(' '), '1300 60 60 60 60 60 60', 'first row "0-1300 60 60 60 60 60 60"');
is(S[1].join(' '), '1350 91 94 94 95 95 95', '"1350 91 94 94 95 95 95"');
is(S[774].join(' '), '40000 3332 4905 5728 6398 7038 7651', 'last row "40000 3332 4905 5728 6398 7038 7651"');
is(row(7000).join(' '), '7000 1131 1705 2040 2279 2507 2725', '$7,000 row');
is(row(10000).join(' '), '10000 1337 1987 2345 2619 2881 3131', '$10,000 row');
is(row(4500).join(' '), '4500 834 1267 1527 1705 1876 2039', '$4,500 row');
is(row(3600).join(' '), '3600 683 1041 1260 1407 1548 1670', '$3,600 row (also on Directions p. 15)');
// Shaded (low-income) area: the last shaded row per column = the line 11 caveat amounts (footnote 2).
is(D.shadedTo.join(' '), '1750 2200 2550 2850 3100 3600', 'shaded through 1,750 / 2,200 / 2,550 / 2,850 / 3,100 / 3,600');
is(D.caveat.join(' '), '1750 2200 2550 2850 3100 3600', 'caveat "$1,750 $2,200 $2,550 $2,850 $3,100 $3,600"');
is(D.effective, '2026-01-01', 'order: "Effective January 1, 2026"');
// Line 11 table
is(D.line11.length, 18, '18 bands');
is(D.line11.map((r) => r[0] + '-' + r[1] + ':' + r[2]).join(' '), '0-35:0 36-72:6 73-91:9 92-109:10 110-115:13 116-119:15 120-125:17 126-130:20 131-136:23 137-141:25 142-147:27 148-152:28 153-158:29 159-164:30 165-170:31 171-175:32 176-180:33 181-183:34', 'line 11 table as printed');
[[35, 0], [36, 6], [72, 6], [73, 9], [91, 9], [92, 10], [109, 10], [110, 13], [119, 15], [120, 17], [150, 28], [180, 33], [181, 34], [183, 34]].forEach(([k, v]) => is(mo.line11Pct(k), v, `line 11 at ${k} overnights`));
// Child care tax credit table: .35 at $0-1,250 ... .20 at "3,583 or above"
is(mo.ccRate(1250), 0.35, '$1,250 -> .35'); is(mo.ccRate(1251), 0.34, '$1,251 -> .34'); is(mo.ccRate(1832), 0.31, '$1,832 -> .31 (Directions example)');
is(mo.ccRate(2500), 0.27, '$2,500 -> .27'); is(mo.ccRate(3583), 0.21, '$3,583 -> .21 (first band listing it; our reading)'); is(mo.ccRate(3584), 0.2, '$3,584 -> .20');
is(D.ccCap.join(' '), '250 500', 'caps $250 / $500');

// ---------- Line 5 lookup: "rounded to the nearest gross income amount on the schedule ($25.00 and $75.00 shall be rounded upward)" ----------
is(mo.schedule(7074, 1).row, 7050, '$7,074 -> $7,050 row'); is(mo.schedule(7075, 1).row, 7100, '$7,075 -> $7,100 row (rounded upward)');
is(mo.schedule(7025, 1).row, 7050, '$7,025 -> $7,050 row'); is(mo.schedule(7024, 1).row, 7000, '$7,024 -> $7,000 row');
is(mo.schedule(7075, 1).amount, 1137, '$7,100 row, 1 child = 1137');
is(mo.schedule(0, 3).amount, 60, '$0 -> 0-1300 row'); is(mo.schedule(1324, 1).row, 1300, '$1,324 -> 0-1300 row'); is(mo.schedule(1325, 1).row, 1350, '$1,325 -> $1,350 row');
is(mo.schedule(40024, 1).above, undefined, '$40,024 rounds to the $40,000 row'); is(mo.schedule(40025, 1).above, true, '$40,025 is above the schedule');
is(mo.schedule(50000, 6).amount, 7651, 'above: top row');
is(mo.schedule(1750, 1).shaded, true, '1 child $1,750 shaded'); is(mo.schedule(1774, 1).shaded, true, '$1,774 -> $1,750 row, shaded');
is(mo.schedule(1775, 1).shaded, false, '$1,775 -> $1,800 row, not shaded'); is(mo.schedule(3600, 6).shaded, true, '6 children $3,600 shaded');
is(mo.schedule(3625, 6).shaded, false, '6 children $3,650 not shaded');
// Rounding: "$X.50 shall be rounded upward"; Line 4 "to the nearest tenth of one percent"
is(mo.R(397.5), 398, '$397.50 -> $398'); is(mo.R(397.49), 397, '$397.49 -> $397'); is(mo.pct(2000, 7000), 28.6, '2,000 / 7,000 = 28.57% -> 28.6%');
is(mo.pct(5000, 7000), 71.4, '71.43% -> 71.4%'); is(mo.pct(1, 8), 12.5, '12.5% exact'); is(mo.pct(247, 2000), 12.4, '12.35% -> 12.4% (half up)');

// ---------- Official example: Directions Exhibits 1 and 2 (split custody) ----------
// The exhibits use line 5 = $1040.00 for $7,000 combined, one child (not the 2024 schedule's 1131), so the printed figure is
// passed in. Exhibit 2: receiving A $2,000 (28.6%), paying B $5,000 (71.4%); 6c $100 paid by A, 6e $400 paid by B;
// line 7 $100 / $400 / $500; line 8 $1,540; line 9 printed "$1055.00", but 1540 x 71.4% = 1099.56 -> $1,100 (printing
// error); line 10 ($400.00); line 12 $700.00. Here "you" = Parent B, the paying parent.
let r = calc({ incA: 5000, incB: 2000, kids: 1, health: 100, healthBy: 'B', extra: 400, extraBy: 'A', line5: 1040 });
is(r.payer, 'A', 'E2 you (B) pay'); is(r.line4.A, 71.4, 'E2 line 4 71.4%'); is(r.line4.B, 28.6, 'E2 line 4 28.6%');
is(r.line7.B, 100, 'E2 line 7 receiving'); is(r.line7.A, 400, 'E2 line 7 paying'); is(r.line7c, 500, 'E2 line 7 combined');
is(r.line8, 1540, 'E2 line 8'); is(r.line9.A, 1100, 'E2 line 9 (printed $1055.00 is a misprint)'); is(r.line10, 400, 'E2 line 10');
is(r.amount, 700, 'E2 line 12 $700.00');
// Exhibit 1: receiving B $5,000 (71.4%), paying A $2,000 (28.6%); 6c $100 paid by A (paying), 6e $250 paid by B; line 7
// $250 / $100 / $350; line 8 $1,390; line 9 printed "$380.00", but 1390 x 28.6% = 397.54 -> $398; line 10 ($100.00);
// line 12 $298.00. Here "you" = Parent A.
const e1 = calc({ incA: 2000, incB: 5000, kids: 1, health: 100, healthBy: 'A', extra: 250, extraBy: 'B', line5: 1040 });
is(e1.line8, 1390, 'E1 line 8'); is(e1.line9.A, 398, 'E1 line 9 (printed $380.00 is a misprint)'); is(e1.line10, 100, 'E1 line 10');
is(e1.amount, 298, 'E1 line 12 $298.00'); is(e1.lowLine12, undefined, 'E1: $2,000 for one child is not in the shaded area');
// "The net difference is $402.00 per month, which is the amount in this example Parent B is obligated to pay Parent A."
is(r.amount - e1.amount, 402, 'split custody net $402');

// ---------- Official example: child care tax credit worksheet (Directions, Line 6a Comment B) ----------
// A $650; B lesser of A or $500 = $500 (two eligible children, 10 and 8); C $1,832; D 31.0%; E $155.00; F $495.00.
r = calc({ incA: 6000, incB: 1832, kids: 3, careB: 650, careKids: 2 });
is(r.rec, 'B', 'credit example: the other parent receives support'); is(r.ccBase, 500, 'B: $500'); is(r.ccRate, 0.31, 'D: 31%');
is(r.line6a2, 155, 'E: $155'); is(r.line6a, 495, 'F: $495');
// One eligible child: lesser of A or $250; .29 x 250 = 72.50 -> $73 (the table prints $74; the Directions say to multiply).
r = calc({ incA: 6000, incB: 2100, kids: 1, careB: 400, careKids: 1 });
is(r.ccRate, 0.29, '$2,100 -> .29'); is(r.line6a2, 73, '.29 x $250 = $72.50 -> $73'); is(r.line6a, 327, '$400 - $73');
r = calc({ incA: 6000, incB: 2100, kids: 1, careB: 400, careKids: 0 });
is(r.line6a2, 0, 'no eligible child -> no credit');
r = calc({ incA: 6000, incB: 2100, kids: 1, careB: 100, careKids: 2 });
is(r.line6a2, 29, 'costs below the cap: .29 x $100 = $29');
// The paying parent's child care goes on 6b with no credit.
r = calc({ incA: 6000, incB: 2100, kids: 1, careA: 400, careKids: 2 });
is(r.line6b, 400, 'paying parent child care on 6b'); is(r.line6a2, 0, 'no credit on 6b'); is(r.line10, 400, 'and on line 10');

// ---------- Official example: health insurance proration (Line 6c example B) ----------
// "$200.00 / 6 X 3 = $100.00 per month" (the user enters the children's part; the hint gives the same formula).
is(mo.R(200 / 6 * 3), 100, 'premium proration $100');
// ---------- Official example: third-party custody (pp. 39-40): 44% of $300 = $132, 56% of $300 = $168 (as printed, whole percents) ----------
is(mo.R(0.44 * 300), 132, 'third party: father $132'); is(mo.R(0.56 * 300), 168, 'third party: mother $168');
// (On Line 4's own rule the shares would be 2,400 / 5,500 = 43.6% and 56.4%; the example rounds them. Not modelled.)
is(mo.pct(2400, 5500), 43.6, 'third party: 43.6% on line 4 rules');

// Review 10 M1: one child in the case -> at most one eligible child, so the $250 limit even if "more than one" is passed.
// Defaults with $600 child care paid by the other parent, no other costs: rate .30 (other parent's line 1 $2,000, band
// 1,917-2,083) x min(600, 250) = $75; 6a $525; line 8 1131 + 525 = 1656; 1656 x .714 = 1182.384 -> $1,182.
r = calc({ incA: 5000, incB: 2000, kids: 1, careB: 600, careKids: 2 });
is(r.ccEligible, 1, 'M1 eligible children capped at the 1 child in the case'); is(r.ccBase, 250, 'M1 $250 limit'); is(r.line6a2, 75, 'M1 credit $75');
is(r.line6a, 525, 'M1 6a $525'); is(r.line8, 1656, 'M1 line 8'); is(r.amount, 1182, 'M1 $1,182');
is(calc({ incA: 5000, incB: 2000, kids: 2, careB: 600, careKids: 2 }).ccBase, 500, 'two children: $500 limit allowed');
// ---------- MO-D1 (the form's defaults; Exhibit 2's parents on the 2024 schedule) ----------
// $7,000 row, 1 child = 1131; line 7 $400 (you) + $100 (other) = $500; line 8 $1,631; line 9 1631 x .714 = 1164.534 -> 1165;
// line 10 $400; 0 overnights -> 0%; line 12 $765.
r = calc({ incA: 5000, incB: 2000, kids: 1, health: 100, healthBy: 'B', extra: 400, extraBy: 'A' });
is(r.line5, 1131, 'D1 line 5'); is(r.line8, 1631, 'D1 line 8'); is(r.line9.A, 1165, 'D1 line 9'); is(r.amount, 765, 'D1 $765 you pay'); is(r.payer, 'A', 'D1 payer');
// MO-D1b (Exhibit 1's parents today): 1131 + 350 = 1481; x .286 = 423.566 -> 424; - 100 = 324. Net 765 - 324 = 441.
const d1b = calc({ incA: 2000, incB: 5000, kids: 1, health: 100, healthBy: 'A', extra: 250, extraBy: 'B' });
is(d1b.line9.A, 424, 'D1b line 9'); is(d1b.amount, 324, 'D1b $324'); is(r.amount - d1b.amount, 441, 'today\'s net $441');
// ---------- MO-D2: $6,000 / $4,000, 2 children, 120 overnights with you ----------
// $10,000 row, 2 children = 1987; line 9 1987 x .600 = 1192.2 -> 1192; line 11 17% x 1987 = 337.79 -> 338 (other parent's
// line 3 $4,000 > $2,200); line 12 854.
r = calc({ incA: 6000, incB: 4000, kids: 2, nights: 120 });
is(r.line9.A, 1192, 'D2 line 9'); is(r.l11pct, 17, 'D2 17%'); is(r.line11, 338, 'D2 line 11'); is(r.caveat, false, 'D2 caveat not met'); is(r.amount, 854, 'D2 $854');
// ---------- MO-D3: $1,500 / $3,000, 1 child, 0 overnights (shaded area) ----------
// $4,500 row = 834; line 4 33.3% / 66.7%; line 9 834 x .333 = 277.722 -> 278. Paying parent's line 3 $1,500: the $1,500 row,
// 1 child, is shaded -> second calculation: 184 + 0 = 184; the lower = 184.
r = calc({ incA: 1500, incB: 3000, kids: 1 });
is(r.line9.A, 278, 'D3 first calculation'); is(r.lowLine5, 184, 'D3 schedule at $1,500, 1 child'); is(r.lowLine12, 184, 'D3 second calculation');
is(r.lowUsed, true, 'D3 second calculation is lower'); is(r.amount, 184, 'D3 $184');
// MO-D3b: same, 100 overnights with you: line 11 10% x 834 = 83.4 -> 83 ($3,000 > $1,750); 278 - 83 = 195; 184 - 83 = 101.
r = calc({ incA: 1500, incB: 3000, kids: 1, nights: 100 });
is(r.line11, 83, 'D3b line 11 same in both'); is(r.line12, 195, 'D3b first'); is(r.lowLine12, 101, 'D3b second'); is(r.amount, 101, 'D3b $101');
// Second calculation with costs: $1,500 / $3,000, 1 child, other parent pays $200 insurance: line 7 200; line 8 1034;
// line 9 1034 x .333 = 344.322 -> 344; second: 184 + R(.333 x 200 = 66.6) = 184 + 67 = 251; lower 251.
r = calc({ incA: 1500, incB: 3000, kids: 1, health: 200, healthBy: 'B' });
is(r.line12, 344, 'low with costs: first'); is(r.lowLine9, 251, 'low with costs: 184 + 67'); is(r.amount, 251, 'low with costs: $251');
// ---------- MO-D4: $4,000 / $1,500, 2 children, 100 overnights (line 11 caveat) ----------
// $5,500 row, 2 children = 1505; line 4 72.7% / 27.3%; line 9 1505 x .727 = 1094.135 -> 1094. Receiving parent's line 3
// $1,500 <= $2,200: no line 11. Exception (2): 4000 - 1094 = 2906 > 2200, not met. Line 12 $1,094.
r = calc({ incA: 4000, incB: 1500, kids: 2, nights: 100 });
is(r.caveat, true, 'D4 caveat'); is(r.line11, 0, 'D4 no line 11'); is(r.exception2, false, 'D4 exception (2) not met'); is(r.amount, 1094, 'D4 $1,094');
// Caveat boundary: "exceeds": receiving line 3 exactly $2,200 for 2 children -> not allowed; $2,201 -> allowed.
is(calc({ incA: 6000, incB: 2200, kids: 2, nights: 100 }).caveat, true, 'receiving $2,200 (2 children): no line 11');
is(calc({ incA: 6000, incB: 2201, kids: 2, nights: 100 }).caveat, false, 'receiving $2,201: line 11 allowed');
// MO-D4b: $2,600 / $1,000, 2 children, 100 overnights: $3,600 row, 2 children = 1041; line 4 72.2%; line 9 751.602 -> 752;
// $2,600 row not shaded for 2 children; caveat ($1,000 <= $2,200); exception (2): 2600 - 752 = 1848 <= 2200 -> met: the
// court "may" give the adjustment; left out (our reading). Amount $752.
r = calc({ incA: 2600, incB: 1000, kids: 2, nights: 100 });
is(r.line9.A, 752, 'D4b line 9'); is(r.lowLine12, undefined, 'D4b not shaded'); is(r.exception2, true, 'D4b exception (2) met'); is(r.amount, 752, 'D4b $752');
// ---------- MO-D5: above the schedule ----------
// combined $50,000 -> top row 3332; line 4 90.0%; 3332 x .9 = 2998.8 -> 2999.
r = calc({ incA: 45000, incB: 5000, kids: 1 });
is(r.sched.above, true, 'D5 above'); is(r.line5, 3332, 'D5 top row'); is(r.amount, 2999, 'D5 $2,999');
// ---------- MO-D6: child care with the credit ----------
// $5,000 / $2,500, 2 children, other parent pays $800 child care for 2 children under 13: $7,500 row, 2 children = 1743;
// line 4 66.7%; credit .27 (other parent's line 1 $2,500) x min(800, 500) = 135; 6a 665; line 8 2408; 2408 x .667 = 1606.136 -> 1606.
r = calc({ incA: 5000, incB: 2500, kids: 2, careB: 800, careKids: 2 });
is(r.line6a2, 135, 'D6 credit'); is(r.line6a, 665, 'D6 6a'); is(r.line8, 2408, 'D6 line 8'); is(r.amount, 1606, 'D6 $1,606');
// The credit uses line 1 without maintenance received: other parent $2,500 + $500 maintenance from you -> still .27.
r = calc({ incA: 5000, incB: 2500, kids: 2, careB: 800, careKids: 2, maint: 500, maintBy: 'A' });
is(r.ccRate, 0.27, 'credit rate ignores line 1a'); is(r.line1a.B, 500, 'line 1a'); is(r.line2b.A, 500, 'line 2b'); is(r.line3.A, 4500, 'your line 3'); is(r.line3.B, 3000, 'other line 3');
// ---------- MO-D7: other children at home (line 2c) ----------
// you $5,000 with 1 other child: 2c(2) = $5,000 row, 1 child = 918; line 3 4082; combined 7082 -> $7,100 row = 1137;
// line 4 57.6%; 1137 x .576 = 654.912 -> 655.
r = calc({ incA: 5000, incB: 3000, kids: 1, otherA: 1 });
is(r.line2c2.A, 918, 'D7 2c(2)'); is(r.line3.A, 4082, 'D7 line 3'); is(r.sched.row, 7100, 'D7 row'); is(r.line4.A, 57.6, 'D7 57.6%'); is(r.amount, 655, 'D7 $655');
// 2c(3): support received for those children reduces the adjustment, not below 0 (our reading): 918 - 300 = 618; 918 - 1000 -> 0.
is(calc({ incA: 5000, incB: 3000, kids: 1, otherA: 1, otherRecA: 300 }).line2c.A, 618, '2c 918 - 300');
is(calc({ incA: 5000, incB: 3000, kids: 1, otherA: 1, otherRecA: 1000 }).line2c.A, 0, '2c not below 0');
// Line 2a: other ordered support paid comes off line 3.
is(calc({ incA: 5000, incB: 3000, kids: 1, supA: 450 }).line3.A, 4550, 'line 2a');
// Deductions above income: line 3 is 0 ("If the resulting figure is negative, enter '0'").
r = calc({ incA: 1000, incB: 3000, kids: 1, supA: 1500 });
is(r.line3.A, 0, 'negative line 3 -> 0'); is(r.flags.includes('negativeA'), true, 'flag'); is(r.amount, 0, 'paying parent share 0% -> $0');
// ---------- MO-D8: substantially equal time (182/183, our convention): the higher line 1 pays ----------
// you 182 nights, $3,000; other $5,000 -> other pays with 183 overnights (34%). $8,000 row = 1199; line 4 62.5%;
// 1199 x .625 = 749.375 -> 749; line 11 34% x 1199 = 407.66 -> 408 (your line 3 $3,000 > $1,750); 749 - 408 = 341.
r = calc({ incA: 3000, incB: 5000, kids: 1, nights: 182 });
is(r.equal, true, 'D8 equal'); is(r.payer, 'B', 'D8 higher income pays'); is(r.payerNights, 183, 'D8 payer nights'); is(r.line11, 408, 'D8 line 11'); is(r.amount, 341, 'D8 $341');
r = calc({ incA: 3000, incB: 5000, kids: 1, nights: 183 });
is(r.payer, 'B', '183 with you: still equal, higher income pays'); is(r.payerNights, 182, '182 overnights -> 34%'); is(r.l11pct, 34, '34%');
is(calc({ incA: 3000, incB: 5000, kids: 1, nights: 181 }).payer, 'A', '181 with you: the other parent has the majority, you pay');
is(calc({ incA: 3000, incB: 5000, kids: 1, nights: 184 }).payer, 'B', '184 with you: you receive');
is(calc({ incA: 5000, incB: 3000, kids: 1, nights: 184 }).payer, 'B', '184 with you: you receive even with more income');
// Equal time and equal incomes: no presumption; both worksheets returned.
r = calc({ incA: 4000, incB: 4000, kids: 1, nights: 182 });
is(r.tie, true, 'tie'); is(r.both.A.payer, 'A', 'tie: you as payer'); is(r.both.B.payer, 'B', 'tie: other as payer');
// $8,000 row 1199; 50% -> 599.5 -> 600; you pay with 182 nights: 34% -> 408 -> 192; other pays with 183: same 192.
is(r.both.A.amount, 192, 'tie: you pay $192'); is(r.both.B.amount, 192, 'tie: other pays $192');
// Review 10 L1: equal time and both incomes $0 -> the zero case (no presumed amount), not "both worksheets".
r = calc({ incA: 0, incB: 0, kids: 1, nights: 182 });
is(r.tie, true, 'L1 tie'); is(r.both.A.zero && r.both.B.zero, true, 'L1 both worksheets have no line 4');
// ---------- MO-D9: credits larger than line 9 -> $0 ----------
// $3,000 / $3,000, 1 child, 150 overnights with you, you pay $500 insurance: $6,000 row = 1051; line 8 1551; line 9
// 775.5 -> 776; line 10 500; line 11 150 nights (148-152) 28% x 1051 = 294.28 -> 294; 776 - 500 - 294 = -18 -> $0.
r = calc({ incA: 3000, incB: 3000, kids: 1, nights: 150, health: 500, healthBy: 'A' });
is(r.line9.A, 776, 'D9 line 9'); is(r.line11, 294, 'D9 line 11'); is(r.line12raw, -18, 'D9 raw'); is(r.amount, 0, 'D9 $0'); is(r.negative, true, 'D9 flagged');
// ---------- MO-D10: paying parent with $0 income ----------
// line 4 0.0% / 100.0%; line 9 0; second calculation (0-1300 row, shaded): 60 + 0 = 60; the lower = 0.
r = calc({ incA: 0, incB: 3000, kids: 1 });
is(r.line4.A, 0, 'D10 0%'); is(r.line12, 0, 'D10 first'); is(r.lowLine12, 60, 'D10 second'); is(r.amount, 0, 'D10 $0');
// Both at $0: no line 4, no amount (Missouri has no minimum order "in all cases").
r = calc({ incA: 0, incB: 0, kids: 2 });
is(r.zero, true, 'both $0: zero'); is(r.amount, undefined, 'both $0: no amount');
// The receiving parent at $0 and the paying parent with income: works normally.
r = calc({ incA: 3000, incB: 0, kids: 1 });
is(r.line4.A, 100, 'receiving $0: payer 100%'); is(r.line9.A, 579, '$3,000 row = 579'); is(r.amount, 579, 'receiving $0 -> $579');
// ---------- Inputs ----------
is(calc({ incA: '', incB: 2000, kids: 1 }).error, 'income', 'blank income');
is(mo.calc({ incA: 1000, incB: 2000, kids: 1, nights: '' }).error, 'nights', 'blank nights');
is(calc({ incA: 1e9, incB: 0, kids: 1 }).amount, 3332, 'huge income: top row, 100%');
is(calc({ incA: 5000, incB: 2000, kids: 9 }).kids, 6, 'kids capped at 6');

console.log(`ok: ${n} checks passed`);
