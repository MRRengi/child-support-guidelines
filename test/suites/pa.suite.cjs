// Ported from supportkept.com tests/pa.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Pennsylvania tests. Run: node tests/pa.test.js
// Expected values come from Pa.R.Civ.P. 1910.16-1 to 1910.16-7 (231 Pa. Code ch. 1910, effective January 1, 2026), the
// examples in their Comments (quoted), and schedule cells as printed in sources/pennsylvania/231-pa-code-1910.16-3.html,
// or are worked by hand step by step in the comments. Never copied from our own code's output.
const assert = require('assert');
const pa = require('../../dist/index.cjs').engine('pa');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const S = pa.data.schedule;

// ---------- Schedule (1910.16-3), cells as printed ----------
is(S.length, 575, 'PA schedule rows $1,300-$30,000');
is(S[0].join(' '), '1300 41 41 41 42 42 43', 'PA first row');
is(S[574].join(' '), '30000 3749 4981 5803 6482 7130 7750', 'PA last row (= the 1910.16-3.1 bases)');
is(pa.schedule(5000, 1).amount, 1080, 'PA $5,000, 1 child');
is(pa.schedule(7300, 2).amount, 1960, 'PA $7,300, 2 children');
is(pa.schedule(2850, 4).amount, 1350, 'PA $2,850, 4 children');
is(pa.data.ssr, 1255, 'SSR $1,255 (1910.16-2(e)(1)(i)(B))');
is(pa.data.shadedTo.join(' '), '1650 2000 2300 2550 2800 3000', 'shaded area ends (PDF serial pages 1910-34 ff.)');

// Between rows: nearest row (the examples' convention), the other neighbour reported. $1,795 -> $1,800 row (415);
// the $1,750 row is 403 (1910.16-1 (a)(3)(i) Example 1).
let s = pa.schedule(1795, 1);
is(s.row, 1800, 'PA $1,795 -> $1,800 row'); is(s.amount, 415, 'PA $1,795, 1 child'); is(s.neighbour.amount, 403, 'neighbour row $1,750');
is(pa.schedule(2910, 2).amount, 1017, 'PA $2,910 -> $2,900 row (1910.16-1 (a)(3)(ii))');
is(pa.schedule(2177, 2).amount, 772, 'PA $2,177 -> $2,200 row (1910.16-1 (a)(3)(ii))');
s = pa.schedule(1775, 1);
is(s.row, 1800, 'exact midpoint $1,775 -> higher row'); is(s.tie, true, 'midpoint flagged');
is(pa.schedule(1774.99, 1).amount, 403, '$1,774.99 -> $1,750 row');
is(pa.schedule(5000, 1).neighbour, null, 'exact row has no neighbour note');
is(pa.schedule(1000, 1).row, 1300, 'under $1,300 -> first row'); is(pa.schedule(1000, 1).below, true, 'under the schedule flagged');

// Above $30,000 (1910.16-3.1(a)(2)(i)): one child 3,749 + 4.0% x 1,000 = 3,789; three children 5,803 + 4.7% x 10,000 = 6,273
is(pa.schedule(30000, 1).over, undefined, '$30,000 is on the schedule');
is(pa.schedule(30000, 1).amount, 3749, '$30,000, 1 child');
eq(pa.schedule(31000, 1).amount, 3789, '$31,000, 1 child');
eq(pa.schedule(40000, 3).amount, 6273, '$40,000, 3 children');
eq(pa.schedule(50000, 6).amount, 7750 + 0.063 * 20000, '$50,000, 6 children (6.3%)');
is(pa.schedule(30000.01, 2).over, true, 'just over $30,000 uses the formula');
// More than six children above $30,000 (1910.16-4(b) with the 1910.16-3.1 amounts at that income): at $50,000,
// six = 7,750 + 6.3% x 20,000 = 9,010; five = 7,130 + 5.8% x 20,000 = 8,290; seven = 9,010 + 720 = 9,730.
// At $100,000: six = 7,750 + 4,410 = 12,160; five = 7,130 + 4,060 = 11,190; seven = 12,160 + 970 = 13,130.
eq(pa.schedule(50000, 7).amount, 9730, '7 children at $50,000');
eq(pa.schedule(100000, 7).amount, 13130, '7 children at $100,000');
eq(pa.schedule(100000, 9).amount, 12160 + 970 * 3, '9 children at $100,000');

// More than six children (1910.16-4(b)): $5,000 row, 6 = 2,603, 5 = 2,394 -> 7 children 2,603 + 209 = 2,812; 8 = 3,021
is(pa.schedule(5000, 7).amount, 2812, '7 children');
is(pa.schedule(5000, 8).amount, 3021, '8 children');

// Shaded area edges, by the nearest row: 1 child to $1,650, 2 to $2,000, 6 to $3,000
is(pa.shaded(1650, 1), true, '$1,650, 1 child shaded'); is(pa.shaded(1674.99, 1), true, '$1,674.99 -> $1,650 row, shaded');
is(pa.shaded(1675, 1), false, '$1,675 -> $1,700 row, not shaded'); is(pa.shaded(1700, 1), false, '$1,700, 1 child not shaded');
is(pa.shaded(2000, 2), true, '$2,000, 2 children shaded'); is(pa.shaded(2050, 2), false, '$2,050, 2 children not shaded');
is(pa.shaded(3000, 6), true, '$3,000, 6 children shaded'); is(pa.shaded(3050, 6), false, '$3,050, 6 children not shaded');
is(pa.shaded(2300, 3), true, '$2,300, 3 children shaded'); is(pa.shaded(2350, 3), false, '$2,350, 3 children not shaded');

// ---------- Official examples (rule Comments) ----------
// 1910.16-1 (a)(2): one child with the grandmother; Mother $3,000, Father $2,000; "the basic child support obligation is
// $1,080 ... Mother ... $648 ... Father ... $432".
let r = pa.calc({ netA: 3000, netB: 2000, kids: 1, nightsA: 0 });
is(r.line20, 1080, '16-1 (a)(2) BCSO'); is(r.line21, 60, '16-1 (a)(2) Mother 60%'); is(r.amount, 648, '16-1 (a)(2) Mother $648');
is(pa.calc({ netA: 3000, netB: 2000, kids: 1, nightsA: 365 }).amount, 432, '16-1 (a)(2) Father $432');

// 1910.16-1 (a)(3)(i) Example 1: Mother $2,500, Father $4,000, two children with Mother: BCSO $1,855, Father 62% = $1,150;
// placement child: Father at $2,850 -> $657; Mother at $1,795 -> $415.
r = pa.calc({ netA: 4000, netB: 2500, kids: 2, nightsA: 0 });
is(r.line20, 1855, '16-1 (a)(3)(i) Ex.1 BCSO'); is(r.line21, 62, 'Father 62%'); is(r.amount, 1150, 'Father $1,150');
is(r.line20 - r.amount, 705, 'Mother direct $705');
is(pa.calc({ netA: 2850, netB: 0, kids: 1, nightsA: 0 }).amount, 657, '16-1 (a)(3)(i) Ex.1 Father placement $657');
r = pa.calc({ netA: 1795, netB: 0, kids: 1, nightsA: 0 });
is(r.amount, 415, '16-1 (a)(3)(i) Ex.1 Mother placement $415 (nearest row)');
is(r.sched.neighbour.row, 1750, 'neighbour row reported');

// 1910.16-1 (a)(3)(i) Example 2: Father $4,000 - $500 prior support = $3,500 -> $1,217; Mother $2,500 -> $877 (two children)
is(pa.calc({ netA: 3500, netB: 0, kids: 2, nightsA: 0 }).amount, 1217, '16-1 (a)(3)(i) Ex.2 Father $1,217');
is(pa.calc({ netA: 2500, netB: 0, kids: 2, nightsA: 0 }).amount, 877, '16-1 (a)(3)(i) Ex.2 Mother $877');

// 1910.16-1 (a)(3)(ii): Mother $4,000, Father $3,000, two at home: BCSO $1,913, Mother 57% $1,090, Father 43% $823;
// placement: Mother $2,910 -> $1,017; Father $2,177 -> $772.
r = pa.calc({ netA: 4000, netB: 3000, kids: 2, nightsA: 0 });
is(r.line20, 1913, '16-1 (a)(3)(ii) BCSO'); is(r.amount, 1090, 'Mother $1,090');
is(pa.calc({ netA: 4000, netB: 3000, kids: 2, nightsA: 365 }).amount, 823, 'Father $823');
is(pa.calc({ netA: 2910, netB: 0, kids: 2, nightsA: 0 }).amount, 1017, 'Mother placement $1,017');
is(pa.calc({ netA: 2177, netB: 0, kids: 2, nightsA: 0 }).amount, 772, 'Father placement $772');

// 1910.16-2 (b) Example 1: obligor $2,000; obligee $1,500 + $700 child's benefit from the obligor's disability; two children:
// combined $4,200, BCSO $1,445, obligor 48% = $694, minus $700 -> $0. "If it were the obligee's disability ... $694".
// Obligor receiving the benefit: $2,700, 64%, $925.
r = pa.calc({ netA: 2000, netB: 1500, kids: 2, nightsA: 0, benefit: 700, benefitTo: 'B', benefitFrom: 'A' });
is(r.line19, 4200, '16-2 (b) Ex.1 combined'); is(r.line20, 1445, 'BCSO $1,445'); is(r.line21, 48, '48%');
is(r.line22, 694, 'preliminary $694'); is(r.amount, 0, 'after the $700 benefit: $0');
r = pa.calc({ netA: 2000, netB: 1500, kids: 2, nightsA: 0, benefit: 700, benefitTo: 'B', benefitFrom: 'B' });
is(r.line22, 694, '16-2 (b) Ex.1 obligee-created benefit: $694 (line 22)');
// The 2026 schedule shades $2,000 for two children, so 1910.16-2(e)(1)(ii) now gives the lesser of $678 (schedule at the
// obligor's $2,000 alone) and $694. The example text (written for the benefit rule) doesn't apply the low-income rule.
is(r.basic, 678, '16-2 (b) Ex.1 with the shaded-area rule: $678');
r = pa.calc({ netA: 2000, netB: 1500, kids: 2, nightsA: 0, benefit: 700, benefitTo: 'A', benefitFrom: 'A' });
is(r.line21, 64, '16-2 (b) Ex.1 obligor receives: 64%'); is(r.amount, 925, 'obligor receives: $925, no deduction');

// 1910.16-2 (b) Example 2: Mother $2,000; Grandmother's counted income $1,300; two children: $3,300 -> $1,156, 61%, $705.
r = pa.calc({ netA: 2000, netB: 1300, kids: 2, nightsA: 0 });
is(r.line20, 1156, '16-2 (b) Ex.2 BCSO'); is(r.line21, 61, '61%'); is(r.line22, 705, 'Mother $705 (line 22)');
// As above, $2,000 with two children is shaded in the 2026 schedule: lesser of $678 and $705.
is(r.basic, 678, '16-2 (b) Ex.2 with the shaded-area rule: $678');

// 1910.16-2 (e)(1)(ii): obligor $1,500, obligee $2,500, two children: own income $223; combined $4,000 -> $1,377 x 38% = $523;
// "the obligor's basic child support obligation is $223".
r = pa.calc({ netA: 1500, netB: 2500, kids: 2, nightsA: 0 });
is(r.lowIncome.amount, 223, '16-2 (e)(1)(ii) own-income $223'); is(r.line20, 1377, 'BCSO $1,377'); is(r.line21, 38, '38%');
is(r.formula, 523, 'income shares $523'); is(r.amount, 223, 'result $223');

// 1910.16-2 (e)(1)(iii): spousal only, $1,500 and $300: $495 - $120 = $375; leaves $1,125; reduced to $245.
let sp = pa.spousal(1500, 300, false);
eq(sp.formula, 375, '16-2 (e)(1)(iii) formula $375'); eq(sp.capped, 245, 'SSR leaves $1,255: $245');

// 1910.16-2 (e)(1)(iv): $2,000 and $165, two children: "$450 ($2,000 x 25% minus $165 x 30%)". Printing slip: the exact
// result is 500 - 49.50 = $450.50 (the rule prints $450 and an adjusted income of $1,550). Either way the obligor's adjusted
// income ($1,549.50 -> $1,550 row) is shaded for two children, so no spousal support is awarded.
sp = pa.spousal(2000, 165, true);
eq(sp.formula, 450.5, '16-2 (e)(1)(iv) exact formula $450.50 (printed $450)');
is(pa.shaded(2000 - sp.formula, 2), true, '16-2 (e)(1)(iv) adjusted income in the shaded area');

// 1910.16-4 (c) Example 1: $5,000 and $2,300, two children: BCSO $1,960; 68% = $1,333; 40% -> 58% = $1,137;
// 45% -> 53% = $1,039; equal -> 48% = $941.
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 100 });
is(r.line20, 1960, '16-4 (c) Ex.1 BCSO'); is(r.line21, 68, '68%'); is(r.amount, 1333, '$1,333');
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 146 });
is(r.shared, true, '146 nights = 40%'); eq(r.line25d, 58, '58%'); is(r.amount, 1137, '40%: $1,137');
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 0.45 * 365 });
eq(r.line25d, 53, '53%'); is(r.amount, 1039, '45%: $1,039');
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 182 });
is(r.equal, true, '182 nights = equal'); eq(r.line25d, 48, '48%'); is(r.amount, 941, 'equal: $941');
is(r.equalCap, undefined, 'no equalization needed ($4,059 vs $3,241)');

// 1910.16-4 (c) Example 2: Mother $3,000, Father $2,700, equal, two children: Mother is the obligor; BCSO $1,715; 53% = $909;
// 33% = $566; would leave Father $3,266 vs Mother $2,434 -> $150.
r = pa.calc({ netA: 2700, netB: 3000, kids: 2, nightsA: 183 });
is(r.obligor, 'B', '16-4 (c) Ex.2 the higher earner is the obligor'); is(r.line20, 1715, 'BCSO $1,715');
is(r.line22, 909, '53% = $909'); eq(r.line25d, 33, '33%'); is(r.line25e, 566, '$566'); is(r.amount, 150, 'equalized $150');

// 1910.16-4 (c) Example 3: $3,000 and $2,500, equal: BCSO $1,694; 55% $932; 35% $593; equalized $250.
r = pa.calc({ netA: 3000, netB: 2500, kids: 2, nightsA: 182 });
is(r.line20, 1694, '16-4 (c) Ex.3 BCSO'); is(r.line22, 932, '$932'); is(r.line25e, 593, '$593'); is(r.amount, 250, 'equalized $250');

// 1910.16-4 (d)(1) Example 1: Mother $4,000, Father $2,000; two children with Father, one with Mother. Mother: $1,774 x 67%
// = $1,189. Father: $1,186 for one child; the rule prints "$392" and "$797". Printing slip: 33% x 1,186 = 391.38 -> $391,
// so the net is 1,189 - 391 = $798.
r = pa.calc({ netA: 4000, netB: 2000, kids: 2, nightsA: 0 });
is(r.line20, 1774, '16-4 (d)(1) Ex.1 BCSO 2 children'); is(r.amount, 1189, 'Mother $1,189');
const fatherD1 = pa.calc({ netA: 4000, netB: 2000, kids: 1, nightsA: 365 });
is(fatherD1.line20, 1186, 'BCSO 1 child $1,186'); is(fatherD1.line21, 33, 'Father 33%');
is(fatherD1.amount, 391, 'Father $391 (printed $392)'); is(r.amount - fatherD1.amount, 798, 'net to Father $798 (printed $797)');

// 1910.16-4 (d)(1) Example 2: one child with Mother (Father owes, printed $392 as above), one child shared 50-50: Mother's 67%
// "reduced to 47%" -> $1,186 x 47% = $557; printed net $165 = 557 - 392. With Father's correct $391 the net is $166.
r = pa.calc({ netA: 4000, netB: 2000, kids: 1, nightsA: 182 });
eq(r.line25d, 47, '16-4 (d)(1) Ex.2 47%'); is(r.amount, 557, 'Mother $557');
is(r.amount - fatherD1.amount, 166, 'net $166 (printed $165, from the $392 slip)');

// 1910.16-4 (d)(2) Example 3: Mother $2,500, Father $2,000. Father, one child, 40% time: $1,011, 44% -> 34%, $344. Mother,
// two children, average 45%: $1,527, 56% -> 41%, $626. Net $282 to Father.
const fD2 = pa.calc({ netA: 2500, netB: 2000, kids: 1, nightsA: 0.6 * 365 });
is(fD2.obligor, 'B', 'Father obligor'); is(fD2.line20, 1011, 'BCSO $1,011'); is(fD2.line21, 44, '44%'); eq(fD2.line25d, 34, '34%');
is(fD2.amount, 344, 'Father $344');
const mD2 = pa.calc({ netA: 2500, netB: 2000, kids: 2, nightsA: 0.45 * 365 });
is(mD2.line20, 1527, 'BCSO $1,527'); is(mD2.line21, 56, '56%'); eq(mD2.line25d, 41, '41%'); is(mD2.amount, 626, 'Mother $626');
is(mD2.amount - fD2.amount, 282, '16-4 (d)(2) Ex.3 net $282');

// 1910.16-4 (d)(2) Examples 1-2: 50% + 20% -> 35%, no reduction; 50% + 50% + 30% -> 43.33%, reduction.
let at = pa.averageTime([50, 20]);
eq(at.average, 35, '(d)(2) Ex.1 35%'); is(at.reduction, false, 'Ex.1 no reduction');
at = pa.averageTime([50, 50, 30]);
eq(at.average, 43.33, '(d)(2) Ex.2 43.33%', 0.005); is(at.reduction, true, 'Ex.2 reduction');

// 1910.16-6 (a)(1)(i): Mother $2,000, Father $3,500, two children; BCSO $1,694; Father 64% = $1,084; child care Mother $400,
// Father $100: Father's 64% of $500 = $320, minus his $100 = $220; total $1,304.
r = pa.calc({ netA: 2000, netB: 3500, kids: 2, nightsA: 265, careA: 400, careB: 100 });
is(r.obligor, 'B', '16-6 Father obligor'); is(r.line20, 1694, 'BCSO $1,694'); is(r.basic, 1084, 'Father $1,084');
is(r.care.share, 320, 'care share $320'); is(r.care.net, 220, 'care $220'); is(r.amount, 1304, 'total $1,304');

// 1910.16-6 (b)(1)-(b)(2) Examples 1-2: $200 for 5 people, 2 excluded -> $40 each, $80 out, $120 allocated;
// $200 for 4 people, 3 excluded -> $50 each, $150 out, $50 allocated.
let pr = pa.premiumAllocable(200, 5, 2);
eq(pr.perPerson, 40, '16-6 (b) Ex.1 $40'); eq(pr.excluded, 80, '$80'); eq(pr.allocable, 120, '$120');
pr = pa.premiumAllocable(200, 4, 3);
eq(pr.perPerson, 50, '16-6 (b) Ex.2 $50'); eq(pr.excluded, 150, '$150'); eq(pr.allocable, 50, '$50');

// 1910.16-7 (a): obligor $2,500; former spouse $500; current spouse $1,300; one child each. The rule prints "$576 for the
// first child and $576 for the second", total $1,152. Printing slip: with whole-percent shares, as in the other examples,
// $3,000 row $691 x 83% = 573.53 -> $574 and $3,800 row $875 x 66% = 577.50 -> $578 (exact shares give 575.83 and 575.66,
// both $576). The total is $1,152 either way, under half of $2,500.
let mf = pa.multiFamily(2500, [{ otherNet: 500, kids: 1 }, { otherNet: 1300, kids: 1 }]);
is(mf.amounts.join(' '), '574 578', '16-7 (a) $574 and $578 (printed $576 each)'); is(mf.total, 1152, 'total $1,152');
is(mf.over50, false, 'not over 50%');

// 1910.16-7 (b)(1) Example 1: $3,800; $1,100 (two children), $0 (one), $1,500 (one): $1,259 + $875 + $800 = $2,934 > 50%.
mf = pa.multiFamily(3800, [{ otherNet: 1100, kids: 2 }, { otherNet: 0, kids: 1 }, { otherNet: 1500, kids: 1 }]);
is(mf.amounts.join(' '), '1259 875 800', '16-7 (b)(1) Ex.1 amounts'); is(mf.total, 2934, 'total $2,934'); is(mf.over50, true, 'over 50%');

// (b)(1) Example 2: $2,500; $0 (two children), $500 (three): $877 + $1,056 = $1,933, leaves $567 < $1,255 -> both reduced
// proportionally to a total of 2,500 - 1,255 = $1,245.
mf = pa.multiFamily(2500, [{ otherNet: 0, kids: 2 }, { otherNet: 500, kids: 3 }]);
is(mf.amounts.join(' '), '877 1056', '16-7 (b)(1) Ex.2 amounts'); is(mf.left, 567, 'leaves $567');
eq(mf.reduced[0] + mf.reduced[1], 1245, 'reduced total $1,245'); eq(mf.reduced[0], 877 * 1245 / 1933, 'first family reduced proportionally');

// (b)(1) Example 3: obligor and three obligees at $1,500: $346 each (not $1,272 / 3), total $1,038.
mf = pa.multiFamily(1500, [1, 2, 3].map(() => ({ otherNet: 1500, kids: 1 })));
is(mf.amounts.join(' '), '346 346 346', '16-7 (b)(1) Ex.3 $346 each'); is(mf.total, 1038, 'total $1,038');
is(pa.schedule(3000, 3).amount, 1272, 'wrong method: three children at $3,000 = $1,272');

// (c) Example 1: $2,400, others $0: $553 + $553 = $1,106, not over 50% (child care not counted).
mf = pa.multiFamily(2400, [{ otherNet: 0, kids: 1 }, { otherNet: 0, kids: 1 }]);
is(mf.total, 1106, '16-7 (c) Ex.1 $1,106'); is(mf.over50, false, 'not over 50%'); is(mf.reduced, undefined, 'keeps the SSR');

// (c) Example 2: $1,500: $221 + $221 = $442, leaves $1,058 -> total $245, $122.50 each.
mf = pa.multiFamily(1500, [{ otherNet: 0, kids: 1 }, { otherNet: 0, kids: 1 }]);
is(mf.total, 442, '16-7 (c) Ex.2 $442'); is(mf.left, 1058, 'leaves $1,058'); eq(mf.reduced[0], 122.5, '$122.50 each');
// The same through the calculator's "other family" field: this child $221 + $221 owed elsewhere -> $122.50.
r = pa.calc({ netA: 1500, netB: 0, kids: 1, nightsA: 0, otherA: 221 });
eq(r.multi.reduced, 122.5, 'calculator other-family field: $122.50'); eq(r.amount, 122.5, 'headline $122.50');

// ---------- Edges the rules name (hand-worked) ----------
// 40% line: 146/365 = 40.0% (reduction), 145/365 = 39.73% (none). Same family as 16-4 (c) Ex.1.
is(pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 145 }).amount, 1333, '145 nights: no reduction');
is(pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 146 }).amount, 1137, '146 nights: reduction');
// 181 nights: not equal; 181/365 = 49.589%; 68 - 19.589 = 48.411%; x 1,960 = 948.85 -> $949
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 181 });
is(r.equal, false, '181 nights not equal'); is(r.amount, 949, '181 nights: $949');
// The parent with more nights doesn't pay: you $5,000 with 200 nights -> the other parent ($2,300) is the obligor with 165
// nights = 45.21%: 32% - 15.21% = 16.79% x 1,960 = 329.1 -> $329. Other parent's $2,300 isn't shaded for two children.
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 200 });
is(r.obligor, 'B', 'more nights -> the other parent pays'); is(r.line21, 32, '32%'); is(r.amount, 329, '$329');
// Equal time, equal incomes: cap (3,000 - 3,000) / 2 = $0
is(pa.calc({ netA: 3000, netB: 3000, kids: 1, nightsA: 182 }).amount, 0, 'equal time and income: $0');

// SSR: obligor at $1,255 -> no presumptive amount (1910.16-2(e)(1)(ii)(C)); $1,300 with one child: shaded, own-income row
// $41 vs combined $1,300 + $3,000 = $4,300 -> $4,300 row ... the lesser is $41.
r = pa.calc({ netA: 1255, netB: 3000, kids: 1, nightsA: 0 });
is(r.atSSR, true, 'obligor at $1,255: court decides');
r = pa.calc({ netA: 1300, netB: 3000, kids: 1, nightsA: 0 });
is(r.atSSR, undefined, '$1,300 is above the SSR'); is(r.amount, 41, '$1,300, 1 child: own-income $41');
// Own-income amount capped at income - $1,255 (our convention; the shaded cells are round((row - 1,255) x weight)):
// $1,260, 1 child -> nearest row $1,300 ($41), capped at $5; $1,330 -> $1,350 row ($86), capped at $75.
r = pa.calc({ netA: 1260, netB: 3000, kids: 1, nightsA: 0 });
is(r.lowIncome.capped, true, '$1,260 capped'); is(r.amount, 5, '$1,260, 1 child: $5');
is(pa.calc({ netA: 1330, netB: 3000, kids: 1, nightsA: 0 }).amount, 75, '$1,330, 1 child: $75');
is(pa.calc({ netA: 1500, netB: 2500, kids: 2, nightsA: 0 }).lowIncome.capped, false, '$1,500, 2 children: row $223 under the cap');
// Other-family support entered for the parent who doesn't pay is flagged, not used
r = pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 0, otherB: 300 });
is(r.otherIgnored, 300, 'other-family amount for the non-paying parent flagged'); is(r.amount, 1333, 'and not used');
// Health insurance: 50% line (1910.16-6(b)(3)(i)): $2,300 obligor (32%), 2 children, other parent pays $2,000 premium:
// share 640 + basic 627 = 1,267 > 1,150 (50%); 640 > 115 (5%)
r = pa.calc({ netA: 2300, netB: 5000, kids: 2, nightsA: 0, healthB: 2000 });
is(r.healthOver5, true, 'premium share over 5%'); is(r.healthOver50, true, 'total over 50%');
// Not shaded at $1,700 with one child: the income shares amount. $1,700 + $3,000 = $4,700: row $4,700 is not checked here;
// test only that the shaded rule is off.
is(pa.calc({ netA: 1700, netB: 3000, kids: 1, nightsA: 0 }).lowIncome, undefined, '$1,700, 1 child: not shaded');
// Zero income
is(pa.calc({ netA: 0, netB: 3000, kids: 1, nightsA: 0 }).atSSR, true, 'obligor with $0: court decides');
is(pa.calc({ netA: 0, netB: 0, kids: 1 }).error, 'income', 'no income at all');
// Above $30,000: you $30,000, other parent $10,000, two children: 4,981 + 4% x 10,000 = 5,381; 75% -> 4,035.75 -> $4,036
r = pa.calc({ netA: 30000, netB: 10000, kids: 2, nightsA: 0 });
is(r.over, true, 'over $30,000'); eq(r.line20, 5381, 'preliminary BCSO $5,381'); is(r.amount, 4036, '75% = $4,036');

// Add-ons: 16-4 (c) Ex.1 family (obligor you, 68% of combined net income).
// You pay a $200 premium: 68% x 200 = 136 - 200 = -64 -> 1,333 - 64 = $1,269.
is(pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 0, healthA: 200 }).amount, 1269, 'premium paid by obligor');
// Other parent pays $200: +136 -> $1,469.
is(pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 0, healthB: 200 }).amount, 1469, 'premium paid by obligee');
// Unreimbursed medical $1,500 a year paid by the other parent, two children: (1,500 - 2 x 250) / 12 = 83.33; 68% = 56.67 -> 57
is(pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 0, medical: 1500, medicalBy: 'B' }).amount, 1390, 'medical over $250 per child');
is(pa.calc({ netA: 5000, netB: 2300, kids: 2, nightsA: 0, medical: 500, medicalBy: 'B' }).amount, 1333, 'medical under $250 per child: nothing');
// Obligor's premium bigger than the basic amount: $0 and flagged
r = pa.calc({ netA: 2300, netB: 5000, kids: 2, nightsA: 0, healthA: 2000 });
is(r.amount, 0, 'large obligor premium: $0'); is(r.credit, true, 'credit flagged');

// Gross-pay helper: $5,000 gross -> PA 3.07% = $153.50; local 1% default = $50
let tx = pa.paTaxes(5000);
eq(tx.state, 153.5, 'PA 3.07%'); eq(tx.local, 50, 'local 1% default');
eq(pa.paTaxes(5000, 3.75).local, 187.5, 'local 3.75%');

console.log('ok: ' + n + ' checks passed');
