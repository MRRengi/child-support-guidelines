// Ported from supportkept.com tests/dc.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// District of Columbia calculator tests. Run: node tests/dc.test.js
// Sources (sources/district-of-columbia/, see its README): D.C. Code § 16-916.01 and § 16-916.01a read live on the Council's
// D.C. Law Library (2026-11-15), the schedule as enacted in D.C. Law 16-138 (Appendix I), D.C. Law 21-107, and the OAG notice in
// the D.C. Register Vol 72/11 (self-support reserve $20,815, modified reserve $15,650, effective April 1, 2025).
// Official examples: the guideline, its worksheets and the OAG pages print no numeric example. The OAG DC Guideline Calculator
// (https://csgc.oag.dc.gov/application/main/intro.aspx) answered from here: 49 runs on 2026-11-15 are saved in
// sources/district-of-columbia/official-calculator-runs/ (this file rechecks each page's SHA-1 against the README) and each is
// reproduced below from the saved result page: the monthly amount to the dollar, and its adjusted gross incomes and schedule
// amount to the cent. Two runs (R23, R31) pass the 35% limit of § 16-916.01(n), which the calculator only notes; there the
// engine follows the statute and returns the calculator's figure as calcNoCap. Every other expected value is from a run or
// worked by hand in the comments, never from this code's output.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dc = require('../../dist/index.cjs').engine('dc');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = dc.data;
const calc = (o) => dc.calc(Object.assign({ annual: true, kids: 1, care: 'O', incY: 0, incO: 0 }, o));

// ---------- Figures (read from the saved files by tools/fetch_dc.py) ----------
is(D.rows.length, 381, 'Appendix I: 381 rows');
is(JSON.stringify(D.rows[0]), '[12382,3261,4634,5410,6063]', 'first row "12,382 3261 4634 5410 6063"');
is(JSON.stringify(D.rows[1]), '[12600,3310,4702,5488,6151]', 'second row');
is(JSON.stringify(D.rows[380]), '[240000,33051,43423,47621,53429]', 'last row "240,000 33051 43423 47621 53429"');
const rowAt = (x) => D.rows.find((r) => r[0] === x);
// The five cells where the Code's web copy differs from the enacted law (law values; the OAG calculator agrees, runs R40-R45).
is(rowAt(43200)[3], 13557, '$43,200 three children: law 13557 (Code HTML 13,577)');
is(rowAt(53400)[3], 15439, '$53,400 three children: law 15439 (Code HTML 15,432)');
is(rowAt(87000)[4], 24751, '$87,000 four or more: law 24751 (Code HTML 34,751)');
is(rowAt(132000)[3], 30473, '$132,000 three children: law 30473 (Code HTML 20,473)');
is(rowAt(236400)[4], 52855, '$236,400 four or more: law 52855 (Code HTML 52,885)');
is(D.ssr.annual + '/' + D.ssr.modified + '/' + D.ssr.from, '20815/15650/2025-04-01', 'D.C. Register Vol 72/11: $20,815 and $15,650 effective April 1, 2025');
is(D.minMonthly + '/' + D.minAvail + '/' + D.cap + '/' + D.sharedPct + '/' + D.sharedMult + '/' + D.otherKids, '75/900/0.35/35/1.5/0.75',
  '(g)(3)(A) $75; (m)(2) $900; (n) 35%; (q)(1) 35% and 1.5; (d)(5) 75%');

// ---------- Schedule look-ups (§ 16-916.01(f)(1)(B): "rounded up to the next higher amount") ----------
is(dc.schedule(96000, 1).amount, 15504, 'exactly $96,000, one child');
is(dc.schedule(96001, 1).amount, 15582, '$96,001 rounds up to the $96,600 row');
is(dc.schedule(96000.01, 1).row, 96600, 'one cent over a row: next row');
is(dc.schedule(11000, 1).amount, 3261, 'below $12,382: the first row');
is(dc.schedule(0, 2).amount, 4634, '$0: the first row');
is(dc.schedule(12383, 1).row, 12600, '$12,383: the $12,600 row');
is(dc.schedule(240000, 2).amount, 43423, 'exactly $240,000: last row, not above');
is(dc.schedule(240000, 2).above, false, '$240,000 is not above the schedule');
is(dc.schedule(240000.01, 2).above, true, '$240,000.01 is above');
is(dc.schedule(1e9, 3).amount, 47621, 'far above: the $240,000 row');
is(dc.schedule(150000, 7).amount, rowAt(150000)[4], 'seven children: the four-or-more column');

// ---------- Rounding helper (round half to even, as the OAG calculator: R01 62.5% -> 62%, 37.5% -> 38%; R03 63.5% -> 64%;
// R34 $264.50 -> $264) ----------
is(dc.even(62.5), 62, '62.5 -> 62'); is(dc.even(37.5), 38, '37.5 -> 38'); is(dc.even(63.5), 64, '63.5 -> 64');
is(dc.even(264.5), 264, '264.5 -> 264'); is(dc.even(265.5), 266, '265.5 -> 266'); is(dc.even(62.7), 63, '62.7 -> 63');
is(dc.even(801.04), 801, '801.04 -> 801'); is(dc.even(855.79), 856, '855.79 -> 856');

// ---------- Every saved run of the OAG DC Guideline Calculator ----------
const SRC = path.join(__dirname, '..', 'fixtures', 'sources', 'district-of-columbia');
const RUNS = path.join(SRC, 'official-calculator-runs');
const readme = fs.readFileSync(path.join(SRC, 'README.md'), 'utf8');
const runs = JSON.parse(fs.readFileSync(path.join(RUNS, 'runs.json'), 'utf8')).runs;
is(runs.length, 56, '56 saved runs');
const money = (s) => { const neg = s.startsWith('('); return (neg ? -1 : 1) * Number(s.replace(/[(),$]/g, '')); };
const AMT = String.raw`(\(?\$[\d,]+\.\d\d\)?)`;
let matched = 0;
for (const run of runs) {
  const id = run.id;
  const raw = fs.readFileSync(path.join(RUNS, id + '.html'));
  const sha = crypto.createHash('sha1').update(raw).digest('hex');
  n++; assert.ok(readme.includes('`official-calculator-runs/' + id + '.html`') && readme.includes(sha), `${id}: SHA-1 ${sha} not in the README`);
  is(sha, run.sha1, `${id} SHA-1 in runs.json`);
  const text = raw.toString('utf8').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  n++; assert.ok(text.includes('Guideline date: November 15, 2026'), `${id}: guideline date`);
  const want = money(text.match(new RegExp('[Pp]er Month ' + AMT))[1]);
  is(want, run.monthly, `${id}: monthly amount in runs.json equals the page`);
  const agi = text.match(new RegExp('2\\. Adjusted Gross Income ' + AMT + ' ' + AMT));
  const basic = text.match(new RegExp('4\\. Basic (?:Obligation|Child Support Obligation x 1\\.5) ' + AMT));
  // Parent A is "you", Parent B the other parent.
  const A = run.parentA, B = run.parentB, o = { kids: run.children };
  for (const [p, x] of [['Y', A], ['O', B]]) {
    Object.assign(o, { ['inc' + p]: x.gi || 0, ['se' + p]: (x.ss || 0) + (x.med || 0), ['cs' + p]: x.csPaid || 0,
      ['kidsHome' + p]: x.kidsHome || 0, ['ssdi' + p]: x.ssdi || 0 });
  }
  // Alimony between the parents: R13 entered A's $6,000 as paid by A and received by B (the engine adds it to B itself).
  // R46 entered $10,000 paid by A but nothing received by B, so B's income stayed $36,000 on the calculator's page; to keep
  // the same figures we enter A's alimony with A's other support order (both come off A's income before the other-children
  // deduction, (d)(3)-(5)), and nothing for B.
  if (id === 'R46') o.csY = A.alimPaid + A.csPaid;
  else { o.alimYO = A.alimPaid || 0; o.alimOY = B.alimPaid || 0; o.alimRecY = Math.max(0, (A.alimRec || 0) - (B.alimPaid || 0)); o.alimRecO = Math.max(0, (B.alimRec || 0) - (A.alimPaid || 0)); }
  for (const [p, k] of [['Y', 'A'], ['O', 'B']]) {
    const e = run.expensesPaid[k];
    Object.assign(o, { ['health' + p]: e.health || 0, ['med' + p]: e.medical || 0, ['care' + p]: e.childCare || 0 });
  }
  if (run.custody === 'sole') o.care = run.custodialParent === 'B' ? 'O' : 'Y';
  else Object.assign(o, { care: 'shared', nightsY: run.daysWithParentA });
  const r = calc(o);
  // The page prints a negative adjusted gross income in parentheses (R49); the engine counts it as $0 (our convention).
  eq(Math.max(0, money(agi[1])), r.agi.Y, `${id}: Parent A adjusted gross income`);
  eq(Math.max(0, money(agi[2])), r.agi.O, `${id}: Parent B adjusted gross income`);
  // R49: the calculator looks up the schedule on the combined income with A's negative figure ($26,000 -> $5,668); we count
  // A as $0 ($36,000 -> $7,158). Either way A's share is nothing and the result is the $75 presumption.
  if (id !== 'R49') eq(money(basic[1]), run.custody === 'sole' ? r.schedule.amount : r.shared.adjusted, `${id}: schedule amount`);
  if (id === 'R23' || id === 'R31' || id === 'R56') {
    // R23: $40,000 / $20,000, two children, $20,000 health insurance paid by B: 67% x 14,638 + 67% x 20,000 = 23,207.46;
    // 35% x 40,000 = 14,000; income above the reserve 19,185; the statute's result 14,000 / 12 = $1,166.67 -> $1,167.
    // R31: $60,000 / $0, two children, $10,000 child care paid by B: 14,638 + 10,000 = 24,638; 35% x 60,000 = 21,000 -> $1,750.
    is(r.calcNoCap, want, `${id}: the calculator's figure without the 35% limit`);
    // R56: $30,000 + $3,000 SSDI / $0, four children: row 33,000 = 12,419 > 35% x 33,000 = 11,550; then (l): 11,550 - 3,000 =
    // 8,550 / 12 = 712.50 -> $712 (half to even). The calculator: 12,419 - 3,000 = 9,419 / 12 = $785.
    is(r.monthly, { R23: 1167, R31: 1750, R56: 712 }[id], `${id}: the statute's 35% limit`);
    n++; assert.ok(r.flags.includes('cap35'), `${id}: cap flag`);
  } else {
    is(r.monthly, want, `${id}: monthly amount`);
    matched++;
  }
}
is(matched, 53, '53 runs reproduced to the dollar');

// ---------- Hand-worked cases ----------
// D2 (= R01): $60,000 / $36,000, one child with the other parent. Row $96,000 = $15,504; 62.5% -> 62%; 9,612.48 / 12 = $801.04.
let r = calc({ incY: 60000, incO: 36000 });
is(r.monthly, 801, 'D2 $801'); eq(r.sole.basic, 9612.48, 'D2 share'); eq(r.avail, 39185, 'D2 above the reserve');
// Same family from monthly figures ($5,000 / $3,000): the same.
is(dc.calc({ incY: 5000, incO: 3000, kids: 1, care: 'O' }).monthly, 801, 'monthly inputs x 12');
// With exact shares: 15,504 x 62.5% = 9,690 / 12 = 807.50 -> $808 (half to even).
is(calc({ incY: 60000, incO: 36000, exactShares: true }).monthly, 808, 'exact-share other figure');
// Role swap: the same family with you as the parent the child lives with.
r = calc({ incY: 36000, incO: 60000, care: 'Y' });
is(r.monthly, 801, 'role swap $801'); is(r.payer, 'O', 'the other parent pays');

// D1 35% limit (= R31): shown above. Exactly at the limit: $60,000 / $0, two children; care paid by O so that
// 14,638 + 6,362 = 21,000 = 35% x 60,000: no cap flag, $1,750.
r = calc({ incY: 60000, incO: 0, kids: 2, careO: 6362 });
eq(r.yearly, 21000, 'at the 35% limit'); n++; assert.ok(!r.flags.includes('cap35'), 'exactly 35% is not over');

// D3 above the schedule (= R09): $250,000 / $50,000, two children: 43,423 x 83% = 36,041.09 / 12 = $3,003.
r = calc({ incY: 250000, incO: 50000, kids: 2 });
is(r.monthly, 3003, 'D3 $3,003'); n++; assert.ok(r.flags.includes('above'), 'D3 above flag');

// Low income, (m)(2)-(3) boundary. Income above the reserve exactly $900 (AGI $21,715) uses the lesser-of rule: one child,
// other parent $30,000: combined 51,715 -> row 52,200 = 9,538; share 41.99% -> 42%: 4,005.96 > 900, so $900 / 12 = $75.
r = calc({ incY: 21715, incO: 30000 });
eq(r.avail, 900, 'avail $900'); is(r.low, 'm', '$900 a year above: the lesser-of rule'); is(r.monthly, 75, '$900 / 12');
// One cent less: (g), the $75 presumption.
r = calc({ incY: 21714.99, incO: 30000 });
is(r.low, 'g', 'under $900: (g)'); is(r.monthly, 75, '$75 presumption');
// $3,174 above (R34): lesser of 4,383.70 and 3,174 = 3,174 / 12 = 264.5 -> $264 (half to even).
is(calc({ incY: 23989, incO: 30000 }).monthly, 264, 'R34 by hand');

// D5 (= R36): $3,000 / $100,000, one child: row 103,200 = 16,433; 2.9% -> 3%: 492.99 a year = $41.08 a month; below the
// reserve, so (g): $75, and the worksheet amount is returned as formulaMonthly.
r = calc({ incY: 3000, incO: 100000 });
is(r.monthly, 75, 'D5 $75'); eq(r.formulaMonthly, 41.08, 'D5 worksheet amount');

// Zero incomes. Both $0 (= R27): shares can't be divided, the noncustodial parent is still presumed able to pay $75.
r = calc({ incY: 0, incO: 0 });
is(r.share, null, 'both $0: no shares'); is(r.monthly, 75, 'both $0: $75 presumption'); is(r.formulaMonthly, 0, 'worksheet $0');
// The other parent at $0, you pay: 100% of the schedule.
r = calc({ incY: 48000, incO: 0 });
is(r.schedule.amount, 8961, '$48,000 row, one child'); is(r.monthly, dc.even(8961 / 12), '100% share: 746.75 -> $747');
// Deductions larger than income (= R49): counted as $0.
r = calc({ incY: 30000, csY: 40000, incO: 36000 });
is(r.agi.Y, 0, 'negative AGI counts as $0'); n++; assert.ok(r.flags.includes('negativeY'), 'negative flag'); is(r.monthly, 75, 'R49 by hand');

// Shared custody threshold: 35% of 365 = 127.75, so 128 days. 127 days with you: sole, the other parent has the child.
r = calc({ incY: 100000, incO: 20000, care: 'shared', nightsY: 127 });
is(r.care, 'O', '127 days: sole custody'); n++; assert.ok(r.flags.includes('sharedUnder'), '127 days flag');
// 128 days (= R11): shared, 35% / 65%: 28,021.50 x 83% = 23,257.85; x 65% = 15,117.60; other 4,763.66 x 35% = 1,667.28;
// 13,450.32 / 12 = 1,120.86 -> $1,121.
r = calc({ incY: 100000, incO: 20000, care: 'shared', nightsY: 128 });
is(r.care, 'shared', '128 days: shared'); is(r.monthly, 1121, 'R11 by hand');
// 238 days with you leaves the other parent 127: sole, with you.
is(calc({ incY: 30000, incO: 90000, care: 'shared', nightsY: 238, kids: 2 }).care, 'Y', '238 days: sole with you');
// 237 days (= R30): shared, the other parent pays $1,259.
r = calc({ incY: 30000, incO: 90000, care: 'shared', nightsY: 237, kids: 2 });
is(r.monthly, 1259, 'R30'); is(r.payer, 'O', 'R30 payer');
// Equal time, equal income (= R21): nobody pays.
r = calc({ incY: 50000, incO: 50000, care: 'shared', nightsY: 182, kids: 2 });
is(r.monthly, 0, 'equal: $0'); is(r.payer, null, 'equal: no payer');
// Shared role swap: R10 and R41 are the same family seen from each side.
is(calc({ incY: 80000, incO: 40000, care: 'shared', nightsY: 146, kids: 2 }).monthly, calc({ incY: 40000, incO: 80000, care: 'shared', nightsY: 219, kids: 2 }).monthly, 'shared swap');

// SSDI larger than the support while the paying parent is under the reserve + $900 (= R50): (l)(1) sets the order at $0,
// before the low-income step, so no $75 presumption. $15,000 + 6,000 SSDI / $30,000: row 51,000 = 9,372 x 41% = 3,842.52 < 6,000.
r = calc({ incY: 15000, ssdiY: 6000, incO: 30000 });
is(r.monthly, 0, 'R50 by hand: $0'); n++; assert.ok(r.flags.includes('ssdiOver') && r.low === undefined, 'R50 no presumption');
// SSDI smaller (= R51): $20,400 + 600 / $30,000: 21,000 AGI, $185 above the reserve -> (g) $75.
is(calc({ incY: 20400, ssdiY: 600, incO: 30000 }).monthly, 75, 'R51 by hand: $75');
// M1, the order of (n) and (l): $40,000 + 8,000 SSDI / $0, two children, $20,000 health insurance paid by the other parent.
// Row 48,000 two children 12,558 + 20,000 = 32,558; 35% x 48,000 = 16,800; minus 8,000 = 8,800 / 12 = $733.33 -> $733.
// The other order: 32,558 - 8,000 = 24,558, capped at 16,800 -> $1,400.
r = calc({ incY: 40000, ssdiY: 8000, incO: 0, kids: 2, healthO: 20000 });
is(r.monthly, 733, 'cap first, then SSDI'); is(r.altSsdiFirst, 1400, 'other order'); // The OAG calculator applies no cap: 24,558 (under the $27,185 above the reserve) / 12 = 2,046.50 -> $2,046 (half to even).
is(r.calcNoCap, 2046, 'calculator figure without the cap');
// SSDI through the paying parent larger than the support (= R32): $0. $30,000 + 12,000 SSDI / $30,000: combined 72,000,
// 58% x 12,332 = 7,152.56 < 12,000.
r = calc({ incY: 30000, ssdiY: 12000, incO: 30000 });
is(r.monthly, 0, 'SSDI over: $0'); n++; assert.ok(r.flags.includes('ssdiOver'), 'ssdi flag');
// Costs paid by the paying parent larger than the worksheet amount (= R33): $0.
r = calc({ incY: 60000, incO: 36000, healthY: 30000 });
is(r.monthly, 0, 'credit over: $0'); eq(r.creditOver, 9612.48 + 18600 - 30000 < 0 ? 30000 - 9612.48 - 18600 : 0, 'credit over amount');

// Other children at home (§ 16-916.01(d)(5)): R12, 1 child at home on $60,000: 75% x 10,628 = 7,971.
r = calc({ incY: 60000, kidsHomeY: 1, incO: 36000 });
eq(r.p.Y.kidsDed, 7971, '75% of the $60,000 row'); is(r.monthly, 709, 'R12');
// Five children at home use the four-or-more column (= R37): 75% x 16,820 = 12,615.
eq(calc({ incY: 50000, kidsHomeY: 5, incO: 20000, kids: 2 }).p.Y.kidsDed, 12615, 'R37 four-or-more column');
// Twelve children in the order: the four-or-more column.
is(calc({ incY: 90000, incO: 60000, kids: 12 }).schedule.k, 4, '12 children use column 4');

// Alimony between the parents moves income from one to the other (§ 16-916.01(d)(3)) (= R13).
r = calc({ incY: 60000, alimYO: 6000, csY: 3000, incO: 36000 });
eq(r.agi.Y, 51000, 'R13 A'); eq(r.agi.O, 42000, 'R13 B'); is(r.monthly, 692, 'R13');

// Blank income: asks for it.
is(calc({ incY: '' }).error, 'income', 'blank income');

// ---------- Fuzz and monotonicity ----------
let seed = 7;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
let fuzz = 0, swaps = 0;
for (let k = 0; k < 4000; k++) {
  const amt = () => (rnd() < 0.15 ? 0 : Math.round(rnd() * pick([20000, 80000, 300000, 1e7])));
  const o = { incY: amt(), incO: amt(), kids: 1 + Math.floor(rnd() * 6), care: pick(['O', 'Y', 'shared']), nightsY: Math.floor(rnd() * 366),
    seY: rnd() < 0.2 ? amt() / 10 : 0, csO: rnd() < 0.2 ? amt() / 5 : 0, kidsHomeY: rnd() < 0.2 ? 1 + Math.floor(rnd() * 5) : 0,
    alimYO: rnd() < 0.1 ? amt() / 10 : 0, ssdiO: rnd() < 0.1 ? amt() / 20 : 0, healthY: rnd() < 0.3 ? amt() / 50 : 0, careO: rnd() < 0.3 ? amt() / 10 : 0,
    medY: rnd() < 0.2 ? amt() / 100 : 0 };
  const x = calc(o);
  n++; assert.ok(isFinite(x.monthly) && x.monthly >= 0 && Number.isInteger(x.monthly), 'fuzz: ' + JSON.stringify(o) + ' -> ' + x.monthly);
  n++; assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify([x.yearly, x.agi, x.schedule, x.share])), 'fuzz NaN: ' + JSON.stringify(o));
  // Role swap: swap every Y/O field and the custody side.
  const s = { kids: o.kids, care: o.care === 'O' ? 'Y' : o.care === 'Y' ? 'O' : 'shared', nightsY: 365 - o.nightsY };
  for (const [key, v] of Object.entries(o)) {
    if (key === 'alimYO') s.alimOY = v;
    else if (/Y$/.test(key) && key !== 'nightsY') s[key.slice(0, -1) + 'O'] = v;
    else if (/O$/.test(key)) s[key.slice(0, -1) + 'Y'] = v;
  }
  const y = calc(s);
  is(y.monthly, x.monthly, 'role swap: ' + JSON.stringify(o));
  is(y.payer === null ? null : (y.payer === 'Y' ? 'O' : 'Y'), x.payer, 'role swap payer');
  fuzz++; swaps++;
}
// The paying parent's income from $0 up: support never falls, except at two steps the statute itself makes, each checked:
//  - (m)(2): moving from the $75 presumption to the lesser-of rule while the worksheet amount is under $75 a month;
//  - (d)(5): the other-children deduction is the schedule amount for the parent's income "rounded up to the next higher
//    amount" (as the OAG calculator reads it, R12, R46), so it steps up at each $600 row and the adjusted gross income
//    falls by up to 75% of one step.
let drops = 0, kidSteps = 0, otherDrops = 0;
for (const fam of [{ incO: 30000, kids: 1 }, { incO: 100000, kids: 1 }, { incO: 0, kids: 3, careO: 8000 }, { incO: 40000, kids: 2, care: 'shared', nightsY: 140 },
  { incO: 250000, kids: 4 }, { incO: 36000, kids: 1, kidsHomeY: 1 }, { incO: 36000, kids: 2, kidsHomeY: 3 }, { incO: 2000000, kids: 1 }]) {
  let prev = null;
  for (let inc = 0; inc <= 400000; inc += 50) {
    const x = calc(Object.assign({ incY: inc }, fam));
    if (x.payer === 'O') { prev = null; continue; }
    if (prev && x.monthly < prev.monthly) {
      if (prev.low === 'g' && x.low !== 'g') drops++;
      else if (fam.kidsHomeY && x.agi.Y < prev.agi.Y) kidSteps++;
      else { otherDrops++; console.log('drop', JSON.stringify(fam), inc, prev.monthly, x.monthly); }
    }
    prev = x;
  }
}
is(otherDrops, 0, "no other fall in support as the paying parent's income rises");

console.log(`ok: ${n} checks passed (${runs.length} official runs, ${matched} matched to the dollar, 3 at the statute's 35% limit; fuzz ${fuzz} with role swaps; income sweeps: ${drops} falls at the $900 step, ${kidSteps} at other-children deduction rows, none other)`);
