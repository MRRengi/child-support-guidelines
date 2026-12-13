// Ported from supportkept.com tests/ny.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// New York child support tests. Run: node tests/ny.test.js
// Expected values come from the primary sources (DRL 240(1-b) / FCA 413(1), SSL 111-i, the OTDA Child Support Standards
// Chart LDSS-4515 Rev. 03/26, the court worksheet UD-8(3)) or are worked by hand from them, step by step, in the comments.
// Never from our own code's output.
//
// The chart is the official numeric source: every one of its 9,505 cells (the 0-9,999 band and 1,900 rows of $100 x 5
// columns), parsed from the PDF by tools/fetch_ny.py into tools/data/ny.json, must equal our formula at the row's lower
// bound ("the calculations provided in the stated chart intervals are based upon the lower bound of the interval").
// The only official worked example with both parents' incomes is Exhibit 21 of the OTDA-commissioned 2023 guideline
// review (an illustration, not law), tested after the chart.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ny = require('../../dist/index.cjs').engine('ny');
const D = ny.data;
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
// Incomes given straight as CSSA income: FICA entered as 0, so no estimate is subtracted.
const run = (o) => ny.calc(Object.assign({ custodial: 'B', ficaA: 0, ficaB: 0 }, o));

// ---------- The 2026 figures (LDSS-4515 Rev. 03/26 cover: "$15,960", "$21,546", "$193,000"; DRL 240(1-b)(b)(3), (d)) ----------
is(D.cap, 193000, 'combined parental income amount from March 1, 2026');
is(D.ssr, 21546, 'self-support reserve 2026');
is(D.poverty, 15960, 'poverty guideline, one person, 2026');
is(Math.round(D.poverty * 1.35), D.ssr, 'reserve = 135% of the poverty guideline (DRL 240(1-b)(b)(6))');
is(JSON.stringify(D.pct), '{"1":0.17,"2":0.25,"3":0.29,"4":0.31,"5":0.35}', '17/25/29/31/no less than 35 percent');
is(D.minBelowPoverty, 300, '$25 a month'); is(D.minInReserve, 600, '$50 a month');

// ---------- Every chart cell against the statutory formula ----------
const chart = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'tools-data', 'ny.json'), 'utf8')).chart;
is(chart.length, 1901, '1,901 chart rows');
is(chart[0].join(' '), '0 9999 300 300 300 300 300', 'the 0-9,999 band');
is(chart[1900].join(' '), '199900 199999 33983 49975 57971 61969 69965', 'last row as printed');
let cells = 0;
for (const row of chart) {
  for (let k = 1; k <= 5; k++) {
    // The chart is the noncustodial parent's income alone with the percentage on all of it (cover note: above $193,000
    // the law "permits, but does not require" the percentages): with the other parent at $0 that is our "all income"
    // figure, and up to the cap it is also the presumptive amount.
    const r = run({ incA: row[0], incB: 0, kids: k });
    eq(r.all.total, row[1 + k], `chart ${row[0]} / ${k} children (all income)`); cells++;
    if (row[0] <= D.cap) {
      eq(r.total, row[1 + k], `chart ${row[0]} / ${k} children (presumptive)`);
      // Under the cap the other parent's income doesn't change the paying parent's basic amount:
      // combined x pct x (NCP / combined) = NCP x pct. Other parent's income chosen so combined = exactly $193,000.
      eq(run({ incA: row[0], incB: D.cap - row[0], kids: k }).total, row[1 + k], `chart ${row[0]} / ${k} with the other parent's income`);
    } else {
      // Above the cap, with nothing from the other parent: the presumptive part is the percentage of $193,000 only.
      eq(r.total, D.cap * D.pct[k], `chart row ${row[0]} / ${k}: presumptive amount on the first $193,000`);
    }
  }
}
is(cells, 9505, 'all 9,505 cells checked');
// Spot cells quoted from the printed chart (2026): around the low-income steps for one child, and the high rows.
for (const [inc, k, amt] of [[19200, 1, 300], [19300, 1, 600], [22100, 1, 600], [22200, 1, 654], [25600, 1, 4054], [25900, 1, 4354],
  [26000, 1, 4420], [50000, 2, 12500], [75000, 3, 21750], [100000, 4, 31000], [193000, 5, 67550], [199900, 4, 61969], [30000, 5, 8454], [33000, 5, 11454]]) {
  eq(run({ incA: inc, incB: 0, kids: k }).all.total, amt, `printed chart cell ${inc} / ${k}`);
}

// ---------- Exhibit 21, OTDA 2023 guideline review (monthly illustration) ----------
// Gross $3,000 and $2,000 a month, FICA $229.50 and $153.00, income $2,770.50 and $1,847.00, combined $4,617.50, shares
// 60% / 40%, two children 25%: $1,154.38 combined, "Base child support order ... $692.63".
// Yearly: gross 36,000 and 24,000; FICA estimated 7.65% = 2,754 (229.50 x 12) and 1,836 (153 x 12); income 33,246 and
// 22,164; combined 55,410; share 33,246 / 55,410 = 60%; 55,410 x 25% = 13,852.50; x 60% = 8,311.50 a year;
// / 12 = 692.625 -> $692.63 a month. These are the calculator's starting values.
{
  const r = ny.calc({ incA: 36000, incB: 24000, kids: 2, custodial: 'B', ficaA: '', ficaB: '' });
  eq(r.fica.A, 2754, 'Ex. 21 FICA obligor (229.50 x 12)'); eq(r.fica.B, 1836, 'Ex. 21 FICA custodial (153 x 12)');
  is(r.ficaEst.A, true, 'FICA estimated when blank');
  eq(r.income.A, 33246, 'Ex. 21 income obligor (2,770.50 x 12)'); eq(r.income.B, 22164, 'Ex. 21 income custodial (1,847 x 12)');
  eq(r.combined, 55410, 'Ex. 21 combined (4,617.50 x 12)');
  eq(r.share.A, 0.6, 'Ex. 21 obligor share 60%', 1e-12);
  eq(r.combinedObligation, 13852.5, 'Ex. 21 combined obligation (1,154.375 x 12)');
  eq(r.total, 8311.5, 'Ex. 21 yearly');
  eq(r.monthly, 692.63, 'Ex. 21 "Base child support order" $692.63 a month');
  is(r.payer, 'A', 'the parent without the majority of time pays');
}

// ---------- Low-income boundaries (DRL 240(1-b)(d); chart worksheet lines 3a-3c: "greater than or equal to") ----------
// Two children (25%): income left = 75% of income.
// 21,280 x .75 = 15,960 exactly = the poverty guideline: not "less than", so the reserve band: max(600, 21,280 - 21,546 < 0) = 600
{ const r = run({ incA: 21280, incB: 0, kids: 2 }); is(r.band, 'reserve', 'left exactly $15,960: reserve band'); eq(r.total, 600, '$50 a month'); }
// 21,279.99: basic 5,320.00 (5,319.9975 to the cent), left 15,959.99 < 15,960: $300
{ const r = run({ incA: 21279.99, incB: 0, kids: 2 }); is(r.band, 'poverty', 'one cent below: poverty band'); eq(r.total, 300, '$25 a month'); eq(r.monthly, 25, '$25.00 monthly'); }
// 28,728 x .75 = 21,546 exactly = the reserve: no adjustment, basic 28,728 x 25% = 7,182
{ const r = run({ incA: 28728, incB: 0, kids: 2 }); is(r.band, null, 'left exactly $21,546: no adjustment'); eq(r.total, 7182, 'basic 7,182'); }
// 28,727.99: basic 7,182.00 (7,181.9975), left 21,545.99 < 21,546: max(600, 28,727.99 - 21,546 = 7,181.99) = 7,181.99
{ const r = run({ incA: 28727.99, incB: 0, kids: 2 }); is(r.band, 'reserve', 'one cent below the reserve'); eq(r.total, 7181.99, 'income minus reserve'); }
// Zero income for the paying parent: left 0 < 15,960 -> $300 a year (the court may order less)
{ const r = run({ incA: 0, incB: 50000, kids: 1 }); eq(r.total, 300, 'zero income -> $300'); eq(r.monthly, 25, '$25 a month'); }
{ const r = run({ incA: 0, incB: 0, kids: 3 }); eq(r.total, 300, 'both zero -> $300'); }
// Missing income: no result
is(ny.calc({ incA: '', incB: 1000, kids: 1 }).error, 'income', 'blank income -> error');

// ---------- Hand-worked cases (research/NY.md section 12, re-derived) ----------
// NY-D1: A wages 80,000, FICA est. 80,000 x 7.65% = 6,120, NYC tax 3,000 -> 70,880; B 40,000, FICA 3,060 -> 36,940;
// 1 child: combined 107,820 x 17% = 18,329.40 x 70,880/107,820 = 12,049.60 (= 70,880 x 17%); / 12 = 1,004.13
{ const r = ny.calc({ incA: 80000, incB: 40000, kids: 1, custodial: 'B', localA: 3000 });
  eq(r.income.A, 70880, 'D1 income A'); eq(r.income.B, 36940, 'D1 income B'); eq(r.combinedObligation, 18329.4, 'D1 17% of combined');
  eq(r.total, 12049.6, 'D1 yearly'); eq(r.monthly, 1004.13, 'D1 monthly'); }
// NY-D2: 24,000 / 30,000, 1 child: basic 4,080; left 19,920 (reserve band): max(600, 24,000 - 21,546 = 2,454) = 2,454; 204.50
{ const r = run({ incA: 24000, incB: 30000, kids: 1 }); eq(r.basicCap, 4080, 'D2 basic'); is(r.band, 'reserve', 'D2 band'); eq(r.total, 2454, 'D2 yearly'); eq(r.monthly, 204.5, 'D2 monthly'); }
// NY-D3: 18,000 / 35,000, 2 children: basic 4,500, left 13,500 < 15,960 -> 300; 25.00
{ const r = run({ incA: 18000, incB: 35000, kids: 2 }); eq(r.total, 300, 'D3 yearly'); eq(r.monthly, 25, 'D3 monthly'); }
// NY-D4: 60,000 / 40,000, 2 children: basic 100,000 x 25% x 60% = 15,000; child care 12,000 x 60% = 7,200;
// custodial parent insures, 3,600 x 60% = 2,160 added: 24,360; 2,030
{ const r = run({ incA: 60000, incB: 40000, kids: 2, care: 12000, health: 3600, healthBy: 'B' });
  eq(r.care, 7200, 'D4 child care'); eq(r.health, 2160, 'D4 health added'); eq(r.total, 24360, 'D4 yearly'); eq(r.monthly, 2030, 'D4 monthly'); }
// NY-D4b: paying parent insures: the custodial parent's 40% x 3,600 = 1,440 deducted: 15,000 + 7,200 - 1,440 = 20,760; 1,730
{ const r = run({ incA: 60000, incB: 40000, kids: 2, care: 12000, health: 3600, healthBy: 'A' });
  eq(r.health, -1440, 'D4b health deducted'); eq(r.total, 20760, 'D4b yearly'); eq(r.monthly, 1730, 'D4b monthly'); }
// NY-D5: 250,000 / 50,000, 1 child: share 5/6; 193,000 x 17% = 32,810 x 5/6 = 27,341.666... -> 27,341.67; / 12 = 2,278.47.
// Percentage on all income: 300,000 x 17% x 5/6 = 42,500; 3,541.67. Excess part 15,158.33 (UD-8(3) Lines 9-9c).
{ const r = run({ incA: 250000, incB: 50000, kids: 1 });
  is(r.above, true, 'D5 above the cap'); eq(r.combinedObligation, 32810, 'D5 17% of $193,000');
  eq(r.total, 27341.67, 'D5 on the first $193,000'); eq(r.monthly, 2278.47, 'D5 monthly');
  eq(r.all.total, 42500, 'D5 percentage on all income'); eq(r.all.monthly, 3541.67, 'D5 all-income monthly'); eq(r.excess, 15158.33, 'D5 excess part'); }
// Who pays follows the majority-time parent (Bast v Rossoff), not income: B pays when A has the children.
// 60,000 x 25% = 15,000
{ const r = run({ incA: 90000, incB: 60000, kids: 2, custodial: 'A' }); is(r.payer, 'B', 'custodial A -> B pays'); eq(r.total, 15000, 'lower earner pays as noncustodial'); }

// ---------- The cap edge (SSL 111-i; DRL 240(1-b)(c)(2)-(3)) ----------
{ const r = run({ incA: 100000, incB: 93000, kids: 1 }); is(r.above, false, 'combined exactly $193,000 is not above'); eq(r.total, 17000, '100,000 x 17%'); }
{ const r = run({ incA: 100000, incB: 93000.01, kids: 1 }); is(r.above, true, 'one cent over'); eq(r.total, 17000, '32,810 x 100,000 / 193,000.01 = 16,999.9991 -> 17,000.00'); }
// Above the cap with a low-earning payer: 20,000 / 300,000, 1 child: share 6.25%; 193,000 x 17% x 6.25% = 2,050.625 ->
// 2,050.63; left 17,949.37 is in the reserve band: max(600, 20,000 - 21,546) = 600. All income: 3,400, left 16,600: 600.
{ const r = run({ incA: 20000, incB: 300000, kids: 1 }); eq(r.basicCap, 2050.63, 'low payer, cap basic'); eq(r.total, 600, 'low payer above cap: $600'); eq(r.all.total, 600, 'all income also $600'); }

// ---------- Add-ons in the low-income bands (UD-8(3) Section II heading) ----------
// D2 + child care 6,000: share 24,000 / 54,000 = 44.444%; 2,666.67. Reserve band: not added (court's discretion).
{ const r = run({ incA: 24000, incB: 30000, kids: 1, care: 6000 }); eq(r.care, 2666.67, 'care share'); is(r.cap.addOnsApply, false, 'reserve band: add-ons not added');
  eq(r.total, 2454, 'reserve band total without add-ons'); eq(r.cap.withAddOns, 5120.67, 'with add-ons if the court awards them'); }
// D3 + child care: below poverty, "Add on Expenses will not apply"
{ const r = run({ incA: 18000, incB: 35000, kids: 2, care: 6000 }); eq(r.total, 300, 'poverty band ignores add-ons'); eq(r.cap.withAddOns, 300, 'and shows none'); }
// Health deduction larger than the support (our convention: not below $0): 40,000 / 160,000, 1 child: 6,800;
// paying parent insures 10,000, custodial share 80% = 8,000 deducted -> -1,200 -> 0
{ const r = run({ incA: 40000, incB: 160000, kids: 1, health: 10000, healthBy: 'A' }); eq(r.total, 0, 'floored at 0'); is(r.cap.negative, true, 'flagged'); }

// ---------- Income deductions (DRL 240(1-b)(b)(5)(iii)(I), (vii)) ----------
// Maintenance A pays B 10,000: A 70,000 -> 60,000, B 30,000 -> 40,000 (UD-8(3) Section I Lines 2-3); 60,000 x 17% = 10,200
{ const r = run({ incA: 70000, incB: 30000, kids: 1, maintA: 10000 }); eq(r.income.A, 60000, 'maintenance off payer'); eq(r.income.B, 40000, 'added to recipient'); eq(r.total, 10200, 'maintenance case'); }
// Support paid for other children under an order, 5,000: 50,000 -> 45,000; 45,000 x 25% = 11,250
{ const r = run({ incA: 50000, incB: 20000, kids: 2, otherA: 5000 }); eq(r.total, 11250, 'other-children support deducted'); }
// Entered FICA beats the estimate; NYC tax deducted: 50,000 - 3,000 - 1,500 = 45,500 x 17% = 7,735
{ const r = ny.calc({ incA: 50000, incB: 20000, kids: 1, custodial: 'B', ficaA: 3000, localA: 1500, ficaB: '' });
  is(r.ficaEst.A, false, 'entered FICA used'); eq(r.total, 7735, 'entered FICA and NYC tax'); }
// FICA estimate above the 2026 Social Security wage base: 184,500 x 6.2% = 11,439 + 250,000 x 1.45% = 3,625
// + (250,000 - 200,000) x 0.9% = 450 -> 15,514
eq(ny.ficaEstimate(250000), 15514, 'FICA estimate at $250,000');
// Five or more children: "no less than thirty-five percent"; 7 children counts as 5+: 100,000 x 35% = 35,000
{ const r = run({ incA: 100000, incB: 0, kids: 7 }); is(r.kids, 5, '7 -> 5 or more'); eq(r.total, 35000, '35% minimum used'); }

// ---------- Exactly equal time (review M2): the page shows both choices, since neither DRL 240(1-b) nor Bast v Rossoff
// says which parent is custodial. You $80,000, other parent $40,000 gross (FICA estimated 7.65%), 2 children.
// Other parent custodial: you pay (80,000 - 6,120) x 25% = 73,880 x 25% = 18,470 a year; / 12 = 1,539.166... -> 1,539.17.
// You custodial: the other parent pays (40,000 - 3,060) x 25% = 36,940 x 25% = 9,235; / 12 = 769.583... -> 769.58.
{ const base = { incA: 80000, incB: 40000, kids: 2, ficaA: '', ficaB: '' };
  const r1 = ny.calc(Object.assign({ custodial: 'B' }, base)), r2 = ny.calc(Object.assign({ custodial: 'A' }, base));
  is(r1.payer, 'A', 'equal time, choice 1: you pay'); eq(r1.total, 18470, 'equal time, choice 1 yearly'); eq(r1.monthly, 1539.17, 'equal time, choice 1 monthly');
  is(r2.payer, 'B', 'equal time, choice 2: other parent pays'); eq(r2.total, 9235, 'equal time, choice 2 yearly'); eq(r2.monthly, 769.58, 'equal time, choice 2 monthly'); }
// Review L1: the page's above-cap example uses income after FICA ($250,000 and $50,000 entered as CSSA income) and is
// tested above as NY-D5. The same numbers typed as GROSS: FICA est. 15,514 and 3,825 -> 234,486 and 46,175; combined
// 280,661; 32,810 x 234,486 / 280,661 = 27,412.02; all income 234,486 x 17% = 39,862.62.
{ const r = ny.calc({ incA: 250000, incB: 50000, kids: 1, custodial: 'B', ficaA: '', ficaB: '' });
  eq(r.income.A, 234486, 'gross 250,000 after FICA'); eq(r.total, 27412.02, 'gross inputs: on the first $193,000'); eq(r.all.total, 39862.62, 'gross inputs: all income'); }

// ---------- Above the cap: the two figures the page shows (overseer note 30) ----------
// DRL 240(1-b)(c)(3) fixes no amount for income above the cap, so the headline is labelled "On the first $193,000" and
// the phone bar shows r.range (low - high), never the low figure alone. Under the cap there is no range.
{ const r = run({ incA: 250000, incB: 50000, kids: 1 });   // NY-D5 above
  eq(r.range.low, 2278.47, 'D5 range low = monthly on the first $193,000'); eq(r.range.high, 3541.67, 'D5 range high = 17% of all income, monthly');
  eq(r.range.lowYear, 27341.67, 'D5 range low, yearly'); eq(r.range.highYear, 42500, 'D5 range high, yearly');
  eq(r.range.excessIncome, 107000, 'D5 combined income above the cap: 300,000 - 193,000'); }
// Note 30 input, typed as GROSS: you 260,000, other parent 60,000, 1 child, FICA estimated.
// FICA you: 184,500 x 6.2% = 11,439 + 260,000 x 1.45% = 3,770 + (260,000 - 200,000) x 0.9% = 540 -> 15,749; income 244,251.
// FICA other: 60,000 x 7.65% = 4,590; income 55,410. Combined 299,661; above the cap by 106,661.
// On the first $193,000: 32,810 x 244,251 / 299,661 = 26,743.137... -> 26,743.14; / 12 = 2,228.595 -> 2,228.60.
// 17% of all income: 244,251 x 17% = 41,522.67; / 12 = 3,460.2225 -> 3,460.22.
{ const r = ny.calc({ incA: 260000, incB: 60000, kids: 1, custodial: 'B', ficaA: '', ficaB: '' });
  eq(r.income.A, 244251, 'note 30: your income after FICA'); eq(r.income.B, 55410, 'note 30: other parent after FICA');
  eq(r.combined, 299661, 'note 30: combined'); eq(r.range.excessIncome, 106661, 'note 30: combined income above the cap');
  eq(r.range.lowYear, 26743.14, 'note 30: yearly on the first $193,000'); eq(r.range.low, 2228.60, 'note 30: $2,228.60 a month on the first $193,000');
  eq(r.range.highYear, 41522.67, 'note 30: yearly with 17% on all'); eq(r.range.high, 3460.22, 'note 30: $3,460.22 a month with 17% on all'); }
// Low-earning payer above the cap (20,000 / 300,000, worked above): both figures are $600 a year, so no spread: high = low.
{ const r = run({ incA: 20000, incB: 300000, kids: 1 }); eq(r.range.low, 50, 'low payer: range low $50'); eq(r.range.high, 50, 'low payer: range high = low'); }
{ is(run({ incA: 100000, incB: 93000, kids: 1 }).range, null, 'exactly at the cap: no range');
  is(run({ incA: 60000, incB: 40000, kids: 2 }).range, null, 'under the cap: no range'); }
// Note 32 input: you 2,500,000, other parent 900,000, 1 child, FICA estimated: 11,439 + 36,250 + 20,700 = 68,389 -> 2,431,611;
// 11,439 + 13,050 + 6,300 = 30,789 -> 869,211; combined 3,300,822. Low: 32,810 x 2,431,611 / 3,300,822 = 24,170.0876 -> 24,170.09
{ const r = ny.calc({ incA: 2500000, incB: 900000, kids: 1, custodial: 'B', ficaA: '', ficaB: '' });
  eq(r.income.A, 2431611, 'note 32: your income after FICA'); eq(r.combined, 3300822, 'note 32: combined');
  eq(r.range.lowYear, 24170.09, 'note 32: on the first $193,000'); eq(r.range.highYear, 413373.87, 'note 32: 2,431,611 x 17%'); }

// Review 6, M3: the low-income rules can hold the all-income figure down. Compare like with like.
// (1) You 385,000 (custodial), other parent 25,500, 1 child, child care 6,000. FICA you: 11,439 + 5,582.50 + 185,000 x 0.9% =
// 1,665 -> 18,686.50; income 366,313.50. Other: 25,500 x 7.65% = 1,950.75 -> 23,549.25. Combined 389,862.75; share 6.0404%.
// Cap: 32,810 x 0.0604039 = 1,981.85; 23,549.25 - 1,981.85 = 21,567.40, above the $21,546 reserve: no band; child care
// 6,000 x 0.0604039 = 362.42; total 2,344.27 -> 195.36 a month.
// All income: 389,862.75 x 17% = 66,276.67 x 0.0604039 = 4,003.37; 23,549.25 - 4,003.37 = 19,545.88 is under the reserve:
// greater of 600 or 23,549.25 - 21,546 = 2,003.25; the court may add the child care: 2,365.67 -> 197.14 (with add-ons, like the
// capped figure). So the range is 195.36 - 197.14, not a lower "upper" figure of 166.94.
{ const r = ny.calc({ incA: 385000, incB: 25500, kids: 1, custodial: 'A', care: 6000, ficaA: '', ficaB: '' });
  eq(r.monthly, 195.36, 'M3 (1): on the first $193,000'); is(r.all.band, 'reserve', 'M3 (1): all-income figure in the reserve band');
  eq(r.all.total, 2003.25, 'M3 (1): all income without add-ons'); eq(r.range.allYear, 2365.67, 'M3 (1): like with like, with add-ons');
  eq(r.range.high, 197.14, 'M3 (1): range high'); is(r.range.limited, false, 'M3 (1): not limited'); }
// (2) You 190,000 (custodial), other parent 23,000, 2 children. Incomes 175,806 and 21,240.50; combined 197,046.50; share 10.7794%.
// Cap: 48,250 x 0.1077944 = 5,201.08; 21,240.50 - 5,201.08 = 16,039.42 (reserve band): greater of 600 or 21,240.50 - 21,546
// (below zero) = 600 -> 50 a month. All: 197,046.50 x 25% = 49,261.63 x 0.1077944 = 5,310.13; 21,240.50 - 5,310.13 = 15,930.37,
// under the $15,960 poverty line: $25 a month. The all-income figure is lower, so no range: high = low = 50, limited.
{ const r = ny.calc({ incA: 190000, incB: 23000, kids: 2, custodial: 'A', ficaA: '', ficaB: '' });
  eq(r.monthly, 50, 'M3 (2): $50 on the first $193,000'); is(r.all.band, 'poverty', 'M3 (2): all income in the poverty band');
  eq(r.range.allMonthly, 25, 'M3 (2): $25 with 17% on all'); is(r.range.limited, true, 'M3 (2): limited by the low-income rules');
  eq(r.range.high, 50, 'M3 (2): no range, high = low'); }

console.log(`ok: ${n} checks passed`);
