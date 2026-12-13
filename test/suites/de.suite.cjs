// Ported from supportkept.com tests/de.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Delaware calculator tests. Run: node tests/de.test.js
// Sources (sources/delaware/, see its README): the Delaware Child Support Formula, Family Court Civil Rules 500-510 (as
// amended effective February 1, 2023; Internet Archive copy of the Rules "Current as of January 2026"), Form 509 and
// Form 509i Instructions for Child Support Calculation (2026), "Effective February 1, 2026", and the Family Court's
// automated Excel calculation (2026 version).
// Official examples: neither the Rules, Form 509, Form 509i, the FAQ booklet nor the 2022 Formula report prints a numeric
// worked example. The Court's online calculator page no longer runs a web form and courts.delaware.gov doesn't answer from
// here, so the official cases are 40 runs of the Court's own Excel calculation (Internet Archive copy of the 2026
// workbook, run read-only in Excel on 2026-11-15), saved in sources/delaware/official-calculator-runs/ (this file rechecks
// each file's SHA-1 against the README). Every worksheet line of every run is reproduced below for both parents, except
// two runs (D19, D20) where the workbook's self-employment adjustment departs from Rule 502(b)(2): there the expected
// values are worked by hand in the comments. Other expected values are from the runs or worked by hand in the comments,
// never from this code's output.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const de = require('../../dist/index.cjs').engine('de');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = de.data;
const calc = (o) => de.calc(Object.assign({ kids: 1, place: 'O', nights: 0, incY: 0, incO: 0 }, o));

// ---------- Figures (read from the saved files by tools/fetch_de.py) ----------
is(D.ssa, 1600, 'Rule 502(d): 120% x $15,960 / 12 = $1,596, to the nearest $10; Form 509i "self-support allowance of $1,600"');
is(D.perChild, 420, 'Rule 503(b)(1)(ii): 25% x $1,600 + $20');
is(D.perHousehold, 380, 'Rule 503(b)(1)(i): 25% x $1,600 - $25 = $375, to the nearest $10');
is(de.allowance(2), 800, 'one child: $800'); is(de.allowance(1), 590, 'one half child: $590'); is(de.allowance(4), 1220, 'two children: $1,220');
is(de.allowance(3), 1010, 'one and a half children: $800 + $210');
is(D.min1 + '/' + D.min2, '160/240', 'Rule 506(a): 20% of $800 and of $1,220 ($244), to the nearest $10');
is(D.hiaThreshold + '/' + D.hiaPct, '16000/30', 'Rule 504(b): ten times the allowance, 30% of the combined excess');
is([1, 2, 3, 4, 5, 6].map(de.solaPct).join(','), '12,17,21,23,25,27', 'Rule 504(a): 12/17/21% + 2% each additional child');
is(D.seBase, 15375, 'Form 509i "Social Security maximum (currently $15,375)" = $184,500 / 12');
is(D.effective, '2026-02-01', 'Form 509i "Effective February 1, 2026"');
is([0, 79, 79.5, 80, 124, 124.9, 125, 163, 163.9, 164].map(de.band).join(','), '0,0,10,10,10,10,30,30,30,shared', 'Rule 505(c): "more than 79 but less than 164"; 10% for 80 to 124, 30% for 125 to 163; 503(d) 164');
is([0, 5, 10, 11, 20, 29, 31, 41, 49, 50, 51, 59, 60, 71, 89, 90, 95, 100].map(de.cashMedical).join(','),
  '10,10,10,20,20,30,40,50,50,50,50,50,60,70,80,90,90,90', 'Rule 507(b)(2) / Form 509i Line 25 table');

// ---------- The 40 runs of the Family Court's Excel calculation ----------
const RUNS = path.join(__dirname, '..', 'fixtures', 'sources', 'delaware', 'official-calculator-runs');
const readme = fs.readFileSync(path.join(RUNS, 'README.md'), 'utf8');
const files = fs.readdirSync(RUNS).filter((f) => /^D\d+\.json$/.test(f)).sort();
is(files.length, 40, '40 saved runs');
function inputsOf(c) {
  const g = (a) => Number(c[a] || 0), y = (a) => /^y/i.test(c[a] || '');
  return {
    incY: g('D4') + g('D5') + g('D6') + g('D7'), seY: g('D7'), ntY: g('D8'), penMY: g('D15'), dedY: g('D17') + g('D18') + g('D19') + g('D22'),
    insY: g('D27'), careY: g('D31'), schoolY: g('D32') + g('D33'), okY: y('C35'), hhY: y('C36'),
    incO: g('I4') + g('I5') + g('I6') + g('I7'), seO: g('I7'), ntO: g('I8'), penMO: g('I15'), dedO: g('I17') + g('I18') + g('I19') + g('I22'),
    insO: g('I27'), careO: g('I31'), schoolO: g('I32') + g('I33'), okO: y('I35'), hhO: y('I36'),
    layout: { primY: g('C38'), primO: g('I38'), shared: g('C39'), ptaY: [g('C41'), g('C42')], ptaO: [g('I41'), g('I42')] },
  };
}
const LINES = [['line1', '4', '5'], ['line2', '6'], ['line4', '9', '10'], ['line6', '12'], ['line8', '15'], ['line9', '16'], ['line10h', '17'], ['line11', '18'],
  ['line13', '24'], ['line14', '25'], ['line15', '26'], ['line16a', '27'], ['line18a', '30'], ['line19', '32'], ['line20', '33'], ['line21', '34'],
  ['line22a', '35'], ['line22b', '36'], ['line23b', '38'], ['line23c', '39'], ['line24', '40'], ['line25', '42']];
const LINE1ROW = { U: '4', V: '5' }, LINE4ROW = { U: '9', V: '10' };
// D19: Father wages $14,000 + self-employment $3,000. Rule 502(b)(2): 7% "to the extent that the sum of taxable wages and
// self-employment income does not exceed the Social Security wage base": $15,375 - $14,000 = $1,375 counts; 7% = $96.25.
// Line 6 = 17,000 - 96.25 - 1,600 = 15,303.75 -> Line 8 $15,304 (workbook: 7% of all $3,000 = $210 -> $15,190, because its
// U7 subtracts the second job and other income, not the wages, from $15,375). Mother 3,000 - 1,600 = $1,400. Total
// $16,704: shares 15,304 / 16,704 = 91.6% -> 92%, 8.4% -> 8%. Primary $800 (one child with Mother): $736 and $64. Line 15:
// $14,568 and $1,336 (none over $16,000). SOLA 12%: 1,748.16 -> $1,748; 160.32 -> $160; total $1,908 = per child. Father
// 736 + 1,748 = $2,484, nothing retained; cap 50% x 15,304 = $7,652. Father pays $2,484 (workbook $2,470).
// D20 is the same family with the roles swapped (Mother's U7 compares the self-employment income with itself): $2,484.
const HAND = { D19: { Y: { line8: 15304, line24: 2484, line23c: 7652, line18a: 1748 }, amount: 2484, payer: 'Y' },
  D20: { O: { line8: 15304, line24: 2484, line23c: 7652, line18a: 1748 }, amount: 2484, payer: 'O' } };
for (const f of files) {
  const buf = fs.readFileSync(path.join(RUNS, f));
  const sha = crypto.createHash('sha1').update(buf).digest('hex');
  n++; assert.ok(readme.includes(`| ${f} |`) && readme.includes(sha), `${f}: SHA-1 ${sha} listed in the runs README`);
  const d = JSON.parse(buf.toString('utf8').replace(/^﻿/, ''));
  const o = d.outputs, v = (a) => Number(o[a].value);
  const r = de.calc(inputsOf(d.inputs));
  const hand = HAND[d.id];
  for (const [P, col] of [['Y', 'U'], ['O', 'V']]) {
    for (const [k, row] of LINES) {
      const cell = k === 'line1' ? col + LINE1ROW[col] : k === 'line4' ? col + LINE4ROW[col] : col + row;
      let want = v(cell);
      if (k === 'line9' || k === 'line25' || k === 'line22a' || k === 'line23b') want = Math.round(want * 100);
      if (k === 'line10h') want = Math.round(want * 2);
      if (hand && hand[P]) {
        if (k in hand[P]) want = hand[P][k];
        else if (['line9', 'line14', 'line15', 'line19', 'line6'].includes(k)) continue;   // shifted by the Line 3 difference
      }
      if (hand && !hand[P] && ['line20', 'line22b', 'line9', 'line14', 'line15', 'line18a', 'line19', 'line25'].includes(k)) continue;
      if (k === 'line6') { eq(r[P][k], want, `${d.id} ${P} line 6`, 0.5); continue; }    // the workbook keeps Line 6 unrounded
      is(r[P][k], want, `${d.id} ${P} ${k} (${cell})`);
    }
  }
  if (!hand) {
    is(r.total13, v('W24'), `${d.id} line 13 total`); is(r.total8, v('W15'), `${d.id} line 8 total`);
    is(r.line18b, v('W31'), `${d.id} line 18B`); is(r.line16b, v('U28'), `${d.id} line 16B`); is(r.line17, Math.round(v('U29') * 100), `${d.id} line 17`);
    is(r.formula, Math.abs(v('U40') - v('V40')), `${d.id} net of the two line 24s`);
  } else { is(r.amount, hand.amount, `${d.id} hand-worked amount`); is(r.payer, hand.payer, `${d.id} payer`); }
}
// Where the workbook leaves the minimum order to the user (it only flags), the Rules apply it (Rule 506(a)):
const amountOf = (id) => de.calc(inputsOf(JSON.parse(fs.readFileSync(path.join(RUNS, id + '.json'), 'utf8').replace(/^﻿/, '')).inputs));
// D10: Father $1,500 is below the allowance: Line 24 $0 (workbook, no flag); one child -> $160 minimum.
is(amountOf('D10').amount, 160, 'D10 minimum order $160'); is(amountOf('D10').flags.includes('min'), true, 'D10 flag');
// D11: both $0 -> $160 for one child (the minimum applies "in any instance" outside shared/split and disability).
is(amountOf('D11').amount, 160, 'D11 both $0: $160');
// D16: Line 24 $221 (35% x $630, three or more households) is under $240 for two children; the minimum stands "Except
// incident to subsection (a)" (Rule 506(b)).
is(amountOf('D16').amount, 240, 'D16 minimum above the 35% protection');
// D31: Line 24 $50 (50% x $100), two children -> $240 (workbook flags "Minimum Order Implicated").
is(amountOf('D31').amount, 240, 'D31 minimum $240');
// D40: Father $0, two children -> $240 (workbook shows $0 and no flag).
is(amountOf('D40').amount, 240, 'D40 minimum $240');
// D07: shared, Line 24 $16 -> $0 (Rule 503(d)(5), "less than $50"); workbook $16 with a stale minimum-order flag.
is(amountOf('D07').amount, 0, 'D07 shared under $50: $0'); is(amountOf('D07').formula, 16, 'D07 formula $16');
// D32: the parent the child lives with owes $1,391 (the other parent pays $1,500 of child care); no minimum for Father.
is(amountOf('D32').payer, 'O', 'D32 residential parent pays'); is(amountOf('D32').amount, 1391, 'D32 $1,391');
// D39: shared, Father $0: Mother pays $953; no minimum in shared placement.
is(amountOf('D39').amount, 953, 'D39'); is(amountOf('D39').payer, 'O', 'D39 payer');

// ---------- The page's inputs (placement and overnights) ----------
let r = calc({ incY: 5000, incO: 3000, nights: 73 });
is(r.amount, 908, 'D01 through the page inputs: $908'); is(r.payer, 'Y', 'you pay');
is(calc({ incY: 5000, incO: 3000, nights: 79 }).amount, 908, '79 overnights: no adjustment');
is(calc({ incY: 5000, incO: 3000, nights: 80 }).amount, 780, '80 overnights: 10% x $1,280 = $128 -> $780 (run D02)');
is(calc({ incY: 5000, incO: 3000, nights: 124 }).amount, 780, '124 overnights: 10%');
is(calc({ incY: 5000, incO: 3000, nights: 125 }).amount, 524, '125 overnights: 30% x $1,280 = $384 -> $524 (run D03)');
is(calc({ incY: 5000, incO: 3000, nights: 163 }).amount, 524, '163 overnights: 30%');
// 164 overnights with you and 201 with the other parent: shared. Shares 71% / 29%; allowances $590 + $590 = $1,180;
// primary 0.71 x 1,180 = 837.8 -> $838, 0.29 x 1,180 = 342.2 -> $342; Line 15 $2,562 and $1,058; SOLA 12%: 307.44 -> $307,
// 126.96 -> $127; total $434, one child -> $434 a child. You: 838 + 307 = $1,145 - (0.5 x 434 = $217 + $590 = $807) = $338.
// Other parent: 342 + 127 = $469 - $807 < 0 -> $0. You pay $338 (over $50).
r = calc({ incY: 5000, incO: 3000, nights: 164 });
is(r.place, 'shared', '164 overnights: shared'); is(r.flags.includes('autoShared'), true, 'autoShared flag'); is(r.amount, 338, 'shared one child $338');
is(calc({ incY: 5000, incO: 3000, place: 'shared' }).amount, 338, 'the same with "Shared" chosen');
is(calc({ incY: 5000, incO: 3000, nights: 201 }).place, 'shared', '201 overnights: 164 left in the other home');
is(calc({ incY: 5000, incO: 3000, nights: 202 }).error, 'nights', '202 overnights: the children live mainly with you');
// Role swap through the page inputs: children with you, the other parent earns $5,000 and has 140 overnights -> $524.
r = calc({ incY: 3000, incO: 5000, place: 'Y', nights: 140 });
is(r.amount, 524, 'role swap $524'); is(r.payer, 'O', 'role swap payer');
// Split: two children, one each, $6,000 / $3,000 -> $600 (run D08). One child can't be split.
is(calc({ incY: 6000, incO: 3000, kids: 2, place: 'split', splitY: 1 }).amount, 600, 'split $600');
is(calc({ incY: 6000, incO: 3000, kids: 1, place: 'split', splitY: 1 }).error, 'split', 'split needs 2 children');
is(calc({ incY: 6000, incO: 3000, kids: 3, place: 'split', splitY: 3 }).error, 'split', 'split needs a child in each home');
// Split under $50: $4,000 / $3,950, one child each. Line 8 $2,400 / $2,350 of $4,750: 50.5% -> 51%, 49.5% -> 49%.
// Allowances $800 each, $1,600: primary $816 / $784; Line 15 $1,584 / $1,566; SOLA 17%: 269.28 -> $269, 266.22 -> $266;
// $535 / 2 = $267.50 -> $268 a child. You: 816 + 269 = $1,085 - (268 + 800) = $17. Shown as $17 with the split note.
r = calc({ incY: 4000, incO: 3950, kids: 2, place: 'split', splitY: 1 });
is(r.amount, 17, 'split $17'); is(r.flags.includes('splitSmall'), true, 'split under $50 note');
// Minimum order and disability: you $0, other parent $3,000, two children with the other parent -> $240; marked disabled
// with income under $1,600 -> the Formula's $0 (Rule 506(a)(2)).
is(calc({ incY: 0, incO: 3000, kids: 2 }).amount, 240, '$0 income: $240');
r = calc({ incY: 0, incO: 3000, kids: 2, disY: true });
is(r.amount, 0, 'disabled: Formula amount'); is(r.flags.includes('disabledMin'), true, 'disabled flag');
is(calc({ incY: 0, incO: 3000, kids: 2, disO: true }).amount, 240, 'the other parent\'s disability box doesn\'t change your minimum');
is(calc({ incY: 0, incO: 0, kids: 1, place: 'shared' }).amount, 0, 'both $0, shared: no minimum');
// Pension limit: $5,000 gross, mandatory $100, voluntary $300; 5% x 5,000 = $250 including the mandatory, so $150 of the
// voluntary counts. Line 8 = 5,000 - 250 - 1,600 = $3,150.
r = calc({ incY: 5000, incO: 3000, penMY: 100, penVY: 300 });
is(r.Y.line8, 3150, 'pension 5% limit'); is(r.flags.includes('penCapY'), true, 'pension flag');
is(calc({ incY: 5000, incO: 3000, penMY: 300, penVY: 300 }).Y.line8, 3100, 'mandatory over 5%: all of it, no voluntary');
// Nontaxable income: $3,000 wages + $1,000 VA benefits: Line 1 $4,000, Line 2 $250; Line 8 = 4,250 - 1,600 = $2,650 (run D17).
is(calc({ incY: 3000, ntY: 1000, incO: 2500 }).Y.line8, 2650, 'nontaxable + 25%');
// Other children: ($5,000 - $1,600) x 70% = $2,380 (run D14); insurance $200 x 50% = $100.
r = calc({ incY: 5000, incO: 3000, okY: true, insY: 200 });
is(r.Y.line8, 2380, 'other children 70%'); is(r.Y.line12c, 100, 'insurance 50% with other children');
is(calc({ incY: 5000, incO: 3000, insY: 200 }).Y.line12c, 150, 'insurance 75%');
// Self-employment only, $4,000: 7% = $280; Line 8 = 4,000 - 280 - 1,600 = $2,120 (run D18).
is(calc({ incY: 4000, seY: 4000, incO: 3000 }).Y.line8, 2120, 'self-employment 7%');
// High income: the 30% offset (run D12, $5,023).
r = calc({ incY: 30000, incO: 10000, kids: 2 });
is(r.amount, 5023, 'high income $5,023'); is(r.line16b, 3438, 'offset 30% x 11,461 = 3,438.3 -> $3,438'); is(r.flags.includes('hia'), true, 'hia flag');
// Self-support protection (run D09): $2,000 / $3,000 -> Line 24 capped at 50% x $400 = $200.
r = calc({ incY: 2000, incO: 3000 });
is(r.amount, 200, 'protection $200'); is(r.flags.includes('ssp'), true, 'ssp flag');
// Cents are rounded to the dollar, as the workbook's ROUND(...,0): $5,000.49 -> $5,000.
is(calc({ incY: 5000.49, incO: 3000 }).amount, 908, 'cents rounded');
is(calc({ incY: 5000.5, incO: 3000 }).Y.line1, 5001, 'half up');
// Missing income
is(calc({ incY: '', incO: 3000 }).error, 'income', 'missing income');
// Very large incomes stay finite.
r = calc({ incY: 1e9, incO: 1e9, kids: 6 }); n++; assert.ok(isFinite(r.amount) && r.amount >= 0, 'large incomes');

// ---------- Role swap: the same family gives the same amount whichever parent is "you" ----------
function rnd(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
const R = rnd(7);
const pick = (a) => a[Math.floor(R() * a.length)];
const money = (max) => (R() < 0.15 ? 0 : Math.round(R() * max * 100) / 100);
function randomCase() {
  const kids = 1 + Math.floor(R() * 6), place = pick(['O', 'Y', 'shared', 'split']);
  const o = { kids, place, nights: Math.floor(R() * 230), splitY: 1 + Math.floor(R() * Math.max(1, kids - 1)) };
  for (const p of ['Y', 'O']) {
    Object.assign(o, { ['inc' + p]: money(R() < 0.1 ? 200000 : 15000), ['nt' + p]: R() < 0.2 ? money(2000) : 0, ['se' + p]: R() < 0.2 ? money(5000) : 0,
      ['penM' + p]: R() < 0.2 ? money(500) : 0, ['penV' + p]: R() < 0.2 ? money(800) : 0, ['ded' + p]: R() < 0.2 ? money(1500) : 0,
      ['care' + p]: R() < 0.25 ? money(1500) : 0, ['school' + p]: R() < 0.1 ? money(1500) : 0, ['ins' + p]: R() < 0.25 ? money(800) : 0,
      ['ok' + p]: R() < 0.2, ['hh' + p]: R() < 0.05, ['dis' + p]: R() < 0.05 });
  }
  return o;
}
function swap(o) {
  const s = Object.assign({}, o);
  for (const k of Object.keys(o)) { if (/Y$/.test(k)) { s[k.slice(0, -1) + 'O'] = o[k]; s[k] = o[k.slice(0, -1) + 'O']; } }
  s.place = o.place === 'O' ? 'Y' : o.place === 'Y' ? 'O' : o.place;
  if (o.place === 'split') s.splitY = o.kids - o.splitY;
  return s;
}
let swaps = 0;
for (let t = 0; t < 4000; t++) {
  const a = randomCase(), ra = de.calc(a), rb = de.calc(swap(a));
  if (ra.error) { is(rb.error, ra.error, 'swap error'); continue; }
  n++; swaps++;
  assert.ok(ra.amount === rb.amount && (ra.payer === null ? rb.payer === null : rb.payer === (ra.payer === 'Y' ? 'O' : 'Y')), `role swap ${JSON.stringify(a)}: ${ra.amount} ${ra.payer} vs ${rb.amount} ${rb.payer}`);
}

// ---------- Fuzz: 20,000 random inputs, never NaN, never negative, whole dollars ----------
for (let t = 0; t < 20000; t++) {
  const a = randomCase(), r2 = de.calc(a);
  if (r2.error) continue;
  n++; assert.ok(Number.isInteger(r2.amount) && r2.amount >= 0 && (r2.amount === 0) === (r2.payer === null), `fuzz ${JSON.stringify(a)} -> ${r2.amount} ${r2.payer}`);
}

// ---------- Monotonicity: as the paying parent's income rises, what that parent pays never goes down ----------
// Signed amount: + when "you" pay, - when the other parent pays you. Children with the other parent, every overnight band,
// 1-6 children, with and without child care, insurance, other children and the 3-household limit.
let sweeps = 0;
for (const kids of [1, 2, 3, 6]) for (const nights of [0, 100, 140]) for (const extras of [{}, { careO: 600, insY: 300 }, { okY: true, hhY: true }, { careY: 900, okO: true }]) for (const incO of [0, 2500, 9000, 30000]) {
  let prev = -Infinity;
  for (let incY = 0; incY <= 45000; incY += 100) {
    const r3 = calc(Object.assign({ kids, nights, incY, incO }, extras));
    const s = r3.payer === 'Y' ? r3.amount : -r3.amount;
    n++; assert.ok(s >= prev, `monotone: kids ${kids}, nights ${nights}, ${JSON.stringify(extras)}, other $${incO}, you $${incY}: ${s} < ${prev}`);
    prev = s;
  }
  sweeps++;
}
// Shared placement: the higher earner's signed amount never goes down either.
for (const kids of [1, 2, 4]) for (const incO of [0, 3000, 20000]) {
  let prev = -Infinity;
  for (let incY = 0; incY <= 45000; incY += 100) {
    const r4 = calc({ kids, place: 'shared', incY, incO }), s = r4.payer === 'Y' ? r4.amount : r4.payer === 'O' ? -r4.amount : 0;
    n++; assert.ok(s >= prev, `monotone shared: kids ${kids}, other $${incO}, you $${incY}`); prev = s;
  }
  sweeps++;
}

// The other parent's (resident's) income rising: what you pay never goes up, and at $0 or $1,500 with 3-6 children it is
// always the $240 minimum (Rule 506(a)). The workbook's own run B01 of the review (you $0, other parent $3,260, three
// children with the other parent) shows U40 = 0 and V40 = 1 with the flag "Minimum Order Implicated": the $1 is left over
// from rounding Line 18B ($391 SOLA / 3 = 130.33 -> $130; 3 x 130 = 390 retained against 391), so the minimum applies.
r = calc({ incY: 0, incO: 3260, kids: 3, nights: 73 });
is(r.Y.line24, 0, 'B01 your line 24 (U40)'); is(r.O.line24, 1, 'B01 other parent line 24 (V40)');
is(r.amount, 240, 'B01: the $240 minimum, paid by you'); is(r.payer, 'Y', 'B01 payer'); is(r.flags.includes('roundRes'), true, 'B01 rounding note'); is(r.wbRes, 1, 'B01 workbook figure');
for (const kids of [3, 4, 5, 6]) for (const incY of [0, 1500]) for (const incO of [3260, 3663, 4082, 4502]) {
  r = calc({ incY, incO, kids, nights: 73 });
  is(r.amount + r.payer, '240Y', `${kids} children, you $${incY}, other parent $${incO}: $240 paid by you`);
}
for (const kids of [1, 2, 3, 4, 5, 6]) for (const incY of [0, 1500, 2500, 6000]) for (const nights of [0, 100, 140]) for (const extras of [{}, { careO: 600, insO: 300 }, { okO: true }]) {
  let prev = Infinity;
  for (let incO = 0; incO <= 40000; incO += 100) {
    const r5 = calc(Object.assign({ kids, nights, incY, incO }, extras)), s = r5.payer === 'Y' ? r5.amount : -r5.amount;
    n++; assert.ok(s <= prev, `resident sweep: kids ${kids}, you $${incY}, nights ${nights}, ${JSON.stringify(extras)}, other $${incO}: ${s} > ${prev}`);
    if (incY <= 1500) { n++; assert.ok(r5.amount === (kids === 1 ? 160 : 240) && r5.payer === 'Y', `minimum at your $${incY}, other $${incO}, kids ${kids}`); }
    prev = s;
  }
  sweeps++;
}
// A genuine obligation of the resident parent (run D32) keeps the other figure: the minimum the visiting parent would owe.
r = calc({ incY: 2000, incO: 15000, careY: 1500 });
is(r.flags.includes('resPays') && r.amount === 1391 && r.payer === 'O' && r.min === 160, true, 'D32 resident pays, $160 shown as the other figure');
// Disability needs actual income under $1,600 (Rule 506(a)(2)): $1,900 ticked -> still $160; $1,500 ticked -> Formula $0.
r = calc({ incY: 1900, incO: 3000, disY: true });
is(r.amount, 160, 'disabled but $1,900: minimum'); is(r.flags.includes('disabledIncome'), true, 'disabled-income note');
r = calc({ incY: 1500, incO: 3000, disY: true });
is(r.amount, 0, 'disabled at $1,500: Formula $0'); is(r.flags.includes('disabledMin'), true, 'disabled flag at $1,500');
// 365 overnights entered (the box takes up to 365): an error, not a silent 201.
is(calc({ incY: 5000, incO: 3000, nights: 365 }).error, 'nights', '365 overnights: choose the other home');
// Split placement: the Court rounds each share separately, so the shares can add to 99% or 101%. When the amount goes
// down as the payer's income rises, the shares at one of the two points don't add to 100%, and the unrounded-share figure
// (shown on the page as r.exactShares) moves down by at most the Line 18B rounding ($1 per child in your home). Example (review L6): 6 children, 5 with you, you insure them
// for $400, other parent $2,000: at $17,200 shares 98% + 3%, $1,208 (unrounded shares $1,185); at $17,210, 98% + 2%, $1,196.
r = calc({ kids: 6, place: 'split', splitY: 5, incY: 17200, incO: 2000, insY: 400 });
is(r.amount, 1208, 'split $17,200'); is(r.exactShares && r.exactShares.amount, 1185, 'split $17,200 unrounded shares');
is(calc({ kids: 6, place: 'split', splitY: 5, incY: 17210, incO: 2000, insY: 400 }).amount, 1196, 'split $17,210');
let splitDrops = 0;
for (const kids of [2, 3, 6]) for (const ex of [{}, { insY: 400 }, { careO: 500 }]) for (const incO of [0, 2000, 6000]) for (let splitY = 1; splitY < kids; splitY++) {
  let prev = -Infinity, prevR = null, prevX = -Infinity;
  for (let incY = 0; incY <= 30000; incY += 25) {
    const r6 = calc(Object.assign({ kids, place: 'split', splitY, incY, incO }, ex)), s = r6.payer === 'Y' ? r6.amount : -r6.amount;
    const xs = r6.exactShares ? (r6.exactShares.payer === 'Y' ? r6.exactShares.amount : -r6.exactShares.amount) : s;
    if (s < prev) {
      splitDrops++;
      // With shares adding to 100% on both sides, only the dollar rounding of Line 18B (the combined SOLA / number of
      // children, retained once per child in your home) can lower it, by at most $1 per child in your home; otherwise the
      // share rounding, at most $15.
      const shareRound = r6.Y.line9 + r6.O.line9 !== 100 || prevR.Y.line9 + prevR.O.line9 !== 100;
      n++; assert.ok(prev - s <= (shareRound ? 15 : splitY), `split drop too large: ${JSON.stringify([kids, ex, incO, splitY, incY])} ${s} < ${prev}`);
    }
    n++; assert.ok(xs >= prevX - splitY, `split unrounded-share figure drops more than $1 per child in your home: ${JSON.stringify([kids, ex, incO, splitY, incY])} ${xs} < ${prevX}`);
    prev = s; prevR = r6; prevX = xs;
  }
  sweeps++;
}

console.log(`ok: ${n} checks passed (${swaps} role swaps, 20,000 fuzz cases, ${sweeps} income sweeps, ${splitDrops} split rounding drops checked)`);
