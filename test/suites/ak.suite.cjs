// Ported from supportkept.com tests/ak.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Alaska calculator tests. Run: node tests/ak.test.js
// Sources (saved in sources/alaska/, see its README; the court's and the division's hosts time out from here, so every file is
// a labelled Internet Archive capture of the official URL): Alaska Civil Rule 90.3 and its Commentary ("Current as of October
// 16, 2023"), Supreme Court Order No. 2004 (effective October 16, 2023), the October 2026 Rules of Civil Procedure PDF, the
// court's forms DR-305 (6/25), DR-306, DR-307, DR-308 (9/23) and the Prior Child Deduction chart, the Child Support
// Enforcement Division's FAQ and a result page of its former Guideline Calculator (tax year 2018).
// Official examples reproduced: Commentary V.E (hybrid, $15,210 a year), Commentary XI.B (third party, $4,950 / $9,900, the
// pro-rata percentage), Commentary V.D (divided: 33% and 20%, method only, no amounts printed), the Prior Child Deduction chart
// ($3,240; $2,160 + $1,200 = $3,360; capped at $6,000; $5,000 ordered), the division's FAQ ($1,000 a month adjusted, one child,
// $200: the percentage step only), and the 2018 calculator page (adjusted $77,958.92; $15,591.78 / $21,048.91 a year; its
// monthly $1,299 / $1,754 are whole dollars, where the court's forms round to the cent: both shown below).
// No official calculator could be run (the division's calculator address redirects to its home page in the Archive's August
// 14, 2026 capture, and the host times out here). Every other expected value is worked by hand in the comments from the rule's
// words, never taken from this code's output. Conventions where the rule is silent (stated on the page): monthly =
// Math.round(yearly x 100 / 12) / 100 as the court's fillable forms do; the hybrid per-child decimal rounded to 4 places as
// DR-308 does; the tax estimate = 2026 federal tax, single filer, standard deduction ($16,100), no credits, plus Social
// Security 6.2% and Medicare 1.45% on wages (calc.js, Rev. Proc. 2025-32), plus the Alaska employee unemployment insurance
// contribution (SUI, a DR-305 deduction) of 0.50% of wages up to $54,200 (Department of Labor and Workforce Development, 2026,
// read by tools/fetch_ak.py), as the division's 2018 calculator figured federal
// tax; the in-kind base for prior children = income minus the other allowed deductions (the chart's "income minus allowed
// deductions").
const assert = require('assert');
const ak = require('../../dist/index.cjs').engine('ak');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ak.data;
const own = (wages, o = {}) => Object.assign({ wages, taxMode: 'own' }, o);   // adjusted income = wages minus what is entered
const est = (wages, o = {}) => Object.assign({ wages, taxMode: 'est' }, o);
const calc = (o) => ak.calc(Object.assign({ kids: 1, live: 'O', Y: {}, O: {} }, o));

// ---------- Data (read from the Civil Rules PDF and the court forms by tools/fetch_ak.py) ----------
is(D.pct.join(' '), '20 27 33', '90.3(a)(2) "(A) 20% (.20) for one child; (B) 27% (.27) for two children; (C) 33% (.33) for three children"');
is(D.pctExtra, 3, '"(D) an extra 3% (.03) for each additional child"');
is(D.cap, 138000, '(c)(2) "adjusted annual income of over $138,000" (SCO 2004)');
is(D.minMonthly, 50, '(c)(3) "$50 per month"'); is(D.minYearly, 600, '"($600 per year)"');
is(D.lowAtMost, 30000, '(a)(5) "total annual income of $30,000 or less"'); is(D.lowStd, 7500, '"minus $7,500"');
is(D.retCapPct, 7.5, '(a)(1)(B) 7.5%'); is(D.healthCapPct, 10, '(a)(1)(F) 10%'); is(D.lifeCap, 1200, '(a)(1)(G) $1,200');
is(D.sharedMin, 30, '(f)(1) "at least 30"'); is(D.sharedMax, 70, '"no more than 70, percent"'); is(D.mult, 1.5, '(b)(1)(C) "multiplied by 1.5"');
is(D.nights30, 110, 'Commentary V.A "Thirty percent of the overnights in a year total 110 overnights"');
is(D.effective, '2023-10-16', 'SCO 2004 "Effective Date: October 16, 2023"');
// Percentages beyond three children: 33 + 3 per child; the DR-305 menu prints .36 to .54 for 4 to 10 children.
[[1, .20], [2, .27], [3, .33], [4, .36], [5, .39], [6, .42], [7, .45], [8, .48], [9, .51], [10, .54], [12, .60]].forEach(([k, p]) => eq(ak.pct(k), p, `pct(${k})`, 1e-12));
is(ak.pct(0), 0, 'no children, no percentage');

// ---------- Official: Commentary V.E, sample hybrid custody calculation ----------
// "there are four children in the family. Mother has primary custody of two, and the parents share custody of the other two. The
// shared two children will be in mother's physical custody 70 percent of the time and in father's 30 percent of the time.
// Father's adjusted annual income is $50,000. Mother's is $40,000. Step One ... 9 percent [36 divided by 4]. Step Two. Father
// owes mother $9000 ... Step Three. Father owes mother $6210 ... [(father owes $50,000 x 18% = $9000 x 70% = $6300)-(mother owes
// $40,000 x 18% = $7200 x 30% = $2160). $6300 - $2160 = $4140 x 1.5 = $6210]. Step Four. Thus, for all four children, father
// owes mother $15,210 [$9000 + $6210]." With taxes entered as 0, adjusted annual income = income (over $30,000, no low-income step).
let r = calc({ kids: 4, live: 'H', hS: 2, hY: 0, shareY: 30, Y: own(50000), O: own(40000) });   // you = father
is(r.type, 'hybrid', 'C-HYBRID type'); eq(r.hybrid.per, 0.09, 'Step One 9%', 1e-12);
eq(r.hybrid.Y4, 9000, 'Step Two $9,000'); eq(r.shared.Y.line5, 6300, '$6,300'); eq(r.shared.O.line5, 2160, '$2,160');
eq(r.shared.diff, 4140, '$4,140'); eq(r.shared.x15, 6210, '$6,210'); eq(r.shared.amount, 6210, 'Step Three $6,210 (below the $9,000 line 6.d)');
eq(r.yearly, 15210, 'Step Four $15,210'); is(r.payer, 'Y', 'father pays'); eq(r.amount, 1267.5, '$15,210 / 12 = $1,267.50');
r = calc({ kids: 4, live: 'H', hS: 2, hY: 2, shareY: 70, Y: own(40000), O: own(50000) });         // role swap: you = mother
eq(r.yearly, 15210, 'C-HYBRID swapped'); is(r.payer, 'O', 'swapped: the other parent (father) pays'); eq(r.amount, 1267.5, 'swapped monthly');

// ---------- Official: Commentary XI.B, third-party custody (the pro-rata percentage) ----------
// "Both parents in this example have a $45,000 adjusted annual income. Under Rule 90.3(i)(1), the sister is entitled to $4,950
// per year from the father [$45,000 (annual income) x 33% (percentage for three children) x 1/3 ...]" and "The pro rata
// percentage for each child ... would be 33% (three children), 3 or 11% per child. Under 90.3(i)(2), the mother owes the father
// $9,900 per year in support ($45,000 x 22%)." Third-party custody isn't on the page; these check the percentage arithmetic.
eq(45000 * ak.pct(3) / 3, 4950, 'C-THIRD $4,950 to the aunt', 1e-9);
eq(45000 * ak.pct(3) / 3 * 2, 9900, 'C-THIRD $9,900 mother to father (22%)', 1e-9);

// ---------- Official method: Commentary V.D, divided custody ----------
// "if the father has primary custody of one child and the mother primary custody of three children (four children total), the
// father would owe support to the mother of 33% (three children) of his adjusted annual income. This amount would be offset by
// 20% (one child) of the mother's adjusted annual income." No amounts printed; with $60,000 and $45,000 (hand-worked):
// 33% x 60,000 = 19,800; 20% x 45,000 = 9,000; 19,800 - 9,000 = 10,800 a year = $900.00 a month.
r = calc({ kids: 4, live: 'D', dY: 1, Y: own(60000), O: own(45000) });
is(r.type, 'divided', 'C-DIVIDED type'); eq(r.divided.pctY, 0.33, 'father 33%', 1e-12); eq(r.divided.pctO, 0.20, 'mother 20%', 1e-12);
eq(r.divided.Y, 19800, 'father owes 19,800'); eq(r.divided.O, 9000, 'mother owes 9,000'); eq(r.yearly, 10800, 'offset'); eq(r.amount, 900, '$900.00');

// ---------- Official: the court's Prior Child Deduction chart ----------
// Example 2, custodial parent: "Father's current adjusted annual income (income minus allowed deductions) is $12,000. $12,000
// multiplied by 27% (because there are 2 prior children) equals $3,240."
let a = ak.adjusted(own(12000, { pk: 2, pkp: 100 }));
eq(a.inKindFull, 3240, 'PCD-1 $3,240'); eq(a.inKind, 3240, 'PCD-1 deduction $3,240'); is(a.pkCustody, 'primary', 'PCD-1 primary');
// Shared example 1: "Mother has 40% shared custody of 2 prior children. Mother's child support order for these 2 prior children
// is $1,200 per year. Mother's current adjusted annual income is $20,000 ... $5,400 ... x 40% = $2,160 + $1,200 = $3,360".
a = ak.adjusted(own(20000, { pk: 2, pkp: 40, pko: 1200 }));
eq(a.inKindFull, 5400, 'PCD-2 (a)(2) $5,400'); eq(a.inKind, 2160, 'PCD-2 in-kind $2,160'); eq(a.inKind + a.pko, 3360, 'PCD-2 total $3,360');
eq(a.deductions, 3360, 'PCD-2 only these deductions');
// Shared example 2: "order ... is $6,000 per year ... $2,160 + $6,000 = $8,160 ... Mother is limited to the higher of the (a)(2)
// amount or (a)(1)(C) amount. In this example, the higher amount is $6,000 ... $0 for in-kind".
a = ak.adjusted(own(20000, { pk: 2, pkp: 40, pko: 6000 }));
eq(a.inKind, 0, 'PCD-3 in-kind $0'); eq(a.deductions, 6000, 'PCD-3 total $6,000'); is(a.inKindCapped, true, 'PCD-3 capped');
// Example 1, non-custodial parent: "Mother can deduct $5,000 for child support ordered ... but ... cannot take any deduction for
// in-kind support".
a = ak.adjusted(own(30001, { prior: 5000 }));
eq(a.deductions, 5000, 'PCD-NCP $5,000'); eq(a.inKind, 0, 'PCD-NCP no in-kind');
// Prior children with the parent less than 30% of the year: neither primary nor shared custody -> no in-kind deduction.
a = ak.adjusted(own(40000, { pk: 1, pkp: 29.9 })); is(a.pkCustody, 'none', 'prior children 29.9%'); eq(a.inKind, 0, 'no in-kind under 30%');
a = ak.adjusted(own(40000, { pk: 1, pkp: 30 })); eq(a.inKind, 40000 * 0.2 * 0.3, 'exactly 30%: shared, x 30%');
a = ak.adjusted(own(40000, { pk: 1, pkp: 70 })); eq(a.inKind, 40000 * 0.2 * 0.7, 'exactly 70%: still shared ("no more than 70"), x 70%');
a = ak.adjusted(own(40000, { pk: 1, pkp: 70.5 })); eq(a.inKind, 8000, 'over 70%: primary custody, the full (a)(2) amount');

// ---------- Official: the division's FAQ (percentage step) ----------
// "if the noncustodial parent's adjusted income is $1000 per month and that parent has one child, her monthly support obligation
// would be $200." The FAQ predates the 2023 low-income adjustment, which depends on total income; only the 20% step is checked.
eq(ak.pct(1) * 12000 / 12, 200, 'CSED-FAQ $200', 1e-9);
eq(ak.monthly(ak.primaryAmount(12000 * 1, 1)), 200, 'CSED-FAQ through primaryAmount and monthly');

// ---------- Official: the division's Guideline Calculator, tax year 2018 (Archive capture of a result page) ----------
// Wages $100,000, PFD $1,600 (added by the calculator), monthly deductions: federal income tax $1,316.13, FICA $637.50, SUI
// $16.46; "TOTAL MONTHLY DEDUCTIONS: $1,970.09"; "Adjusted Annual Income $77,958.92"; "Annual Child Support Payment (without
// credits) 1 Child $15,591.78 2 Children $21,048.91"; "Monthly ... 1 Child $1,299.00 2 Children $1,754.00".
// By hand: 101,600 - 12 x 1,970.09 = 101,600 - 23,641.08 = 77,958.92. 2018 single filer, standard deduction $12,000: taxable
// 89,600; tax 14,089.50 + 24% x 7,100 = 15,793.50 = 1,316.125 a month (shown $1,316.13), so the calculator used single status,
// the standard deduction and no credits, as our estimate does with the 2026 figures.
a = ak.adjusted({ taxMode: 'own', wages: 100000, pfd: 1600, itax: 1316.13 * 12, fica: 637.5 * 12, mand: 16.46 * 12 });
eq(a.total, 101600, 'CSED-2018 gross $101,600'); eq(a.adj, 77958.92, 'CSED-2018 adjusted $77,958.92', 0.005);
eq(Math.round(ak.primaryAmount(a.adj, 1) * 100) / 100, 15591.78, 'CSED-2018 one child $15,591.78', 0.0001);
eq(Math.round(ak.primaryAmount(a.adj, 2) * 100) / 100, 21048.91, 'CSED-2018 two children $21,048.91', 0.0001);
eq(ak.monthly(ak.primaryAmount(a.adj, 1)), 1299.32, 'ours: $15,591.78 / 12 = $1,299.32 to the cent (court forms)');
eq(Math.round(ak.monthly(ak.primaryAmount(a.adj, 1))), 1299, 'the 2018 calculator showed whole dollars: $1,299');
eq(ak.monthly(ak.primaryAmount(a.adj, 2)), 1754.08, 'ours two children $1,754.08');
eq(Math.round(ak.monthly(ak.primaryAmount(a.adj, 2))), 1754, 'the 2018 calculator: $1,754');

// ---------- Hand-worked: the page's default (and the one-child table family) ----------
// $60,000 wages, one child with the other parent, tax estimate: taxable 60,000 - 16,100 = 43,900; tax 10% x 12,400 = 1,240 +
// 12% x 31,500 = 3,780 -> 5,020.00; Social Security 3,720 + Medicare 870 = 4,590.00; SUI 0.5% x 54,200 = 271.00 (wages above the
// base); adjusted 60,000 - 9,881 = 50,119.00; 20% = 10,023.80 a year; 10,023.80 / 12 = 835.3167 -> $835.32. (The other parent's
// $36,000 isn't used: primary custody.)
is(D.suiRate, 0.5, 'DOL "The 2026 Employee Rate is 0.50%"'); is(D.suiBase, 54200, 'DOL "The 2026 Taxable Wage Base is $54,200.00"');
r = calc({ Y: est(60000), O: est(36000) });
eq(r.Y.itax, 5020, 'default tax'); eq(r.Y.fica, 4590, 'default FICA'); eq(r.Y.sui, 271, 'default SUI'); eq(r.Y.adj, 50119, 'default adjusted');
eq(r.yearly, 10023.8, 'default yearly'); eq(r.amount, 835.32, 'default $835.32'); is(r.payer, 'Y', 'you pay');
r = calc({ live: 'Y', Y: est(36000), O: est(60000) });
eq(r.amount, 835.32, 'role swap $835.32'); is(r.payer, 'O', 'swap: the other parent pays');
r = calc({ Y: est(60000), O: {} }); eq(r.amount, 835.32, 'primary custody: the other parent\'s income may be blank');
// SUI below the wage base: wages 40,000 -> 0.5% x 40,000 = 200.00; not on the dividend or other income; none in "own" mode.
eq(calc({ Y: est(40000, { pfd: 1000, oth: 5000 }) }).Y.sui, 200, 'SUI on wages only, under the base');
eq(calc({ Y: own(60000) }).Y.sui, 0, 'own taxes: SUI is entered under mandatory deductions');
r = calc({ Y: {}, O: est(36000) }); is(r.error, 'income', 'payer income blank -> ask'); is(r.missing, 'Y', 'missing: you');
r = calc({ Y: { wages: '', pfd: '0', oth: '0' }, O: est(36000) }); is(r.error, 'income', 'blank wages and zero other income -> ask');
r = calc({ Y: { wages: '', pfd: '1000', taxMode: 'own' } }); eq(r.amount, 50, 'blank wages but a dividend: computed (1,000 - 7,500 < 0 -> $50)');

// PFD $1,000 added: taxable 44,900 -> 1,240 + 12% x 32,500 = 3,900 -> 5,140; FICA on wages only 4,590; SUI 271; adjusted
// 61,000 - 10,001 = 50,999; 20% = 10,199.80 -> 849.98 (849.9833).
r = calc({ Y: est(60000, { pfd: 1000 }) }); eq(r.Y.total, 61000, 'PFD in total income'); eq(r.Y.itax, 5140, 'PFD taxed'); eq(r.Y.fica, 4590, 'no FICA on the PFD'); eq(r.amount, 849.98, 'PFD $849.98');
// Non-taxable income counts in total income but not in the tax estimate: 60,000 wages + 5,000 workers' comp: tax 5,020, FICA
// 4,590, SUI 271, adjusted 55,119, 20% = 11,023.80 -> 918.65.
r = calc({ Y: est(60000, { non: 5000 }) }); eq(r.Y.itax, 5020, 'non-taxable not taxed'); eq(r.amount, 918.65, 'non-taxable counted');

// ---------- Minimum, low income, zero ----------
// $0 income: adjusted 0 (total 0 <= 30,000: 0 - 7,500 is below 0, taken as 0); 20% x 0 = 0 < 600 -> $600 a year = $50.00.
r = calc({ Y: est(0) }); eq(r.amount, 50, '$0 income -> $50 minimum'); is(r.primary.min, true, 'minimum flagged');
r = calc({ kids: 5, Y: own(0) }); eq(r.amount, 50, 'minimum for all children together, not per child');
// Deductions larger than income: wages 10,000, mandatory deductions 20,000: net -10,000; low line 2,500; smaller -10,000 -> 0 -> $50.
r = calc({ Y: own(10000, { mand: 20000 }) }); eq(r.Y.net, -10000, 'net below zero'); eq(r.Y.adjUsed, 0, 'used as 0'); eq(r.amount, 50, '$50');
// Low income: wages 24,000 estimate: tax 10% x 7,900 = 790; FICA 1,836; SUI 120; net 21,254; total - 7,500 = 16,500 (smaller) -> 20% = 3,300 -> $275.00.
r = calc({ Y: est(24000) }); eq(r.Y.net, 21254, 'low: net'); eq(r.Y.low, 16500, 'low: total - 7,500'); is(r.Y.lowUsed, true, 'low used'); eq(r.amount, 275, '$275.00');
// The low-income test uses total income including the dividend: 22,000 wages + 1,000 PFD: total 23,000 -> low 15,500.
r = calc({ Y: own(22000, { pfd: 1000 }) }); eq(r.Y.low, 15500, 'PFD counts in the $30,000 test'); eq(r.amount, 258.33, '20% x 15,500 = 3,100 / 12 = 258.33');
// Exactly $30,000 ("or less"): tax 10% x 12,400 + 12% x 1,500 = 1,420; FICA 2,295; SUI 150; net 26,135; low 22,500 (smaller) -> 4,500 -> $375.00.
r = calc({ Y: est(30000) }); is(r.Y.lowTest, true, '$30,000 is "or less"'); eq(r.Y.adj, 22500, '$30,000 -> 22,500'); eq(r.amount, 375, '$375.00');
// $30,000.01: the adjustment doesn't apply: tax 1,420.00, FICA 2,295.00, SUI 150.00 (to the cent), net 26,135.01; 20% = 5,227.002 -> 435.58.
r = calc({ Y: est(30000.01) }); is(r.Y.lowTest, false, 'over $30,000'); eq(r.amount, 435.58, '$30,000.01 -> $435.58');
// Low-income figure not smaller: wages 30,000, taxes entered 8,000 -> net 22,000 < 22,500 -> net used: 4,400 -> 366.67.
r = calc({ Y: own(30000, { itax: 8000 }) }); is(r.Y.lowUsed, false, 'usual figure smaller'); eq(r.Y.adj, 22000, 'net 22,000'); eq(r.amount, 366.67, '$366.67');
// Low income just under the minimum: wages 8,000 (own, no taxes): low 500 -> 20% = 100 < 600 -> $50.
r = calc({ Y: own(8000) }); eq(r.Y.adj, 500, 'low 500'); eq(r.amount, 50, 'minimum');

// ---------- Income limit ----------
// $250,000 with no deductions: capped at 138,000 -> 20% = 27,600 -> $2,300.00. Three children: 33% = 45,540 -> 3,795.00.
r = calc({ Y: own(250000) }); is(r.Y.overCap, true, 'over the cap'); eq(r.Y.adj, 138000, 'capped'); eq(r.amount, 2300, '$2,300.00');
r = calc({ kids: 3, Y: own(250000) }); eq(r.amount, 3795, '3 children $3,795.00');
r = calc({ Y: own(138000) }); is(r.Y.overCap, false, 'exactly $138,000 is not over'); eq(r.amount, 2300, '$138,000 -> $2,300.00');
r = calc({ kids: 10, Y: own(1e9) }); eq(r.amount, 138000 * 0.54 / 12, '10 children, $1e9 -> 54% of $138,000 / 12 = $6,210.00');

// ---------- Deduction limits ----------
// Total 100,000 (taxes 0): mandatory retirement 5,000; voluntary 5,000 allowed only to 7.5% x 100,000 - 5,000 = 2,500; own health
// 12,000 -> 10% = 10,000; life 2,000 -> 1,200. Net 100,000 - 5,000 - 2,500 - 10,000 - 1,200 = 81,300; 20% = 16,260 -> $1,355.00.
r = calc({ Y: own(100000, { retM: 5000, retV: 5000, hlth: 12000, life: 2000 }) });
eq(r.Y.retV, 2500, '7.5% with mandatory'); eq(r.Y.hlth, 10000, '10% limit'); eq(r.Y.life, 1200, '$1,200 limit'); eq(r.Y.adj, 81300, 'net 81,300'); eq(r.amount, 1355, '$1,355.00');
r = calc({ Y: own(100000, { retM: 9000, retV: 1000 }) }); eq(r.Y.retV, 0, 'mandatory over 7.5%: no voluntary deduction'); eq(r.Y.adj, 91000, 'mandatory still deducted in full');
// Child care and spousal support: 60,000 own - 6,000 care - 12,000 spousal = 42,000; 20% = 8,400 -> 700.00.
r = calc({ Y: own(60000, { care: 6000, alim: 12000 }) }); eq(r.amount, 700, 'child care and spousal support deducted');
// In-kind support through the page path: 60,000 estimate (adjusted before prior children 50,119), one prior child at home 50%:
// 20% x 50,119 x 50% = 5,011.90; net 45,107.10; 20% = 9,021.42 -> 751.785 -> 751.79 (half up).
r = calc({ Y: est(60000, { pk: 1, pkp: 50 }) }); eq(r.Y.inKind, 5011.9, 'in-kind 5,011.90'); eq(r.amount, 751.79, '$751.79');
// The in-kind base is capped at $138,000 ((c)(2), our reading): wages 160,000 (taxes 0), one prior child at home 100%:
// 20% x 138,000 = 27,600 (not 32,000); net 132,400 -> 20% = 26,480 -> 2,206.67.
r = calc({ Y: own(160000, { pk: 1, pkp: 100 }) }); eq(r.Y.inKind, 27600, 'in-kind base capped at 138,000'); eq(r.amount, 2206.67, '$2,206.67');

// ---------- Shared custody ----------
// One child, adjusted 50,000 / 40,000 (taxes 0). You 40% of the year: your 20% x 50,000 = 10,000 x 60% = 6,000; the other parent's
// 8,000 x 40% = 3,200; (6,000 - 3,200) x 1.5 = 4,200 (below 10,000) -> 350.00, you pay.
r = calc({ live: 'S', shareY: 40, Y: own(50000), O: own(40000) });
is(r.type, 'shared', 'shared'); eq(r.shared.Y.line5, 6000, 'line 5 you'); eq(r.shared.O.line5, 3200, 'line 5 other'); eq(r.yearly, 4200, 'x 1.5'); eq(r.amount, 350, '$350.00'); is(r.payer, 'Y', 'you pay');
r = calc({ live: 'S', shareY: 60, Y: own(40000), O: own(50000) }); eq(r.amount, 350, 'shared role swap'); is(r.payer, 'O', 'swap payer');
// Exactly 30%: shared. 10,000 x 70% = 7,000; 8,000 x 30% = 2,400; 4,600 x 1.5 = 6,900 -> 575.00.
r = calc({ live: 'S', shareY: 30, Y: own(50000), O: own(40000) }); is(r.type, 'shared', '30% is shared ("at least 30")'); eq(r.amount, 575, '$575.00');
// 29.99%: Rule 90.3(f)(2), primary custody with the other parent: you pay 20% x 50,000 = 10,000 -> 833.33.
r = calc({ live: 'S', shareY: 29.99, Y: own(50000), O: own(40000) }); is(r.type, 'primaryY', '29.99% -> primary'); is(r.reclass, 'O', 'reclassified'); eq(r.amount, 833.33, '$833.33');
// Exactly 70% with you: shared. 10,000 x 30% = 3,000; 8,000 x 70% = 5,600; (5,600 - 3,000) x 1.5 = 3,900 (below 8,000) -> 325.00, the other parent pays.
r = calc({ live: 'S', shareY: 70, Y: own(50000), O: own(40000) }); is(r.type, 'shared', '70% is shared ("no more than 70")'); eq(r.amount, 325, '$325.00'); is(r.payer, 'O', 'other pays');
// 70.01%: primary custody with you: the other parent pays 20% x 40,000 = 8,000 -> 666.67.
r = calc({ live: 'S', shareY: 70.01, Y: own(50000), O: own(40000) }); is(r.type, 'primaryO', '70.01% -> primary with you'); eq(r.amount, 666.67, '$666.67');
// The cap at the primary amount: 100,000 / 0, 30%: yours 20,000 x 70% = 14,000; the other parent's minimum 600 x 30% = 180;
// (14,000 - 180) x 1.5 = 20,730 > 20,000 -> 20,000 -> 1,666.67.
r = calc({ live: 'S', shareY: 30, Y: own(100000), O: own(0) }); eq(r.shared.O.line2, 600, '$600 at the first stage'); is(r.shared.capped, true, 'capped'); eq(r.amount, 1666.67, '$1,666.67');
// Equal incomes, 50%: equal figures -> $0, nobody pays.
r = calc({ live: 'S', shareY: 50, Y: own(50000), O: own(50000) }); eq(r.amount, 0, 'equal -> $0'); is(r.payer, null, 'no payer');
// Both $0, 30%: 600 x 70% = 420; 600 x 30% = 180; 240 x 1.5 = 360 -> 30.00 (no minimum on the final amount, Commentary VI.C).
r = calc({ live: 'S', shareY: 30, Y: own(0), O: own(0) }); eq(r.amount, 30, 'both $0 shared -> $30.00');
r = calc({ live: 'S', shareY: 40, Y: own(50000), O: {} }); is(r.error, 'both', 'shared needs both incomes');
r = calc({ live: 'S', shareY: '', Y: own(50000), O: own(40000) }); is(r.error, 'share', 'blank share of time -> ask');
r = calc({ live: 'H', kids: 3, hS: 0, hY: 1, shareY: '', Y: own(50000), O: own(40000) }); is(r.error, undefined, 'no shared child: the share is not needed');
// Two children shared, 27%: 60,000 / 30,000.01 (own; over the low-income line): 16,200 x 50% = 8,100; 8,100.0027 x 50% =
// 4,050.00135; difference 4,049.99865 x 1.5 = 6,074.997975 -> 506.25 (506.2498).
r = calc({ kids: 2, live: 'S', shareY: 50, Y: own(60000), O: own(30000.01) }); eq(r.amount, 506.25, 'two children shared $506.25');

// ---------- Divided custody ----------
// Two children, one with each: 20% x 60,000 = 12,000; 20% x 40,000 = 8,000 -> 4,000 -> 333.33 you pay.
r = calc({ kids: 2, live: 'D', dY: 1, Y: own(60000), O: own(40000) }); eq(r.amount, 333.33, 'divided $333.33'); is(r.payer, 'Y', 'divided payer');
r = calc({ kids: 2, live: 'D', dY: 1, Y: own(0), O: own(0) }); eq(r.amount, 0, 'divided both $0: 600 - 600 = 0'); is(r.payer, null, 'no payer');
// The $600 floor on each side: 60,000 / 0: 12,000 - 600 = 11,400 -> 950.00.
r = calc({ kids: 2, live: 'D', dY: 1, Y: own(60000), O: own(0) }); is(r.divided.minO, true, 'floor on the other side'); eq(r.amount, 950, '$950.00');
r = calc({ kids: 2, live: 'D', dY: 2, Y: own(60000), O: own(40000) }); is(r.type, 'primaryO', 'all children with you -> primary'); eq(r.amount, 40000 * 0.27 / 12, '27% x 40,000 / 12 = 900');
r = calc({ kids: 2, live: 'D', dY: 0, Y: own(60000), O: own(40000) }); is(r.type, 'primaryY', 'none with you -> primary, you pay'); eq(r.amount, 1350, '27% x 60,000 / 12');

// ---------- Hybrid custody ----------
// Three children: one with the other parent, one with you, one shared with you 40%. Per child .33 / 3 = .11. You owe .11 x 60,000
// = 6,600 (4.d); the other parent .11 x 40,000 = 4,400 (5.d). Shared: 6,600 x 60% = 3,960; 4,400 x 40% = 1,760; 2,200 x 1.5 =
// 3,300 (below 6,600). You 6,600 + 3,300 = 9,900; other 4,400; net 5,500 -> 458.33, you pay.
r = calc({ kids: 3, live: 'H', hS: 1, hY: 1, shareY: 40, Y: own(60000), O: own(40000) });
eq(r.hybrid.per, 0.11, 'per child .11', 1e-12); eq(r.hybrid.totY, 9900, 'you total'); eq(r.hybrid.totO, 4400, 'other total'); eq(r.amount, 458.33, '$458.33');
// Seven children, DR-308 rounds .45 / 7 = .0642857 to .0643. One shared (30%), six with the other parent; 100,000 / 0.
// 4.d: .0643 x 6 x 100,000 = 38,580. Shared: 6.d you .0643 x 100,000 = 6,430; other 600 (minimum); 6,430 x 70% = 4,501; 600 x 30%
// = 180; 4,321 x 1.5 = 6,481.50 > 6,430 -> 6,430. Total 45,010 -> 3,750.83 (3,750.8333). (Unrounded 6/7 x 45% would give 38,571.43.)
r = calc({ kids: 7, live: 'H', hS: 1, hY: 0, shareY: 30, Y: own(100000), O: own(0) });
eq(r.hybrid.per, 0.0643, 'DR-308 4 decimals', 1e-12); eq(r.hybrid.Y4, 38580, '4.d 38,580', 1e-6); is(r.shared.capped, true, '6.j capped'); eq(r.yearly, 45010, 'total 45,010', 1e-6); eq(r.amount, 3750.83, '$3,750.83');
// Hybrid with the shared children outside 30-70%: counted as primary (here 20% with you -> with the other parent), so 2 children
// with the other parent and 1 with you: divided, 27% x 60,000 = 16,200 vs 20% x 40,000 = 8,000 -> 8,200 -> 683.33.
r = calc({ kids: 3, live: 'H', hS: 1, hY: 1, shareY: 20, Y: own(60000), O: own(40000) }); is(r.type, 'divided', 'hybrid -> divided'); eq(r.amount, 683.33, '$683.33');
// Hybrid with no child shared: treated as divided or primary, without the per-child rounding.
// Counts above the number of children are adjusted, and flagged: 2 children, 5 shared + 5 with you -> 2 shared, 0 with you.
r = calc({ kids: 2, live: 'H', hS: 5, hY: 5, shareY: 40, Y: own(50000), O: own(40000) }); is(r.countsAdjusted, true, 'flagged'); is(r.type, 'shared', 'counted as shared'); is(r.counts.c, 2, '2 shared');
r = calc({ kids: 2, live: 'D', dY: 3, Y: own(50000), O: own(40000) }); is(r.countsAdjusted, true, 'divided flagged'); is(r.type, 'primaryO', 'all with you');
r = calc({ kids: 3, live: 'H', hS: 1, hY: 1, shareY: 40, Y: own(60000), O: own(40000) }); is(r.countsAdjusted, false, 'not flagged when the counts fit');
r = calc({ kids: 7, live: 'H', hS: 0, hY: 0, Y: own(100000), O: own(0) }); is(r.type, 'primaryY', 'no shared, none with you -> primary'); eq(r.amount, 3750, '45% x 100,000 / 12');

// ---------- Children's health insurance (90.3(d)(1)(B), DR-305 G) ----------
r = calc({ Y: est(60000), insY: 200 }); eq(r.ins.minus, 100, 'half of what the payer pays'); eq(r.amount, 735.32, '835.32 - 100');
r = calc({ Y: est(60000), O: est(36000), insO: 200 }); eq(r.amount, 935.32, '835.32 + 100');
r = calc({ Y: est(60000), insY: 2000 }); is(r.belowZero, true, 'below zero flagged'); eq(r.amount, 0, '$0, never negative');
r = calc({ live: 'S', shareY: 50, Y: own(50000), O: own(50000), insY: 100 }); is(r.ins.noPayer, true, 'no payer, no adjustment'); eq(r.amount, 0, 'still $0');

// ---------- Inputs ----------
is(calc({ kids: 0, Y: est(60000) }).error, 'kids', 'no children');
r = calc({ Y: est(-5) }); eq(r.amount, 50, 'negative income treated as 0');
r = calc({ Y: est('abc') }); eq(r.amount, 50, 'text treated as 0');

console.log(`ok: ${n} checks passed`);
