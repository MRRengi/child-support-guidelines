// Ported from supportkept.com tests/tn.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Tennessee calculator tests. Run: node tests/tn.test.js
// Sources: Tenn. Comp. R. & Regs. ch. 1240-02-04 (October, 2021 (Revised), effective October 1, 2021), saved in
// sources/tennessee/1240-02-04.20211001.pdf, and the DHS "A Guide to Tennessee's Child Support Worksheet" (October 2021 edition),
// sources/tennessee/A-Guide-to-Tennessees-Child-Support-Worksheet.pdf. Expected values are quoted from those documents or worked
// by hand from their text in the comments; schedule cells are as printed in rule .09. Never from this code's output.
const assert = require('assert');
const tn = require('../../dist/index.cjs').engine('tn');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const S = tn.data.schedule;

// ---------- The schedule (rule .09) ----------
is(S.length, 547, 'TN 547 schedule rows');
is(S[0].join(' '), '950 100 100 100 100 100', 'TN first row, printed "150-950.00"');
is(S[1].join(' '), '1000 100 100 107 119 131', 'TN $1,000 row');
is(S[546].join(' '), '28250 2231 2803 2954 3294 3624', 'TN $28,250 row');
is(tn.schedule(8150, 1).amount, 1000, 'TN $8,150 row, 1 child (the rule examples\' BCSO of $1,000)');
// .04(6)(b) round up to the next amount; DHS Guide: combined AGI $17,510, one child, "The BCSO is $1561" (the $17,550 row)
is(tn.schedule(17510, 1).amount, 1561, 'Guide: $17,510 is looked up at the $17,550 row');
is(tn.schedule(17510, 1).row, 17550, 'Guide: round up to $17,550');
is(tn.schedule(17550, 1).row, 17550, 'exact row is not rounded');
is(tn.schedule(28200.01, 1).amount, 2231, 'TN $28,200.01 rounds up to the $28,250 row');
is(tn.schedule(28250, 1).above, undefined, 'TN $28,250 is the last row, not above the schedule');
// .09 last page: "One child: 2231 plus 6.81% of all income in excess of 28250": 2231 + 0.0681 x 1,750 = 2,350.175 -> $2,350.18
eq(tn.schedule(30000, 1).amount, 2350.18, 'TN above schedule, 1 child');
// Five +: 3624 + 8.66% x 11,750 = 3624 + 1017.55 = 4641.55
eq(tn.schedule(40000, 5).amount, 4641.55, 'TN above schedule, 5+ children');
eq(tn.schedule(28250.01, 1).amount, 2231, 'TN one cent above the schedule');
is(tn.schedule(8150, 7).amount, 1829, 'TN 7 children use the "Five +" column');
// Under $150: the rule's first row is "150-950.00" and nothing is listed below it. The DHS Excel worksheet assigns no BCSO
// ("If the parents do not have at least $150 combined AGI, no BCSO is assigned"); we follow it: $0, not shaded.
is(tn.schedule(100, 3).amount, 0, 'TN income under $150: $0, as the DHS worksheet');
is(tn.schedule(100, 3).next, 100, 'TN under $150 reports the first-row $100');
is(tn.schedule(149.99, 1).amount, 0, 'TN $149.99: $0'); is(tn.schedule(149.99, 1).shaded, false, 'TN under $150 not shaded');
is(tn.schedule(150, 1).amount, 100, 'TN $150: first row $100'); is(tn.schedule(150, 1).first, true, 'TN $150 first row');
// Shaded (SSR) area: last shaded rows $1,300 / $1,550 / $1,700 / $1,850 / $2,000 for 1 / 2 / 3 / 4 / 5+ children
is(tn.schedule(1300, 1).shaded, true, 'TN $1,300, 1 child is shaded');
is(tn.schedule(1300.01, 1).shaded, false, 'TN $1,300.01 rounds up to $1,350, not shaded');
is(tn.schedule(1300.01, 1).amount, 295, 'TN $1,350 row, 1 child');
is(tn.schedule(1550, 2).shaded, true, 'TN $1,550, 2 children shaded');
is(tn.schedule(1600, 2).shaded, false, 'TN $1,600, 2 children not shaded');
is(tn.schedule(2000, 5).shaded, true, 'TN $2,000, 5+ shaded');
is(tn.schedule(2050, 5).shaded, false, 'TN $2,050, 5+ not shaded');
// .07(2)(g)1 limits: "$2100", "$3200", "$4100", "$4600", "$5000"
is(tn.data.cap.join(' '), '2100 3200 4100 4600 5000', 'TN statutory limits');
is(tn.data.ssr, 957, 'TN SSR $957 (.03(4)(b)2)');

// ---------- Rule examples (rule 1240-02-04) ----------
// 1. .04(7)(b)4: "67 + 84 + 132 = 283 / 3 = 94"
is(tn.averageDays([67, 84, 132]), 94, 'rule .04(7)(b)4 average 94 days');
// 2. .08(2)(c)4(ii)(I): "140 + 150 + 182.5 = 472.5 / 3 = 158" (157.5, standard rounding)
is(tn.averageDays([140, 150, 182.5]), 158, 'rule .08(2)(c)4 average 158 days');
// 3. .08(2)(c)4(ii)(II) split parenting: Mother 200 / 182.5 / 140 / 86 days; only the children with fewer than 182.5 count:
//    "140 + 86 = 226 / 2 = 113"
is(tn.averageDays([200, 182.5, 140, 86].filter(d => d < 182.5)), 113, 'rule split average 113 days');
// 4. .04(7)(h)4: 94 days, BCSO $1000, PRP PI 40%: "variable multiplier of 1.0301366", "adjusted BCSO ... ($1030.14)",
//    "($30.14)", "twelve dollars and six cents ($12.06)", "($587.94) [$1000 x 60% = $600 - $12.06]"
let pt = tn.ptCredit(94, 1000, 0.4);
eq(pt.multiplier, 1.0301366, 'rule 94-day multiplier', 1e-9);
eq(pt.adjusted, 1030.14, 'rule 94-day adjusted BCSO');
eq(pt.extra, 30.14, 'rule 94-day extra expenses');
eq(pt.credit, 12.06, 'rule 94-day credit $12.06');
// The DHS Excel worksheet uses 2/182.5 unrounded and rounds once: (94 x 2/182.5 - 1) x 1000 x 0.40 = 12.0548 -> $12.05,
// a cent below the rule's $12.06. We follow the rule's written rounding; the DHS figure is kept as the neighbouring value.
eq(tn.ptCredit(94, 1000, 0.4, true).credit, 12.05, 'DHS worksheet 94-day credit $12.05');
// The full case behind the rule examples: combined AGI $8,150 (.08(2)(c)6 and 8: "the combined gross income (Line 2a) is
// $8,150"), BCSO $1,000, Mother (PRP) 40%; ARP AGI $4,890 (.04(7)(h)4(v)) = 60% of $8,150; PRP $3,260.
const ex = { incA: 4890, incB: 3260, kids: 1 };
let r = tn.calc(Object.assign({ daysA: 94 }, ex));
eq(r.pi.A, 0.60, 'rule ARP PI 60%'); eq(r.pi.B, 0.40, 'rule PRP PI 40%');
is(r.line4, 1000, 'rule BCSO $1,000'); eq(r.line4a, 600, 'rule line 4a $600');
eq(r.line6a, 12.06, 'rule line 6a $12.06'); eq(r.line6b, 587.94, 'rule 94 days: ARP owes $587.94');
// .04(11)(a): the PCSO is "rounded to the nearest whole dollar": $587.94 -> $588
is(r.pcso, 588, 'rule 94 days PCSO $588'); is(r.payer, 'A', 'rule 94 days: ARP pays');
r = tn.calc(Object.assign({ daysA: 94, exactPerDiem: true }, ex));
eq(r.line6b, 587.95, 'DHS worksheet 94 days: $587.95'); is(r.pcso, 588, 'DHS worksheet 94 days: same $588 order');
// 5. .04(7)(h)4(v): "If the ARP's income is ... ($4,890) per month, the ARP's income does not fall into the shaded area"
is(r.line4b, null, 'rule ARP $4,890 is not in the shaded area');
is(r.ssr, false, 'rule ARP $4,890: no SSR');
// 6. .04(7)(i): 68 days: "0.002739726 [69 - 68 = 1; 1/365]", ARP share $1,200: "($3.29)", "($1,203.29)"
eq(tn.increase(68, 1200), 3.29, 'rule 68-day increase $3.29');
eq(1200 + tn.increase(68, 1200), 1203.29, 'rule 68 days: $1,203.29');
// 7. .08(2)(c)6, line 5a: combined $8,150, 65 days, share $600: "(69 days - 65 days) / 365 = .010958904 x $600 = $6.58"
eq(tn.increase(65, 600), 6.58, 'rule line 5a 65 days $6.58');
r = tn.calc(Object.assign({ daysA: 65 }, ex));
is(r.band, 'increase', 'rule 65 days is an increase');
eq(r.line5a, 6.58, 'rule 65 days line 5a'); eq(r.line5b, 606.58, 'rule 65 days line 5b $600 + $6.58');
is(r.pcso, 607, 'rule 65 days PCSO $607');
// 8. .08(2)(c)5(v) and line 6a: combined $8,150, 145 days, BCSO $1000, Mother's PI 40%: "variable multiplier of 1.5890405",
//    "($1589.04)", "($589.04)", "($235.62) [$589.04 x 40%]", "($364.38) [$1000 x 60% = $600 - $235.62]"
pt = tn.ptCredit(145, 1000, 0.4);
eq(pt.multiplier, 1.5890405, 'rule 145-day multiplier', 1e-9);
eq(pt.adjusted, 1589.04, 'rule 145-day adjusted BCSO'); eq(pt.extra, 589.04, 'rule 145-day extra');
eq(pt.credit, 235.62, 'rule 145-day credit $235.62');
eq(tn.ptCredit(145, 1000, 0.4, true).credit, 235.62, 'DHS worksheet agrees at 145 days');
r = tn.calc(Object.assign({ daysA: 145 }, ex));
eq(r.line6b, 364.38, 'rule 145 days: $364.38'); is(r.pcso, 364, 'rule 145 days PCSO $364'); is(r.creditUsed, true, 'credit used');
// 9. .08(2)(c)5(iii): "$1200 BCSO ... for 3 children, one of whom spends 182.5 days with each parent, $400 would be allocated
//    to the child in the fifty-fifty/equal parenting situation, and $800 would be allocated to the other two children"
is(tn.perChild(1200, 3, 1).join(' '), '400 800', 'rule 50/50 + standard per-child split');

// ---------- DHS Guide examples ----------
// 1. Gross income: "$15 x 30 = $450/wk ... $23,400 ÷ 12 months = $1950"; "$23 x 40 ... $47,840 ÷ 12 months = $3986.67"
//    (arithmetic only; the calculator takes monthly gross income). The $1,950 feeds example 2.
eq(tn.r2(15 * 30 * 52 / 12), 1950, 'Guide gross $1,950'); eq(tn.r2(23 * 40 * 52 / 12), 3986.67, 'Guide gross $3,986.67');
// 2. In-home credit: "Theoretical order = $500 / month; $500 x 75% = $375"
eq(tn.inHomeCredit(500), 375, 'Guide in-home credit $375');
// 3. Not-in-home, Example 1: theoretical $500, 75% = $375, actual $200: "Credit is $200"
eq(tn.notHomeCredit(500, 200), 200, 'Guide not-in-home example 1 $200');
// 4. Example 2: theoretical $300, 75% = $225, actual $250: "Credit is $225"
eq(tn.notHomeCredit(300, 250), 225, 'Guide not-in-home example 2 $225');
// The same rule with a real schedule cell: gross $1,650, 2 other children -> theoretical $500 ($1,650 row) -> cap $375.
let c = tn.credits(1650, 0, 0, 2, 400);
is(c.theoOut, 500, 'credit theoretical order from the schedule'); eq(c.notHome, 375, 'not-in-home credit capped at 75%');
// 5. AGI: "PRP gross monthly income $1950 ... Subtract credit for "In-Home" children (1 child = $412 x 75% = $309) ... $1641"
c = tn.credits(1950, 0, 1, 0, 0);
is(c.theoIn, 412, 'Guide theoretical order $412 ($1,950 row, 1 child)'); eq(c.inHome, 309, 'Guide in-home credit $309');
// 6. PI: "$1,641 ÷ $4,257 = 39%", "$2,616 ÷ $4,257 = 61%". Full case: ARP (you) AGI $2,616, PRP gross $1,950 with one child
//    at home -> AGI $1,641; combined $4,257 -> $4,300 row, 1 child $779; ARP 61% x 779 = $475.19 -> $475 at 80 days.
let s = tn.shares(1641, 2616);
eq(s.A, 0.39, 'Guide PRP PI 39%'); eq(s.B, 0.61, 'Guide ARP PI 61%');
r = tn.calc({ incA: 2616, incB: 1950, inHomeB: 1, kids: 1, daysA: 80 });
eq(r.agi.B, 1641, 'Guide AGI $1,641'); eq(r.combined, 4257, 'Guide combined $4,257'); eq(r.pi.A, 0.61, 'Guide PI in calc');
is(r.line4, 779, 'combined $4,257 rounds up to $4,300'); eq(r.line4a, 475.19, '61% x $779'); is(r.pcso, 475, 'Guide case PCSO');
// 7. Increase: "ARP's BCSO = $ 600, PT = 64 days ... .0136986 x $ 600 = $ 8.22; $ 8.22 + $ 600 = $ 608.22"
eq(tn.increase(64, 600), 8.22, 'Guide 64-day increase $8.22');
r = tn.calc(Object.assign({ daysA: 64 }, ex));
eq(r.line5b, 608.22, 'Guide 64 days $608.22'); is(r.pcso, 608, 'Guide 64 days PCSO');
// 8. Credit: "BCSO = $ 1000, ARP's BCSO = $ 600 or 60%, PT = 140 days ... 1.534246 x 1000 = $ 1534.25 ... $ 534.25 x 40% =
//    $ 213.70; $ 600 - $ 213.70 = $ 386.30"
pt = tn.ptCredit(140, 1000, 0.4);
eq(pt.adjusted, 1534.25, 'Guide 140-day adjusted BCSO'); eq(pt.extra, 534.25, 'Guide extra $534.25'); eq(pt.credit, 213.70, 'Guide credit $213.70');
r = tn.calc(Object.assign({ daysA: 140 }, ex));
eq(r.line6b, 386.30, 'Guide 140 days $386.30'); is(r.pcso, 386, 'Guide 140 days PCSO');
// 9. Variance: "$749.00 ... x .15 = $ 112.35 ... $636.65 ... $861.35"
let v = tn.variance(749);
eq(v.required, 112.35, 'Guide variance $112.35'); eq(v.down, 636.65, 'Guide $636.65'); eq(v.up, 861.35, 'Guide $861.35');
// 10. Extraordinary education: combined AGI $17,510, PRP 20% ($3,502), ARP 80% ($14,008), BCSO $1561, premium $300 a month,
//    "The ASO is $1,488", tuition $1,250 added as a deviation: "Total obligation: = $ 2738".
//    By the rule: 80% x 1561 = 1248.80 + 80% x the PRP's $300 premium = 240 -> ASO $1,488.80, and the PCSO is "rounded to
//    the nearest whole dollar" (.04(11)(a)) = $1,489. The Guide drops the cents ($1,488; total $2,738 instead of $2,739).
r = tn.calc({ incA: 14008, incB: 3502, kids: 1, daysA: 80, health: 300, healthBy: 'B' });
is(r.line4, 1561, 'Guide BCSO $1,561'); eq(r.line4a, 1248.80, 'Guide 80% x 1561'); eq(r.line10.A, 240, 'Guide premium share');
eq(r.line11.A, 1488.80, 'Guide ASO $1,488.80 (printed $1,488)'); is(r.pcso, 1489, 'PCSO rounded to the nearest dollar');
is(r.pcso + 1250, 2739, 'with the $1,250 deviation (Guide prints $2,738)');
// 11. Average days: "138 + 86 + 182.5 = 406.5 / 3 = 135.5" -> 136 with standard rounding (.04(7)(b)4);
//     "143 + 182.5 = 325.5 / 2 = 163"; the Guide's "138 + 86 = 112 / 2 = 112" is a typo for 224 / 2 = 112.
is(tn.averageDays([138, 86, 182.5]), 136, 'Guide 135.5 rounds to 136');
is(tn.averageDays([143, 182.5]), 163, 'Guide 163 days');
is(tn.averageDays([138, 86]), 112, 'Guide 112 days (224 / 2)');

// ---------- Parenting time thresholds (.04(7)(h)-(i); line 7) ----------
// 68 days: 1/365 x 600 = 1.64 -> 601.64 -> $602; 69 and 91 days: no adjustment, $600;
// 92 days: 0.0109589 x 92 = 1.0082188; x 1000 = 1008.22; 8.22 x 40% = 3.288 -> 3.29; 600 - 3.29 = 596.71 -> $597
r = tn.calc(Object.assign({ daysA: 68 }, ex)); eq(r.line5b, 601.64, '68 days increase'); is(r.pcso, 602, '68 days PCSO');
r = tn.calc(Object.assign({ daysA: 69 }, ex)); is(r.band, 'none', '69 days no adjustment'); is(r.pcso, 600, '69 days PCSO');
r = tn.calc(Object.assign({ daysA: 91 }, ex)); is(r.band, 'none', '91 days no adjustment'); is(r.pcso, 600, '91 days PCSO');
r = tn.calc(Object.assign({ daysA: 92 }, ex)); is(r.band, 'credit', '92 days credit'); eq(r.line6a, 3.29, '92-day credit'); is(r.pcso, 597, '92 days PCSO');
// Days are rounded by standard rounding: 91.5 -> 92, 91.4 -> 91. The other parent is the ARP when you have more days:
// 365 - 271 = 94 days for the other parent, same numbers mirrored.
is(tn.calc(Object.assign({ daysA: 91.5 }, ex)).days, 92, '91.5 days rounds to 92');
is(tn.calc(Object.assign({ daysA: 91.4 }, ex)).days, 91, '91.4 days rounds to 91');
r = tn.calc({ incA: 3260, incB: 4890, kids: 1, daysA: 271 });
is(r.arp, 'B', 'other parent is the ARP'); is(r.days, 94, '365 - 271 = 94'); eq(r.line6b, 587.94, 'mirrored 94-day case'); is(r.payer, 'B', 'other parent pays');
// Equal time, equal income: Guide "Will result in a zero obligation for basic expenses when each parent has 182.5 days of
// parenting time and exactly equal income". $4,075 each: BCSO 1000; 4a = 500; 0.0109589 x 182.5 = 1.99999925 -> 2000.00;
// extra 1000 x 50% = 500; 6b = 0.
r = tn.calc({ incA: 4075, incB: 4075, kids: 1, daysA: 182.5 });
is(r.equal, true, 'equal time'); eq(r.line6b, 0, 'equal time, equal income: 6b = 0'); is(r.payer, null, 'nobody pays'); is(r.amount, 0, 'zero');
// Equal time, unequal income. Other parent deemed ARP (40%): 4a = 400; credit = 1000 x 60% = 600; 6b = -200 -> the PRP (you)
// pays $200 (.08(2)(c)10(v)). Swapping incomes gives the same $200 from the higher earner, so it does not matter which
// parent the worksheet lists as Father / Parent 2.
r = tn.calc({ incA: 4890, incB: 3260, kids: 1, daysA: 182.5 });
is(r.arp, 'B', 'equal time: other parent deemed ARP'); eq(r.line6b, -200, 'negative 6b'); is(r.payer, 'A', 'higher earner pays'); is(r.pcso, 200, 'equal time $200');
is(r.minimumExcept, undefined, 'no minimum question at $200');
r = tn.calc({ incA: 3260, incB: 4890, kids: 1, daysA: 182.5 });
is(r.payer, 'B', 'swapped: higher earner pays'); is(r.pcso, 200, 'swapped: same $200');

// ---------- Self-support reserve (.03(4)(b)2, .04(7)(h)4(v), line 4b) ----------
// ARP (you) AGI $1,200, PRP $3,000, 1 child, 80 days: combined 4200 -> $769; PI 1200/4200 = 28.57% -> 29%, PRP 71%;
// 4a = 29% x 769 = 223.01; 4b = $1,200 row, 1 child, shaded = 205 -> line 7 = 205.
r = tn.calc({ incA: 1200, incB: 3000, kids: 1, daysA: 80 });
eq(r.line4a, 223.01, 'SSR 4a'); is(r.line4b, 205, 'SSR 4b'); is(r.ssr, true, 'SSR applies'); is(r.pcso, 205, 'SSR PCSO $205');
// Same incomes, 100 days: multiplier 1.09589 x 769 = 842.74; extra 73.74 x 71% = 52.3554 -> 52.36; 6b = 170.65 < 205 -> the
// credit stands, no SSR: $171.
r = tn.calc({ incA: 1200, incB: 3000, kids: 1, daysA: 100 });
eq(r.line6b, 170.65, 'credit beats SSR'); is(r.ssr, false, 'no SSR'); is(r.pcso, 171, '100 days PCSO');
// ARP $1,000, PRP $3,200, 95 days: PI 23.81% -> 24%, 76%; 4a = 184.56; 4b = $1,000 row = 100; multiplier 1.0410955 x 769 =
// 800.60; extra 31.60 x 76% = 24.02; 6b = 160.54; line 7 = lower of 100 and 160.54 = 100: the SSR applies and "the obligor will
// not receive the parenting time credit".
r = tn.calc({ incA: 1000, incB: 3200, kids: 1, daysA: 95 });
eq(r.line6b, 160.54, 'SSR vs credit 6b'); is(r.ssr, true, 'SSR replaces the credit'); is(r.creditUsed, false, 'no credit'); is(r.pcso, 100, 'SSR $100');
// SSR on the PRP who owes the ARP (.04(7)(h)4(v)): you $950, other $50, 5 children, equal time (other deemed ARP).
// Combined 1000 -> 5+ = 131; PI 95% / 5%; 4a = 6.55; 1.99999925 x 131 = 261.9999 -> 262.00; extra 131 x 95% = 124.45;
// 6b = -117.90 -> you owe 117.90; your AGI $950 alone: first row, 5+, shaded = 100 -> lower = $100.
r = tn.calc({ incA: 950, incB: 50, kids: 5, daysA: 182.5 });
eq(r.line6b, -117.90, 'PRP owes ARP'); is(r.prpShaded, 100, 'PRP shaded amount'); is(r.payer, 'A', 'PRP pays'); is(r.pcso, 100, 'PRP SSR $100');
// Boundary: ARP AGI exactly $1,300 is shaded (4b = 275), $1,300.01 is not.
is(tn.calc({ incA: 1300, incB: 2900, kids: 1, daysA: 80 }).line4b, 275, 'ARP $1,300 shaded');
is(tn.calc({ incA: 1300.01, incB: 2900, kids: 1, daysA: 80 }).line4b, null, 'ARP $1,300.01 not shaded');

// ---------- Minimum order (.04(12)) ----------
// ARP $600, PRP $9,400, 1 child, 80 days: combined 10,000 -> $1,158; PI 6% / 94%; 4a = 69.48; 4b = first row 100 -> 69.48
// -> PCSO $69 -> minimum order $100.
r = tn.calc({ incA: 600, incB: 9400, kids: 1, daysA: 80 });
is(r.pcso, 69, 'formula $69'); is(r.minimum, true, 'minimum applies'); is(r.amount, 100, 'minimum $100');
// ARP $1,500, PRP $8,500, 100 days: PI 15% / 85%; 4a = 173.70; 1.09589 x 1158 = 1269.04; extra 111.04 x 85% = 94.384 -> 94.38;
// 6b = 79.32 -> $79. The parenting time adjustment brought it under $100, so the minimum does not apply (.04(12)(b)3).
r = tn.calc({ incA: 1500, incB: 8500, kids: 1, daysA: 100 });
eq(r.line6b, 79.32, 'credit case 6b'); is(r.minimumExcept, true, 'PTA exception'); is(r.amount, 79, '$79 stands');
// ARP $600, PRP $9,400, 95 days: multiplier 1.0410955 x 1158 = 1205.59; extra 47.59 x 94% = 44.7346 -> 44.73; 6b = 69.48 - 44.73 =
// 24.75 -> $25. Without the credit the same parent already owed $69 (under $100), so the credit is not what "results in an
// amount less than the minimum": the minimum still applies.
r = tn.calc({ incA: 600, incB: 9400, kids: 1, daysA: 95 });
eq(r.line6b, 24.75, '95-day 6b'); is(r.pcso, 25, 'formula $25'); is(r.preCredit, 69, 'before the credit $69');
is(r.minimum, true, 'minimum applies when the credit did not cause it'); is(r.amount, 100, 'minimum $100');
// 100 days: credit 1.09589 x 1158 = 1269.04; extra 111.04 x 94% = 104.3776 -> 104.38; 6b = -34.90 -> the PRP owes $35. The
// credit changed who pays, so it produced the amount: no minimum.
r = tn.calc({ incA: 600, incB: 9400, kids: 1, daysA: 100 });
is(r.payer, 'B', 'credit flips the payer'); is(r.pcso, 35, 'PRP owes $35'); is(r.minimumExcept, true, 'flip: PTA exception'); is(r.amount, 35, '$35 stands');
// Federal benefit and the minimum (.04(12)(b)2): gross $500 + $100 benefit on the payer's record = the $600 case: formula $69,
// minimum $100, minus the $100 benefit -> $0. With a $50 benefit (gross $550): $100 - $50 = $50.
r = tn.calc({ incA: 500, incB: 9400, kids: 1, daysA: 80, benefit: 100, benefitBy: 'A' });
is(r.minimum, true, 'minimum before the benefit'); is(r.amount, 0, 'benefit covers the minimum');
is(tn.calc({ incA: 550, incB: 9400, kids: 1, daysA: 80, benefit: 50, benefitBy: 'A' }).amount, 50, 'minimum minus $50 benefit');
// The benefit is what brings it under $100: rule case at 145 days ($364) with a $300 benefit (gross $4,590 + $300) -> $64.
r = tn.calc({ incA: 4590, incB: 3260, kids: 1, daysA: 145, benefit: 300, benefitBy: 'A' });
is(r.amount, 64, '$364 - $300 benefit'); is(r.benefitExcept, true, 'benefit exception'); is(r.minimum, undefined, 'no minimum');
// Zero income: no adjusted gross income for either parent -> no estimate. ARP with no income: 0% share -> $0, and no line 4b
// (the DHS worksheet skips the SSR lookup under $150 of the ARP's AGI).
is(tn.calc({ incA: 0, incB: 0, kids: 1, daysA: 80 }).error, 'income', 'no income');
r = tn.calc({ incA: 0, incB: 3000, kids: 1, daysA: 80 });
eq(r.pi.A, 0, 'zero-income ARP share'); is(r.line4b, null, 'no 4b under $150'); is(r.amount, 0, 'zero-income ARP $0'); is(r.minimum, undefined, 'minimum needs gross income');
// Combined income under $150: BCSO $0 (DHS worksheet convention), so nothing is owed.
r = tn.calc({ incA: 60, incB: 80, kids: 2, daysA: 80 });
is(r.line4, 0, 'combined $140: no BCSO'); is(r.sched.below150, true, 'below $150 flagged'); is(r.amount, 0, 'combined $140: $0');
// An empty days box is not 0 days: no estimate until it is filled in.
is(tn.calc({ incA: 4890, incB: 3260, kids: 1, daysA: '' }).error, 'days', 'empty days asks for days');
is(tn.calc({ incA: 4890, incB: 3260, kids: 1 }).error, 'days', 'missing days asks for days');
is(tn.calc({ incA: 4890, incB: 3260, kids: 1, daysA: 0 }).days, 0, 'an explicit 0 is 0 days');

// ---------- Statutory limit (.07(2)(g)) ----------
// ARP $50,000, PRP $10,000, 1 child, 80 days: combined 60,000 -> 2231 + 6.81% x 31,750 = 4393.175 -> 4393.18; PI 83.33% -> 83%;
// 4a = 83% x 4393.18 = 3646.34 -> $3,646, limited to $2,100.
r = tn.calc({ incA: 50000, incB: 10000, kids: 1, daysA: 80 });
eq(r.line4, 4393.18, 'above-schedule BCSO'); is(r.uncapped, 3646, 'uncapped $3,646'); is(r.capped, true, 'capped'); is(r.amount, 2100, 'limit $2,100');
is(tn.calc({ incA: 50000, incB: 10000, kids: 2, daysA: 80 }).amount, 3200, 'limit $3,200 for 2');
// The theoretical order for a credit is limited too (.08(3)(c)5(ii)): $30,000, 1 child -> 2,350.18 -> 2,100 x 75% = 1,575.
c = tn.credits(30000, 0, 1, 0, 0); is(c.theoIn, 2100, 'theoretical order limited'); eq(c.inHome, 1575, 'credit $1,575');
// Self-employment tax comes off before the theoretical order (Credit Worksheet line 1 = line 1 - line 1b): $2,100 - $150 =
// $1,950 -> $412 x 75% = $309.
c = tn.credits(2100, 150, 1, 0, 0); is(c.line1, 1950, 'credit line 1 minus SE tax'); eq(c.inHome, 309, 'credit after SE tax');

// ---------- Add-ons and federal benefits ----------
// Rule case at 80 days ($600 share) plus child care $400 paid by the PRP and insurance $100 paid by the ARP:
// line 10: ARP 60% x 400 = 240; PRP 40% x 100 = 40; line 11: 840 vs 40 -> $800.
r = tn.calc(Object.assign({ daysA: 80, care: 400, careBy: 'B', health: 100, healthBy: 'A' }, ex));
eq(r.line10.A, 240, 'ARP share of child care'); eq(r.line10.B, 40, 'PRP share of premium'); is(r.pcso, 800, 'add-ons PCSO');
// The PRP can owe the ARP after add-ons (.04(9)(d)): the ARP pays $2,000 child care; ARP line 11 = 600,
// PRP line 11 = 40% x 2,000 = 800 -> the PRP owes 800 - 600 = $200.
is(tn.calc(Object.assign({ daysA: 80, care: 2000, careBy: 'A' }, ex)).payer, 'B', 'PRP pays after add-ons');
is(tn.calc(Object.assign({ daysA: 80, care: 2000, careBy: 'A' }, ex)).pcso, 200, 'PRP pays $200');
// Federal benefit on the ARP's record (.04(3)(a)5, line 17): gross $4,000 + $890 benefit = $4,890 (rule case at 145 days,
// PCSO $364); the $890 benefit covers it -> $0 out of pocket. A $200 benefit leaves $164.
r = tn.calc({ incA: 4000, incB: 3260, kids: 1, daysA: 145, benefit: 890, benefitBy: 'A' });
eq(r.agi.A, 4890, 'benefit added to income'); is(r.pcso, 364, 'benefit case PCSO'); is(r.amount, 0, 'benefit covers the order');
is(tn.calc({ incA: 4690, incB: 3260, kids: 1, daysA: 145, benefit: 200, benefitBy: 'A' }).amount, 164, 'benefit leaves $164');

// PI rounding (.08(2)(b)5): 38.5% / 61.5% would round to 39% + 62% = 101%, so the lower is rounded down: 38% / 62%.
s = tn.shares(38.5, 61.5); eq(s.A, 0.38, 'lower PI rounded down'); eq(s.B, 0.62, 'higher PI rounded up');

console.log(`ok: ${n} checks passed`);
