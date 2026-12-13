// Ported from supportkept.com tests/ky.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Kentucky calculator tests. Run: node tests/ky.test.js
// Sources (saved in sources/kentucky/, Internet Archive captures of the official files; see its README): KRS 403.212
// ("Effective: July 1, 2025"; the table in (9)), KRS 403.2122 (shared parenting time credit, "Effective: July 15, 2024"),
// KRS 403.211, 921 KAR 1:400, and the CS-71 / CS-71.1 worksheets (R. 10/2024) with their instructions.
// Official examples: the statutes, the regulation and both forms have no numeric example, and the manual the Attorney General
// must post (KRS 403.212(2)(b)) was not found. The state's online estimator (https://kentuckychildsupport.ky.gov/ObCalc/
// EstimateChildSupport) was run 13 times by the overseer on 2026-11-11; the result pages are saved in
// sources/kentucky/estimator-runs-2026-11-11/ and are read below as expected values (OVERSEER.md note 59). Every other expected
// value is worked by hand in the comments (research/ky-data.json KY-D1 to KY-D9 and the edges), never taken from this code's
// output. Where the law is silent we do what the estimator does (stated on the page): the nearest table row, an income exactly
// $50 past a row going to the higher row; each income share rounded to 0.1%; amounts rounded to the cent at the end.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ky = require('../../dist/index.cjs').engine('ky');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ky.data, S = D.schedule;
const row = (inc) => S.find((r) => r[0] === inc);
const calc = (o) => ky.calc(Object.assign({ kids: 1, daysY: 0 }, o));

// ---------- The table (KRS 403.212(9); cells as printed in the KRS PDF) ----------
is(S.length, 301, '301 rows: $0 to $30,000 by $100');
is(S[0].join(' '), '0 60 60 60 60 60 60', '"$0 $60 $60 $60 $60 $60 $60"');
is(row(900).join(' '), '900 60 60 60 60 60 60', '$900 row: $60 in every column');
is(row(1000).join(' '), '1000 85 85 85 85 85 85', '"1,000 85 85 85 85 85 85"');
is(row(1100).join(' '), '1100 148 150 152 154 155 157', '"1,100 148 150 152 154 155 157"');
is(row(3200).join(' '), '3200 502 737 890 994 1094 1189', '"3,200 502 737 890 994 1,094 1,189" (top of PDF p. 5)');
is(row(6500).join(' '), '6500 865 1243 1489 1663 1829 1988', '$6,500 row');
is(row(10000).join(' '), '10000 1099 1533 1844 2059 2265 2463', '$10,000 row');
is(row(9700)[2], 1520, '$9,700 two children: 1,520 in the statute (the agency Word table misprints 1,530)');
is(row(30000).join(' '), '30000 2003 2730 3227 3604 3968 4314', 'last row "30,000 2,003 2,730 3,227 3,604 3,968 4,314"');
let rising = true;
for (let k = 1; k < S.length; k++) for (let c = 1; c <= 6; c++) if (S[k][c] < S[k - 1][c]) rising = false;
is(rising, true, 'every column rises with income');

// ---------- Numbers from the statute ----------
is(D.minimum, 60, 'KRS 403.212(6) "sixty dollars ($60) per month"');
is(D.ssrAmount, 915, 'KRS 403.212(3)(d) "nine hundred fifteen dollars ($915)"');
is(D.ssrThreshold.slice(1).join(' '), '1100 1300 1400 1500 1500 1600', 'KRS 403.212(5)(b)1.-5.: $1,100 / $1,300 / $1,400 / $1,500 (4 or 5) / $1,600 (6+)');
is(D.sharedMinDays, 88, 'KRS 403.2122(2)(a) "eighty-eight (88) days per year"');
is(JSON.stringify(D.shared), JSON.stringify([[88, 115, 0.15], [116, 129, 0.205], [130, 142, 0.25], [143, 152, 0.305], [153, 162, 0.36], [163, 172, 0.42], [173, 181, 0.485], [182, 182.5, 0.5]]), 'KRS 403.2122(4) chart');
is(D.top, 30000, 'top of the table'); is(D.maxKids, 6, '"SIX OR MORE"');
is(D.effective, '2025-07-01', 'KRS 403.212 "Effective: July 1, 2025"'); is(D.sharedEffective, '2024-07-15', 'KRS 403.2122 "Effective: July 15, 2024"');

// ---------- Table lookup (nearest row, $50 past a row goes up, as the state's estimator does) and the chart ----------
let t = ky.table(5050, 1); is(t.row, 5100, '$5,050 -> $5,100 row (tie goes up)'); is(t.amount, 764, '$5,100 row one child 764'); is(t.other.row, 5000, 'other row $5,000'); is(t.other.amount, 751, '$5,000 row = 751');
t = ky.table(5049.99, 1); is(t.row, 5000, '$5,049.99 -> $5,000 row'); is(t.other.row, 5100, 'other row $5,100');
is(ky.table(5010, 1).row, 5000, '$5,010 -> $5,000'); is(ky.table(5090, 1).row, 5100, '$5,090 -> $5,100');
t = ky.table(29960, 1); is(t.row, 30000, '$29,960 -> the top row'); is(t.above, undefined, 'still in the table');
t = ky.table(5000, 1); is(t.other, undefined, 'exactly on a row: no neighbour');
is(ky.share(4000, 6500), 0.615, '61.538% -> 61.5%'); is(ky.share(2500, 6500), 0.385, '38.462% -> 38.5%'); is(ky.share(15000, 35000), 0.429, '42.857% -> 42.9%');
t = ky.table(30000, 3); is(t.above, undefined, '$30,000 is in the table'); is(t.amount, 3227, '$30,000 three children');
t = ky.table(30000.01, 3); is(t.above, true, 'above $30,000: KRS 403.212(7)');
is(ky.table(4000, 9).amount, 1471, 'nine children use the "six or more" column (1,471 at $4,000)');
[[0, 0], [87, 0], [87.5, 0], [88, 0.15], [115, 0.15], [115.5, 0.15], [116, 0.205], [129, 0.205], [130, 0.25], [142, 0.25], [143, 0.305], [152, 0.305],
 [153, 0.36], [162, 0.36], [163, 0.42], [172, 0.42], [173, 0.485], [181, 0.485], [181.5, 0.485], [182, 0.5], [182.5, 0.5]]
  .forEach(([d, p]) => is(ky.sharedPct(d), p, `${d} days -> ${p}`));

// ---------- Derived examples (research/ky-data.json), worked by hand ----------
// KY-D1: you $4,000 (no days: Parent B), other $2,500, 1 child. Combined 6,500 -> 865. Your share 4,000/6,500 = 61.538% -> 61.5%;
// 865 x 61.5% = 531.975 -> $531.98 (estimator run K1). SSR: 4,000 > 1,100, no.
let r = calc({ incY: 4000, incO: 2500 });
is(r.form, 'CS-71', 'D1 CS-71'); is(r.b, 'Y', 'D1 you are Parent B'); is(r.ssr, false, 'D1 no SSR'); is(r.amount, 531.98, 'D1 $531.98'); is(r.payer, 'Y', 'D1 you pay');
eq(r.share.Y, 0.615, 'D1 line 6 61.5%', 1e-12); eq(r.share.O, 0.385, 'D1 other 38.5%', 1e-12);
// Role swap: the other parent earns $4,000 and has no days; you $2,500 with all 365 days -> the other parent pays $531.98.
r = calc({ incY: 2500, incO: 4000, daysY: 365 }); is(r.b, 'O', 'D1 swapped: other parent is B'); is(r.amount, 531.98, 'D1 swapped $531.98'); is(r.payer, 'O', 'D1 swapped: other pays');
// KY-D2: same, 100 days with you -> 15% (88-115). Line 15B 0.15 x 865 = 129.75; 16B 531.975 - 129.75 = 402.225 -> $402.23 (K2).
r = calc({ incY: 4000, incO: 2500, daysY: 100 }); is(r.pct, 0.15, 'D2 15%'); eq(r.credit, 129.75, 'D2 credit'); is(r.amount, 402.23, 'D2 $402.23');
r = calc({ incY: 2500, incO: 4000, daysY: 265 }); is(r.daysB, 100, 'D2 swapped: other parent 100 days'); is(r.amount, 402.23, 'D2 swapped'); is(r.payer, 'O', 'D2 swapped payer');
// KY-D3: you $1,000, other $3,000, 1 child. Combined 4,000 -> 621; 25% -> 155.25. SSR: 1,000 <= 1,100 -> table at $1,000 alone
// = 85. KRS 403.212(5)(c): lesser = $85.00.
r = calc({ incY: 1000, incO: 3000 }); is(r.ssr, true, 'D3 SSR'); eq(r.regular, 155.25, 'D3 regular'); is(r.amount, 85, 'D3 $85'); is(r.rule, 'ssr', 'D3 SSR is the lesser');
// KY-D4: you $1,200, other $2,800, 2 children, other parent pays $400 child care. Combined 4,000 -> 912 (two children).
// Regular: (912 + 400) x 30% = 393.60. SSR (1,200 <= 1,300): 231 + 400 x 30% = 351.00 (CS-71 line 11 SSR method). Lesser $351.00.
r = calc({ incY: 1200, incO: 2800, kids: 2, careO: 400 }); eq(r.regular, 393.6, 'D4 regular'); eq(r.ssrAmount, 351, 'D4 SSR amount'); is(r.amount, 351, 'D4 $351.00');
// KY-D5: you $300, other $20,000. Combined 20,300 -> 1,710; 300/20,300 = 1.478% -> 1.5% -> 25.65; SSR table at $300 = 60; lesser 25.65;
// KRS 403.212(6) minimum -> $60.00.
r = calc({ incY: 300, incO: 20000 }); eq(r.belowMinimum, 25.65, 'D5 below the minimum', 0.0001); is(r.amount, 60, 'D5 $60 minimum'); is(r.rule, 'minimum', 'D5 rule');
// KY-D6: $10,000 + $25,000 = $35,000 > $30,000: above the table (court's discretion); reference with the top row 2,003 x 28.6% = 572.858 -> 572.86.
r = calc({ incY: 10000, incO: 25000 }); is(r.above, true, 'D6 above'); is(r.amount, 572.86, 'D6 reference only');
// KY-D7: equal time (182.5 each), you $6,000, other $4,000, 2 children: higher gross income is the obligor (you).
// 1,533 x 60% = 919.80; credit 50% x 1,533 = 766.50; 153.30.
r = calc({ incY: 6000, incO: 4000, kids: 2, daysY: 182.5 }); is(r.equalTime, true, 'D7 equal time'); is(r.b, 'Y', 'D7 higher income is B'); is(r.amount, 153.3, 'D7 $153.30');
r = calc({ incY: 4000, incO: 6000, kids: 2, daysY: 182.5 }); is(r.b, 'O', 'D7 swapped'); is(r.amount, 153.3, 'D7 swapped $153.30'); is(r.payer, 'O', 'D7 swapped payer');
// KY-D8 (CS-71.1): you $5,000 paying the children's $200 premium, other $0. Line 5B 4,800 -> 725; 12B = $725.00.
r = calc({ incY: 5000, incO: 0, healthY: 200 }); is(r.form, 'CS-71.1', 'D8 CS-71.1'); is(r.line5B, 4800, 'D8 premium off income'); is(r.amount, 725, 'D8 $725');
// KY-D9: you $2,000 with 170 days, other $8,000. 1,099 x 20% = 219.80; 42% x 1,099 = 461.58; 16B = -241.78: "Parent A pays the
// positive sum ... to Parent B" -> the other parent pays you $241.78. No $60 minimum with the credit.
r = calc({ incY: 2000, incO: 8000, daysY: 170 }); is(r.reversed, true, 'D9 reversed'); is(r.payer, 'O', 'D9 other pays you'); is(r.amount, 241.78, 'D9 $241.78');
r = calc({ incY: 8000, incO: 2000, daysY: 195 }); is(r.payer, 'Y', 'D9 swapped: you pay'); is(r.amount, 241.78, 'D9 swapped');

// ---------- Self-support reserve thresholds (KRS 403.212(5)(b) "equal to or less than") ----------
// $1,100 / $3,000, 1 child: combined 4,100 -> 634; regular 634 x 1,100/4,100 = 170.0976; SSR table at $1,100 = 148 -> $148.00.
r = calc({ incY: 1100, incO: 3000 }); is(r.ssr, true, '$1,100 one child: SSR'); is(r.amount, 148, '$148.00');
// $1,100.01: no SSR -> combined 4,100.01, row 4,100 = 634; 1,100.01 / 4,100.01 = 26.83% -> 26.8%; 634 x 26.8% = 169.912 -> $169.91.
r = calc({ incY: 1100.01, incO: 3000 }); is(r.ssr, false, '$1,100.01: no SSR'); is(r.amount, 169.91, '$169.91');
// $1,300 / $2,700, 2 children: combined 4,000 -> 912 x 32.5% = 296.40; SSR table at $1,300 two children = 312: the regular share is lower.
r = calc({ incY: 1300, incO: 2700, kids: 2 }); is(r.ssr, true, '$1,300 two children: SSR'); is(r.amount, 296.4, 'lesser is the regular share $296.40'); is(r.rule, 'regular', 'rule regular');
is(calc({ incY: 1300.01, incO: 2700, kids: 2 }).ssr, false, '$1,300.01 two children: no SSR');
is(calc({ incY: 1400, incO: 5000, kids: 3 }).ssr, true, '$1,400 three children'); is(calc({ incY: 1400.01, incO: 5000, kids: 3 }).ssr, false, '$1,400.01 three');
is(calc({ incY: 1500, incO: 5000, kids: 4 }).ssr, true, '$1,500 four'); is(calc({ incY: 1500, incO: 5000, kids: 5 }).ssr, true, '$1,500 five');
is(calc({ incY: 1500.01, incO: 5000, kids: 5 }).ssr, false, '$1,500.01 five'); is(calc({ incY: 1600, incO: 5000, kids: 6 }).ssr, true, '$1,600 six or more');
is(calc({ incY: 1600.01, incO: 5000, kids: 6 }).ssr, false, '$1,600.01 six');
// SSR lower than the shared amount (KRS 403.2122(3)(c), CS-71 line 17): you $1,000 with 100 days, other $200, 1 child.
// Combined 1,200 -> 200; share 1,000/1,200 -> 83.3%; regular 166.60; credit 15% x 200 = 30 -> 136.60; SSR table at $1,000 = 85 -> $85.00.
r = calc({ incY: 1000, incO: 200, daysY: 100 }); is(r.flags.includes('ssrBeatsShared'), true, 'SSR beats shared'); is(r.amount, 85, '$85.00');

// ---------- The $60 minimum is tested on line 11B, before direct payments (review 11, M1) ----------
// You $3,000 / other $3,000, 1 child, 0 days, you pay $1,000 child care. Table at 6,000 = 831; total 1,831; line 11B 50% = 915.50
// (far above $60); minus the $1,000 you pay directly = -84.50. Without the credit the CS-71 has no line for this: $0 (our reading).
r = calc({ incY: 3000, incO: 3000, careY: 1000 }); eq(r.reg11, 915.5, 'M1 line 11B'); eq(r.directExceeds, -84.5, 'M1 line 12B -84.50');
is(r.amount, 0, 'M1 $0, not the $60 minimum'); is(r.payer, null, 'M1 nobody pays'); is(r.rule, 'direct', 'M1 rule');
// You $0 / other $5,000, 1 child, you pay a $200 premium. Line 11B regular 0% = 0; SSR table at $0 = 60 + 0% = 60; lesser 0 -> the
// $60 minimum on line 11B; minus 200 paid directly = -140 -> $0.
r = calc({ incY: 0, incO: 5000, healthY: 200 }); is(r.rule, 'direct', 'M1b rule'); eq(r.directExceeds, -140, 'M1b line 12B'); is(r.amount, 0, 'M1b $0');
// Minimum on line 11B, then a small direct payment: you $300 / other $20,000 (D5: line 11B 25.27 -> $60), you pay $20 insurance.
// Line 11B (1,710 + 20) x 1.5% = 25.95 -> $60 minimum; minus 20 = $40.00.
r = calc({ incY: 300, incO: 20000, healthY: 20 }); is(r.rule, 'minimum', 'minimum then direct'); is(r.amount, 40, '$60 - $20 = $40.00');

// ---------- What the forms' own instructions give where they differ from the statute's "lesser" (review 11, L2) ----------
// $1,100 / $10,000, 1 child: combined 11,100 -> 1,174; 1,100 / 11,100 = 9.91% -> 9.9%; regular 1,174 x 9.9% = 116.226 -> $116.23 (lesser, KRS 403.212(5)(c));
// the CS-71's line 7 instruction puts the SSR amount (table at $1,100 = 148) on line 7C -> $148.00.
r = calc({ incY: 1100, incO: 10000 }); is(r.amount, 116.23, 'statute $116.23'); is(r.formAmount, 148, 'CS-71 instruction $148.00');
// CS-71.1 with the SSR and the credit (you $1,000 with 100 days, other $0): statute $72.25; the CS-71.1 skips the credit -> $85.00.
r = calc({ incY: 1000, incO: 0, daysY: 100 }); is(r.formAmount, 85, 'CS-71.1 instruction $85.00');
is(calc({ incY: 1000, incO: 3000 }).formAmount, undefined, 'D3: the form and the statute agree ($85)');
is(calc({ incY: 4000, incO: 2500 }).formAmount, undefined, 'D1: no SSR, no form figure');

// ---------- Zero incomes ----------
// Both $0: shares undefined; the table at $0 is $60, the KRS 403.212(6) minimum (our reading).
r = calc({ incY: 0, incO: 0 }); is(r.zero, true, '0/0 zero'); is(r.share, null, '0/0 no shares'); is(r.amount, 60, '0/0 $60'); is(r.payer, 'Y', '0/0 Parent B pays');
r = calc({ incY: 0, incO: 0, daysY: 150 }); is(r.amount, 60, '0/0 with 150 days: $60'); is(r.payer, 'Y', 'you have fewer days');
// You (B) $0, other $3,000: regular 0% of 472 = 0; SSR table at $0 = 60 (not lower); $60 minimum -> $60.
r = calc({ incY: 0, incO: 3000 }); is(r.form, 'CS-71', 'B has $0: still CS-71'); is(r.amount, 60, '$60 minimum'); is(r.payer, 'Y', 'you pay');
// Same with 100 days: regular 0; credit 15% x 472 = 70.80; 16B = -70.80 -> the other parent pays you $70.80 (CS-71 line 16).
r = calc({ incY: 0, incO: 3000, daysY: 100 }); is(r.payer, 'O', 'negative line 16: other pays'); is(r.amount, 70.8, '$70.80');
// Other $0 (Parent A, no income), you $3,000: CS-71.1, table at 3,000 = 472.
r = calc({ incY: 3000, incO: 0 }); is(r.form, 'CS-71.1', 'A has $0: CS-71.1'); is(r.amount, 472, '$472.00');
// CS-71.1 with 100 days: 725 (D8) - 15% x 725 = 108.75 -> 616.25.
r = calc({ incY: 5000, incO: 0, healthY: 200, daysY: 100 }); is(r.amount, 616.25, 'CS-71.1 shared $616.25');
// CS-71.1, SSR and shared: you $1,000 with 100 days, other $0: table 85; credit 12.75 -> 72.25. The form says use the SSR ($85);
// KRS 403.212(5)(c) "lesser" -> $72.25 (the page says the form differs).
r = calc({ incY: 1000, incO: 0, daysY: 100 }); is(r.ssr, true, 'CS-71.1 SSR'); is(r.amount, 72.25, 'statute: lesser $72.25');
// CS-71.1, premium paid by the parent without income has no line: added (our reading). You $3,000, other pays $100 -> 472 + 100 = 572.
r = calc({ incY: 3000, incO: 0, healthO: 100 }); is(r.amount, 572, 'CS-71.1 other parent premium added'); is(r.flags.includes('healthA71'), true, 'flag');

// ---------- Add-ons, deductions, prior-born children ----------
// You $4,000 pay $300 child care, other $2,500 pays $100 insurance, 1 child. Total 865 + 400 = 1,265; your share 61.5% = 777.975;
// minus 300 you pay = 477.975 -> $477.98.
r = calc({ incY: 4000, incO: 2500, careY: 300, healthO: 100 }); eq(r.line10, 1265, 'line 10'); is(r.amount, 477.98, 'add-ons $477.98');
// Prior-born: you $4,000 with 2 prior-born children at home -> table at 4,000 two children = 912; line 4 = 3,088. Other $2,500 - 300
// maintenance - 200 support = 2,000. Combined 5,088 -> nearest row 5,100 = 764; 3,088 / 5,088 = 60.69% -> 60.7%; 764 x 60.7% = 463.748 -> $463.75.
r = calc({ incY: 4000, incO: 2500, priorY: 2, maintO: 300, supO: 200 }); is(r.imputed.Y, 912, 'imputed 912'); is(r.line4.O, 2000, 'other line 4'); is(r.amount, 463.75, '$463.75');
// Deductions above income: line 4 is $0 ("If the result is less than 0, enter 0").
r = calc({ incY: 1000, maintY: 2000, incO: 3000, daysY: 365 }); is(r.line4.Y, 0, 'line 4 floor'); is(r.flags.includes('negativeY'), true, 'negative flag');
// Equal time, equal gross, equal adjusted incomes, you pay $200 child care: you are B by our tie rule. Table 1 child at 6,000 = 831;
// share 50%: (831 + 200) x 50% - 200 = 315.50; credit 50% x 831 = 415.50; 16B = -100 -> the other parent pays you $100.00.
r = calc({ incY: 3000, incO: 3000, daysY: 182.5, careY: 200 }); is(r.flags.includes('tieB'), true, 'tie'); is(r.sched.amount, 831, 'row 6,000 one child 831'); eq(r.regular, 315.5, 'tie line 12B'); is(r.payer, 'O', 'tie: other pays'); is(r.amount, 100, 'tie $100');
// Same family with the roles swapped (the other parent pays the child care): the parent paying child care again receives $100.
r = calc({ incY: 3000, incO: 3000, daysY: 182.5, careO: 200 }); is(r.payer, 'Y', 'tie swapped: you pay'); is(r.amount, 100, 'tie swapped $100');
// Equal time, equal incomes, nothing else: $0.
r = calc({ incY: 3000, incO: 3000, daysY: 182.5 }); is(r.amount, 0, '50/50 equal incomes $0'); is(r.payer, null, 'no payer');
// 87 days: no credit (88-day minimum).
r = calc({ incY: 4000, incO: 2500, daysY: 87 }); is(r.shared, false, '87 days: no credit'); is(r.amount, 531.98, '87 days = D1');
r = calc({ incY: 4000, incO: 2500, daysY: 88 }); is(r.shared, true, '88 days: credit'); is(r.amount, 402.23, '88 days = D2');
// Blank income -> error; days out of range are clamped.
is(calc({ incY: '', incO: 2500 }).error, 'income', 'blank income');
is(calc({ incY: 4000, incO: 2500, daysY: 400 }).b, 'O', '400 days clamps to 365');
is(calc({ incY: 1e9, incO: 1e9, careY: 1e9 }).above, true, 'huge incomes: above the table');

// ---------- The state's online estimator, 13 runs of 2026-11-11 (sources/kentucky/estimator-runs-2026-11-11/) ----------
// Parent B (paying) = you, Parent A = the other parent; every frequency Monthly. The expected amount is read from each saved page
// (data-label="Monthly"); the README's table must give the same figure. K13 shows two estimates (self-support reserve and shared
// credit) and says the parent pays only the lower, KRS 403.212(5)(c). K10 is above the table: the page shows it for reference.
const RUNS = path.join(__dirname, '..', 'fixtures', 'sources', 'kentucky', 'estimator-runs-2026-11-11');
const readme = fs.readFileSync(path.join(RUNS, '..', 'README.md'), 'utf8');
const K = {
  K1: { incY: 4000, incO: 2500 }, K2: { incY: 4000, incO: 2500, daysY: 100 }, K3: { incY: 1000, incO: 3000 },
  K4: { incY: 5050, incO: 1000 }, K5: { incY: 6000, incO: 4000, kids: 2, daysY: 182.5 }, K6: { incY: 3000, incO: 0 },
  K7: { incY: 4000, incO: 2500, careO: 300, healthY: 150 }, K8: { incY: 3000, incO: 3000, kids: 2 }, K9: { incY: 4000, incO: 2500, daysY: 182 },
  K10: { incY: 15000, incO: 20000 }, K11: { incY: 5010, incO: 1000 }, K12: { incY: 5090, incO: 1000 }, K13: { incY: 1200, incO: 4000, kids: 2, daysY: 120 },
};
let runs = 0;
for (const id of Object.keys(K)) {
  const html = fs.readFileSync(path.join(RUNS, id + '.html'), 'utf8');
  const vals = [...html.matchAll(/data-label="Monthly">\s*([\d,.]+)\s*</g)].map((x) => Number(x[1].replace(/,/g, '')));
  n++; assert.ok(vals.length >= 1, `${id}: no Monthly amount on the saved page`);
  const want = Math.min(...vals);
  const line = readme.split(/\r?\n/).find((l) => l.startsWith(`| ${id} |`));
  n++; assert.ok(line && line.split('|')[3].includes(String(want)), `${id}: README figure differs from the page (${want})`);
  r = calc(K[id]);
  is(r.amount, want, `${id} estimator ${want}`);
  if (want > 0) is(r.payer, 'Y', `${id} you pay`);
  if (id === 'K10') is(r.above, true, 'K10 above the table: reference only');
  if (id === 'K13') { is(vals.length, 2, 'K13 two estimates'); is(Math.max(...vals), 231, 'K13 SSR estimate 231'); eq(r.ssrAmount, 231, 'K13 our SSR amount 231'); is(r.rule, 'shared', 'K13 shared amount is the lesser'); }
  runs++;
}
is(runs, 13, 'all 13 estimator runs read');

console.log(`ok: ${n} checks passed`);
