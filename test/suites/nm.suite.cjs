// Ported from supportkept.com tests/nm.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// New Mexico calculator tests. Run: node tests/nm.test.js
// Sources (sources/new-mexico/, see its README; all read live on 2026-11-12): NMSA 1978 40-4-11.1 with Worksheets A and B
// and their instructions, 40-4-11.2 (official compilation PDF, as amended through Laws 2023, ch. 106); 8.50.108 NMAC and its
// Appendix 1, the Basic Child Support Schedule effective January 1, 2024 (SRCA HTML and the New Mexico Register of
// December 19, 2023). Table cells quoted below are as printed in the Register (pp. 1204-1220).
// Official examples: the statute, the rule and the worksheets have no numeric example. The New Mexico courts' online
// calculator (https://csw.nmcourts.gov/) was run 34 times on 2026-11-12; each generated worksheet is saved in
// sources/new-mexico/official-calculator-runs/ and was read by tools/fetch_nm.py into tools/data/nm.json; this file recomputes
// each file's SHA-1 and checks it against the README. Six runs differ from the law on purpose (the statute's $50 rounding,
// the printed "0 - 1,450" row, no Worksheet B minimum); their expected values are worked by hand below. Every other expected
// value is from a run or worked by hand in the comments, never taken from this code's output.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const nm = require('../../dist/index.cjs').engine('nm');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = nm.data;
const row = (lo) => D.sched.find((r) => r[0] === lo);
const calc = (o) => nm.calc(Object.assign({ kids: 1, daysY: 65, incY: 0, incO: 0 }, o));

// ---------- The schedule (cells as printed in the Register) ----------
is(D.sched.length, 772, '772 rows: "0 - 1,450", then $50 rows to "39,951 - 40,000"');
is(JSON.stringify(row(0)), JSON.stringify([0, 1450, 60, 75, 90, 105, 120, 135]), '"0 - 1,450 60 75 90 105 120 135"');
is(JSON.stringify(row(1451)), JSON.stringify([1451, 1500, 89, 90, 91, 116, 125, 146]), '"1,451 - 1,500 89 90 91 116 125 146"');
is(JSON.stringify(row(7951)), JSON.stringify([7951, 8000, 1057, 1583, 1883, 2103, 2314, 2515]), '"7,951 - 8,000 1057 1583 1883 2103 2314 2515"');
is(JSON.stringify(row(21751)), JSON.stringify([21751, 21800, 1984, 2878, 3307, 3694, 4063, 4417]), '"21,751 - 21,800 1984 2878 3307 3694 4063 4417"');
is(JSON.stringify(row(39951)), JSON.stringify([39951, 40000, 2956, 4341, 5058, 5650, 6214, 6755]), 'last row "39,951 - 40,000 2956 4341 5058 5650 6214 6755"');
is(D.overBase.join(), '2956,4341,5058,5650,6214,6755', 'over $40,000: "$2,956 + $4,341 + $5,058+ $5,650+ $6,214+ $6,755+"');
is(D.overPct.join(), '5.4,7.7,8.7,9.7,10.7,11.6', '"5.4% of 7.7% of 8.7% of 9.7% of 10.7% of 11.6% of Income Over $40,000"');
is(D.ssrTop.join(), '1800,2200,2500,2700,2900,3100', 'last shaded rows: one child 1,751-1,800 ... six children 3,051-3,100');
is(D.sharedMinDays, 128, '"at least thirty-five percent of the year in each home": 35% x 365 = 127.75, so 128 days');
is(D.sharedFactor, 1.5, 'Worksheet B Line 5 "Line 4 x 1.5"');
// rows as printed: a figure belongs to the range it falls in
is(nm.rowOf(1450), 0, '$1,450 is in "0 - 1,450"'); is(nm.rowOf(1450.01), 1, '$1,450.01 is above the first row');
is(nm.rowOf(1500), 1, '$1,500 is the top of "1,451 - 1,500"'); is(nm.rowOf(1501), 2, '$1,501 starts "1,501 - 1,550"');
is(nm.rowOf(40000), 771, '$40,000 is the last row');
// nearest $50; a $25 tie rounds up (our convention)
is(nm.round50(7510), 7500, '$7,510 -> $7,500'); is(nm.round50(7524.99), 7500, '$7,524.99 -> $7,500');
is(nm.round50(7525), 7550, '$7,525 -> $7,550 (tie up)'); is(nm.round50(4801), 4800, '$4,801 -> $4,800');

// ---------- The 34 official calculator runs ----------
const readme = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'new-mexico', 'README.md'), 'utf8');
const runs = require('../fixtures/tools-data/nm.json').runs;
is(runs.length, 34, '34 saved runs');
// Where we follow the law and the calculator doesn't (see the README notes); expected values worked by hand:
const LAW = {
  // combined $4,801 rounds to $4,800 -> row "4,751 - 4,800" one child 794 (calculator: "4,801 - 4,850" 800);
  // $1,801 / $4,801 x 794 = 297.854... -> $297.85 (calculator $300.10 = 1801/4801 x 800)
  A06: { amount: 297.85, line4: 794 },
  // combined $6,351 rounds to $6,350 -> "6,301 - 6,350" six children 2288 (calculator "6,351 - 6,400" 2295);
  // 3351/6351 x 2288 = 1207.229... -> $1,207.23 (calculator 3351/6351 x 2295 = $1,210.92)
  A08: { amount: 1207.23, line4: 2288 },
  // combined $7,510 rounds to $7,500 -> "7,451 - 7,500" two children 1517 (calculator "7,501 - 7,550" 1524);
  // 2510/7510 x 1517 = 507.009... -> $507.01 (calculator $509.35)
  A11: { amount: 507.01, line4: 1517 },
  // payer $1,450 is in the shaded first row "0 - 1,450": one child $60 (the calculator uses "1,451 - 1,500", $89)
  A12: { amount: 60 },
  // Worksheet B, $700 / $700, 183 / 182 days: shares 50/50, days 50%/50% -> Line 10 equal, Line 18 $0 (calculator $60:
  // its own minimum of the Line 4 amount below $1,450 combined, not in the statute or rule)
  B05: { amount: 0, payer: null },
  // Worksheet B, no income: no shares to divide -> $0 (calculator $60, the same minimum)
  B11: { amount: 0, payer: null },
};
for (const swap of [false, true]) {
  for (const r of runs) {
    if (!swap) {
      const f = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'new-mexico', 'official-calculator-runs', r.id + '.html'));
      const h = crypto.createHash('sha1').update(f).digest('hex');
      is(h, r.sha1, `${r.id} file SHA-1`);
      const line = readme.split(/\r?\n/).find((l) => l.startsWith('| `' + r.id + '` |'));
      n++; assert.ok(line && line.includes(h), `${r.id}: README row with the SHA-1`);
    }
    // "you" = the non-custodial parent (father, ncp), or, roles swapped, the custodial parent (mother, cp)
    const x = r.in, N = swap ? 'O' : 'Y', C = swap ? 'Y' : 'O';
    const i = { kids: x.n, daysY: swap ? x.md : x.fd };
    i['inc' + N] = x.ncp; i['inc' + C] = x.cp;
    i['ins' + N] = x.h_ncp || 0; i['ins' + C] = x.h_cp || 0; i['care' + N] = x.cc_ncp || 0; i['care' + C] = x.cc_cp || 0;
    i['extra' + N] = x.a_ncp || 0; i['extra' + C] = x.a_cp || 0;
    const o = calc(i), tag = `${r.id}${swap ? ' (roles swapped)' : ''}`, law = LAW[r.id];
    is(o.ws, r.ws, `${tag} worksheet`);
    const want = law ? law.amount : r.amount;
    eq(o.amount, want, `${tag} amount`);
    const wantPayer = law && 'payer' in law ? law.payer : want ? (r.payer === 'ncp' ? N : C) : null;
    is(o.payer, wantPayer, `${tag} payer`);
    if (r.ws === 'A' && !o.ssr) {
      eq(o.basic.amount, law && law.line4 ? law.line4 : r.line4, `${tag} line 4`);
      if (!law) eq(nm.cents(o.line9), r.line9[1], `${tag} line 9 (other parent)`);
    }
    if (r.ws === 'A' && o.ssr && !law) eq(o.amount, r.line4, `${tag} shaded amount is line 4`);
    if (r.ws === 'B' && o.share) {
      eq(o.basic.amount, r.line4, `${tag} line 4`); eq(o.line5, r.line5, `${tag} line 5`);
      // the run's Mother column = custodial parent, Father = the other
      is(Math.round(o.pct[C] * 100), r.line8[0], `${tag} line 8 custodial`); is(Math.round(o.pct[N] * 100), r.line8[1], `${tag} line 8 other`);
      eq(nm.cents(o.line10[C]), r.line10[0], `${tag} line 10 custodial`); eq(nm.cents(o.line10[N]), r.line10[1], `${tag} line 10 other`);
      eq(nm.cents(o.line11), r.line11, `${tag} line 11`);
    }
  }
}
// the six runs that differ really do differ (so the LAW table can't hide a silent match)
for (const id of Object.keys(LAW)) { const r = runs.find((q) => q.id === id); n++; assert.ok(Math.abs(r.amount - LAW[id].amount) > 1, id + ' differs from the calculator'); }
// the note data for those runs: the calculator's row and amount are reported
{
  const o = calc({ incY: 2510, incO: 5000, kids: 2, daysY: 65 });
  eq(o.basic.calc.amount, 1524, 'A11 note: the courts\' row "7,501 - 7,550" two children 1524'); is(o.basic.calc.row.join(), '7501,7550', 'A11 note row');
  const p = calc({ incY: 1450, incO: 1000, kids: 1, daysY: 65 });
  eq(p.ssr.calcAmount, 89, 'A12 note: the calculator\'s $89 for exactly $1,450');
  const q = calc({ incY: 700, incO: 700, kids: 1, daysY: 182 });
  n++; assert.ok(q.flags.includes('calcMinB'), 'B05 note flag');
}

// ---------- Edges the law names, worked by hand ----------
// Worksheet A vs B at the 35% line: 127 days -> A (run A14), 128 -> B (run B01), whichever parent is "you".
is(calc({ incY: 5000, incO: 3000, kids: 2, daysY: 127 }).ws, 'A', '127 days: basic visitation');
is(calc({ incY: 5000, incO: 3000, kids: 2, daysY: 128 }).ws, 'B', '128 days: shared responsibility');
is(calc({ incY: 5000, incO: 3000, kids: 2, daysY: 237 }).ws, 'B', '237 days (other parent 128): shared');
is(calc({ incY: 5000, incO: 3000, kids: 2, daysY: 238 }).ws, 'A', '238 days (other parent 127): basic visitation');
is(calc({ incY: 5000, incO: 3000, kids: 2, daysY: 238 }).payer, 'O', '238 days with you: the other parent pays');
// 127.75 entered: whole days below = 127 -> A
is(calc({ incY: 5000, incO: 3000, kids: 2, daysY: 127.75 }).ws, 'A', '127.75 read as 127 whole days');

// Shaded area, one child: payer $1,800 is shaded (row "1,751 - 1,800" 299; run A05 $299 with the other parent at $20,000).
// $1,801 is above the shaded area: combined $21,801 rounds to $21,800, row "21,751 - 21,800" one child 1984;
// 1801 / 21801 x 1984 = 163.899... -> $163.90 (the shaded amount is the higher one here, as the rule's own words say)
eq(calc({ incY: 1800, incO: 20000 }).amount, 299, '$1,800, shaded: $299');
eq(calc({ incY: 1801, incO: 20000 }).amount, 163.90, '$1,801, not shaded: 1801/21801 x 1984');
// Cents in the paying parent's income (review 13, L3): the rule is silent; the courts' calculator truncates
// (getScheduleIndex: Math.trunc((1800.50 - 1501) / 50) + 2 = row 7, "1,751 - 1,800", shaded), so $1,800.50 / $5,000,
// one child -> the shaded $299, as the calculator does
{
  const o = calc({ incY: 1800.5, incO: 5000 });
  eq(o.amount, 299, '$1,800.50: cents dropped, shaded $299'); is(o.ssr.dollars, 1800, 'counted as $1,800');
  is(nm.calcRow(1800.5), 7, "the calculator's row for $1,800.50"); is(nm.calcRow(1801), 8, 'and for $1,801');
  is(nm.calcRow(1450), 1, 'the calculator puts $1,450 in row 1'); is(nm.calcRow(1449.99), 0, 'and $1,449.99 in row 0');
  eq(calc({ incY: 1450.75, incO: 1000 }).ssr.calcAmount, 89, '$1,450.75: printed first row $60, calculator $89 noted');
}
// six children: $3,100 shaded (row "3,051 - 3,100" six children 1292); $3,101 not.
eq(calc({ incY: 3100, incO: 0, kids: 6 }).amount, 1292, '$3,100, six children: shaded $1,292');
n++; assert.ok(!calc({ incY: 3101, incO: 0, kids: 6 }).ssr, '$3,101, six children: not shaded');
// shaded: add-ons are not counted, and the payer pays 100% (8.50.108.10(B))
{
  const o = calc({ incY: 1600, incO: 3000, kids: 2, careO: 500, insY: 100 });   // run A15 with roles as entered: $161
  eq(o.amount, 161, 'shaded, add-ons ignored: "1,551 - 1,600" two children 161'); n++; assert.ok(o.flags.includes('ssrNoAddons'), 'add-ons flag');
}
// zero incomes
eq(calc({ incY: 0, incO: 0 }).amount, 60, 'both $0, Worksheet A: first row, one child $60 (run A04)');
eq(calc({ incY: 0, incO: 10000, kids: 2 }).amount, 75, 'paying parent $0, other $10,000: $75 for two children (run A23)');
eq(calc({ incY: 0, incO: 0, kids: 6 }).amount, 135, 'both $0, six children: $135');
is(calc({ incY: 0, incO: 0 }).share, null, 'no income: shares shown as "—"');
{
  const o = calc({ incY: 0, incO: 0, daysY: 182 });
  eq(o.amount, 0, 'both $0, Worksheet B: $0'); is(o.payer, null, 'no payer'); n++; assert.ok(o.flags.includes('noIncomeB'), 'noIncomeB flag');
}
// deductions larger than income -> $0 income -> shaded first row
{
  const o = calc({ incY: 1000, alY: 1500, incO: 4000 });
  eq(o.agi.Y, 0, 'deductions over income: $0'); eq(o.amount, 60, 'then the first row, $60'); n++; assert.ok(o.flags.includes('negativeY'), 'negative flag');
}
// alimony paid comes off: $5,000 - $1,000 = $4,000 and $4,000, one child, 65 days: combined $8,000, row "7,951 - 8,000"
// one child 1057; 50% = $528.50
eq(calc({ incY: 5000, alY: 1000, incO: 4000 }).amount, 528.5, 'alimony paid deducted: 0.5 x 1057');
// court-ordered support for prior children and the reasonable amount for prior children at home, both deducted:
// $6,000 - $500 - $500 = $5,000 and $3,000, two children: as run A01, $989.38
eq(calc({ incY: 6000, csY: 500, prY: 500, incO: 3000, kids: 2, daysY: 100 }).amount, 989.38, 'prior children deductions');
// $25 tie: $5,000 + $2,525 = $7,525 -> $7,550, row "7,501 - 7,550" two children 1524; 2525/7525 x 1524 = 511.3754... -> $511.38
eq(calc({ incY: 2525, incO: 5000, kids: 2 }).amount, 511.38, '$25 tie rounds up');
// over $40,000: $25,000 + $30,000 = $55,000, three children: 5058 + 8.7% x 15,000 = 6363; 25/55 x 6363 = 2892.27 (run A09)
eq(calc({ incY: 25000, incO: 30000, kids: 3 }).basic.amount, 6363, 'over $40,000: 5058 + 0.087 x 15000');
// exactly $40,000: the last row, one child 2956
eq(calc({ incY: 20000, incO: 20000 }).basic.amount, 2956, '$40,000: last row');
// review 13, L2: the statute's $50 rounding also above $40,000. You $20,000 (65 days), other $20,010, one child:
// $40,010 rounds to $40,000 -> 2956; 20000 / 40010 x 2956 = 1477.630... -> $1,477.63 (the calculator, unrounded:
// 2956 + 0.054 x 10 = 2956.54 -> $1,477.90, shown in the note)
{
  const o = calc({ incY: 20000, incO: 20010 });
  eq(o.basic.amount, 2956, '$40,010 -> $40,000: 2956'); eq(o.amount, 1477.63, 'L2 case $1,477.63');
  eq(o.basic.calc.amount, 2956.54, 'calculator figure 2956.54 noted');
}
// $40,030 rounds to $40,050: 2956 + 0.054 x 50 = 2958.70
eq(calc({ incY: 20030, incO: 20000 }).basic.amount, 2958.7, '$40,030 -> $40,050: 2956 + 0.054 x 50');
// Worksheet A, the paying parent's own add-ons exceed the share: $3,000 / $3,000, one child, payer pays $2,000 insurance;
// combined $6,000 row "5,951 - 6,000" one child 927; line 8 = 2927; line 9 = 1463.50; line 11 = 1463.50 - 2000 < 0 -> $0
{
  const o = calc({ incY: 3000, incO: 3000, insY: 2000 });
  eq(o.amount, 0, 'line 11 below $0 -> $0'); is(o.payer, null, 'no payer'); n++; assert.ok(o.flags.includes('negativeLine11'), 'flag');
}
// 40% presumption of hardship: payer $3,200 (above the six-child shaded area), other $0, six children: combined $3,200,
// row "3,151 - 3,200" six children 1345 = 42% of $3,200 -> flagged; $1,345 is the amount (100% share)
{
  const o = calc({ incY: 3200, incO: 0, kids: 6 });
  eq(o.amount, 1345, 'six children, $3,200'); n++; assert.ok(o.flags.includes('hardship'), 'over 40%: hardship presumption noted');
  n++; assert.ok(!calc({ incY: 5000, incO: 3000, kids: 2, daysY: 100 }).flags.includes('hardship'), '$989.38 of $5,000 is under 40%');
}
// review 13, L4: the 40% test uses gross income as the statute defines it, after (C)(2)(c)-(e). You $3,300 with $200
// court-ordered alimony paid -> $3,100; other $0; six children: shaded row "3,051 - 3,100" six children 1292;
// 1292 / 3100 = 41.7% -> presumption (against $3,300 it would be 39.2%)
{
  const o = calc({ incY: 3300, alY: 200, incO: 0, kids: 6 });
  eq(o.amount, 1292, 'L4 case $1,292'); n++; assert.ok(o.flags.includes('hardship'), 'L4: over 40% of $3,100');
}
// Worksheet B, both payers on the same side and on different sides: runs B04 ($442.58, both by the custodial parent) and
// B10 ($190.56) are in the loop above. Equal shares and equal days: $4,000 / $4,000, 183/182 -> $0 (run B03).
eq(calc({ incY: 4000, incO: 4000, daysY: 183 }).amount, 0, 'equal incomes, 50%/50% days: $0');
// Worksheet B by hand: run B01's numbers. $5,000 (128 days) / $3,000 (237), two children: line 4 1583; line 5 2374.50;
// line 6 1484.0625 / 890.4375; line 8 35% / 65%; line 9 519.421875 / 578.784375; line 10 964.640625 / 311.653125;
// line 11 = 652.9875 -> $652.99, you pay
{
  const o = calc({ incY: 5000, incO: 3000, kids: 2, daysY: 128 });
  eq(o.line5, 2374.5, 'B line 5'); eq(o.line10.Y, 964.640625, 'B line 10 you', 1e-9); eq(o.line10.O, 311.653125, 'B line 10 other', 1e-9);
  eq(o.amount, 652.99, 'B line 18'); is(o.payer, 'Y', 'you pay');
}
// the shaded area never applies on Worksheet B: payer $1,500 with 165 days (run B07: the custodial parent with $6,000 pays $381.37)
n++; assert.ok(!calc({ incY: 1500, incO: 6000, daysY: 165 }).ssr, 'no SSR on Worksheet B');
// the result doesn't depend on who is "you" (done for every run above); a hand case with add-ons on both sides:
{
  const a = calc({ incY: 4200, incO: 2600, kids: 3, daysY: 140, insY: 150, careO: 300, extraY: 40 });
  const b = calc({ incO: 4200, incY: 2600, kids: 3, daysY: 225, insO: 150, careY: 300, extraO: 40 });
  eq(a.amount, b.amount, 'role swap, same amount'); is(a.payer === 'Y' ? 'O' : 'Y', b.payer, 'role swap, payer swaps');
}
// missing income -> error, not NaN
is(calc({ incY: '', incO: 3000 }).error, 'income', 'empty income asks for input');
n++; assert.ok(isFinite(calc({ incY: 1e9, incO: 1e9, kids: 6 }).amount), '1e9 incomes give a finite amount');

console.log(`ok: ${n} checks passed`);
