// Ported from supportkept.com tests/ia.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Iowa calculator tests. Run: node tests/ia.test.js
// Sources (saved live in sources/iowa/, see its README): Iowa Court Rules chapter 9 as amended by the Supreme Court's order of
// September 29, 2025 (effective January 1, 2026; the schedule, medical support table, grids and worksheets as text in the court's
// PDF), the order of February 17, 2026 restoring schedule row 8801-8850, the LSA July 2026 edition of chapter 9 (rule text), and
// the Iowa Department of Revenue's 2026 withholding formula.
// Official examples: chapter 9, its grids and Forms 1-3 contain no numeric example. The state's online estimator (Iowa HHS Child
// Support Services, https://secureapp.dhs.state.ia.us/Estimator/) was run 51 times on 2026-11-12; each result page and the
// estimator's own requests and responses are saved in sources/iowa/official-calculator-runs/ and are read below as expected
// values: the child support amount from the page, the cash medical support and the insurance choice from the response, and each
// parent's federal, Iowa and FICA tax from the estimator's tax step. Every other expected value is worked by hand in the
// comments (research/ia-data.json IA-D1 to IA-D5 and the edges), never taken from this code's output. Where the rule is silent
// we do what the estimator does (stated on the page): incomes read on the tables rounded to the nearest dollar; support and cash
// medical support rounded to the whole dollar.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ia = require('../../dist/index.cjs').engine('ia');
let n = 0;
function eq(actual, expected, msg, tol = 0.001) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ia.data, S = D.schedule;
const row = (lo) => S.find((r) => r[0] === lo);
const base = { incY: 0, incO: 0, kids: 1, care: 'O', nights: 0, taxMode: 'estimate' };
const calc = (o) => ia.calc(Object.assign({}, base, o));

// ---------- The schedule (rule 9.26, the court's PDF; cells as printed) ----------
is(S.length, 592, '17 Area A rows and 575 rows of $50 from $1,251 to $30,000');
is(row(0).join(' '), '0 100 50 75 100 100 100', '"0 - 100 50 75 100 100 100"');
is(row(1201).join(' '), '1201 1250 143 208 244 272 298', '"1201 - 1250 143 208 244 272 298" (last Area A row)');
is(row(1251).join(' '), '1251 1300 149 216 253 282 311', '"1251 - 1300 149 216 253 282 311" (first Area B row)');
is(row(2601).join(' '), '2601 2650 605 921 1114 1129 1155', '"2601 - 2650 605 921 1114 1129 1155"');
is(row(8801).join(' '), '8801 8850 1548 2298 2706 3023 3325', 'row restored by the order of February 17, 2026');
is(row(25001).join(' '), '25001 25050 3283 4828 5632 6290 6919', '"25001 25050 3283 4828 5632 6290 6919" (printed without a dash)');
is(row(29951).join(' '), '29951 30000 3509 5078 5941 6636 7300', 'last row "29951 - 30000 3509 5078 5941 6636 7300"');
let ok = true;
for (let k = 1; k < S.length; k++) { if (S[k][0] !== S[k - 1][1] + 1) ok = false; for (let c = 2; c <= 6; c++) if (S[k][c] < S[k - 1][c]) ok = false; }
is(ok, true, 'ranges continuous and every column rising');
is(D.medical.length, 29, 'medical support table: 28 shaded rows + 2651-30,000');
is(D.medical[0].join(' '), '1251 1300 2 2 1 1 1', '"1251 - 1300 2.0% 2.0% 1.0% 1.0% 1.0%"');
is(D.medical[28].join(' '), '2651 30000 5 5 5 5 5', '"2651 - 30,000 5.0% ..."');
is(D.areaATop, 1250, 'Area A $0 to $1250'); is(D.areaBTop.slice(1).join(' '), '1800 2200 2550 2550 2650', 'Area B tops');
is(JSON.stringify(D.visit), JSON.stringify([[128, 147, 0.15], [148, 166, 0.2], [167, 365, 0.25]]), 'rule 9.9 table');
is(D.visitFloor.slice(1).join(' '), '50 75 100 100 100', 'rule 9.9 $50 / $75 / $100');
is(JSON.stringify(D.qadd.slice(1)), JSON.stringify([[0.08, 800], [0.12, 1200], [0.14, 1400], [0.15, 1500], [0.16, 1600]]), 'rule 9.8(1)');
is(D.careThreshold.slice(1).join(' '), '3750 4550 5000 5500 6250 6900', 'rule 9.11A(1)(b)');
is(D.effective, '2026-01-01', 'effective January 1, 2026');

// ---------- Lookups ----------
is(ia.schedule(1250.49, 1).amount, 143, '$1,250.49 rounds to $1,250: Area A row'); is(ia.schedule(1250.5, 1).amount, 149, '$1,250.50 rounds to $1,251');
is(ia.area(1250.49, 1), 'A', 'area A'); is(ia.area(1250.5, 1), 'B', 'area B from $1,251'); is(ia.area(1800, 1), 'B', '1 child: B up to 1800');
is(ia.area(1800.5, 1), 'C', '1800.50 -> 1801: C'); is(ia.area(2550, 4), 'B', '4 children: B up to 2550'); is(ia.area(2650, 5), 'B', '5+: B up to 2650');
is(ia.schedule(30000, 2).above, undefined, '$30,000 is in the schedule'); is(ia.schedule(30001, 2).above, true, 'above $30,000');
is(ia.schedule(4000, 6).amount, ia.schedule(4000, 5).amount, 'six children use the "five or more" column');
is(ia.medPct(1250.4, 1), null, 'medical: Area A'); is(ia.medPct(1250.6, 1), 0.02, 'medical 1251-1300 one child 2.0%');
is(ia.medPct(1430, 1), 0.025, '1401-1450 one child 2.5%'); is(ia.medPct(40000, 3), 0.05, 'above $30,000: 5% (our reading)');

// ---------- Taxes as the estimator works them (Department of Revenue 2026 withholding formula for Iowa) ----------
// E01: $4,000 single, 1 allowance: federal (48,000 - 16,100) = 31,900: 1,240 + 12% x 19,500 = 3,580 -> 298.33; Iowa
// (48,000 - 13,000) x 3.8% - 40 = 1,290 -> 107.50; FICA 7.65% x 48,000 = 3,672 -> 306.00.
let t = ia.taxes(4000, 'single', 1); is(t.fed, 298.33, 'fed'); is(t.state, 107.5, 'Iowa'); is(t.fica, 306, 'FICA');
t = ia.taxes(1000, 'single', 1); is(t.state, 0, '$12,000 a year is under the $13,000 deduction: $0'); is(t.fed, 0, 'no federal tax');
t = ia.taxes(20000, 'single', 1); is(t.annual.fica, 14919, 'Social Security stops at $184,500: 11,439 + 3,480');

// ---------- The 51 estimator runs ----------
const RUNS = path.join(__dirname, '..', 'fixtures', 'sources', 'iowa', 'official-calculator-runs');
const readme = fs.readFileSync(path.join(RUNS, 'README.md'), 'utf8');
let runs = 0;
fs.readdirSync(RUNS).filter((f) => /^[EHRF]\d\d\.json$/.test(f)).sort().forEach((f) => {
  const j = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8')), c = j.case, id = c.id;
  const html = fs.readFileSync(path.join(RUNS, id + '.html'), 'utf8').replace(/<[^>]+>/g, ' ');
  const m = html.match(/monthly child support amount[\s\S]*?\$([\d,]+\.\d\d)/);
  const pageAmt = Number(m[1].replace(/,/g, ''));
  const body = (x) => JSON.parse(x.response.split('\n').slice(1).join('\n'));
  const tx = j.calls.filter((x) => /api\/taxes/.test(x.url)).map(body);
  const est = body(j.calls.filter((x) => /Estimate/.test(x.url)).pop());
  is(est.recommendedAmountOfSupport, pageAmt, id + ' page amount = response');
  assert.ok(readme.includes('| ' + id + ' |') && readme.includes('$' + pageAmt.toFixed(2)), id + ' in README');
  // "my" parent is "you"; custody NCP means the other parent has primary physical care (you pay)
  const plan = (hi) => (hi ? { single: hi[0], family: hi[1] } : null);
  const inp = { incY: c.my.gross, incO: c.other.gross, kids: c.kids, care: c.custody === 'NCP' ? 'O' : 'Y',
    nights: [0, 128, 148, 167][c.visit || 0], planY: plan(c.myHI), planO: plan(c.otherHI) };
  ['Y', 'O'].forEach((p) => { const o = c[p === 'Y' ? 'my' : 'other'];
    inp['union' + p] = o.union || 0; inp['lic' + p] = o.lic || 0; inp['hiOther' + p] = 2 * (o.hiOther || 0); inp['prior' + p] = o.prior || 0; inp['qadd' + p] = o.qadd || 0; });
  const r = calc(inp);
  // the estimator's tax step for each parent
  ['Y', 'O'].forEach((p, k) => {
    eq(r.p[p].fed, tx[k].federalTaxMonthly, `${id} ${p} federal`); eq(r.p[p].state, tx[k].stateTaxMonthly, `${id} ${p} Iowa`); eq(r.p[p].fica, tx[k].ficaTaxMonthly, `${id} ${p} FICA`);
  });
  is(r.support, est.recommendedAmountOfSupport, id + ' child support');
  is(r.cash, est.ncpCashMedicalSupport, id + ' cash medical support');
  const ncp = r.ncp;
  is(r.hiBy === ncp, est.ncpProvidesHealthInsurance, id + ' NCP insurance'); is(r.hiBy === r.cp, est.cpProvidesHealthInsurance, id + ' CP insurance');
  is(r.payer, ncp, id + ' the noncustodial parent pays');
  runs++;
});
is(runs, 51, '51 estimator runs read');
// F02: you $2,300, other $300,000, 1 child: the share of the $30,000 row is $36.71, and the estimator shows $50.00 (its text:
// amounts "will not go below $50 for one child, $75 for two children, or $100 for three or more children"); F01 ($150,000) $71.

// ---------- Derived examples (research/ia-data.json), worked by hand ----------
// IA-D1: joint physical care, $5,000 / $3,000, 2 children. Both head of household with 2 allowances (1 + 2/2).
// You: federal (60,000 - 24,150) = 35,850: 1,770 + 12% x 18,150 = 3,948 -> 329.00; Iowa (60,000 - 19,500) x 3.8% - 80 = 1,459
// -> 121.58; FICA 382.50; net 4,166.92. Other: 1,185 -> 98.75; 627 - 80 = 547 -> 45.58; 229.50; net 2,626.17.
// Combined 6,793.09 -> row 6751-6800, two children 1,906. Shares 61.3406% / 38.6594%. E 1,169.15 / 736.85; F x1.5; G x.5:
// 876.86 / 552.64. Offset 324.23 -> $324, you pay.
let r = calc({ incY: 5000, incO: 3000, kids: 2, care: 'joint' });
eq(r.p.Y.prelim, 4166.92, 'D1 your net'); eq(r.p.O.prelim, 2626.17, 'D1 other net'); is(r.sched.amount, 1906, 'D1 schedule');
eq(r.lineG.Y, 876.8634, 'D1 G you', 0.001); eq(r.lineG.O, 552.6366, 'D1 G other', 0.001); is(r.amount, 324, 'D1 $324'); is(r.payer, 'Y', 'D1 you pay');
r = calc({ incY: 3000, incO: 5000, kids: 2, care: 'joint' }); is(r.amount, 324, 'D1 swapped'); is(r.payer, 'O', 'D1 swapped payer');
// IA-D2: E01 ($4,000 / $3,000, 1 child, no insurance: support $629, cash medical $200) plus $600 child care. CP gross 3,000 is
// under $3,750, so no tax credit. a 7,200; d 600. g 3,088.17 - 629 = 2,459.17; h 2,626.17 + 2,459.17 = 5,085.34; i 48.3580%;
// j 290.15. o 4,000 - 298.33 - 107.50 - 306 = 3,288.17; p 1,644.085; t 1,644.085 - 0 - 200 - 629 = 815.09. Lesser: $290.15.
r = calc({ incY: 4000, incO: 3000, careCost: 600 });
is(r.support, 629, 'D2 support'); eq(r.careAdd, 290.15, 'D2 add-on'); eq(r.total, 919.15, 'D2 total'); is(r.cc.creditApplies, false, 'D2 no credit');
eq(r.cc.t, 815.085, 'D2 cap', 0.0001);
// Same with CP gross $5,000 (over $3,750): credit 25% x min(7,200, 3,000) = 750; d = 6,450 / 12 = 537.50.
r = calc({ incY: 4000, incO: 5000, careCost: 600 }); eq(r.cc.d, 537.5, 'credit applies at $5,000');
// IA-D3: you $0, other $3,000, 1 child, 200 overnights: Area A $50; 25% credit would leave 37.50, below the $50 floor -> $50.
r = calc({ incY: 0, incO: 3000, nights: 200 }); is(r.support, 50, 'D3 $50 floor'); is(r.area, 'A', 'D3 Area A'); is(r.cash, 0, 'D3 no cash medical in Area A');
// IA-D4: you $12,000 with 1 qualified additional dependent: 8% = 960 -> $800 cap. Taxes 1,941.17 / 411.50 / 918.00.
// Prelim 7,929.33; cash 5% x 12,000 = 600; adjusted 7,329.33 -> row 7301-7350 = 1,334, other parent $0 -> 100%.
r = calc({ incY: 12000, incO: 0, qaddY: 1 }); eq(r.p.Y.qadd, 800, 'D4 cap'); eq(r.p.Y.prelim, 7929.33, 'D4 prelim'); is(r.cash, 600, 'D4 cash'); is(r.support, 1334, 'D4 $1,334');
// IA-D5: entered taxes. You 5,000 - 500 - 150 - 382.50 = 3,967.50; cash 250; 3,717.50. Other 2,500 - 100 - 40 - 191.25 = 2,168.75.
// Combined 5,886.25 -> 5,886 -> row 5851-5900 two children 1,757 x 63.1557% = 1,109.64 -> $1,110.
r = calc({ incY: 5000, incO: 2500, kids: 2, taxMode: 'enter', fedY: 500, stateY: 150, ficaY: 382.5, fedO: 100, stateO: 40, ficaO: 191.25 });
is(r.cash, 250, 'D5 cash'); is(r.sched.amount, 1757, 'D5 row'); is(r.support, 1110, 'D5 $1,110');

// ---------- Edges the rule names ----------
// Visitation bands at the boundaries (E01 figures: G 629.05; line O = G - pct x G).
[[127, 629], [128, 535], [147, 535], [148, 503], [166, 503], [167, 472], [365, 472]].forEach(([nt, amt]) => is(calc({ incY: 4000, incO: 3000, nights: nt }).support, amt, nt + ' overnights'));
// SSI only (rule 9.4): $0.
r = calc({ incY: 900, incO: 3000, ssi: true }); is(r.amount, 0, 'SSI: zero'); is(r.payer, null, 'SSI: no payer');
// Both $0: Area A $50 (the schedule's minimum order).
r = calc({ incY: 0, incO: 0 }); is(r.support, 50, '0/0 -> $50'); is(r.share, null, '0/0: shares undefined');
r = calc({ incY: 0, incO: 0, kids: 3 }); is(r.support, 100, '0/0 three children -> $100');
// Deductions larger than income: net counts as $0 (Area A $50).
r = calc({ incY: 1000, incO: 3000, priorY: 5000 }); is(r.p.Y.prelim, 0, 'negative net -> 0'); is(r.support, 50, '-> $50');
// E14 ($35,000 / $10,000, 2 children) stays just under $30,000 combined after taxes and cash medical support.
r = calc({ incY: 35000, incO: 10000, kids: 2 }); is(r.above, false, 'E14 in the schedule'); is(r.support, 3717, 'E14 $3,717');
// Above $30,000 combined: rule 9.26 note 3, the court's discretion but not less than the $30,000 row (two children 5,078).
r = calc({ incY: 50000, incO: 10000, kids: 2 }); is(r.above, true, 'above $30,000'); is(r.sched.amount, 5078, 'top row two children');
// Joint care in Area A: no health insurance adjustment; low-income adjustment not used.
r = calc({ incY: 1200, incO: 6000, care: 'joint', planO: { single: 100, family: 200 } }); is(r.lineI.Y, 0, 'joint: Area A parent -> no insurance add-on');
// Child care add-on not in the shaded area (rule 9.11A(6)(d)) nor with joint care.
r = calc({ incY: 1700, incO: 2500, careCost: 500 }); is(r.careAdd, 0, 'shaded: no add-on'); is(r.careNo, 'shaded', 'reason');
r = calc({ incY: 5000, incO: 3000, care: 'joint', careCost: 500 }); is(r.careAdd, 0, 'joint: no add-on');
// Role swap: the same family whichever parent is "you" (E01 / E23).
const a = calc({ incY: 4000, incO: 3000, care: 'O', nights: 150, careCost: 400, planO: { single: 100, family: 240 } });
const b = calc({ incY: 3000, incO: 4000, care: 'Y', nights: 150, careCost: 400, planY: { single: 100, family: 240 } });
is(a.total, b.total, 'role swap total'); is(a.payer, 'Y', 'you pay'); is(b.payer, 'O', 'other pays');
// Missing income.
is(calc({ incY: '' }).error, 'income', 'blank income');
// Health insurance proration (rule 9.14(5)(b)(1)): family 600 - single 200 = 400, 4 people besides the parent, 1 child -> 100.
r = calc({ incY: 6000, incO: 3000, planY: { single: 200, family: 600, others: 4 } }); eq(r.p.Y.plan.portion, 100, 'proration');

// ---------- Review 12 ----------
// M1: joint care, both plans at reasonable cost with equal children's portions: the result must not depend on who is "you".
// You $5,000 / other $3,000, 1 child, both plans 250/100 (portion 150). Our convention: on a tie, the plan of the parent with the
// higher income share (here the $5,000 parent). The swapped entry must give the same amount with the mirrored payer.
const pl = { single: 100, family: 250 };
let j1 = calc({ incY: 5000, incO: 3000, care: 'joint', planY: pl, planO: pl }), j2 = calc({ incY: 3000, incO: 5000, care: 'joint', planY: pl, planO: pl });
is(j1.amount, j2.amount, 'joint equal plans: same amount both ways'); is(j1.payer === 'Y', j2.payer === 'O', 'joint equal plans: mirrored payer');
is(j1.hiBy, 'Y', 'tie -> higher income share (you)'); is(j2.hiBy, 'O', 'tie swapped -> the other parent'); is(j1.flags.includes('planTieShare'), true, 'flag');
// equal incomes and equal plans: both plans count half, the add-ons cancel, $0.
j1 = calc({ incY: 4000, incO: 4000, care: 'joint', planY: pl, planO: pl }); is(j1.hiBy, 'both', 'full tie'); is(j1.amount, 0, 'full tie -> $0');
// unequal portions: the lower one, both ways.
j1 = calc({ incY: 5000, incO: 3000, care: 'joint', planY: { single: 100, family: 260 }, planO: pl });
j2 = calc({ incY: 3000, incO: 5000, care: 'joint', planO: { single: 100, family: 260 }, planY: pl });
is(j1.hiBy, 'O', 'lower portion'); is(j1.amount, j2.amount, 'unequal plans swap amount'); is(j1.payer === 'Y', j2.payer === 'O', 'unequal plans swap payer');
// L4: SSI is not applied in joint care (flagged).
j1 = calc({ incY: 4000, incO: 3000, care: 'joint', ssi: true }); is(j1.flags.includes('ssiJoint'), true, 'SSI joint flag'); is(j1.amount, calc({ incY: 4000, incO: 3000, care: 'joint' }).amount, 'SSI ignored in joint');
// L5: the estimator's $50 / $75 floor outside the visitation credit (F02 above): line J 36.71 -> $50; two children -> $75.
r = calc({ incY: 2300, incO: 300000 }); is(r.support, 50, 'F02 floor'); is(r.flags.includes('cssFloor'), true, 'floor flag'); eq(r.belowFloor, 36.7053, 'F02 line J', 0.001);
r = calc({ incY: 2300, incO: 300000, kids: 2 }); is(r.support, 75, 'two children floor $75');
// L1: cash medical support above a $30,000 preliminary net income is flagged (5%, our reading): you $50,000 -> 2,500.
r = calc({ incY: 50000, incO: 10000 }); is(r.cash, 2500, 'cash medical 5% above the table'); is(r.flags.includes('cashAbove'), true, 'cashAbove flag');
// L3: 183 or more overnights in the basic method: flagged for one neutral sentence; still the 25% band of rule 9.9.
r = calc({ incY: 4000, incO: 3000, nights: 183 }); is(r.flags.includes('overHalf'), true, '183 flag'); is(r.support, 472, '183 -> 25% (E08 figure)');
is(calc({ incY: 4000, incO: 3000, nights: 182 }).flags.includes('overHalf'), false, '182: no flag');
// FICA uses the wage base from the data file.
is(D.payroll.ssWageBase, 184500, 'wage base $184,500');

console.log(`ok: ${n} checks passed`);
