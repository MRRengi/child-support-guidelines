// Ported from supportkept.com tests/wy.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Wyoming calculator tests. Run: node tests/wy.test.js
// Sources (sources/wyoming/, see its README): W.S. 20-2-303 and 20-2-304 as compiled by the Legislative Service Office
// (Internet Archive copy of the May 2026 compilation; the tables as amended by Laws 2023, ch. 14, effective July 1, 2023),
// the Judicial Branch's DIVCP 13 Child Support Computation Form (May 2025) and the HHS 2026 poverty guidelines.
// Official examples: neither the statute, the DIVCP 13 form nor the Department of Family Services' policy manual prints a
// numeric worked example. The Department's online calculator (https://childsupport.wyoming.gov/calculator/) answered from
// here: 30 runs on 2026-11-15 are saved in sources/wyoming/official-calculator-runs/ (this file rechecks each file's SHA-1
// against the README) and every run is reproduced below from the saved result page, to the cent. Three runs follow rules the
// statute doesn't contain (S04: the calculator caps a shared amount at the payer's basic share; R1, R2: it applies the
// self-support reserve only to "Parent Two"); there the engine follows W.S. 20-2-304(c) and (f) and returns the calculator's
// figure separately (calcCap, calcNoReserve). Every other expected value is from a run or worked by hand in the comments,
// never from this code's output.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const wy = require('../../dist/index.cjs').engine('wy');
const C = require('../../dist/index.cjs').helpers;
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = wy.data;
const calc = (o) => wy.calc(Object.assign({ kids: 1, incomeMode: 'net', care: 'O', incY: 0, incO: 0 }, o));

// ---------- Figures (statute, read from the saved files by tools/fetch_wy.py) ----------
is(D.ssr, 1330, '20-2-304(f) reserve: 2026 poverty guideline for one person $15,960 / 12');
is(D.sharedOver + '/' + D.sharedMultiplier, '25/1.5', '20-2-304(c) "more than twenty-five percent (25%)", "one hundred fifty percent (150%)"');
is(JSON.stringify(D.rows['1'][6]), '[15000,14.4,2157,10.3]', '(a)(i) "$15,000.00 14.4 $2,157.00 + 10.3% of anything over $15,000.00"');
is(JSON.stringify(D.rows['5'][0]), '[1000,52.1,521,52.1]', '(a)(v) "$1,000.00 52.1 $521.00 + 52.1% over $1,000.00"');
is(D.effective, '2023-07-01', 'Laws 2023, ch. 14, section 2 "effective July 1, 2023"');

// ---------- Table lookups (20-2-304(a): "the appropriate line", third column) ----------
eq(wy.table(5000, 1).amount, 1024, '1 child, $5,000: $965 + 11.8% x $500');
eq(wy.table(4499.99, 1).amount, 898 + 0.134 * 499.99, '1 child, $4,499.99 stays on the $4,000 line');
eq(wy.table(4500, 1).amount, 965, '1 child, exactly $4,500: the $4,500 line');
eq(wy.table(8000, 4).amount, 2694, '4 children, exactly $8,000');
eq(wy.table(800, 2).amount, 280.8, 'below $1,000: 35.1% of $800');
eq(wy.table(30000, 3).amount, 6413, '3 children $30,000: $3,698 + 18.1% x $15,000');
eq(wy.table(9000, 7).amount, 3190, 'seven children use the five-or-more table: $2,964 + 22.6% x $1,000');
eq(wy.table(0, 1).amount, 0, 'no income, $0');

// ---------- Every saved run of the Department's calculator ----------
const RUNS = path.join(__dirname, '..', 'fixtures', 'sources', 'wyoming', 'official-calculator-runs');
const readme = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'sources', 'wyoming', 'README.md'), 'utf8');
const files = fs.readdirSync(RUNS).filter((f) => f.endsWith('.json')).sort();
is(files.length, 30, '30 saved runs');
const money = (s) => Number(s.replace(/,/g, ''));
let compared = 0;
for (const f of files) {
  const id = f.slice(0, -5);
  for (const ext of ['.json', '.html']) {
    const sha = crypto.createHash('sha1').update(fs.readFileSync(path.join(RUNS, id + ext))).digest('hex');
    n++; assert.ok(readme.includes('`official-calculator-runs/' + id + ext + '` | ' + sha), `${id}${ext}: SHA-1 ${sha} not in the README`);
  }
  const run = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8'));
  const q = run.request;
  // Parent One receives support, Parent Two provides it: Parent Two = "you", Parent One = the other parent.
  const kidsSel = q.selectedNumberOfChildren === '5+' ? 5 : Number(q.selectedNumberOfChildren);
  const o = { incY: Number(q.parentTwoMonthlyIncome), incO: Number(q.parentOneMonthlyIncome) };
  if (q.selectedCustodyType === 'Basic') Object.assign(o, { care: 'O', kids: kidsSel });
  else if (q.selectedCustodyType === 'Shared') Object.assign(o, { care: 'shared', kids: kidsSel, nightsY: q.daysSpentWithParentTwo });
  else Object.assign(o, { care: 'split', kids: q.kidsWithParentOne + q.kidsWithParentTwo, splitY: q.kidsWithParentTwo });
  const r = calc(o);
  if (run.status !== 200) {
    // B06: both incomes $0 gives the calculator's server error ("/ by zero"); the statute gives $0 (nothing to divide).
    is(id, 'B06', 'only B06 has no result'); is(r.amount, 0, 'B06 $0'); is(r.share, null, 'B06 no shares');
    continue;
  }
  let html = fs.readFileSync(path.join(RUNS, id + '.html'), 'utf8');
  html = html.replace(/<label[^>]*display: none;[^>]*>[\s\S]*?<\/label>/g, '').replace(/<del[^>]*>[\s\S]*?<\/del>/g, '');
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const pays = [...text.matchAll(/(Parent (?:One|Two)) Pays: ([\d,]+\.\d\d)/g)];
  const last = pays[pays.length - 1];
  const want = money(last[2]), wantPayer = want === 0 ? null : (last[1] === 'Parent Two' ? 'Y' : 'O');
  const res = run.response;
  if (q.selectedCustodyType === 'Basic') {
    eq(r.table.amount, res.totalObligationAsPerStatutes, `${id} table amount`);
    eq(r.pre, res.parentTwoBasicObligationBeforeSSR, `${id} share before the reserve`, 0.0051);
  } else if (q.selectedCustodyType === 'Shared') {
    eq(r.shared.total, res.sharedCustodyResponse.totalSharedObligation, `${id} 150% amount`);
    eq(r.shared.th.O, res.sharedCustodyResponse.parentOneSharedObligation, `${id} Parent One theoretical obligation`);
    eq(r.shared.th.Y, res.sharedCustodyResponse.parentTwoSharedObligation, `${id} Parent Two theoretical obligation`);
    eq(r.pre, res.sharedCustodyResponse.currentSharedSupport, `${id} difference`);
  } else {
    eq(r.splitCalc.perChild, res.splitCustodyResponse.jointSplitCustodyObligationPerChild, `${id} per child`);
    eq(r.splitCalc.ob.O, res.splitCustodyResponse.parentOneSplitObligation, `${id} Parent One obligation`);
    eq(r.splitCalc.ob.Y, res.splitCustodyResponse.parentTwoSplitObligation, `${id} Parent Two obligation`);
    eq(r.pre, res.splitCustodyResponse.currentSplitSupport, `${id} difference`);
  }
  if (id === 'R1' || id === 'R2') {
    // The calculator applies the reserve only to Parent Two ("Note: The Self-Support Reserve is a low-income adjustment that
    // is applied to Parent Two"); here Parent One pays, so it shows the amount before the reserve. W.S. 20-2-304(f) and
    // DIVCP 13 line 16 apply the reserve to the obligor, the parent paying.
    // R1: shared, 2 children, $3,600 combined: 1,108 + 31% x 400 = 1,232; x 1.5 = 1,848; P1 1,700/3,600 -> 872.67 x 74.79%
    // = 652.67; P2 1,900/3,600 -> 975.33 x 25.21% = 245.88; P1 owes 406.79; P1's reserve room 1,700 - 1,330 = 370.00.
    // R2: split 1 and 1, $2,000 combined: 702 / 2 = 351 per child; P1 75% x 351 = 263.25; P2 25% x 351 = 87.75; P1 owes
    // 175.50; room 1,500 - 1,330 = 170.00.
    eq(want, id === 'R1' ? 406.79 : 175.5, `${id} page figure`); is(last[1], 'Parent One', `${id} Parent One pays`);
    eq(r.calcNoReserve, want, `${id} calculator reading`); eq(r.amount, id === 'R1' ? 370 : 170, `${id} statute amount`);
    is(r.payer, 'O', `${id} payer`); is(r.reserve, true, `${id} reserve`);
  } else if (id === 'S04') {
    // The calculator shows $1,024.00 (Parent Two's basic share) with $1,148.77 struck through: "The amount owed for Shared
    // Custody cannot exceed the amount of Basic Support." W.S. 20-2-304(c) has no such limit: the parent owing the greater
    // amount "shall pay the difference". Statute: $5,000 combined, 1 child: $1,024 x 1.5 = $1,536; Parent Two 100% x 74.79%
    // (273 days with Parent One) = $1,148.77; Parent One $0.
    eq(want, 1024, 'S04 page figure'); eq(r.amount, 1148.77, 'S04 statute amount'); eq(r.calcCap, 1024, 'S04 calculator figure');
    is(r.payer, 'Y', 'S04 payer');
  } else {
    eq(r.amount, want, `${id} final amount (page "${last[1]} Pays: ${last[2]}")`);
    is(r.payer, wantPayer, `${id} who pays`);
    // S06: Parent One (entered as receiving support) pays, and the calculator applies its cap only to Parent Two, so the page
    // shows the full 2,036.51. Had the paying parent been entered as Parent Two, the cap would be the basic share:
    // 8,000 / 9,000 x 2,208 (2 children, $9,000: 2,048 + 16% x 1,000) = 1,962.67. The engine returns that figure as the
    // calculator's reading for the paying parent.
    if (id === 'S06') eq(r.calcCap, 1962.67, 'S06 cap if the payer were Parent Two');
    else is(r.calcCap, undefined, `${id} no calculator cap`);
  }
  compared++;
}
is(compared, 29, '29 runs with results compared');

// Role swap: the same family gives the same amount whichever parent is "you".
for (const f of files) {
  const q = JSON.parse(fs.readFileSync(path.join(RUNS, f), 'utf8')).request;
  const kidsSel = q.selectedNumberOfChildren === '5+' ? 5 : Number(q.selectedNumberOfChildren);
  const a = { incY: Number(q.parentTwoMonthlyIncome), incO: Number(q.parentOneMonthlyIncome) };
  const b = { incY: a.incO, incO: a.incY };
  if (q.selectedCustodyType === 'Basic') { a.care = 'O'; b.care = 'Y'; a.kids = b.kids = kidsSel; }
  else if (q.selectedCustodyType === 'Shared') { a.care = b.care = 'shared'; a.kids = b.kids = kidsSel; a.nightsY = q.daysSpentWithParentTwo; b.nightsY = q.daysSpentWithParentOne; }
  else { a.care = b.care = 'split'; a.kids = b.kids = q.kidsWithParentOne + q.kidsWithParentTwo; a.splitY = q.kidsWithParentTwo; b.splitY = q.kidsWithParentOne; }
  const ra = calc(a), rb = calc(b);
  eq(ra.amount, rb.amount, `${f} role swap amount`);
  is(ra.payer === null ? null : ra.payer, rb.payer === null ? null : (rb.payer === 'Y' ? 'O' : 'Y'), `${f} role swap payer`);
}

// ---------- Hand-worked cases (research/wy-data.json "derived") ----------
// D1: you 4,200, other 2,800, 2 children with the other parent: combined 7,000 -> $4,500 line: 1,454 + 17.0% x 2,500 =
// 1,879.00; 60% = 1,127.40; 4,200 - 1,330 = 2,870, the reserve doesn't limit it.
let r = calc({ incY: 4200, incO: 2800, kids: 2 });
eq(r.amount, 1127.40, 'D1'); is(r.payer, 'Y', 'D1 payer'); is(r.reserve, undefined, 'D1 no reserve');
// D2: you 1,800, other 3,200, 2 children: 1,454 + 17% x 500 = 1,539.00; 36% = 554.04; 1,800 - 1,330 = 470.00.
r = calc({ incY: 1800, incO: 3200, kids: 2 });
eq(r.pre, 554.04, 'D2 share'); eq(r.amount, 470, 'D2 reserve'); is(r.reserve, true, 'D2 flag');
// Reserve boundary (net income exactly at the reserve, one cent above, and room exactly equal to the share).
// you 1,330.00, other 2,000, 1 child: share > 0, room 0 -> $0 with the reserve.
r = calc({ incY: 1330, incO: 2000 }); eq(r.amount, 0, 'net exactly $1,330: $0'); is(r.reserve, true, 'at the reserve');
r = calc({ incY: 1330.01, incO: 2000 }); eq(r.amount, 0.01, 'one cent above the reserve: $0.01'); is(r.reserve, true, 'one cent above');
// you 2,000, other 0, 2 children: 702 x 100% = 702.00; room 2,000 - 1,330 = 670 < 702 -> 670.
r = calc({ incY: 2000, incO: 0, kids: 2 }); eq(r.amount, 670, 'room below the share');
// Room exactly equal to the share: you 1,727.27, other 0, 1 child: 23% x 1,727.27 = 397.2721 -> 397.27 (100% yours);
// room 1,727.27 - 1,330 = 397.27, not less than the share, so the share stands.
r = calc({ incY: 1727.27, incO: 0 }); eq(r.pre, 397.27, 'share 397.27'); eq(r.amount, 397.27, 'room equal to the share: share kept'); is(r.reserve, undefined, 'equal room: no reserve');
// Previous cases:
// you 2,000, other 2,000, 1 child: combined 4,000 -> 898.00; 50% = 449.00; 2,000 - 1,330 = 670 > 449.
eq(calc({ incY: 2000, incO: 2000 }).amount, 449, 'reserve not reached');
// you 1,779, other 1,779: combined 3,558 -> 737 + 20.1% x 358 = 808.958 -> 808.96; half 404.48; 1,779 - 1,330 = 449 > 404.48.
eq(calc({ incY: 1779, incO: 1779 }).amount, 404.48, 'reserve room above the share');
// you 1,700, other 2,300: combined 4,000 -> 898; 42.5% = 381.65; room 370 < 381.65 -> 370.
eq(calc({ incY: 1700, incO: 2300 }).amount, 370, 'reserve room below the share');
// D3 shared: you 5,000 with 150 nights (41.10%), other 3,000 with 215 (58.90%), 1 child; 1,379 x 1.5 = 2,068.50;
// you 62.5% -> 1,292.8125, to the cent 1,292.81 (as the calculator does, S05) x 58.90% = 761.465 -> 761.47 (exactly
// 761.46509); other 37.5% -> 775.6875 -> 775.69 x 41.10% = 318.808 -> 318.81; you pay 442.66.
r = calc({ incY: 5000, incO: 3000, care: 'shared', nightsY: 150 });
eq(r.shared.total, 2068.5, 'D3 150%'); eq(r.shared.th.Y, 761.47, 'D3 you'); eq(r.shared.th.O, 318.81, 'D3 other'); eq(r.amount, 442.66, 'D3'); is(r.payer, 'Y', 'D3 payer');
// Shared threshold: "more than 25%" of 365 nights = 92 or more for each parent. 91 nights -> basic formula with the other
// parent as custodian (D3 incomes: 8,000 combined, 1,379 x 62.5% = 861.875 -> 861.88).
r = calc({ incY: 5000, incO: 3000, care: 'shared', nightsY: 91 });
is(r.care, 'O', '91 nights: basic'); is(r.flags.includes('sharedUnder'), true, '91 nights flag'); eq(r.amount, 861.88, '91 nights amount');
r = calc({ incY: 5000, incO: 3000, care: 'shared', nightsY: 92 });
is(r.care, 'shared', '92 nights: shared');
r = calc({ incY: 5000, incO: 3000, care: 'shared', nightsY: 274 });
is(r.care, 'Y', '274 nights with you: the other parent has 91, basic with you as custodian');
r = calc({ incY: 5000, incO: 3000, care: 'shared', nightsY: 182, contrib: false });
is(r.care, 'O', 'no substantial contribution: basic'); is(r.flags.includes('sharedNoContrib'), true, 'contrib flag');
// D4 split: you 4,000 with 1 child, other 2,000 with 2, 3 children: 1,740 + 19.2% x 1,500 = 2,028; per child 676;
// you 2/3 x 2 x 676 = 901.33; other 1/3 x 1 x 676 = 225.33; you pay 676.00.
r = calc({ incY: 4000, incO: 2000, kids: 3, care: 'split', splitY: 1 });
eq(r.amount, 676, 'D4'); is(r.payer, 'Y', 'D4 payer');
r = calc({ incY: 4000, incO: 2000, kids: 3, care: 'split', splitY: 3 });
is(r.care, 'Y', 'split with all children with you: basic, you custodial'); is(r.flags.includes('splitNone'), true, 'splitNone');
// D5 above the last line: you 18,000, other 12,000, 2 children: 3,171 + 15.3% x 15,000 = 5,466; 60% = 3,279.60.
eq(calc({ incY: 18000, incO: 12000, kids: 2 }).amount, 3279.6, 'D5');
// D6: you 900, other 0, 1 child: 23% x 900 = 207 (100% yours); 900 - 1,330 < 0 -> $0 (no minimum order).
r = calc({ incY: 900, incO: 0 });
eq(r.pre, 207, 'D6 share'); eq(r.amount, 0, 'D6 $0'); is(r.payer, null, 'D6 nobody pays');
// Zero and edges
r = calc({ incY: 0, incO: 0 }); eq(r.amount, 0, 'both $0'); is(r.share, null, 'both $0 shares');
r = calc({ incY: 0, incO: 4000 }); eq(r.amount, 0, 'payer $0'); eq(r.share.O, 1, 'other 100%');
is(calc({ incY: '', incO: 3000 }).error, 'income', 'blank income');
r = calc({ incY: 3000, incO: 2000, healthY: 5000 }); is(r.flags.includes('negativeY'), true, 'deductions above income'); eq(r.net.Y, 0, 'net floored at $0');
// Deductions (20-2-303(a)(iii)): you 3,400 after tax - 200 health - 150 prior support - 50 alimony = 3,000; other 2,000;
// 1 child: B01 again, 614.40.
r = calc({ incY: 3400, incO: 2000, healthY: 200, priorY: 150, courtY: 50 }); eq(r.net.Y, 3000, 'net after deductions'); eq(r.amount, 614.40, 'deductions');
r = calc({ incY: 3100, incO: 2000, penY: 100 }); eq(r.amount, 614.40, 'mandatory pension');

// ---------- Gross income estimate ----------
// You $5,000 gross, single, no dependents: 60,000 - 16,100 = 43,900; 10% x 12,400 + 12% x 31,500 = 5,020 -> 418.33 a month;
// FICA 7.65% x 5,000 = 382.50; after tax 4,199.17. Other $3,000, head of household with the child: 36,000 - 24,150 =
// 11,850 x 10% = 1,185 - child tax credit 2,200 -> 0; FICA 229.50; 2,770.50. Combined 6,969.67 -> 1 child, $4,500 line:
// 965 + 11.8% x 2,469.67 = 1,256.42; your share 4,199.17 / 6,969.67 x 1,256.42 = 756.983 -> 756.98.
r = calc({ incomeMode: 'gross', incY: 5000, incO: 3000 });
eq(r.p.Y.tax.fed, 418.33, 'gross: your federal tax'); eq(r.p.Y.tax.fica, 382.5, 'gross: your FICA'); eq(r.net.Y, 4199.17, 'gross: your net');
eq(r.p.O.tax.fed, 0, 'gross: other parent federal tax after the child tax credit'); eq(r.net.O, 2770.5, 'gross: other net');
eq(r.table.amount, 1256.42, 'gross: table'); eq(r.amount, 756.98, 'gross: amount');
eq(r.net.Y + r.net.O, 6969.67, 'gross: combined');
// Statuses follow the children: split -> both head of household for their own children.
r = calc({ incomeMode: 'gross', incY: 5000, incO: 3000, kids: 2, care: 'split', splitY: 1 });
is(r.p.Y.tax.status + r.p.O.tax.status, 'hohhoh', 'split statuses');
r = calc({ incomeMode: 'gross', incY: 5000, incO: 3000, care: 'shared', nightsY: 200 });
is(r.p.Y.tax.status + '/' + r.p.O.tax.status, 'hoh/single', 'shared: more nights claims');
// Very large incomes stay finite.
r = calc({ incY: 1e9, incO: 1e9, kids: 3 }); n++; assert.ok(isFinite(r.amount) && r.amount > 0, 'large incomes');
void C;

console.log(`ok: ${n} checks passed`);
