// Ported from supportkept.com tests/sc.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// South Carolina calculator tests. Run: node tests/sc.test.js
// Sources (sources/south-carolina/): S.C. Code Ann. Regs. 114-4710 to 114-4750 (Code of Regulations Ch. 114 and State Register
// Vol. 48 No. 2, Doc. No. 5145, eff. Feb. 23, 2024, implementation date Jan. 1, 2024); the DSS booklet "South Carolina Child
// Support Guidelines, 2024 Edition" (Form 2819 updated 1/2024; Internet Archive copy of the official URL): the Schedule of Basic
// Support Obligations and Worksheets A (sole), B (split) and C (shared, with the overnight factors on its reverse).
// South Carolina publishes no numeric worked example in the regulation, the booklet or the DSS pages. The official checks are
// the schedule cells, the printed overnight factors, and the DSS online calculator (https://dss.sc.gov/child-support/calculator/),
// run by the overseer on 2026-11-11 (OVERSEER.md notes 53-55; it times out from this machine). Every other expected value is
// worked by hand in the comments, never taken from this code's output.
// Conventions where the guidelines are silent or only "encourage", following the DSS calculator (notes 53-55): the nearest
// schedule row ($25 past a row stays on it); income shares rounded to 0.1%; the headline is the full Worksheet A line 11 (the
// shaded-area cell shown beside it); the graduated band uses the regulation's ÷ 18. Our own: obligor = parent with fewer
// overnights; money lines to the cent, half-up.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const sc = require('../../dist/index.cjs').engine('sc');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = sc.data, S = D.schedule;
const row = inc => S.find(r => r[0] === inc);
const shade = inc => D.shaded[S.indexOf(row(inc))];

// ---------- The schedule (booklet pp. 17-36) ----------
is(S.length, 786, '786 rows: $750 to $40,000 by $50');
is(S[0].join(' '), '750 100 100 100 100 100 100', 'first row "750  100 100 100 100 100 100"');
is(S[785].join(' '), '40000 3183 4680 5458 6097 6706 7290', 'last row "40000  3183 4680 5458 6097 6706 7290"');
is(row(800).join(' '), '800 115 127 132 132 132 133', '"800  115 127 132 132 132 133"');
is(row(1300).join(' '), '1300 265 390 439 449 457 464', '"1300  265 390 439 449 457 464"');
is(row(1350).join(' '), '1350 300 410 463 478 489 499', '"1350  300 410 463 478 489 499"');
is(row(2700).join(' '), '2700 532 797 959 1071 1178 1281', '"2700  532 797 959 1071 1178 1281"');
is(row(38700).join(' '), '38700 3096 4553 5311 5932 6526 7093', '"38700  3096 4553 5311 5932 6526 7093"');
is(row(31350).join(' '), '31350 2607 3837 4480 5004 5504 5983', 'the row printed "+*1350" (between 31300 and 31400)');
is(row(10000)[1], 1159, '10000 row, 1 child: 1159'); is(row(11000)[2], 1826, '11000 row, 2 children: 1826');
// Shading (self-support reserve area): page 17, one block per column.
is(shade(1300), '111111', '1300 row all shaded'); is(shade(1350), '011111', '1350: one child no longer shaded');
is(shade(1550), '001111', '1550'); is(shade(1750), '000111', '1750'); is(shade(1850), '000011', '1850');
is(shade(2000), '000001', '2000'); is(shade(2050), '000001', '2050: six children still shaded'); is(shade(2100), '000000', '2100: none');
is(JSON.stringify(D.shadedTo), '{"1":1300,"2":1500,"3":1700,"4":1800,"5":1950,"6":2050}', 'last shaded row per column');
// Rule numbers (114-4710, 114-4720, 114-4730).
is(D.ssr, 1010.5, '"self support reserve of $1,010.50 per month"'); is(D.belowCombined, 750, '$750'); is(D.belowMin, 100, '$100');
is(D.top, 40000, '"up to $40,000 per month"'); is(D.sharedOver, 109, '"more than 109 overnights"'); is(D.sharedMultiplier, 1.5, '"multiplied by 1.5"');
is(D.otherPct, 0.75, '".75"'); is(D.careRate, 0.27, '".27"'); is(D.careCapOne, 68, '"$68.00 for one child"'); is(D.careCapTwo, 135, '"$135 for two or more"');
is(D.careThresholds.join(' '), '3200 4600 6000 6785 7650 8400', 'child care thresholds, one to six children');

// ---------- Worksheet C reverse: the printed overnight factors (official numbers) ----------
const printed = { 110: 0.0526, 111: 0.1053, 112: 0.1579, 113: 0.2105, 114: 0.2631, 115: 0.3158, 116: 0.3684, 117: 0.4211, 118: 0.4737,
  119: 0.5263, 120: 0.5789, 121: 0.6316, 122: 0.6842, 123: 0.7368, 124: 0.7895, 125: 0.8421, 126: 0.8947, 127: 0.9474, 128: 1.000 };
for (const k in printed) is(sc.factor(Number(k)), printed[k], 'factor ' + k);
is(sc.factor(109), null, 'no factor at 109');

// ---------- Lookup ----------
let s = sc.schedule(8010, 1); is(s.row, 8000, '8,010 -> nearest row 8000'); is(s.other.join(' '), '8050 ' + row(8050)[1], 'next higher row shown');
s = sc.schedule(8025, 1); is(s.row, 8000, '8,025 (exactly $25 past) stays on 8000'); s = sc.schedule(8025.01, 1); is(s.row, 8050, '8,025.01 -> 8050');
s = sc.schedule(8030, 1); is(s.row, 8050, '8,030 -> 8050'); is(s.other.join(' '), '8000 1035', 'row below shown');
s = sc.schedule(6120, 1); is(s.row, 6100, '6,120 -> 6100'); is(s.amount, 884, '6100 row: 884');
s = sc.schedule(6100, 1); is(s.amount, 884, 'on a row'); is(!!s.between, false, 'not between');
s = sc.schedule(750, 3); is(s.amount, 100, '$750 row'); s = sc.schedule(0, 2); is(s.amount, 100, '$0 -> first row'); is(s.shaded, true, 'first row shaded');
s = sc.schedule(1300, 1); is(s.shaded, true, '1300 row 1 child shaded'); s = sc.schedule(1325, 1); is(s.row, 1300, '1,325 -> 1300'); is(s.shaded, true, 'still shaded');
s = sc.schedule(1325.01, 1); is(s.row, 1350, '1,325.01 -> 1350'); is(s.shaded, false, '1350 not shaded');

// ---------- DSS online calculator runs, read from the saved result pages (official expected values) ----------
// sources/south-carolina/dss-calculator-runs-2026-11-11/: the result pages of https://dss.sc.gov/child-support/calculator/ saved
// by the overseer's reviewer on 2026-11-11 (OVERSEER.md notes 53-55 and 58), with the inputs in that folder's README. Each
// expected amount and payer is read from the page itself (the result panel: "Father" / "$391.38"); the README's figure must agree.
// Father = "you" (the paying parent in every run); Custody 'Mother' = Worksheet A (0 overnights with the father), 'Shared' =
// Worksheet C with the father's overnights, 'Split' = Worksheet B with Fk children living with the father.
const DSS = require('../fixtures/sc-dss-calculator-runs.json');
const runs = DSS.runs;
is(runs.length, 20, '20 saved DSS runs');
function ours(inp) {
  const i = { incA: inp.F, incB: inp.M, kids: inp.n, nights: 0 };
  if (inp.Custody === 'Shared') i.nights = inp.Fn;
  if (inp.Custody === 'Split') { i.plan = 'split'; i.kidsA = inp.Fk; }
  const x = inp.extra || {};
  if (x['#Mother_ActualChildCarePaidMonthly']) { i.care = x['#Mother_ActualChildCarePaidMonthly']; i.careBy = 'B'; i.careKids = x['#Mother_ChildrenInChildCare']; }
  if (x['#Father_HealthInsurancePremium']) { i.health = x['#Father_HealthInsurancePremium']; i.healthBy = 'A'; }
  return sc.calc(i);
}
function dssPage(id) { return DSS.pages[id]; }
// Where we still differ from the DSS tool, and why (stated on the page or in sources/south-carolina/README.md):
//  - S4, S13, S14, S5 (110, 115, 120, 127 overnights): our ÷ 18 figures are 638.86, 591.64, 532.61, 430.13, i.e. 2-14 cents
//    above DSS, growing with the factor; DSS's Worksheet C comes out about 14 cents lower and we could not find the step.
//  - S15 (109 overnights): DSS $506.53 with "Shared Custody" picked; the regulation's shared custody needs "more than 109", so we
//    use Worksheet A: 1035 x 62.5% = 646.875 -> $646.88.
//  - S7 (128): DSS $413.45 (its ÷ 18 run past 127, 19/18); the regulation's graduated rule stops below 128, so full Worksheet C:
//    8A 970.31, 11A x 128/365 = 340.27, 12A 630.04; 8B 582.19, 11B x 237/365 = 378.02, 12B 204.17; 630.04 - 204.17 = $425.87.
//  - S16 (split): DSS $391.38. Ours: your column 10 = .75 x 719 = 539.25, 11 = 3460.75, 14 = 6460.75 -> 6450 row 2 ch. 1349,
//    19 = 1349 x 3460.75/6460.75 = 722.60; other 10 = .75 x 877 = 657.75, 11 = 2342.25, 14 = 6342.25 -> 6350 row 1 ch. 897,
//    19 = 897 x 2342.25/6342.25 = 331.27; 722.60 - 331.27 = $391.33 (line 15 rounded to 0.1% would give 392.07): 5 cents apart.
//  - S10 (father $1,200, mother $600, 1 child): the DSS page shows no result panel and no message. Ours: 1800 row 377 x 66.7% =
//    251.459 -> $251.46, with the shaded cell (1200 row, 239) on its own line.
let r;
const DIFF = { S4: 0.03, S13: 0.06, S14: 0.10, S5: 0.15, S16: 0.06 };
const OURS = { S15: 646.88, S7: 425.87, S16: 391.33, S10: 251.46 };
runs.forEach(run => {
  const pg = dssPage(run.id), r = ours(run.inp);
  if (run.id === 'S10') {
    is(pg.hasPanel, false, 'S10: DSS shows no amount'); is(run.readme, '(no amount shown)', 'S10 README');
    is(r.payer, 'A', 'S10 ours: you pay'); eq(r.amount, OURS.S10, 'S10 ours $251.46'); eq(r.a.ssrAmount, 239, 'S10 shaded cell shown'); return;
  }
  is(pg.results.length, 1, run.id + ': one result on the DSS page');
  const d = pg.results[0];
  is(d.who, 'Father', run.id + ': DSS payer Father'); eq(Number(run.readme.replace(/[$,]/g, '')), d.amount, run.id + ': README figure = page figure');
  is(r.payer, 'A', run.id + ': we name you (the father) as paying');
  if (run.id === 'S15' || run.id === 'S7') { eq(r.amount, OURS[run.id], run.id + ': ours (regulation), DSS ' + d.amount); n++; assert.ok(Math.abs(r.amount - d.amount) > 1, run.id + ' differs from DSS on purpose'); return; }
  if (OURS[run.id]) eq(r.amount, OURS[run.id], run.id + ': ours');
  eq(r.amount, d.amount, run.id + ': DSS ' + d.amount, DIFF[run.id] || 0.005);
});
// The shaded cell is shown beside the DSS figure: S1 (1300 alone, 1 child) 265; SC-D3 (1200 alone) 239.
r = ours(runs.find(x => x.id === 'S1').inp); is(r.a.ssr, true, 'S1 shaded'); eq(r.a.ssrAmount, 265, 'S1 shaded cell 265');
r = ours(runs.find(x => x.id === 'SC-D3').inp); eq(r.a.ssrAmount, 239, 'SC-D3 shaded cell 239');
s = sc.schedule(40000, 6); is(s.amount, 7290, '$40,000 in the schedule'); is(!!s.above, false, 'not above');
s = sc.schedule(40000.01, 1); is(s.above, true, 'above $40,000'); is(s.amount, 3183, 'top row as reference');
is(sc.schedule(5000, 9).amount, row(5000)[6], 'more than six children -> six-children column');

// ---------- SC-D1 (page example and form defaults): Worksheet A ----------
// You $6,000, 70 nights; other parent $5,000 (295 nights, primary residential); 2 children. Child care $500 paid by the other
// parent: 5,000 > 4,600 (two children) -> credit = lesser of .27 x 500 = 135 and $135 = 135 -> line 6c 365. Insurance $200 paid by you.
// Line 4C 11,000; line 5: 11000 row, 2 children = 1826; 6C = 565; 7 = 2391; 8: 6/11 = 54.55% -> 54.5%; 9 = 2391 x .545 = 1303.095
// -> 1303.10; 10 = 200; 11 = 1103.10. DSS online calculator, run by the overseer 2026-11-11 (OVERSEER.md note 55): $1,103.10.
const D1 = { incA: 6000, incB: 5000, kids: 2, plan: 'time', nights: 70, care: 500, careBy: 'B', careKids: 2, health: 200, healthBy: 'A' };
r = sc.calc(D1);
is(r.mode, 'A', 'D1 Worksheet A'); is(r.obligor, 'A', 'D1 you are obligated'); eq(r.care.credit, 135, 'D1 care credit'); eq(r.care.adjusted, 365, 'D1 line 6c');
eq(r.a.line5, 1826, 'D1 line 5'); eq(r.a.line7, 2391, 'D1 line 7'); eq(r.share.A, 0.545, 'D1 share 54.5%'); eq(r.a.line9.A, 1303.10, 'D1 line 9'); eq(r.a.line11, 1103.10, 'D1 line 11');
is(r.payer, 'A', 'D1 you pay'); eq(r.amount, 1103.10, 'D1 $1,103.10 (DSS, note 55)');
// Same, child care paid by you (not the primary residential parent): no simulated credit.
// line 7 = 1826 + 700 = 2526 (care 500 + insurance 200 both by you); 9 = 2526 x .545 = 1376.67; 11 = 1376.67 - 700 = 676.67.
r = sc.calc(Object.assign({}, D1, { careBy: 'A' })); eq(r.care.credit, 0, 'care by the paying parent: no credit'); eq(r.amount, 676.67, 'care by you: $676.67');
// Threshold "exceeds": other parent at exactly 4,600 -> no credit; at 4,600.01 -> 400 x .27 = 108 < 135 -> 292.
r = sc.calc({ incA: 6000, incB: 4600, kids: 2, nights: 0, care: 400, careBy: 'B', careKids: 2 }); eq(r.care.adjusted, 400, 'at $4,600: not above the threshold');
r = sc.calc({ incA: 6000, incB: 4600.01, kids: 2, nights: 0, care: 400, careBy: 'B', careKids: 2 }); eq(r.care.adjusted, 292, 'above $4,600: 400 - 108');
// One child in care: cap $68. 1 child, other 3,300 > 3,200: 200 x .27 = 54 < 68 -> 146; 1,000 x .27 = 270 -> 68 -> 932.
r = sc.calc({ incA: 6000, incB: 3300, kids: 1, nights: 0, care: 200, careBy: 'B', careKids: 1 }); eq(r.care.adjusted, 146, 'one child: 200 - 54');
r = sc.calc({ incA: 6000, incB: 3300, kids: 1, nights: 0, care: 1000, careBy: 'B', careKids: 1 }); eq(r.care.adjusted, 932, 'one child: cap $68');
r = sc.calc({ incA: 6000, incB: 3300, kids: 1, nights: 0, care: 1000, careBy: 'B', careKids: 2 }); eq(r.care.adjusted, 932, 'one child in the order: never "two or more in care"');

// SC-D2: between rows. You $4,120 (0 nights), other $2,000, 1 child: 6,120 -> nearest row 6100 (884); share 67.32% -> 67.3%;
// 884 x .673 = 594.932 -> 594.93.
r = sc.calc({ incA: 4120, incB: 2000, kids: 1, nights: 0 }); eq(r.a.line5, 884, 'D2 line 5'); is(r.sched.between, true, 'D2 between'); eq(r.amount, 594.93, 'D2 $594.93');

// SC-D3 is the DSS run above ($211.35, shaded cell 239 shown beside it). Add-ons stay in the headline: with insurance $150
// paid by the other parent: line 7 = 739 + 150 = 889; 9 = 889 x .286 = 254.254 -> 254.25; you pay 254.25.
r = sc.calc({ incA: 1200, incB: 3000, kids: 1, nights: 0, health: 150, healthBy: 'B' }); eq(r.amount, 254.25, 'D3 with add-ons $254.25'); eq(r.a.ssrAmount, 239, 'D3 cell still shown');
// SC-D3b/c: $1,300 alone -> 1300 row 265 (shaded, 100% share: same figure); $1,320 -> nearest row 1300 -> 265.
r = sc.calc({ incA: 1300, incB: 0, kids: 1, nights: 0 }); is(r.a.ssr, true, 'D3b shaded'); eq(r.amount, 265, 'D3b $265');
r = sc.calc({ incA: 1340, incB: 0, kids: 1, nights: 0 }); is(!!r.a.ssr, false, '1,340 -> 1350 not shaded'); eq(r.amount, 300, '1,340: $300');
// Six children: 2,050 shaded (990), 2,100 not (1025, 100% share).
r = sc.calc({ incA: 2050, incB: 0, kids: 6, nights: 0 }); is(r.a.ssr, true, '6 children at 2,050 shaded'); eq(r.amount, 990, '$990');
r = sc.calc({ incA: 2100, incB: 0, kids: 6, nights: 0 }); is(!!r.a.ssr, false, '6 children at 2,100 not shaded'); eq(r.amount, 1025, '$1,025');

// ---------- Worksheet C ----------
// SC-D4: you $6,000 (150 nights), other $4,000 (215), 1 child. Line 6: 1159; 7 = 1738.50; 8: 1043.10 / 695.40;
// 11: 1043.10 x 150/365 = 428.67 / 695.40 x 215/365 = 409.62; 12: 614.43 / 285.78; 13 = 328.65 you; 18 = 328.65.
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 150 });
is(r.mode, 'C', 'D4 Worksheet C'); eq(r.c.line7, 1738.5, 'D4 line 7'); eq(r.c.line11.A, 428.67, 'D4 11 you'); eq(r.c.line11.B, 409.62, 'D4 11 other');
eq(r.c.line13.A, 328.65, 'D4 line 13'); is(r.payer, 'A', 'D4 you pay'); eq(r.amount, 328.65, 'D4 $328.65');
// 128 nights: full Worksheet C. 11A = 1043.10 x 128/365 = 365.80 (12A 677.30); 11B = 695.40 x 237/365 = 451.53 (12B 243.87); 433.43.
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 128 }); is(r.mode, 'C', '128 nights: Worksheet C'); eq(r.amount, 433.43, '128: $433.43');
// 182 nights: 11A = 520.12, 12A = 522.98; 11B = 695.40 x 183/365 = 348.65, 12B = 346.75; 176.23.
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 182 }); eq(r.amount, 176.23, '182: $176.23');
// SC-D7: with add-ons. You $3,000 (140), other $5,000 (225), 2 children; care $600 paid by the other parent (more overnights,
// 5,000 > 4,600 -> 600 - 135 = 465); insurance $250 by you. 6: 8000 row 1534; 7: 2301; 8: 862.88 / 1438.13;
// 11: 330.97 / 886.52; 12: 531.91 / 551.61; 13: other 19.70. 14C = 715; 15: 268.13 / 446.88; 16: you 18.13, other 0;
// 17: 18.13 / 19.70; 18: other parent pays 1.57.
r = sc.calc({ incA: 3000, incB: 5000, kids: 2, nights: 140, care: 600, careBy: 'B', careKids: 2, health: 250, healthBy: 'A' });
eq(r.care.adjusted, 465, 'D7 care'); eq(r.c.line13.B, 19.7, 'D7 13 other'); eq(r.c.line16.A, 18.13, 'D7 16 you'); eq(r.c.line16.B, 0, 'D7 16 other (negative -> 0)');
is(r.payer, 'B', 'D7 other pays'); eq(r.amount, 1.57, 'D7 $1.57');

// ---------- Graduated (110-127 overnights): Worksheet A - (A - C) x (overnights - 109) / 18 (Reg. 114-4730 A.3, as DSS) ----------
// SC-D5: 114 nights, $6,000 / $4,000, 1 child. A = 1159 x .6 = 695.40. C: 11A 1043.10 x 114/365 = 325.79, 12A 717.31;
// 11B 695.40 x 251/365 = 478.21, 12B 217.19; 18 = 500.12. Diff 195.28 x 5/18 = 54.24; 695.40 - 54.24 = 641.16.
// Printed factor (0.2631): 195.28 x 0.2631 = 51.38 -> 644.02 (shown in the note).
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 114 });
is(r.mode, 'grad', 'D5 graduated'); eq(r.a.line11, 695.4, 'D5 A'); eq(r.c.signed, 500.12, 'D5 C'); eq(r.diff, 195.28, 'D5 diff'); is(r.factor, 0.2631, 'D5 printed factor');
eq(r.gradAdj, 54.24, 'D5 adjustment'); is(r.payer, 'A', 'D5 you pay'); eq(r.amount, 641.16, 'D5 $641.16'); eq(r.gradPrinted.amount, 644.02, 'D5 printed-factor figure');
// 109 nights: Worksheet A, 695.40. 110: C 519.17, diff 176.23 x 1/18 = 9.79 -> 685.61. 127: C 438.20, diff 257.20 x 18/18 -> 438.20.
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 109 }); is(r.mode, 'A', '109: Worksheet A'); eq(r.amount, 695.4, '109: $695.40');
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 110 }); is(r.mode, 'grad', '110: graduated'); eq(r.amount, 685.61, '110: $685.61');
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 127 }); is(r.mode, 'grad', '127: graduated'); eq(r.amount, 438.2, '127: $438.20');
// The other parent in the band: you $4,000 with 250 nights, other $6,000 with 115. Obligor = other parent. A = 695.40;
// C: 12A 219.10, 12B 714.45 -> other parent 495.35; diff 200.05 x 6/18 = 66.68 -> other parent pays 628.72.
r = sc.calc({ incA: 4000, incB: 6000, kids: 1, nights: 250 }); is(r.obligor, 'B', 'other parent obligated'); is(r.payer, 'B', 'other parent pays'); eq(r.amount, 628.72, '115 (other): $628.72');
// Sign flip ("Otherwise ... the other parent"): you $2,000 with 120 nights, other $8,000 with 245, 1 child. A: 1159 x .2 = 231.80.
// C: 12A 233.39, 12B 457.25 -> the other parent pays 223.86, signed -223.86. Diff 231.80 + 223.86 = 455.66 x 11/18 = 278.46;
// 231.80 - 278.46 = -46.66 -> the other parent pays $46.66.
r = sc.calc({ incA: 2000, incB: 8000, kids: 1, nights: 120 }); eq(r.c.signed, -223.86, 'flip C signed'); is(r.payer, 'B', 'flip: other parent pays'); eq(r.amount, 46.66, 'flip $46.66');

// Graduated band, payer in a shaded cell: you $1,000 with 115 nights, other $6,000, 2 children. Shares 14.29% -> 14.3%, 85.7%.
// Worksheet A line 11 (headline basis): 7000 row 1421 x .143 = 203.20 (the shaded cell, 1000 row 2 ch. = 235, shown beside it).
// Worksheet C: line 7 = 2131.50; 8: 304.80 / 1826.70; 11A = 304.80 x 115/365 = 96.03, 12A = 208.77; 11B = 1826.70 x 250/365 =
// 1251.16, 12B = 575.54; the other parent pays 366.77 -> signed -366.77. Diff 203.20 + 366.77 = 569.97 x 6/18 = 189.99;
// 203.20 - 189.99 = 13.21, you pay.
r = sc.calc({ incA: 1000, incB: 6000, kids: 2, nights: 115 });
is(r.mode, 'grad', 'grad+shaded mode'); is(r.a.ssr, true, 'grad+shaded: shaded'); eq(r.a.signed, 203.2, 'grad+shaded A = line 11 203.20'); eq(r.a.ssrAmount, 235, 'grad+shaded cell 235');
eq(r.c.signed, -366.77, 'grad+shaded C signed'); eq(r.gradAdj, 189.99, 'grad+shaded adjustment'); is(r.payer, 'A', 'grad+shaded you pay'); eq(r.amount, 13.21, 'grad+shaded $13.21');
// Worksheet C payer in a shaded cell (review 10, L2): you $1,300 with 150 nights, other $900, 1 child. Your $1,300 alone,
// 1 child = 1300 row, shaded -> flagged (Worksheet C itself has no shaded-area step).
r = sc.calc({ incA: 1300, incB: 900, kids: 1, nights: 150 }); is(r.mode, 'C', 'C shaded: Worksheet C'); is(r.payer, 'A', 'C shaded: you pay'); is(r.cShaded, true, 'C shaded flagged');
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 150 }); is(!!r.cShaded, false, 'D4 not shaded');

// ---------- Worksheet B (split) ----------
// SC-D6: you $5,000 with 1 child, other $3,000 with 1 child. Your column: 10 = .75 x 814 = 610.50; 11 = 4389.50; 13 = 3000;
// 14 = 7389.50 -> 7400 row 993; 19 = 993 x 4389.50/7389.50 = 589.86. Other: 10 = .75 x 580 = 435; 11 = 2565; 13 = 5000;
// 14 = 7565 -> nearest row 7550 (1003); 19 = 1003 x 2565/7565 = 340.08. 22: you pay 249.78.
r = sc.calc({ incA: 5000, incB: 3000, kids: 2, plan: 'split', kidsA: 1 });
eq(r.b.A.line10, 610.5, 'D6 10 you'); eq(r.b.A.line16, 993, 'D6 16 you'); eq(r.b.A.line19, 589.86, 'D6 19 you'); eq(r.b.B.line16, 1003, 'D6 16 other'); eq(r.b.B.line19, 340.08, 'D6 19 other');
is(r.payer, 'A', 'D6 you pay'); eq(r.amount, 249.78, 'D6 $249.78');
// SC-D6b: you $4,000 with 2 children and 1 other child at home; other $6,000 with 1 child; care $400 by you (4,000 not above
// 4,600 for your two children: no credit); insurance $300 by the other parent. Your column: 10 = .75 x 1310 (4000, 3 ch.) = 982.50;
// 11 = 3017.50; 13 = 6000; 14 = 9017.50 -> 9000 row 1 child 1093; 18 = 1793; 19 = 1793 x 3017.50/9017.50 = 599.99; 21 = 199.99.
// Other: 10 = .75 x 878 = 658.50; 11 = 5341.50; 12 = .75 x 719 = 539.25; 13 = 3460.75; 14 = 8802.25 -> 8800 row 2 ch. 1603;
// 18 = 2303; 19 = 2303 x 5341.50/8802.25 = 1397.54; 21 = 1097.54. Other parent pays 897.55.
r = sc.calc({ incA: 4000, incB: 6000, kids: 3, plan: 'split', kidsA: 2, otherA: 1, care: 400, careBy: 'A', careKids: 2, health: 300, healthBy: 'B' });
eq(r.care.adjusted, 400, 'D6b no care credit'); eq(r.b.A.line10, 982.5, 'D6b 10 you'); eq(r.b.B.line12, 539.25, 'D6b 12 other');
eq(r.b.A.line21, 199.99, 'D6b 21 you'); eq(r.b.B.line21, 1097.54, 'D6b 21 other'); is(r.payer, 'B', 'D6b other pays'); eq(r.amount, 897.55, 'D6b $897.55');
r = sc.calc({ incA: 5000, incB: 3000, kids: 1, plan: 'split', kidsA: 1 }); is(r.error, 'splitKids', 'split needs two or more children');
is(!!sc.calc({ incA: 5000, incB: 3000, kids: 2, plan: 'split', kidsA: 1 }).bShaded, false, 'D6: nobody in the shaded area');
// Split with a line 14 under $750 (first row): you $700 with 2 children, other $100 with 1 (3 children; combined 800).
// Your column: 10 = .75 x 100 (first row, 2 ch.) = 75; 11 = 625; 13 = 100; 14 = 725 -> first row, 1 child = 100;
// 19 = 100 x 625/725 = 86.21. Other column: 10 = .75 x 100 = 75; 11 = 25; 13 = 700; 14 = 725 -> first row, 2 ch. = 100;
// 19 = 100 x 25/725 = 3.45. You pay 86.21 - 3.45 = 82.76.
r = sc.calc({ incA: 700, incB: 100, kids: 3, plan: 'split', kidsA: 2 });
eq(r.b.A.line14, 725, 'split first row: 14 you'); is(r.b.A.sched16.first, true, 'split: first row used'); eq(r.b.A.line19, 86.21, 'split 19 you'); eq(r.b.B.line19, 3.45, 'split 19 other');
is(r.payer, 'A', 'split first row: you pay'); eq(r.amount, 82.76, 'split first row $82.76'); is(r.bShaded, true, 'split: shaded flagged');
// Split child care: one child lives with the other parent, who pays $500 of care earning $6,000. Threshold for 1 child
// $3,200 -> credit; "2 or more in care" can't exceed the 1 child in that home -> cap $68 -> 432.
r = sc.calc({ incA: 5000, incB: 6000, kids: 2, plan: 'split', kidsA: 1, care: 500, careBy: 'B', careKids: 2 });
eq(r.care.credit, 68, 'split care: cap for 1 child'); eq(r.care.adjusted, 432, 'split care: 500 - 68');

// ---------- Low and high income, zero incomes ----------
// SC-D8: combined 700 < 750 -> case by case, ordinarily at least $100; the parent with fewer overnights named.
r = sc.calc({ incA: 500, incB: 200, kids: 1, nights: 0 }); is(r.below, true, 'D8 below $750'); eq(r.amount, 100, 'D8 $100'); is(r.payer, 'A', 'D8 you');
r = sc.calc({ incA: 749.99, incB: 0, kids: 1, nights: 0 }); is(r.below, true, '$749.99 below');
r = sc.calc({ incA: 750, incB: 0, kids: 1, nights: 0 }); is(!!r.below, false, '$750 in the schedule'); eq(r.amount, 100, '$750 row');
r = sc.calc({ incA: 0, incB: 0, kids: 2, nights: 300 }); is(r.below, true, '0/0 below'); is(r.share, null, '0/0 shares undefined'); is(r.payer, 'B', '0/0: fewer overnights = other parent'); eq(r.amount, 100, '0/0 $100');
r = sc.calc({ incA: 0, incB: 0, kids: 2, plan: 'split', kidsA: 1 }); is(r.below, true, 'split 0/0 below'); eq(r.amount, 100, 'split below: the $100 floor'); is(r.payer, null, 'split below: no payer named');
// Both parents above 109 overnights (182 / 183) and combined under $750: the $100 floor, no payer named (our convention).
r = sc.calc({ incA: 300, incB: 300, kids: 1, nights: 182 }); is(r.below, true, '182 nights below $750'); eq(r.amount, 100, '182: $100'); is(r.payer, null, '182: no payer named');
// SC-D9: obligor $0, other $4,000: full Worksheet A, your share 0% -> $0 (the shaded first-row cell, $100, shown beside it).
r = sc.calc({ incA: 0, incB: 4000, kids: 1, nights: 0 }); is(r.a.ssr, true, 'D9 first row shaded'); eq(r.a.ssrAmount, 100, 'D9 cell $100'); eq(r.amount, 0, 'D9 $0');
// Custodial parent $0: you $4,000 -> 4000 row 719, 100%.
r = sc.calc({ incA: 4000, incB: 0, kids: 1, nights: 0 }); eq(r.amount, 719, 'custodian $0: $719');
// SC-D10: $45,000 / $5,000, 1 child: top row 3183 x .9 = 2864.70 (reference).
r = sc.calc({ incA: 45000, incB: 5000, kids: 1, nights: 0 }); is(r.above, true, 'D10 above'); eq(r.amount, 2864.7, 'D10 $2,864.70');
r = sc.calc({ incA: 40000, incB: 0, kids: 6, nights: 0 }); is(r.above, false, '$40,000 not above'); eq(r.amount, 7290, '$40,000 six children');

// ---------- Adjustments ----------
// SC-D11: you $5,000 with 1 other child at home, pay $500 alimony in this action; other $2,000, 1 child.
// Credit .75 x 814 = 610.50; line 4: 3889.50 / 2500; 4C 6389.50 -> 6400 row 900; share 60.87% -> 60.9%; 900 x .609 = 548.10.
r = sc.calc({ incA: 5000, incB: 2000, kids: 1, nights: 0, otherA: 1, alimCase: 500, alimCaseBy: 'A' });
eq(r.line3b.A, 610.5, 'D11 credit'); eq(r.line4.A, 3889.5, 'D11 line 4 you'); eq(r.line4.B, 2500, 'D11 line 4 other'); eq(r.amount, 548.1, 'D11 $548.10');
// Prior support paid: you $5,000 paying $1,000 under an earlier order, other $1,000, 1 child: 4C 5000 -> 814; x 4000/5000 = 651.20.
r = sc.calc({ incA: 5000, incB: 1000, kids: 1, nights: 0, priorA: 1000 }); eq(r.amount, 651.2, 'prior order deducted: $651.20');
// Deductions larger than income: line 4 = 0 (flag), and that parent's share is 0.
r = sc.calc({ incA: 1000, incB: 4000, kids: 1, nights: 365, priorB: 5000 }); is(r.flags.indexOf('negativeB') >= 0, true, 'negative line 4 flagged'); eq(r.line4.B, 0, 'line 4 floored');
// SC-D12: insurance $1,000 paid by the obligor: line 11 = 939 - 1000 = -61 -> $0.
r = sc.calc({ incA: 3000, incB: 3000, kids: 1, nights: 0, health: 1000, healthBy: 'A' }); eq(r.a.line11, -61, 'D12 line 11'); is(r.negative11, true, 'D12 flagged'); eq(r.amount, 0, 'D12 $0'); is(r.payer, null, 'D12 nobody pays');

// ---------- Inputs ----------
is(sc.calc({ incA: '', incB: 3000, kids: 1, nights: 0 }).error, 'income', 'blank income');
is(sc.calc({ incA: 3000, incB: 3000, kids: 1, nights: '' }).error, 'nights', 'blank overnights');
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 365 }); is(r.obligor, 'B', '365 with you: the other parent is obligated'); eq(r.amount, 463.6, '365: 1159 x .4 = 463.60');
r = sc.calc({ incA: 6000, incB: 4000, kids: 1, nights: 400 }); eq(r.nights.A, 365, 'overnights clamped to 365');

// Page lede and FAQs (2026-11-25): $6,000 / $5,000, no add-ons. Schedule row $11,000 (2024 booklet): 1 child 1238, 2 children 1826.
// Sole (0 overnights with you): 2 children 1826 x .545 = 995.17; 1 child 1238 x .545 = 674.71.
r = sc.calc({ incA: 6000, incB: 5000, kids: 2, nights: 0 }); eq(r.amount, 995.17, 'lede: two children $995.17'); is(r.payer, 'A', 'lede: $6,000 parent pays');
r = sc.calc({ incA: 6000, incB: 5000, kids: 1, nights: 0 }); eq(r.amount, 674.71, 'FAQ one child $674.71');
// 50/50 FAQ, Worksheet C: 182 nights with you. 1826 x 1.5 = 2739; you 2739 x .545 = 1492.755 -> 1492.76 x 183/365 = 748.42;
// other 2739 x .455 = 1246.245 -> 1246.25 x 182/365 = 621.42 (line 12); 748.42 - 621.42 = 127.00.
r = sc.calc({ incA: 6000, incB: 5000, kids: 2, nights: 182 }); is(r.mode, 'C', 'FAQ 50/50 Worksheet C'); eq(r.c.line12.A, 748.42, 'FAQ 50/50 line 12A');
eq(r.c.line12.B, 621.42, 'FAQ 50/50 line 12B'); eq(r.amount, 127, 'FAQ 50/50 $127.00'); is(r.payer, 'A', 'FAQ 50/50 $6,000 parent pays');
console.log('ok: ' + n + ' checks passed');
