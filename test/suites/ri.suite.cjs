// Ported from supportkept.com tests/ri.test.js at commit e056432 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Rhode Island calculator tests. Run: node tests/ri.test.js
// Sources (sources/rhode-island/, see its README): Rhode Island Family Court Administrative Order 2023-02 (schedule of basic
// child support obligations effective July 1, 2023, the report on its use, and Exhibits 1-9), AO 2018-01 (shared
// placement), AO 2017-01 and AO 2012-05 (worksheet instructions), worksheet FC-78 (revised July 2023), all read live on
// courts.ri.gov on 2026-11-15; R.I. Gen. Laws 15-5-16.2 (Internet Archive capture of June 16, 2026).
// Official examples: Exhibits 1-9 of AO 2023-02, every one reproduced below to the figures printed. The share rounding that
// fits all of them: to a tenth of a percent, then to a whole percent (Exhibit 5: 45.458% -> 45.5% -> 46%). Schedule cells quoted below are as printed in the scanned schedule; every other expected value is worked by hand
// in the comments, never taken from this code's output. The Office of Child Support Services' site (ocss.ri.gov) shows a
// browser check to programs here, so no official calculator runs could be saved.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ri = require('../../dist/index.cjs').engine('ri');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = ri.data;
const calc = (o) => ri.calc(Object.assign({ kids: 1, place: 'O', incY: 0, incO: 0 }, o));
const row = (inc) => D.amt[(inc - D.first) / D.step];

// ---------- The schedule, as printed ----------
is(D.amt.length, 774, '774 rows, "1350" to "40000" in $50 steps');
is(D.first, 1350, 'first row 1350'); is(D.last, 40000, 'last row 40000'); is(D.step, 50, '$50 rows');
is(row(1350).join(), '50,50,50,50,50,50', 'row 1350: "50 50 50 50 50 50"');
is(row(1400).join(), '71,72,73,73,74,75', 'row 1400: "71 72 73 73 74 75"');
is(row(2050).join(), '408,535,541,546,552,558', 'row 2050: "408 535 541 546 552 558"');
is(row(3900).join(), '736,1120,1354,1512,1664,1808', 'row 3900: "736 1120 1354 1512 1664 1808"');
is(row(4300).join(), '808,1215,1462,1634,1797,1953', 'row 4300: "808 1215 1462 1634 1797 1953"');
is(row(40000).join(), '3281,4819,5614,6271,6898,7498', 'row 40000: "3281 4819 5614 6271 6898 7498"');
// shaded (self-support reserve) cells: one child to 1800 ("354" shaded, "373" not), two to 2250 ("669"), three to 2550
// ("893"), four to 3000 ("1221"), five to 3350 ("1484"), six to 3600 ("1685")
is(D.shadedTo.join(), '1800,2250,2550,3000,3350,3600', 'shaded cells end at 1800/2250/2550/3000/3350/3600');
// the cells the exhibits use
[[4900, 2, 1356], [4800, 2, 1333], [4350, 2, 1227], [4300, 2, 1215], [4250, 2, 1203], [4900, 3, 1628], [3250, 1, 622], [3250, 2, 959],
  [4900, 1, 902], [40000, 1, 3281], [2600, 1, 507], [2300, 2, 698]].forEach(([inc, k, v]) => is(row(inc)[k - 1], v, `exhibit cell ${inc}/${k}`));
// the two parses agree (research/ri-data.json: RapidOCR; tools/data/ri.json: Windows OCR, checked by tools/fetch_ri.py)
const res = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'ri-research-parse.json'), 'utf8'));
let bad = 0;
res.schedule.rows.forEach((r, j) => { if (r[0] !== D.first + j * D.step) bad++; for (let k = 1; k <= 6; k++) if (r[k] !== D.amt[j][k - 1]) bad++; });
is(res.schedule.rows.length, D.amt.length, 'research parse has the same rows'); is(bad, 0, 'every cell equals the research parse');
// every column rises with income, every row with children
bad = 0;
D.amt.forEach((r, j) => { for (let k = 1; k < 6; k++) if (r[k] < r[k - 1]) bad++; if (j) for (let k = 0; k < 6; k++) if (r[k] < D.amt[j - 1][k]) bad++; });
is(bad, 0, 'monotone rows and columns');

// ---------- Line 6: "round the combined adjusted gross income upward to the next highest $50.00 increment" ----------
// AO 2023-02 quoting AO 87-02: "$1,951.00 through $1,976.00 through $1,999.00 should be rounded to $2,000.00"
[1951, 1976, 1999, 2000].forEach((c) => is(ri.sched(c, 2).row, 2000, `combined ${c} -> row 2000`));
is(ri.sched(2000.01, 2).row, 2050, '2,000.01 -> 2,050 (always upward, "regardless of whichever ... may be closest")');
is(ri.sched(1300, 1).below, true, '1,300 has no row (first row 1,350)');
is(ri.sched(1300.01, 1).amount, 50, '1,300.01 -> row 1,350, $50');
is(ri.sched(40000, 1).amount, 3281, '40,000 on the schedule');
is(ri.sched(40000.01, 1).above, true, 'over 40,000: above the schedule');

// ---------- Exhibit 1: basic guideline, no deductions, no day care ----------
// CP $2,580, NCP $2,288, 2 children: line 4 combined $4,868; line 5 53% / 47%; line 6 "1356"; line 9 "$637.32";
// line 10 "$148.21 W"; line 11 "$148 per WEEK"
let r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O' });
eq(r.combined, 4868, 'Ex1 line 4 combined'); is(r.line6.row, 4900, 'Ex1 rounded up to 4,900'); is(r.line6.amount, 1356, 'Ex1 line 6 "1356"');
eq(r.share.Y, 0.47, 'Ex1 line 5 "47%"', 1e-9); eq(r.share.O, 0.53, 'Ex1 "53%"', 1e-9);
eq(r.monthly, 637.32, 'Ex1 line 9-10 "$637.32"'); eq(r.weekly, 148.21, 'Ex1 line 10 "$148.21 W"'); is(r.line11, 148, 'Ex1 line 11 "$148"');
is(r.line13, 148, 'Ex1 line 13 "$148"'); is(r.payer, 'Y', 'Ex1: the non-custodial parent pays'); eq(r.amount, 637.32, 'Ex1 monthly headline');
// role swap: the same family with "you" as the custodial parent
let s = calc({ incY: 2580, incO: 2288, kids: 2, place: 'Y' });
eq(s.monthly, 637.32, 'Ex1 swapped'); is(s.payer, 'O', 'Ex1 swapped: the other parent pays'); is(s.line11, 148, 'Ex1 swapped weekly');

// ---------- Exhibit 2: "Cash Medical" contribution to the State (children on state medical assistance) ----------
// NCP line 2b "-114.40 5% of gross income"; line 4 2,173.60 / combined 4,753.60; 54% / 46%; line 6 "1333"; line 9 "$613.18";
// line 10 "$142.60 W"; line 11 "$143"; line 12 "$27" (114.40 / 4.3 = 26.60); line 13 "$170"
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', medWho: 'state' });
eq(r.cash, 114.40, 'Ex2 cash medical 5% x 2,288'); eq(r.agi.Y, 2173.60, 'Ex2 line 4 NCP'); eq(r.combined, 4753.60, 'Ex2 combined');
is(r.line6.amount, 1333, 'Ex2 line 6'); eq(r.share.Y, 0.46, 'Ex2 "46%"', 1e-9); eq(r.monthly, 613.18, 'Ex2 line 9 "$613.18"');
eq(r.weekly, 142.60, 'Ex2 "$142.60 W"', 0.006); is(r.line11, 143, 'Ex2 line 11'); is(r.line12, 27, 'Ex2 line 12'); is(r.line13, 170, 'Ex2 line 13 "$170"');
eq(r.amount, 613.18 + 114.40, 'Ex2 monthly support plus cash medical');

// ---------- Exhibit 3: cash medical to the custodial parent, who insures privately ($125 a week) ----------
// "CP pays med ins of $125 wk": 125 x 4.3 = 537.50 a month; NCP "-114.40 5% of NCP gross income up to actual cost";
// CP "-423.10" (537.50 - 114.40); line 4 2,156.90 / 2,173.60 / 4,330.50; 50% / 50%; line 6 "1227"; line 9-10 "$613.50";
// line 11 "$143" (613.50 / 4.3 = 142.67); line 12 "$27"; line 13 "$170"
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', medWho: 'O', medCost: 537.50 });
eq(r.cash, 114.40, 'Ex3 cash'); eq(r.ded.O.med, 423.10, 'Ex3 CP line 2b "-423.10"'); eq(r.agi.O, 2156.90, 'Ex3 CP line 4');
eq(r.combined, 4330.50, 'Ex3 combined'); is(r.line6.amount, 1227, 'Ex3 line 6'); eq(r.share.Y, 0.50, 'Ex3 "50%"', 1e-9);
eq(r.monthly, 613.50, 'Ex3 "$613.50"'); is(r.line11, 143, 'Ex3 line 11'); is(r.line12, 27, 'Ex3 line 12'); is(r.line13, 170, 'Ex3 line 13');
// the contribution "shall not exceed the actual premium cost to the custodial parent" (AO 2012-05): premium $80 -> cash $80
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', medWho: 'O', medCost: 80 });
eq(r.cash, 80, 'cash medical limited to the premium'); eq(r.ded.O.med, 0, 'nothing left for the CP to deduct');

// ---------- Exhibit 4: the non-custodial parent insures the children ($125 weekly) ----------
// NCP line 2b "-537.50"; line 4 1,750.50 / combined 4,330.50; 60% / 40%; line 6 "1227"; line 9-10 "$490.80";
// line 11 "$114" (490.80 / 4.3 = 114.14); no cash medical
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', medWho: 'Y', medCost: 537.50 });
eq(r.agi.Y, 1750.50, 'Ex4 NCP line 4'); eq(r.share.Y, 0.40, 'Ex4 "40%"', 1e-9); eq(r.monthly, 490.80, 'Ex4 "$490.80"');
is(r.line11, 114, 'Ex4 line 11 "$114"'); is(r.line12, 0, 'Ex4 no cash medical'); is(r.line13, 114, 'Ex4 line 13');

// ---------- Exhibit 5: additional dependents ----------
// "CUSTODIAL PARENT 1 add'l child in home, not w/NCP": "-253.50" = 50% of 507 (one child at 2,580 -> row 2,600);
// "NON-CUSTODIAL PARENT 2 add'l children in home, not w/CP": "-349" = 50% of 698 (two children at 2,288 -> row 2,300);
// line 4 "$2326.50" / "$1939" / "$4265.50"; line 6 "$1215" (row 4,300); line 5 "54%" / "46%": 1,939 / 4,265.50 = 45.458%,
// to a tenth 45.5%, to a whole percent (half up) 46%; line 9 "$558.90" (46% x 1,215); line 10 "$129.97"; line 11 "$130".
// (The nearest whole percent of 45.458% would be 45%; the exhibit's two-step rounding gives 46%. With 45%: $546.75.)
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', depY: 2, depO: 1 });
eq(r.ded.O.dep, 253.50, 'Ex5 CP "-253.50"'); eq(r.ded.Y.dep, 349, 'Ex5 NCP "-349"'); eq(r.agi.O, 2326.50, 'Ex5 CP line 4');
eq(r.agi.Y, 1939, 'Ex5 NCP line 4'); eq(r.combined, 4265.50, 'Ex5 combined'); is(r.line6.amount, 1215, 'Ex5 line 6 "$1215"');
eq(r.share.Y, 0.46, 'Ex5 line 5 "46%"', 1e-9); eq(r.share.O, 0.54, 'Ex5 "54%"', 1e-9); eq(r.tenth, 45.5, 'Ex5 45.458% -> 45.5% at a tenth', 1e-9);
eq(r.monthly, 558.90, 'Ex5 line 9 "$558.90"'); eq(Math.floor(r.weekly * 100) / 100, 129.97, 'Ex5 line 10 "$129.97" (558.90 / 4.3 = 129.976; the exhibits print the cents dropped)', 1e-9); is(r.line11, 130, 'Ex5 line 11 "$130"');
is(r.halfPct, true, 'Ex5: the half-up step decided'); eq(r.alt.monthly, 546.75, 'Ex5 neighbour (45%), shown as a rounding note only');
// with the other parent of the additional children earning $1,000: NCP 2,288 + 1,000 = 3,288 -> row 3,300, two children 969
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', depY: 2, depIncY: 1000 });
eq(r.ded.Y.dep, 484.50, '50% of 969 at the two parents\' combined 3,300');

// ---------- Exhibit 6(a)/(b): day care paid by the custodial parent, $180 a week ----------
// 6(b): 180 x 4.3 x 12 = $9,288 a year; credit 27% (CP's $30,960) x $6,000 = $1,620; net 7,668 / 12 = "$639" (line 7);
// (H) "LINE (G) x EACH PARTY'S INCOME SHARE %. INSERT ON LINE 2d": CP 53% x 639 = 338.67 -> "-339", NCP 47% x 639 =
// 300.33 -> "-300"; line 4 "$2241" / "$1988" / "$4229"; 53% / 47%; line 6 "1203"; line 7 "639"; line 8 "$1842";
// line 9 "$865.74"; line 10 "$201.33 W"; line 11 "$201"
eq((180 * 4.3 * 12 - 0.27 * 6000) / 12, 639, 'Ex6(b) net monthly day care');
r = calc({ incY: 2288, incO: 2580, kids: 2, place: 'O', care: 639 });
is(r.ded.O.care, 339, 'Ex6 CP line 2d "-339"'); is(r.ded.Y.care, 300, 'Ex6 NCP line 2d "-300"'); eq(r.combined, 4229, 'Ex6 combined');
is(r.line6.amount, 1203, 'Ex6 line 6'); eq(r.line8, 1842, 'Ex6 line 8'); eq(r.monthly, 865.74, 'Ex6 line 9 "$865.74"');
eq(Math.floor(r.weekly * 100) / 100, 201.33, 'Ex6 line 10 "$201.33 W" (865.74 / 4.3 = 201.335, cents dropped)', 1e-9); is(r.line11, 201, 'Ex6 line 11 "$201"');

// ---------- Exhibit 7: split placement (2 children with the plaintiff, 1 with the defendant) ----------
// "Utilize support for 3 children at combined gross of $4,900 (round up)": "$1628"; plaintiff "-1085" (2/3), defendant
// "-543" (1/3); line 4 "$1495" / "$1745" / "$3240"; 46% / 54%; "Utilize support for 1 child at $3,240 gross" "$622",
// "2 children" "$959"; "46% of $622 = $286.12", "54% of $959 = $517.86"; "$517.86 - $286.12 = $231.74"; "$232 per MONTH"
// You are the defendant ($2,288, one child lives with you).
r = calc({ incY: 2288, incO: 2580, kids: 3, place: 'split', kidsY: 1 });
is(r.split.all.amount, 1628, 'Ex7 "$1628"'); is(r.split.O, 1085, 'Ex7 "-1085"'); is(r.split.Y, 543, 'Ex7 "-543"');
eq(r.agi.O, 1495, 'Ex7 "$1495"'); eq(r.agi.Y, 1745, 'Ex7 "$1745"'); eq(r.combined, 3240, 'Ex7 "$3240"');
eq(r.share.O, 0.46, 'Ex7 "46%"', 1e-9); is(r.splitO.amount, 622, 'Ex7 "$622"'); is(r.splitY.amount, 959, 'Ex7 "$959"');
eq(r.owe.O, 286.12, 'Ex7 "$286.12"'); eq(r.owe.Y, 517.86, 'Ex7 "$517.86"'); eq(r.monthly, 231.74, 'Ex7 "$231.74"');
is(r.monthlyRounded, 232, 'Ex7 "$232 per MONTH"'); is(r.payer, 'Y', 'Ex7: the defendant pays');
s = calc({ incY: 2580, incO: 2288, kids: 3, place: 'split', kidsY: 2 });
eq(s.monthly, 231.74, 'Ex7 swapped'); is(s.payer, 'O', 'Ex7 swapped payer');
is(calc({ incY: 2288, incO: 2580, kids: 1, place: 'split' }).error, 'split', 'split needs two children');

// ---------- Exhibit 8: shared placement, one child ----------
// combined $4,868 (the exhibit's line 4 prints the plaintiff's "$250" for $2,580, a printing slip: its combined "$4868"
// and 53% use 2,580); 53% / 47%; line 6 "$902"; line 9 "$478.06" / "$423.94"; "$54.12 MO"; "$54 per MONTH Pl pays to Def"
r = calc({ incY: 2580, incO: 2288, kids: 1, place: 'shared' });
is(r.line6.amount, 902, 'Ex8 line 6'); eq(r.line9.Y, 478.06, 'Ex8 "$478.06"'); eq(r.line9.O, 423.94, 'Ex8 "$423.94"');
eq(r.monthly, 54.12, 'Ex8 "$54.12 MO"'); is(r.monthlyRounded, 54, 'Ex8 "$54 per MONTH"'); is(r.payer, 'Y', 'Ex8 "Pl pays to Def"');
s = calc({ incY: 2288, incO: 2580, kids: 1, place: 'shared' });
eq(s.monthly, 54.12, 'Ex8 swapped'); is(s.payer, 'O', 'Ex8 swapped payer');
eq(calc({ incY: 3000, incO: 3000, kids: 2, place: 'shared' }).monthly, 0, 'shared, equal incomes: $0');

// ---------- Exhibit 9: combined income over $40,000 ----------
// Parent A $310,000 a year ("25,833" a month, "62.6%"), Parent B $185,000 ("15,417", "37.4%"), total "$41,250";
// "41,250/40,000 = 103%"; "$3281*1.03" = "$3,379"; "2,116 per month" / "1,263 per month"; "Parent without placement pays"
// By hand: 3,281 x 1.03 = 3,379.43; 25,833 / 41,250 = 0.6262545 x 3,379.43 = 2,116.385 -> $2,116.38 (cents rounded half up
// from 2,116.3855); 15,417 / 41,250 = 0.3737455 x 3,379.43 = 1,263.045 -> 1,263.
r = calc({ incY: 25833, incO: 15417, kids: 1, place: 'O' });
is(r.line6.above, true, 'Ex9 above the schedule'); eq(r.line6.ratio, 1.03, 'Ex9 "103%"', 1e-9); eq(r.line6.amount, 3379.43, 'Ex9 $3,281 x 1.03');
is(ri.dollar(r.line6.amount), 3379, 'Ex9 "$3,379"'); eq(r.share.Y, 25833 / 41250, 'Ex9 exact shares', 1e-12);
is(ri.dollar(r.monthly), 2116, 'Ex9 Parent A "2,116 per month"'); eq(r.monthly, 2116.38, 'Ex9 cents'); is(ri.dollar(r.line9.O), 1263, 'Ex9 Parent B "1,263 per month"');
// AO 2012-05's high-income example (2007 schedule, $30,000 top): "$400,000 divided by $360,000 = 1.11 x $2,960 = $3,285.60"
eq(Math.round(400000 / 360000 * 100) / 100 * 2960, 3285.60, 'AO 2012-05: ratio taken as 1.11');

// ---------- Edges ----------
// below the schedule: combined $1,200 -> no amount (case by case, normally $20-$50 a month)
r = calc({ incY: 600, incO: 600, kids: 1 });
is(r.below, true, 'combined 1,200: below the schedule'); is(r.amount, null, 'no amount shown below the schedule');
r = calc({ incY: 0, incO: 0, kids: 3 });
is(r.below, true, 'both parents at $0: below the schedule'); is(r.share, null, 'no shares to divide');
// paying parent at $0, other parent $3,000: share 0% -> $0
r = calc({ incY: 0, incO: 3000, kids: 1 });
eq(r.monthly, 0, 'paying parent with no income: $0 share'); is(r.payer, null, 'no payer'); eq(r.share.O, 1, 'other parent 100%', 1e-9);
// the first row: $700 + $650 = 1,350 -> $50; at 1,300.01 still $50 (row 1,350) times the share: 700 / 1,350 = 51.85% -> 52%
r = calc({ incY: 700, incO: 650, kids: 1 });
is(r.line6.amount, 50, 'row 1,350: $50'); eq(r.monthly, 26, '52% of $50'); is(r.flags.indexOf('shaded') >= 0, true, 'shaded cell flagged');
// shading boundary: one child at 1,800 shaded, 1,850 not
is(ri.sched(1800, 1).shaded, true, '1,800 one child shaded'); is(ri.sched(1801, 1).shaded, false, '1,801 -> row 1,850 not shaded');
// deductions larger than income -> line 4 counts as $0
r = calc({ incY: 1000, incO: 4000, kids: 1, psY: 1500 });
eq(r.agi.Y, 0, 'negative line 4 counts as 0'); is(r.flags.indexOf('negativeY') >= 0, true, 'flagged'); eq(r.monthly, 0, 'and the share is $0');
// half a percent: $5,000 paying / $3,000: 62.5% -> 63% for the paying parent, 37% for the other (our convention);
// row 8,000, one child
r = calc({ incY: 5000, incO: 3000, kids: 1 });
eq(r.share.Y, 0.63, '62.5% -> 63%', 1e-9); eq(r.share.O, 0.37, 'other parent the rest', 1e-9); is(r.halfPct, true, 'half percent flagged');
eq(r.alt.monthly, 0.62 * 1185, 'neighbour for the rounding note: 62% x 1,185 = 734.70'); is(r.line11, 174, '746.55 / 4.3 = 173.62 -> $174');
s = calc({ incY: 3000, incO: 5000, kids: 1, place: 'Y' });
eq(s.monthly, r.monthly, 'same family, roles swapped'); eq(s.share.O, 0.63, 'swapped share', 1e-9);
eq(r.monthly, 0.63 * row(8000)[0], 'one-child family: 63% of the row-8,000 amount');
// six children, top of the schedule
r = calc({ incY: 30000, incO: 10000, kids: 6 });
is(r.line6.amount, 7498, 'row 40,000, six children: "7498"'); eq(r.monthly, 0.75 * 7498, '75% of 7,498');
// over $40,000 just above: ratio 1.00 -> the $40,000 amount
r = calc({ incY: 30000, incO: 10000.01, kids: 1 });
eq(r.line6.amount, 3281, '40,000.01: ratio 1.00 x 3,281');
// crossing $40,000 combined (two children): whole-percent shares on the schedule, exact shares above it (Exhibits 1-8 vs 9)
r = calc({ incY: 37000, incO: 3000, kids: 2 });
is(r.line6.amount, 4819, 'row 40,000, two children: "4819"'); eq(r.monthly, 0.93 * 4819, '92.5% -> 93% x 4,819 = 4,481.67'); is(r.altWhole, undefined, 'no alternate on the schedule');
r = calc({ incY: 37025, incO: 3000, kids: 2 });
eq(r.line6.amount, 4819, '40,025: ratio 1.00 x 4,819'); eq(r.monthly, 37025 / 40025 * 4819, 'exact share 92.504% = 4,457.80');
eq(r.altWhole.monthly, 0.93 * 4819, 'whole-percent figure shown: 4,481.67'); eq(r.altWhole.share, 0.93, 'whole-percent share', 1e-9);
s = calc({ incY: 3000, incO: 37025, kids: 2, place: 'Y' });
eq(s.altWhole.monthly, r.altWhole.monthly, 'same family, roles swapped: same whole-percent figure');
// additional dependents with income below the schedule: no deduction
r = calc({ incY: 1000, incO: 4000, kids: 1, depY: 1 });
eq(r.ded.Y.dep, 0, 'other child at combined 1,000: below the schedule, no deduction'); is(r.flags.indexOf('depBelowY') >= 0, true, 'flagged');
// medical cash contribution only for the non-custodial parent: in shared placement it isn't computed
r = calc({ incY: 4000, incO: 3000, kids: 1, place: 'shared', medWho: 'state' });
eq(r.cash, 0, 'shared placement: no automatic cash medical'); is(r.flags.indexOf('stateNoNcp') >= 0, true, 'flagged');
// combined 1,320: rounds up to the first row (1,350, $50), flagged for the "less than $1,350" note; 700/1,320 = 53.03% -> 53%
r = calc({ incY: 700, incO: 620, kids: 2 });
is(r.belowFirstRow, true, '1,320 below the first row'); eq(r.monthly, 26.5, '53% of $50');
is(calc({ incY: 700, incO: 650, kids: 2 }).belowFirstRow, false, 'combined 1,350 is on the first row');
// child care larger than the incomes: line 2d takes each parent's share (50% x 9,000 = 4,500 > 2,000), line 4 $0
r = calc({ incY: 2000, incO: 2000, kids: 2, care: 9000 });
is(r.below, true, 'nothing to divide'); is(r.flags.indexOf('careExceedsY') >= 0 && r.flags.indexOf('careExceedsO') >= 0, true, 'child care flagged as the reason');
// share rounding: tenth then whole percent; 1,000 / 2,222 = 45.0045% -> 45.0% -> 45%; 1,000 / 2,000.4 = 49.99% -> 50.0% -> 50%
eq(calc({ incY: 1000, incO: 1222, kids: 1 }).share.Y, 0.45, '45.0045% -> 45%', 1e-9);
eq(calc({ incY: 1000, incO: 1000.4, kids: 1 }).share.Y, 0.50, '49.99% -> 50.0% -> 50%', 1e-9);
eq(calc({ incY: 1000, incO: 1201, kids: 1 }).share.Y, 0.45, '45.43% -> 45.4% -> 45%', 1e-9);
// missing income
is(calc({ incY: '', incO: 3000 }).error, 'income', 'blank income');
// huge incomes stay finite
r = calc({ incY: 1e9, incO: 1e9, kids: 2 });
n++; assert.ok(isFinite(r.amount) && r.amount > 0, 'huge incomes give a finite amount');

console.log(`ok: ${n} checks passed`);
