// Ported from supportkept.com tests/sd.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// South Dakota calculator tests. Run: node tests/sd.test.js
// Sources (sources/south-dakota/, see its README; read live on 2026-11-15): SDCL 25-7-6.2 (the schedule, as amended by SL 2022,
// ch 80) and 25-7-6.3 to 25-7-6.29; the enacted 2022 HB 1278; the Department of Social Services' worksheet SE481A with its
// "Federal Income Tax Table For Single Persons with 1 Withholding Allowance - Wages Paid in 2026"; the shared parenting
// worksheet; IRS Pub. 15-T (2026); Schedule SE (2026); SSA wage base (Internet Archive copy).
// Official examples: the statute and the worksheets have no numeric example; the DSS page's split custody example
// ("$600 - $400 = $200") is method only. The DSS online calculator was run 34 times on 2026-11-15; each result page is saved
// in sources/south-dakota/official-calculator-runs/ and read by tools/fetch_sd.py into tools/data/sd.json; this file
// recomputes each file's SHA-1 and checks it against the README. Five runs differ from the law on purpose (comparison only in
// the bold area, the statute's 1039 cell, the 2026 wage base and the 0.9% Additional Medicare tax, the 10% retirement limit);
// their expected values are worked by hand below. Every other expected value is from a run or worked by hand in the comments.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sd = require('../../dist/index.cjs').engine('sd');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = sd.data;
const row = (lo) => D.sched.find((r) => r[0] === lo);
const dollarsOf = (v) => Math.floor(v + 0.5); // 717 x 6 / 365 x 0.38 = 4.48 -> 4
const calc = (o) => sd.calc(Object.assign({ kids: 1, lives: 'O', nights: 0, incY: 0, incO: 0 }, o));

// ---------- The schedule (cells as printed in SDCL 25-7-6.2) ----------
is(D.sched.length, 582, '582 rows: "0-950", then $50 rows to "29,951-30,000"');
is(row(0).join(), '0,950,79,79,79,79,79,79', '"0-950 79 79 79 79 79 79"');
is(row(1151).join(), '1151,1200,308,329,329,329,329,329', '"1,151-1,200 308 329 329 329 329 329"');
is(row(1901).join(), '1901,1950,490,713,843,942,1039,1079', '"1,901-1,950 490 713 843 942 1039 1079"');
is(row(6751).join(), '6751,6800,1157,1715,2017,2253,2516,2811', '"6,751-6,800 1157 1715 ..."');
is(row(29901).join(), '29901,29950,3645,5278,6052,6761,7551,8435', '"29,901-29,950 3645 5278 6052 6761 7551 8435"');
is(row(29951).join(), '29951,30000,3651,5286,6062,6772,7564,8449', 'last row "29,951-30,000 3651 5286 6062 6772 7564 8449"');
is(D.boldTop.join(), '1200,1350,1550,1700,1850,2000', 'bold to 1,151-1,200 (308), 1,301-1,350 (479), 1,501-1,550 (679), 1,651-1,700 (829), 1,801-1,850 (979), 1,951-2,000 (1129)');
is(D.ssr, 871, '"a self-support reserve of eight hundred seventy-one dollars per month"');
is(sd.rowOf(950), 0, '$950 is in "0-950"'); is(sd.rowOf(951), 1, '$951 starts "951-1,000"'); is(sd.rowOf(1000), 1, '$1,000 tops "951-1,000"');
is(sd.rowOf(1000.49), 1, '$1,000.49 rounds to $1,000'); is(sd.rowOf(1000.5), 2, '$1,000.50 rounds to $1,001 (our convention)');
is(sd.rowOf(30000), 581, '$30,000 is the last row');

// ---------- Rounding as the DSS calculator does ----------
is(sd.pct(1385, 831), 62, '62.5% -> 62 (run R07)'); is(sd.pct(1335, 1665), 44, '44.5% -> 44 (R08)');
is(sd.pct(1044, 1740), 38, '37.5% -> 38 (R31)'); is(sd.pct(1080, 6920), 14, '13.5% -> 14 (R32)'); is(sd.pct(4197, 2590), 62, '61.84% -> 62 (R01)');
is(sd.dollars(300.5), 301, '300.5 -> 301 (R33)'); is(sd.dollars(72.5), 73, '72.5 -> 73 (R01 Medicare)'); is(sd.dollars(17.4), 17, '17.4 -> 17 (R09)');

// ---------- Income tax: the DSS 2026 table (SE481A) and IRS Pub. 15-T above it ----------
is(sd.incomeTax(0), 0, '"0 660 0"'); is(sd.incomeTax(659.99), 0, 'below 660'); is(sd.incomeTax(2690), 141, '"2,680 2,700 141"');
is(sd.incomeTax(3000), 180, '"3,000 3,020 180" (R01 other parent)'); is(sd.incomeTax(5000), 420, '"5,000 5,020 420" (R01)');
is(sd.incomeTax(20000), 4012, '$20,000: 4,012 (R19)'); is(sd.incomeTax(30000), 7431, '"30,000 30,020 7,431" (R34)');
is(D.fitAmt.length, 1469, '1,469 rows, $0-660 then $20 brackets to $30,020');
// above the table: 12 x 40,000 - 8,600 = 471,400; 58,448 + 35% x (471,400 - 263,725) = 131,134.25; / 12 = 10,927.85 -> 10,928
is(sd.incomeTax(40000), 10928, '$40,000 by Pub. 15-T (our reading)');
// 12 x 99,999 - 8,600 = 1,191,388; 192,979.25 + 37% x 543,288 = 393,995.81; / 12 = 32,832.98 -> 32,833
is(sd.incomeTax(99999), 32833, '$99,999 by Pub. 15-T, 37% bracket');
// Social Security and Medicare
let d = sd.netIncome(20000);
is(d.ss, 953, '6.2% x 184,500 / 12 = 953.25 -> 953 (the calculator: 871, 2024 base)');
is(d.med, 320, '1.45% x 20,000 + 0.9% x 3,333.33 = 320 (the calculator: 290)');
is(sd.netIncome(20000, { date: new Date('2027-01-02') }).ss, 994, '2027: 6.2% x 192,300 / 12 = 993.55 -> 994');
is(sd.wageBase(new Date('2026-12-31')), 184500, '2026 base'); is(sd.wageBase(new Date('2027-01-01T12:00:00Z')), 192300, '2027 base');
// self-employed: 92.35% x 5,000 = 4,617.50; 12.4% = 572.57 -> 573; 2.9% = 133.91 -> 134; net 5,000 - 420 - 573 - 134 = 3,873
d = sd.netIncome(5000, { se: true });
is(d.ss, 573, 'self-employed Social Security'); is(d.med, 134, 'self-employed Medicare'); is(d.net, 3873, 'self-employed net');
is(sd.netIncome(30, { se: true }).ss, 0, 'self-employment under $400 a year: no SE tax');
d = sd.netIncome(5000, { ret: 900 });
is(d.ret, 500, 'retirement limited to 10% of gross (25-7-6.7(3))'); is(d.retCapped, true, 'flagged');
d = sd.netIncome(1000, { other: 5000 });
is(d.net, 0, 'deductions over income: net $0'); is(d.negative, true, 'flagged');

// ---------- The 34 DSS calculator runs ----------
const readme = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'south-dakota', 'README.md'), 'utf8');
const runs = require('../fixtures/tools-data/sd.json').runs;
is(runs.length, 34, '34 saved runs');
// Where we follow the law and the calculator doesn't; expected values worked by hand:
const LAW = {
  // NCP net 2,011 alone: row 2,001-2,050 six children 1177, NOT bold (bold for six children ends at 2,000), so no
  // comparison; share 98% of 1219 = 1194.62 -> 1195 (calculator: the lesser, 1177)
  R13: { amount: 1195, calcAlt: 1177 },
  // combined 1,909: row 1,901-1,950 five children 1039 in the statute (calculator 1,036); 98% of 1039 = 1018.22 -> 1018;
  // NCP alone 1,863: row 1,851-1,900 five children 1012, not bold (ends at 1,850), so no comparison (calculator 1012)
  R14: { amount: 1018, calcAlt: 1012 },
  // $20,000: FIT 4,012, SS 953 (2026 base), Medicare 320 (with 0.9%) -> net 14,715; row 14,701-14,750 one child 2046 x 100%
  R19: { amount: 2046 },
  // retirement 900 limited to 500: net 5,000 - 420 - 310 - 73 - 500 = 3,697; combined 6,287, row 6,251-6,300 one child 1119;
  // 3,697 / 6,287 = 58.8% -> 59%; 59% x 1119 = 660.21 -> 660 (calculator 596 with all 900 deducted)
  R22: { amount: 660 },
  // $30,000: FIT 7,431, SS 953, Medicare 435 + 0.9% x 13,333.33 = 555 -> net 21,061; row 21,051-21,100 two children 3861
  R34: { amount: 3861 },
};
const swapIn = (x, swap) => {
  const N = swap ? 'O' : 'Y', C = swap ? 'Y' : 'O', i = { kids: x.kids, lives: swap ? 'Y' : 'O' };
  i['inc' + N] = x.ncp; i['inc' + C] = x.cp; i['ret' + N] = x.ncp_ret || 0; i['ret' + C] = x.cp_ret || 0;
  i['oth' + N] = (x.ncp_o1 || 0) + (x.ncp_o2 || 0); i['oth' + C] = (x.cp_o1 || 0) + (x.cp_o2 || 0);
  i['ins' + N] = x.ncp_med || 0; i['ins' + C] = x.cp_med || 0;
  return [i, N, C];
};
for (const swap of [false, true]) {
  for (const r of runs) {
    if (!swap) {
      const f = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'south-dakota', 'official-calculator-runs', r.id + '.html'));
      const h = crypto.createHash('sha1').update(f).digest('hex');
      is(h, r.sha1, `${r.id} file SHA-1`);
      const line = readme.split(/\r?\n/).find((l) => l.startsWith('| `' + r.id + '` |'));
      n++; assert.ok(line && line.includes(h), `${r.id}: README row with the SHA-1`);
    }
    const [i, N, C] = swapIn(r.in, swap), tag = `${r.id}${swap ? ' (roles swapped)' : ''}`, o = calc(i), law = LAW[r.id];
    if (r.error) {
      if (r.error.includes('combined')) { is(o.above, true, `${tag} above the schedule (calculator refuses)`); is(o.amount, null, `${tag} no amount`); }
      // R20 $40,000: FIT 10,928 (Pub. 15-T), SS 953, Medicare 580 + 0.9% x 23,333.33 = 790 -> net 27,329; row 27,301-27,350 one
      // child 3329 x 100%. R21 $99,999: net 99,999 - 32,833 - 953 - 2,200 = 64,013, above the schedule.
      else if (r.id === 'R20') { is(o.net[N], 27329, `${tag} net (calculator refuses)`); is(o.amount, 3329, `${tag} amount`); }
      else { is(o.net[N], 64013, `${tag} net`); is(o.above, true, `${tag} above the schedule`); }
      continue;
    }
    // deductions: income tax always the DSS table; Social Security and Medicare except the two high-wage runs
    is(o.ded[N].fit, r.fit[0], `${tag} FIT paying parent`); is(o.ded[C].fit, r.fit[1], `${tag} FIT other parent`);
    if (!['R19', 'R34'].includes(r.id)) {
      is(o.ded[N].ss, r.ss[0], `${tag} SS`); is(o.ded[C].ss, r.ss[1], `${tag} SS other`); is(o.ded[N].med, r.med[0], `${tag} Medicare`); is(o.ded[C].med, r.med[1], `${tag} Medicare other`);
    }
    // worksheet lines from the calculator's own net incomes (independent of the deduction differences)
    const w = sd.basic(r.net[0], r.net[1], r.in.kids);
    if (r.id !== 'R14') is(w.total, r.total, `${tag} total obligation (line 5)`);
    if (r.combined > 0) { is(w.pctN, r.pct[0], `${tag} line 4 paying`); is(w.pctC, r.pct[1], `${tag} line 4 other`); }
    if (r.id !== 'R14') { is(w.share, r.share[0], `${tag} line 6 paying`); is(w.shareC, r.share[1], `${tag} line 6 other`); }
    is(w.own.amount, r.ncpOnly, `${tag} NCP net income only (line 7)`);
    if (!law || !('calcAlt' in law)) is(w.line8, r.monthly, `${tag} line 8 = calculator monthly`);
    // the full result
    const want = law ? law.amount : r.adjusted;
    is(o.amount, want, `${tag} amount`);
    is(o.payer, want ? N : null, `${tag} payer`);
    if (law && law.calcAlt !== undefined) { is(o.calcAlt, law.calcAlt, `${tag} the calculator's figure shown`); is(r.monthly, law.calcAlt, `${tag} run shows ${law.calcAlt}`); }
    if (r.medAdj[0] || r.medAdj[1]) { is(o.line9.credit, r.medAdj[0], `${tag} line 9A`); is(o.line9.add, r.medAdj[1], `${tag} line 9B`); }
    if (!swap) { is(o.limit8[N], r.limit8 ? r.limit8[0] : o.limit8[N], `${tag} 8% limit`); }
  }
}
for (const id of Object.keys(LAW)) { const r = runs.find((q) => q.id === id); n++; assert.ok(r.adjusted !== LAW[id].amount, id + ' really differs from the calculator'); }

// ---------- DERIVED cases (research/sd-data.json, worked step by step there) ----------
// SD-D1 low income: $1,300 / $4,000, two children: nets 1,200 / 3,394; combined 4,594 row 4,551-4,600 two children 1407;
// 26% -> 365.82 -> 366; 1,200 alone: bold row 1,151-1,200 two children 329 -> 329
let r = calc({ incY: 1300, incO: 4000, kids: 2 });
is(r.w.share, 366, 'D1 share'); is(r.w.own.bold, true, 'D1 bold'); is(r.amount, 329, 'D1 the lesser, 329'); is(r.w.ssrUsed, true, 'D1 reserve used');
// SD-D2 add-ons: 717 - 300 x 38% (114) + 400 x 75% x 62% (186) = 789
r = calc({ incY: 5000, incO: 3000, insY: 300, ccO: 400, ccCredit: true });
is(r.line9.credit, 114, 'D2 insurance credit'); is(r.care.add, 186, 'D2 child care'); is(r.amount, 789, 'D2 789');
// without the credit: 400 x 62% = 248 -> 717 - 114 + 248 = 851
is(calc({ incY: 5000, incO: 3000, insY: 300, ccO: 400 }).amount, 851, 'D2 without the 25% credit');
// SD-D3 cross credit: $6,000 / $4,000, 183 nights with the higher earner (who is "you", children mainly with the other):
// nets 4,955 / 3,394, combined 8,349, row 8,301-8,350 one child 1313; x 1.5 = 1969.5; 59% = 1162.01 -> 1162, 41% = 807.50 -> 808?
// 807.495 -> 807 (1969.5 x 41 = 80749.5 / 100 = 807.495); 1162 x 182/365 = 579.41 -> 579; 807 x 183/365 = 404.60 -> 405; 579 - 405 = 174
r = calc({ incY: 6000, incO: 4000, nights: 183 });
is(r.cross.line7N, 1162, 'D3 line 7'); is(r.cross.line7C, 807, 'D3 line 7 other'); is(r.cross.line10N, 579, 'D3 line 10'); is(r.cross.line10C, 405, 'D3 line 10 other');
is(r.amount, 174, 'D3 cross credit 174'); is(r.payer, 'Y', 'D3 you pay'); is(r.primaryAmount, 775, 'D3 without it 775 (59% of 1313 = 774.67)');
r = calc({ incY: 4000, incO: 6000, nights: 183, lives: 'Y' });
is(r.amount, 174, 'D3 roles swapped'); is(r.payer, 'O', 'D3 roles swapped: the other parent pays');
// thresholds: 180 nights in each home
is(calc({ incY: 6000, incO: 4000, nights: 180 }).cross !== undefined, true, '180 nights: cross credit');
is(calc({ incY: 6000, incO: 4000, nights: 179 }).cross, undefined, '179 nights: no cross credit');
is(calc({ incY: 6000, incO: 4000, nights: 185 }).cross !== undefined, true, '185 / 180: cross credit');
is(calc({ incY: 6000, incO: 4000, nights: 186 }).cross, undefined, '186 / 179: no cross credit');
// cross credit with add-ons (shared worksheet lines 12-16): insurance 200 paid by you; total 200; your share 59% = 118,
// other 41% = 82; line 15: you 118 - 200 < 0 -> 0, other 82 - 0 = 82; line 16: the other parent owes 82; 174 - 82 = 92
r = calc({ incY: 6000, incO: 4000, nights: 183, insY: 200 });
is(r.cross.line16, -82, 'cross credit add-ons line 16'); is(r.amount, 92, 'cross credit with insurance: 92');
// SD-D4 abatement: 717 x 60 / 365 x 38% = 44.79 -> 45; limit: cross formula for 100 nights: 62% of 1735.5 = 1076.01 -> 1076,
// 38% = 659.49 -> 659; 1076 x 265/365 = 781.21 -> 781; 659 x 100/365 = 180.55 -> 181; 781 - 181 = 600; 717 - 600 = 117 >= 45
r = calc({ incY: 5000, incO: 3000, nights: 100, abNights: 60, abPct: 38 });
is(r.abatement.amount, 45, 'D4 abatement'); is(r.abatement.limit, 117, 'D4 limit'); is(r.amount, 672, 'D4 717 - 45 = 672'); is(r.abatement.capped, 672, 'D4 the limit reading gives the same');
// SD-D5: 717 x 72/365 x 66% = 93.35 -> 93; cross formula for 72 nights: 1076 x 293/365 = 863.76 -> 864; 659 x 72/365 = 130.0 -> 130;
// 864 - 130 = 734 > 717, so no reduction: limit 0 under that measure. Headline: the abatement as 25-7-6.14 computes it, 717 - 93 = 624
// (review 16, M1); the limit reading, 717, is the other figure.
r = calc({ incY: 5000, incO: 3000, nights: 72, abNights: 72, abPct: 66 });
is(r.abatement.amount, 93, 'D5 abatement'); is(r.abatement.limit, 0, 'D5 limit 0'); is(r.amount, 624, 'D5 headline 624'); is(r.abatement.capped, 717, 'D5 other reading 717');
// $5,000 / $0, 120 nights, all in qualifying months, 50%: 924 x 120 / 365 x 50% = 151.89 -> 152; 924 - 152 = 772
r = calc({ incY: 5000, incO: 0, nights: 120, abNights: 120, abPct: 50 });
is(r.amount, 772, 'review example: 772'); is(r.abatement.capped, 924, 'review example: limit reading 924');
// fewer than 6 abatement nights can't meet "six or more nights in a month": no abatement
r = calc({ incY: 5000, incO: 3000, nights: 100, abNights: 5, abPct: 50 });
is(r.abatement, undefined, '5 abatement nights: none'); is(r.flags.includes('abTooFew'), true, 'flagged'); is(r.amount, 717, '5 nights: 717');
is(calc({ incY: 5000, incO: 3000, nights: 100, abNights: 6, abPct: 38 }).abatement.amount, dollarsOf(717 * 6 / 365 * 0.38), '6 abatement nights accepted');
r = calc({ incY: 5000, incO: 3000, nights: 100, abNights: 60, abPct: 20 });
is(r.abatement.pct, 38, 'abatement under 38% raised to 38%'); is(r.flags.includes('abPctClamped'), true, 'flagged');
r = calc({ incY: 5000, incO: 3000, nights: 50, abNights: 60, abPct: 38 });
is(r.abatement.nights, 50, 'abatement nights limited to the nights entered'); is(r.flags.includes('abNightsClamped'), true, 'flagged');
r = calc({ incY: 6000, incO: 4000, nights: 183, abNights: 60, abPct: 50 });
is(r.abatement, undefined, 'no abatement with the cross credit'); is(r.flags.includes('abWithCross'), true, 'and a note says so');
// SD-D6 above the schedule: $30,000 / $15,000, two children: nets 21,061 / 11,188 -> 32,249 > 30,000
r = calc({ incY: 30000, incO: 15000, kids: 2 });
is(r.above, true, 'D6 above'); is(r.amount, null, 'D6 no amount'); is(r.w.topCell, 5286, 'D6 top row two children 5286');
eq(r.net.Y, 21061, 'D6 net'); eq(r.net.O, 11188, 'D6 net other (15,000 - 2,664 - 930 - 218)');
// SD-D7 split custody: 717 - 440 = 277, you pay
r = calc({ incY: 5000, incO: 3000, lives: 'S', kidsY: 1, kidsO: 1 });
is(r.wY.line8, 717, 'D7 yours'); is(r.wO.line8, 440, 'D7 theirs (38% of 1157 = 439.66)'); is(r.amount, 277, 'D7 277'); is(r.payer, 'Y', 'D7 you pay');
r = calc({ incY: 3000, incO: 5000, lives: 'S', kidsY: 1, kidsO: 1 });
is(r.amount, 277, 'D7 swapped'); is(r.payer, 'O', 'D7 swapped payer');
is(calc({ incY: 3000, incO: 5000, lives: 'S', kidsY: 0, kidsO: 2 }).error, 'split', 'split needs a child in each home');
// DSS example method: $600 - $400 = $200 (Parent B pays) -- the offset is the difference of the two line 8 amounts
r = calc({ incY: 4000, incO: 4000, lives: 'S', kidsY: 1, kidsO: 2 });
is(r.amount, Math.abs(r.wY.line8 - r.wO.line8), 'split: the difference'); is(r.payer, 'Y', 'split: the parent with the larger amount pays (two children vs one)');
// SD-D8 retirement limit: as R22, 660
is(calc({ incY: 5000, incO: 3000, retY: 900 }).amount, 660, 'D8 660');
// SD-D9 high wages: nets 14,715 / 4,197, combined 18,912, row 18,901-18,950 one child 2470; 14,715/18,912 = 77.8% -> 78%; 1926.6 -> 1927
is(calc({ incY: 20000, incO: 5000 }).amount, 1927, 'D9 1927');

// ---------- Edges ----------
// cents: gross taken in whole dollars as the DSS calculator does (review 16, L2): $1,300.50 / $300, two children ->
// gross 1,300, net 1,200, bold row 1,151-1,200 two children 329 (not 379)
r = calc({ incY: 1300.5, incO: 300, kids: 2 });
is(r.net.Y, 1200, 'gross cents dropped'); is(r.w.own.amount, 329, 'own row 1,151-1,200'); is(r.amount, 329, '$1,300.50: 329');
// own-income row without cents: other deductions of $0.40 -> net 1,199.60 -> row 1,151-1,200 (cents dropped), bold 329
r = calc({ incY: 1300, incO: 300, kids: 2, othY: 0.4 });
is(D.sched[r.w.own.row].slice(0, 2).join(), '1151,1200', 'own net 1,199.60 in row 1,151-1,200');
// shared mode: the 25% child care credit only on the costs of the parent the children mainly live with.
// $6,000 / $4,000, 183 nights, child care you pay 400 (you are the paying parent): no credit on yours; total 400;
// your share 59% = 236, other 41% = 164; line 15: you 236 - 400 < 0 -> 0, other 164; line 16 -164; 174 - 164 = 10
r = calc({ incY: 6000, incO: 4000, nights: 183, ccY: 400, ccCredit: true });
is(r.cross.addTotal, 400, 'no credit on the paying parent child care'); is(r.amount, 10, 'cross credit with child care: 10');
// the other parent pays 400 with the credit: 300 counted; 59% = 177 you owe, other 41% = 123 - 300 < 0 -> 0; 174 + 177 = 351
r = calc({ incY: 6000, incO: 4000, nights: 183, ccO: 400, ccCredit: true });
is(r.cross.addTotal, 300, 'credit on the custodial parent child care'); is(r.amount, 351, 'cross credit with child care: 351');

r = calc({ incY: 0, incO: 0 });
is(r.amount, 0, 'both $0: $0 (R16)'); is(r.payer, null, 'nobody pays'); is(r.w.pctN, null, 'no shares');
r = calc({ incY: 0, incO: 4000, insO: 200, ccO: 300 });
is(r.amount, 0, 'paying parent $0: 0% share, $0 even with add-ons'); is(r.w.own.amount, 79, 'own-income row 79');
is(calc({ incY: 0, incO: 0, insY: 100 }).flags.includes('noSharesAddons'), true, 'add-ons with no income to divide');
r = calc({ incY: 5000, incO: 3000, insY: 3000 });
is(r.amount, 0, 'insurance credit larger than the support: $0'); is(r.flags.includes('negativeResult'), true, 'flagged');
r = calc({ incY: 1e9, incO: 1e9, kids: 6 });
is(r.above, true, '1e9: above'); n++; assert.ok(isFinite(r.net.Y), '1e9 net finite');
r = calc({ incY: 1300, incO: 1000 });
is(r.amount, 306, 'R28: net 1,200 bold 308 vs share 306'); is(r.w.own.bold, true, '1,200 bold for one child');
r = calc({ incY: 1301, incO: 1000 });
is(r.w.own.bold, false, '1,201 not bold for one child'); is(r.amount, 306, 'R29');
r = calc({ incY: 2000, incO: 500, kids: 6 });
is(r.kids, 6, 'six children');
r = calc({ incY: 3000, incO: 0, kids: 4 });
is(r.flags.includes('hardship'), false, 'R30: 1,234 is not over 50% of 2,590 (1,295)');
is(calc({ incY: 2280, incO: 50, kids: 6 }).flags.includes('hardship'), true, 'R13: 1,195 > 50% of 2,011: hardship presumption noted (25-7-6.10(2))');
is(calc({ incY: '', incO: 3000 }).error, 'income', 'missing income');
// the one-child table family: $5,000 / $3,000, 73 nights, no add-ons
r = calc({ incY: 5000, incO: 3000, nights: 73 });
is(r.amount, 717, 'one-child family: 717'); is(r.cross, undefined, 'no cross credit'); is(r.abatement, undefined, 'no abatement unless entered');
// role swap of every derived primary case
for (const c of [{ incY: 1300, incO: 4000, kids: 2 }, { incY: 5000, incO: 3000, insY: 300, ccO: 400, ccCredit: true }, { incY: 5000, incO: 3000, nights: 100, abNights: 60, abPct: 38 }, { incY: 20000, incO: 5000 }]) {
  const a = calc(c), b = calc(Object.assign({}, c, { lives: 'Y', incY: c.incO, incO: c.incY, insY: c.insO || 0, insO: c.insY || 0, ccY: c.ccO || 0, ccO: c.ccY || 0 }));
  is(b.amount, a.amount, 'role swap amount ' + JSON.stringify(c)); is(b.payer, a.payer === 'Y' ? 'O' : a.payer === 'O' ? 'Y' : null, 'role swap payer');
}

console.log(`ok: ${n} checks passed`);
