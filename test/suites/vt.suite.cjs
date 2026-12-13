// Ported from supportkept.com tests/vt.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Vermont calculator tests. Run: node tests/vt.test.js
// Sources (sources/vermont/, see its README): 15 V.S.A. sections 650-669 (Vermont Statutes Online, "include the actions of
// the 2025 session", Internet Archive capture 20260809021350 of legislature.vermont.gov, which doesn't connect from here);
// the Office of Child Support's tables revised January 2, 2024 (yellow Sole or Split Custody and pink Shared Custody tax
// conversion tables, blue Table of Intact Family Expenditures), its worksheet instructions (yellow, pink, green pages), the
// Partial Shared Costs Table (last page of the 2020 pink table; the 2024 PDF doesn't reprint it) and the Reference Sheet
// effective January 1, 2026, all from Internet Archive captures of the official outside.vermont.gov addresses (403 here);
// the self-support reserve ($1,596 from 2026-02-02) from the Office's online calculator, read live on 2026-11-15.
// Official examples: (1) the Office's 2023 review of the tables ("Economic Basis of Updated Child Support Tables for
// Vermont", pp. 2-3), on the tables in force before 2024: each parent $324.99 a month, one child, "$429" and "$308"
// after tax, "$737" combined, "58%" and "42%", "$165", "42% of $165, which is $69 per month"; (2) 43 runs of the Office's
// online calculator (sources/vermont/official-calculator-runs/, 2026-11-15): 35 are reproduced to the cent; eight differ
// on purpose, where the calculator gives no figure (above its tables, fractions of a cent), doesn't apply its own
// instructions or the statute (exactly 25%, the $50 minimum, the 657(c) comparison), or keeps a negative available
// income (V42, V43: we count it as $0 and show its figure); their expected values are worked by hand below. Every other expected value is worked by hand in the comments from the table cells quoted there.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vt = require('../../dist/index.cjs').engine('vt');
const full = require('../fixtures/tools-data/vt.json');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = vt.data;
const DATE = new Date('2026-11-15T12:00:00Z');
const calc = (o) => vt.calc(Object.assign({ kids: 1, nightsY: 0, incY: 0, incO: 0, date: DATE }, o));
const rowAt = (t, x) => JSON.stringify(vt.find(D[t], x).row);

// ---------- The tables (cells as printed, R 1/2/2024) ----------
is(D.sole.length, 601, 'yellow: 0.00-0.00, 1.00-74.99, then $50 rows to 30,024.99');
is(D.shared.length, 601, 'pink: same rows'); is(D.intact.length, 588, 'blue: 625.00-674.99 to 29,975.00-30,024.99');
is(rowAt('sole', 5000), '[4975,5024.99,4284,4451,4617,4784,4951,5117,4001]', '"4975.00 - 5024.99 4284 4451 4617 4784 4951 5117 4001"');
is(rowAt('sole', 3000), '[2975,3024.99,2882,3233,3487,3532,3532,3532,2490]', '"2975.00 - 3024.99 2882 3233 3487 3532 3532 3532 2490"');
is(rowAt('sole', 30024.99), '[29975,30024.99,19105,19105,19105,19105,19272,19439,18734]', 'yellow last row');
is(rowAt('shared', 5000), '[4975,5024.99,4201,4284,4367,4451,4534,4617]', 'pink "4975.00 - 5024.99 4201 4284 4367 4451 4534 4617"');
is(rowAt('intact', 6883), '[6875,6924.99,1268,1884,2222,2481,2730,2967]', 'blue "6875.00 - 6924.99 1268 1884 2222 2481 2730 2967"');
is(rowAt('intact', 625), '[625,674.99,150,228,276,308,339,368]', 'blue first row "625.00 - 674.99 150 228 276 308 339 368"');
is(rowAt('intact', 30024.99), '[29975,30024.99,3687,5550,6361,7106,7816,8496]', 'blue last row');
is(vt.find(D.intact, 624.99).below, true, 'below the blue table');
is(vt.find(D.sole, 30025).above, true, 'above the yellow table');
// rows by whole cents: 74.995 is in the 1.00-74.99 row, not lost between rows
is(vt.find(D.sole, 74.995).row[0], 1, '74.995 -> the 1.00-74.99 row');
is(vt.find(D.sole, 0.5).row[0], 0, '0.50 -> the 0.00 row (after-tax $0)');
is(JSON.stringify(D.partial), '[[25,26,0.1],[26,27,0.08],[27,28,0.06],[28,29,0.04],[29,30,0.02]]', 'Partial Shared Costs Table');
is(vt.partialPct(25), 0.1, '"25% or more, but less than 26% .10"'); is(vt.partialPct(29.99), 0.02, '"29% or more, but less than 30% .02"');
is(vt.partialPct(30), 0, '30%: no factor');
is(D.sharedFactor, 1.5, '657(a) "increased by 50 percent"'); is(D.sharedMinimum, 50, 'pink line 18 note "$50.00"');
is(vt.ssrFor(DATE).amount, 1596, 'reserve $1,596 = 120% x $15,960 / 12, from 2026-02-02');
eq(15960 * 1.2 / 12, 1596, '653(7) 120 percent of the 2026 poverty guideline');
is(D.fica, 0.0765, 'reference sheet FICA'); is(D.maxFicaWages, 15375, 'reference sheet $15,375');
eq(vt.seAdj(5000, 5000), 382.5, 'green F: 7.65% x 5,000');
eq(vt.seAdj(20000, 20000), 1176.19, 'green E: maximum 15,375 x 7.65% = 1,176.19', 0.01);
eq(vt.seAdj(16000, 3000), (15375 - 13000) * 0.0765, 'green O-R: (15,375 - 13,000 wages) x 7.65% = 181.69');
eq(vt.seAdj(20000, 3000), 0, 'green: wages 17,000 >= 15,375 -> no adjustment');

// ---------- Official example 1: the 2023 review, on the tables before 2024 ----------
// 2020 rows: yellow "275.00 - 324.99 429 453 473 473 473 473 308"; blue "725.00 - 774.99 165 255 316 353 389 422"
is(JSON.stringify(full.example2020.sole[0]), '[275,324.99,429,453,473,473,473,473,308]', '2020 yellow row');
is(JSON.stringify(full.example2020.intact[0]), '[725,774.99,165,255,316,353,389,422]', '2020 blue row');
vt.withTables({ sole: full.example2020.sole, intact: full.example2020.intact }, () => {
  const r = calc({ incY: 324.99, incO: 324.99, nightsY: 0 });   // the other parent has the child: you are noncustodial
  const w = r.sheet;
  is(w.P.O.line3, 429, 'review: "$429 per month" custodial'); is(w.P.Y.line3, 308, 'review: "$308 per month" noncustodial');
  is(w.combined, 737, 'review: "$737 per month"');
  is(Math.round(w.share.O * 100), 58, 'review: "58%"'); is(Math.round(w.share.Y * 100), 42, 'review: "42%"');
  is(w.line7, 165, 'review: "the amount would be $165 per month"');
  is(Math.round(w.line9.Y), 69, 'review: "42% of $165, which is $69 per month" (308/737 x 165 = 68.96)');
  is(Math.round(0.42 * 165), 69, '42% x 165 = 69.30');
  // the review illustrates the table only: $308 is below the reserve and the blue table's lowest row here, so 656(b)
  is(r.nominal, true, 'with the reserve: nominal amount set by the court');
});

// ---------- Official example 2: the Office of Child Support's online calculator (41 runs) ----------
const RUNS = path.join(__dirname, '..', 'fixtures', 'vt-official-calculator-runs');
const differ = {
  // V11: Parent B $40,000 is above the yellow table; the calculator reads no after-tax income ($0) and shows DBC. Ours:
  //   last row 18,734 + (18,734 - 18,707)/50 x (40,000 - 29,975) = 18,734 + 0.54 x 10,025 = 24,147.50 (derived); combined
  //   with Parent A's 8,000 (yellow custodial, 2 children) above the blue table -> top row, the court decides (656(d)).
  V11: (r) => { eq(r.sheet.P.O.line3, 24147.5, 'V11 derived after-tax'); is(r.above, true, 'V11 combined above the blue table: top row, the court decides'); },
  // V24: exactly 25% with Parent B: the table's .10 ("25% or more, but less than 26%"); the calculator uses 0 (n > 25).
  //   pink 3,000 1 child 2,799; 5,000 4,201; combined 7,000 -> blue 6,975-7,024.99 one child 1,279; x 1.5 = 1,918.50;
  //   B share 4,201/7,000 x 1,918.50 = 1,151.3741; credit 25% x 1,918.50 = 479.625; + .10 x 479.625 = 47.9625;
  //   line 15 = 1,151.3741 - 479.625 + 47.9625 = 719.7116 -> 719.71; without the adjustment 0.6001 x 1,279 = 767.56 (more).
  V24: (r) => { eq(r.amount, 719.71, 'V24 table factor .10 at exactly 25%'); is(r.sheet.factor, 0.1, 'V24 factor'); },
  // V34: combined 31,672 above the blue table (656(d)); the calculator shows DBC. Ours: top row 6,361 (3 children);
  //   B 28,000 -> yellow far right 17,656 + ...: B share 17,656/31,672 x 6,361 = 3,546.03, shown for reference.
  V34: (r) => { is(r.above, true, 'V34 above the blue table'); eq(r.amount, 6361 * 17656 / 31672, 'V34 top-row figure', 0.006); },
  // V35: Parent A $3,024.995 falls between the printed rows; the calculator finds no row ($0). Ours: the 2,975.00-3,024.99
  //   row by whole cents: 2,882; B 4,999.995 -> 4,001; combined 6,883 -> 1,268; B 4,001/6,883 x 1,268 = 737.07.
  V35: (r) => { eq(r.amount, 737.07, 'V35 whole-cent rows'); },
  // V37: line 15 is negative: pink 5,000 one child 4,201, 2,900 -> 2,741; combined 6,942 -> blue 6,925-6,974.99 one child
  //   1,273 (row quoted below); x 1.5 = 1,909.50; B share 2,741/6,942 x 1,909.50 = 753.95; credit 40% x 1,909.50 = 763.80;
  //   line 15 = -9.85: Parent A pays "the absolute ... value of that amount or $50.00; whichever is greater" = $50. The
  //   calculator shows 9.85.
  V37: (r) => { eq(r.sheet.line15, -9.85, 'V37 line 15', 0.006); eq(r.amount, 50, 'V37 $50 minimum'); is(r.payer, 'Y', 'V37 Parent A (you) pays'); },
  // V38: 657(c) / the pink note: pink 1,200 two children 1,884, 8,000 -> 6,368; combined 8,252 -> blue 8,225-8,274.99 two
  //   children 2,164 (quoted below); x 1.5 = 3,246; B share 6,368/8,252 = 0.771692; line 15 = 0.771692 x 3,246
  //   - 26% x 3,246 + .08 x 26% x 3,246 = 2,504.91 - 843.96 + 67.52 = 1,728.47 (the calculator's figure); without the
  //   shared custody adjustment 0.771692 x 2,164 = 1,669.94, smaller, so used (657(c)).
  // V42: the custodial parent has $0 income and pays $250 health insurance: line 4 = -250. The calculator keeps -250:
  //   combined 4,500 -> yellow far right "4475.00 - 4524.99 ... 3644" + (-250) = 3,394 -> blue "3375.00 - 3424.99"
  //   two children 1,184; share 3,644/3,394 = 107.37% x 1,184 = 1,271.21 (shown as the other figure). Ours counts the
  //   negative income as $0 for both: combined 3,644 -> blue "3625.00 - 3674.99" two children 1,260; share 100% = 1,260;
  //   reserve 3,644 - 1,596 = 2,048, more.
  V42: (r) => { eq(r.amount, 1260, 'V42 negative income counted as $0'); eq(r.rawAlt.amount, 1271.21, 'V42 the calculator figure shown'); },
  // V43: the custodial parent's 3,000 (yellow one child 2,882) minus 9,000 support paid = -6,118; the calculator's combined
  //   -2,117 finds no row ("DBC"). Ours: combined 4,001 (the payer's) -> blue "3975.00 - 4024.99" one child 915, share 100%.
  V43: (r) => { eq(r.amount, 915, 'V43 $915'); is(r.rawAlt.noFigure, true, 'V43 the calculator gives no figure'); },
  V38: (r) => { eq(r.sheet.line15, 1728.47, 'V38 line 15 = the calculator', 0.006); eq(r.amount, 1669.94, 'V38 no-adjustment amount 1,669.94'); is(r.sheet.limit, 'noAdj', 'V38 limited by 657(c)'); },
};
const ids = fs.readdirSync(RUNS).filter((f) => /^V\d+\.json$/.test(f)).sort();
is(ids.length, 43, '43 saved runs');
for (const f of ids) {
  const d = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'));
  const c = d.inputs, R = d.result;
  const offB = R.payableB, offA = R.payableA;
  const official = R.parentAPayable ? { who: 'A', v: offA } : { who: 'B', v: offB };
  const r = calc({ incY: c.A.gross || 0, incO: c.B.gross || 0, kids: c.kids, nightsY: c.pctA * 3.65,
    spY: c.A.spousal, spO: c.B.spousal, csY: c.A.preexisting, csO: c.B.preexisting, hiY: c.A.health, hiO: c.B.health,
    depY: c.A.deps, depO: c.B.deps, medY: c.A.med, medO: c.B.med, eduY: c.A.edu, eduO: c.B.edu });
  if (differ[c.id]) { differ[c.id](r); continue; }
  if (official.v === 'DBC') { is(r.nominal, true, c.id + ' DBC -> nominal amount (656(b))'); is(r.amount, null, c.id + ' no figure'); continue; }
  const v = Number(official.v);
  eq(r.amount, Math.round(v * 100) / 100, c.id + ' amount = the calculator (' + c.note + ')');
  if (v > 0) is(r.payer, official.who === 'A' ? 'Y' : 'O', c.id + ' payer');
  // lines 3, 5 and 7 equal the calculator's
  const sh = r.sheet || r.sheets[0];
  if (sh && sh.P) {
    eq(sh.P.Y.line3, R.A.afterTax, c.id + ' line 3 Parent A'); eq(sh.P.O.line3, R.B.afterTax, c.id + ' line 3 Parent B');
    eq(sh.line7, R.guidelineAmount, c.id + ' line 7');
  }
}
is(rowAt('intact', 3394), '[3375,3424.99,783,1184,1427,1594,1754,1906]', 'blue "3375.00 - 3424.99 783 1184 1427 1594 1754 1906" (V42)');
is(rowAt('intact', 3644), '[3625,3674.99,841,1260,1514,1691,1861,2022]', 'blue "3625.00 - 3674.99 841 1260 1514 1691 1861 2022" (V42)');
is(rowAt('intact', 6942), '[6925,6974.99,1273,1891,2229,2490,2739,2977]', 'blue "6925.00 - 6974.99 1273 1891 2229 2490 2739 2977" (V37)');
is(rowAt('intact', 8252), '[8225,8274.99,1461,2164,2542,2839,3123,3395]', 'blue "8225.00 - 8274.99 1461 2164 2542 2839 3123 3395" (V38)');

// ---------- Hand-worked cases on today's tables ----------
{ // The page's example: you $5,000 (73 nights = 20%, noncustodial), the other parent $3,000, one child.
  // yellow far right 4,001; custodial one child 2,882; combined 6,883 -> 1,268; 4,001/6,883 x 1,268 = 737.07;
  // reserve: 4,001 - 1,596 = 2,405 > 737.07.
  const r = calc({ incY: 5000, incO: 3000, nightsY: 73 });
  is(r.mode, 'sole', '73 nights: sole'); eq(r.amount, 737.07, 'page example $737.07'); is(r.payer, 'Y', 'you pay');
  eq(r.sheet.line11, 2405, 'line 11');
  // role swap: the same family with "you" as the custodial parent gives the same amount, paid to you
  const s = calc({ incY: 3000, incO: 5000, nightsY: 292 });
  eq(s.amount, 737.07, 'role swap amount'); is(s.payer, 'O', 'role swap payer');
}
{ // thresholds by nights: 91 nights = 24.93% -> sole; 92 = 25.21% -> shared with factor .10; 109 = 29.86% -> .02;
  // 110 = 30.14% -> no factor; 274 nights with you = 75.07% -> the other parent has 24.93%: sole with you custodial.
  is(calc({ incY: 5000, incO: 3000, nightsY: 91 }).mode, 'sole', '91 nights sole');
  const a = calc({ incY: 5000, incO: 3000, nightsY: 92 });
  is(a.mode, 'shared', '92 nights shared'); is(a.sheet.factor, 0.1, '92 nights factor .10'); is(a.sheet.B, 'Y', 'you are Parent B');
  is(calc({ incY: 5000, incO: 3000, nightsY: 109 }).sheet.factor, 0.02, '109 nights factor .02');
  const b = calc({ incY: 5000, incO: 3000, nightsY: 110 });
  is(b.partial, false, '110 nights: 30% or more'); is(b.sheet.factor, 0, 'no factor');
  is(calc({ incY: 5000, incO: 3000, nightsY: 274 }).mode, 'sole', '274 nights: you have over 75%');
  is(calc({ incY: 5000, incO: 3000, nightsY: 273 }).mode, 'shared', '273 nights: the other parent has 25.2%');
  // 110 nights by hand: pink 5,000 one child 4,201; 3,000 -> 2,799; combined 7,000 -> 1,279; x 1.5 = 1,918.50;
  // your share 4,201/7,000 x 1,918.50 = 1,151.37; credit 110/365 = 30.137% x 1,918.50 = 578.18; line 15 = 573.20;
  // without the adjustment 0.600143 x 1,279 = 767.58 (more); reserve 4,201 - 1,596 = 2,605 (more) -> 573.20.
  eq(b.amount, 1151.3741 - 1918.5 * 110 / 365, '110 nights $573.20', 0.006);
}
{ // equal time can't happen with whole nights, but 182.5 each: Parent A is the lower gross income (pink instructions)
  const r = calc({ incY: 3000, incO: 5000, nightsY: 182.5 });
  is(r.A, 'Y', '50/50: the lower income is Parent A'); is(r.payer, 'O', 'the higher income pays');
  // pink 3,000 -> 2,799, 5,000 -> 4,201; credit 50% x 1,918.50 = 959.25; B share 1,151.37 - 959.25 = 192.12
  eq(r.amount, 1151.3741 - 959.25, '50/50 amount 192.12', 0.006);
}
{ // low income: V40 by hand. Yellow: payer 2,150 -> 1,836; custodial 2,500 one child 2,596; combined 4,432 -> blue
  // 4,425-4,474.99 one child (quoted) 1,003?: the reserve decides anyway: 1,836 - 1,596 = 240 < share -> 240.
  const r = calc({ incY: 2150, incO: 2500, nightsY: 0 });
  eq(r.amount, 240, 'reserve limits: 1,836 - 1,596 = $240'); is(r.sheet.reserveLimits, true, 'reserve note');
  // payer 1,800 -> yellow far right 1,561 < 1,596: nominal, no figure
  const z = calc({ incY: 1800, incO: 3000, nightsY: 0 });
  is(z.nominal, true, 'below the reserve: nominal'); is(z.amount, null, 'no figure');
  // exactly at the reserve: line 11 = 0 -> nominal, as the state's calculator (DBC)
  const yr = vt.find(D.sole, 2000).row; is(yr[8], 1719, 'yellow 1,975-2,024.99 far right 1,719');
}
{ // zero incomes: both $0 -> payer line 4 $0 -> nominal; payer $0 with the other parent's income -> nominal
  const a = calc({ incY: 0, incO: 0, nightsY: 0 });
  is(a.nominal, true, 'both $0: nominal'); is(a.amount, null, 'both $0: no figure');
  const b = calc({ incY: 0, incO: 4500, nightsY: 0, kids: 2 });
  is(b.nominal, true, 'payer $0: nominal');
  // custodial parent $0: payer 4,500 -> yellow far right "4475.00 - 4524.99 ... 3644": share 100% (V10 tests the amount)
  const c = calc({ incY: 4500, incO: 0, nightsY: 0, kids: 2 });
  eq(c.sheet.share.Y, 1, 'custodial parent $0: payer share 100%'); is(c.payer, 'Y', 'payer');
  // shared custody with both $0: no shares, $0
  const d = calc({ incY: 0, incO: 0, nightsY: 150 });
  is(d.amount, 0, 'shared, both $0: $0'); is(d.flags.includes('noShares'), true, 'no shares');
  // deductions larger than income: available income below $0 counts as $0 for the shares
  const e = calc({ incY: 5000, incO: 1000, csO: 5000, nightsY: 0 });
  is(e.sheet.share.Y, 1, 'negative line 5 counts as $0');
  // and for the combined income too: 4,001 + 0 (not 4,001 + 1,134 - 5,000)
  eq(e.sheet.combined, 4001, 'combined income uses the $0 floor');
  is(calc({ incY: '', incO: 100 }).error, 'income', 'blank income');
}
{ // additional dependents below the blue table: line 4 under $625 -> no amount (as the calculator); above: from the row
  const r = calc({ incY: 500, incO: 3000, depY: 1, nightsY: 0 });   // yellow far right "475.00 - 524.99 ... 514"
  is(r.sheet.P.Y.line4a, 0, 'line 4 under $625: no dependents amount');
  // V15: payer 5,000 -> 4,001; one dependent: blue 3,975-4,024.99 one child 915 -> line 5 = 3,086 (the run matches)
  const s = calc({ incY: 5000, incO: 3000, depY: 1, nightsY: 0 });
  is(s.sheet.P.Y.line4a, 915, 'blue "3975.00 - 4024.99 915"'); eq(s.sheet.P.Y.line5, 3086, 'line 5');
}
{ // spousal support and line 3c (green Section Two/Four): payer 7,000 paying 1,000: line 2 = 6,000 -> yellow far right
  // 4,639; line 3c = 1,000 x 7.65% = 76.50; line 4 = 4,562.50 (V17 matches the calculator)
  const r = calc({ incY: 2000, incO: 7000, spO: 1000, nightsY: 365 });
  eq(r.sheet.P.O.line3c, 76.5, 'line 3c'); eq(r.sheet.P.O.line4, 4562.5, 'line 4');
  // spousal support over $15,375: FICA only on the first $15,375 (green Section Two, line E)
  const b = calc({ incY: 2000, incO: 40000, spO: 20000, nightsY: 365 });
  eq(b.sheet.P.O.line3c, 15375 * 0.0765, 'line 3c capped at $15,375');
}
{ // self-employment: payer 6,000 all self-employed: line 1a = 459 (7.65%); line 2 = 5,541 -> yellow far right row
  // 5,525-5,574.99; line 3c = 459 x 7.65% = 35.11
  const r = calc({ incY: 6000, seY: 6000, incO: 3000, nightsY: 0 });
  eq(r.sheet.P.Y.line1a, 459, 'SE line 1a'); eq(r.sheet.P.Y.line2, 5541, 'line 2'); eq(r.sheet.P.Y.line3c, 35.1135, 'line 3c', 0.0001);
  is(r.sheet.P.Y.taxRow[0], 5525, 'row 5,525');
}
{ // split custody: three children, one with you. Worksheet 1 (you custodial of 1, the other parent pays) = V33's
  // calculator figure 577.52 with incomes 6,000 (you) / 4,000; worksheet 2 (the other parent custodial of 2, you pay) =
  // V02's 1,212.49 with the parents' roles reversed? No: V02 has the custodial parent at 4,000 and the payer at 6,000,
  // which is you paying for the other parent's two children. Offset: you pay 1,212.49 - 577.52 = 634.97.
  const r = calc({ incY: 6000, incO: 4000, kids: 3, split: true, kidsY: 1 });
  eq(r.oOwes, 577.52, 'split worksheet 1 = V33', 0.006); eq(r.yOwes, 1212.49, 'split worksheet 2 = V02', 0.006);
  eq(r.amount, 634.97, 'split offset', 0.011); is(r.payer, 'Y', 'you pay the difference');
  is(r.prorateAlt !== undefined, true, 'the prorated reading gives another figure');
  is(calc({ incY: 6000, incO: 4000, kids: 1, split: true, kidsY: 1 }).error, 'split', 'split needs two children');
}
{ // above the yellow table: you $33,000 -> derived 18,734 + 0.54 x (33,000 - 29,975) = 20,367.50; the other parent
  // 3,000 custodial one child 2,882; combined 23,249.50 (blue "23225.00 - 23274.99 3074 ..."). Held at the last row
  // instead: 18,734 + 2,882 = 21,616 -> the other figure.
  const r = calc({ incY: 33000, incO: 3000, nightsY: 0 });
  eq(r.sheet.P.Y.line3, 20367.5, 'derived after-tax'); is(r.taxAbove, true, 'flag'); is(r.holdAlt.payer, 'Y', 'held figure payer');
  const g = vt.find(D.intact, 21616).row, g2 = vt.find(D.intact, 23249.5).row;
  eq(r.holdAlt.amount, Math.round(18734 / 21616 * g[2] * 100) / 100, 'held at the last row', 0.006);
  eq(r.amount, Math.round(20367.5 / 23249.5 * g2[2] * 100) / 100, 'derived figure', 0.006);
}
{ // when Parent A pays in shared custody, no 657(c) note comparison (the instructions give the $50 rule instead)
  const r = calc({ incY: 8000, incO: 3000, nightsY: 219 });
  is(r.payer, 'Y', 'Parent A pays'); n++; assert.ok(r.sheet.limit !== 'noAdj', 'no note limit for Parent A');
}
{ // six children and very large incomes: no NaN
  const r = calc({ incY: 1e9, incO: 1e9, kids: 6, nightsY: 100 });
  n++; assert.ok(isFinite(r.amount) && r.amount >= 0, 'huge incomes finite'); is(r.above, true, 'above the table');
}

console.log(`ok: ${n} checks passed`);
