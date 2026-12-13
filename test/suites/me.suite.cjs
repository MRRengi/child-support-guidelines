// Ported from supportkept.com tests/me.test.js at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Maine calculator tests. Run: node tests/me.test.js
// Sources (sources/maine/, see its README): 19-A M.R.S. chapter 63, sections 2001-2012 (Revisor's PDF, current through
// October 1, 2026, read live 2026-11-13); and, from Internet Archive copies of the official www.maine.gov addresses (the
// Department's site doesn't load from here): 10-144 C.M.R. ch. 351, Chapter 6 (Child Support Table, effective February
// 13, 2023) and Chapter 7 (low income, rounding); the court's Child Support Worksheet (FM-040, Rev. 08/16, with its
// instructions page) at the Department's address and the 2023 table PDF; the Department's Review of the Maine Child
// Support Guidelines (November 2022), Appendices B and C; the 2026 HHS poverty guideline for one person ($15,960).
// Low income (2006(5)(C)) on gross income after preexisting support paid (2001(5)(E), line 5), with the self-support
// reserve of the adopted table: "10% when below $16,800" (and always below the poverty guideline) and the shaded cells as
// printed (to $39,600 for six children). The other reading (10% only below the poverty guideline, the reserve only up to
// $22,800) and the rule's "shall be 10%" (7.2) are tested as the other figure.
// Official examples: (1) the worksheet instructions, "if you have two children and a combined adjusted gross income of
// $18,000 ... should meet at $54 ... 2 multiplied by amount from table $ 54 = $ 108"; (2) the 2022 review, "combined gross
// income of the parents is $30,000 (where the custodial parent's income is $14,000 per year and the obligated parent's
// income is $16,000 per year) and there are two children, the basic obligation is $86 per child per week ... 47 percent
// ... 53 percent ... $172 per week ... The custodial parent's share is $81 per week (47% of $172) and the obligated
// parent's share is $91 per week (53% of $172)". Both are printed on the table in force before February 13, 2023, read
// here from the review's Appendix C "Existing" columns (tools/data/me.json previousTable). Neither applies the low-income
// rules (the review says so: it illustrates the table only), so they run with the shading switched off.
// The Department's online Child Support Calculator/Worksheet (gateway.maine.gov) refuses connections from here (403), so
// no official calculator runs are tested. Every other expected value is worked by hand in the comments from the table
// cells quoted there, never taken from this code's output.
const assert = require('assert');
const me = require('../../dist/index.cjs').engine('me');
const full = require('../fixtures/tools-data/me.json');
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }
const D = me.data;
const row = (inc) => D.table.find((r) => r[0] === inc);
const calc = (o) => me.calc(Object.assign({ kids: 2, care: 'O', incY: 0, incO: 0 }, o));

// ---------- The table (cells as printed in the rule) ----------
is(D.table.length, 673, '673 rows: $16,800, $600 steps to $360,000, $400 steps to $400,000');
is(JSON.stringify(row(16800)), '[16800,24,12,8,6,5,4]', '"16800 24 12 8 6 5 4" (shaded)');
is(JSON.stringify(row(21000)), '[21000,78,40,27,21,17,14]', '"21000 78 40 27 21 17 14"');
is(JSON.stringify(row(100200)), '[100200,261,196,156,130,115,104]', '"100200 261 196 156 130 115 104"');
is(JSON.stringify(row(360400)), '[360400,577,427,334,280,246,223]', 'first $400 step "360400 577 427 334 280 246 223"');
is(JSON.stringify(row(400000)), '[400000,620,457,357,299,263,238]', 'last row "400000 620 457 357 299 263 238"');
is(D.lastShaded.join(), '20400,25200,29400,32400,35400,39600', 'last shaded rows, 1 to 6 children');
is(D.firstRow, 16800, '"10% when below $16,800"');
is(D.top, 400000, '2006(5)(B) $400,000'); is(D.enhanced, 1.5, '2001(3-A) factor of 1.5');
is(D.fpg['2026'], 15960, '2026 poverty guideline, one person');
is(D.effective, '2023-02-13', 'Chapter 6 effective February 13, 2023');
// closest row; exactly halfway goes up (our convention)
is(D.table[me.rowOf(100000).i][0], 100200, '$100,000 is closest to $100,200 (200 away; $99,600 is 400 away)');
is(D.table[me.rowOf(60300).i][0], 60600, '$60,300 is halfway between $60,000 and $60,600: the higher row');
is(D.table[me.rowOf(60299).i][0], 60000, '$60,299 -> $60,000');
is(D.table[me.rowOf(380200).i][0], 380400, '$380,200 is halfway in the $400 steps: $380,400');
is(D.table[me.rowOf(5000).i][0], 16800, 'below the first row: the $16,800 row');
is(D.table[me.rowOf(450000).i][0], 400000, 'above $400,000: the $400,000 row');
// rounding (ch. 351, 7.5)
is(me.roundAmount(91.5, false), 92, 'nearest dollar, half up'); is(me.roundAmount(91.49, false), 91, 'nearest dollar');
is(me.roundAmount(28.99, true), 28, 'below the poverty level: rounded down'); is(me.roundAmount(-5, false), 0, 'never below $0');

// ---------- Official examples on the table in force before February 13, 2023 ----------
const prev = full.previousTable;
is(JSON.stringify(prev.find((r) => r[0] === 18000)), '[18000,79,54,38,29,24,21]', 'old table $18,000: two children $54');
is(JSON.stringify(prev.find((r) => r[0] === 30000)), '[30000,118,86,68,56,50,45]', 'old table $30,000: two children $86');
me.withTable(prev, () => {
  // FM-040 instructions: two children, combined $18,000 -> $54 x 2 = $108 (line 9)
  const a = calc({ incY: 9000, incO: 9000 });
  is(a.perChild, 54, 'worksheet example: "should meet at $54"'); is(a.line9, 108, 'worksheet example: "$ 54 = $ 108"');
  // 2022 review: you (paying) $16,000, the other parent (children live with) $14,000, two children
  const b = calc({ incY: 16000, incO: 14000 });
  is(b.perChild, 86, 'review: "$86 per child per week"'); is(b.line13, 172, 'review: "$172 per week ($86 multiplied by two)"');
  eq(b.share.Y, 0.53, 'review: "$16,000 divided by $30,000 equals 53%"'); eq(b.share.O, 0.47, 'review: "47%"');
  is(b.amount, 91, 'review: "the obligated parent\'s share is $91 per week (53% of $172)" (91.16)');
  is(me.roundAmount(b.line14a, false), 81, 'review: "The custodial parent\'s share is $81 per week (47% of $172)" (80.84)');
});

// ---------- Hand-worked cases on today's table ----------
{ // the review's family on the 2023 table. $30,000 is a row: two children $82 x 2 = $164; 53% = $86.92.
  // The table (2006(5)(C)): "10% when below $16,800" -> 10% x 16,000 / 52 = $30.77 -> $31 (nearest: $16,000 is not below
  // the $15,960 guideline). The other reading: 10% only below the guideline; the closest row to $16,000 is the shaded
  // $16,800 row, $12 x 2 = $24.
  const r = calc({ incY: 16000, incO: 14000 });
  is(r.line9, 164, 'line 9'); eq(r.line14b, 86.92, 'line 14b'); eq(r.line14a, 77.08, 'line 14a');
  is(r.lowInfo.kind, 'ten', 'table: 10% below $16,800'); is(r.amount, 31, 'table reading $31');
  is(r.statAlt.amount, 24, 'other reading $24'); is(r.statAlt.kind, 'ssr', 'other reading: shaded row');
  const s = calc({ incY: 14000, incO: 16000, care: 'Y' });
  is(s.amount, 31, 'role swap $31'); is(s.payer, 'O', 'role swap payer');
}
{ // 2001(5)(E): the low-income tests use gross income after preexisting support paid (line 5). You $20,000 paying $5,000 a
  // year for another child, other parent $40,000, two children: line 5 = $15,000 < $15,960 -> 10% x 15,000 / 52 = $28.85,
  // rounded down $28 (full worksheet: combined $55,000 -> row $55,200, $140 x 2 = $280 x 27% = $75.60)
  const r = calc({ incY: 20000, csY: 5000, incO: 40000 });
  eq(r.normal, 75.6, 'full worksheet'); is(r.lowInfo.gross, 15000, 'line 5 used'); is(r.amount, 28, '$28, not $64');
  const s = calc({ incO: 20000, csO: 5000, incY: 40000, care: 'Y' });
  is(s.amount, 28, 'role swap $28'); is(s.payer, 'O', 'role swap payer');
  // you $16,900 paying $2,000, other $40,000, one child: line 5 = $14,900 -> 10% x 14,900 / 52 = $28.65 -> $28
  is(calc({ kids: 1, incY: 16900, csY: 2000, incO: 40000 }).amount, 28, '$16,900 less $2,000 -> $28');
}
{ // the table's shading beyond $22,800: five children, $30,000 / $30,000: combined $60,000 (a row), five children $88 x 5 =
  // $440 x 50% = $220; the table shades $30,000 for five children ($41 x 5 = $205), lower -> $205. Reading $22,800 as a
  // cut-off: no reserve -> $220 (the other figure).
  const r = calc({ kids: 5, incY: 30000, incO: 30000 });
  is(r.lowInfo.kind, 'ssr', 'table: shaded'); is(r.amount, 205, '$205'); is(r.lowInfo.statKind, null, 'other reading: over $22,800');
  is(r.statAlt.amount, 220, 'other reading $220');
  // no cliff at $22,800: five children, other parent $30,000: $22,800 and $22,801 both in the shaded $22,800 row ($22 x 5)
  const c0 = calc({ kids: 5, incY: 22800, incO: 30000 }), c1 = calc({ kids: 5, incY: 22801, incO: 30000 });
  is(c0.amount, 110, '$22,800 -> $110'); is(c1.amount, 110, '$22,801 -> $110, no jump');
  is(c1.statAlt.amount, 172, 'other reading at $22,801: $172');
}
{ // the rule's "shall be 10%" (ch. 351, 7.2): you $10,000, other $5,000, one child: combined $15,000 -> the first row
  // $16,800, $24 x 67% = $16.08 -> rounded down $16 (statute: "may not exceed 10%"); the rule's 10% = $19.23 -> $19
  const r = calc({ kids: 1, incY: 10000, incO: 5000 });
  is(r.amount, 16, 'statute: worksheet lower than 10%'); is(r.ruleAlt.amount, 19, "the rule's 10%: $19");
}
{ // default: you $60,000, other $40,000, two children living with the other parent. Combined $100,000 -> row $100,200,
  // $196 x 2 = $392; your 60% = $235.20 -> $235 a week; x 52 / 12 = $1,018.33 a month (derived)
  const r = calc({ incY: 60000, incO: 40000 });
  is(r.line9, 392, 'default line 9'); eq(r.share.Y, 0.6, '60%'); is(r.amount, 235, 'default $235'); is(r.payer, 'Y', 'you pay');
  eq(r.monthly, 1018.33, 'monthly equivalent', 0.01); eq(r.line14a, 156.8, 'the other parent spends 40% of $392 directly');
  is(r.row.tie, false, 'not a halfway income');
  eq(r.line14a + r.line14b, r.line13, 'shares add up to line 13');
  const s = calc({ incY: 40000, incO: 60000, care: 'Y' });
  is(s.amount, 235, 'role swap: same amount'); is(s.payer, 'O', 'role swap: the other parent pays');
}
{ // add-ons: you pay $20 a week insurance, the other parent $100 child care: line 13 = 392 + 120 = 512; 60% = 307.20,
  // minus your $20 = 287.20 -> $287
  const r = calc({ incY: 60000, incO: 40000, insY: 20, careO: 100 });
  is(r.line13, 512, 'line 13 with add-ons'); is(r.amount, 287, '$287 after your direct payment');
  const s = calc({ incY: 40000, incO: 60000, care: 'Y', insO: 20, careY: 100 });
  is(s.amount, 287, 'role swap with add-ons'); is(s.payer, 'O', 'role swap payer');
}
{ // self-support reserve: you $22,000, other $40,000, two children. Combined $62,000 -> row $61,800 (200 away), $153 x 2 =
  // $306 x 35% (22/62 = 35.48%) = $107.10. Your own $22,000 -> row $22,200 (shaded for two children up to $25,200): $48 x 2
  // = $96, lower -> $96
  const r = calc({ incY: 22000, incO: 40000 });
  eq(r.normal, 107.1, 'full worksheet $107.10'); is(r.lowInfo.kind, 'ssr', 'shaded'); is(r.lowInfo.basic, 96, '$48 x 2');
  is(r.amount, 96, 'the lower, $96');
  // with add-ons the reserve figure adds the share: child care $50 paid by the other parent: normal 35% x 356 = 124.60,
  // reserve 96 + 35% x 50 = 113.50 -> $114 (nearest; $22,000 is above the poverty guideline)
  const a = calc({ incY: 22000, incO: 40000, careO: 50 });
  eq(a.normal, 124.6, 'normal with child care'); eq(a.lowInfo.total, 113.5, 'reserve + share of child care'); is(a.amount, 114, '$114');
  // the reserve never raises support: you $22,000, other $200,000 -> combined $222,000 (a row); 10% (22/222 = 9.91%) of the
  // two-child cell is far below $96
  const b = calc({ incY: 22000, incO: 200000 });
  is(b.lowInfo.applies, false, 'reserve not used when it would be higher');
  eq(b.amount, me.roundAmount(0.1 * row(222000)[2] * 2, false), 'full worksheet kept');
  n++; assert.ok(b.amount < 96, 'below the reserve figure');
  // one child, $20,400 is the last shaded row ($72), $21,000 is not: own income $20,700 is halfway -> $21,000 row, unshaded
  is(calc({ kids: 1, incY: 20400, incO: 60000 }).lowInfo.kind, 'ssr', '$20,400, one child: shaded');
  is(calc({ kids: 1, incY: 20700, incO: 60000 }).lowInfo.kind, null, '$20,700 (halfway) -> $21,000 row: not shaded');
  is(calc({ kids: 1, incY: 20699, incO: 60000 }).lowInfo.kind, 'ssr', '$20,699 -> $20,400 row: shaded');
}
{ // below the table's first income: you $15,000 (below the 2026 poverty guideline $15,960), other $40,000, one child.
  // Combined $55,000 -> row $55,200 (200 away), $187 x 27% (15/55 = 27.27%) = $50.49; 10% of $15,000 / 52 = $28.85,
  // rounded down -> $28
  const r = calc({ kids: 1, incY: 15000, incO: 40000 });
  eq(r.normal, 50.49, 'full worksheet'); eq(r.lowInfo.cap, 28.846, '10% of weekly gross', 0.001); is(r.amount, 28, 'rounded down: $28');
  // add-ons are not added on top of the 10%: child care $200 paid by the other parent -> still $28
  is(calc({ kids: 1, incY: 15000, incO: 40000, careO: 200 }).amount, 28, '10% limit includes add-ons');
  // $16,500 (above the guideline, below $16,800), other $40,000: combined $56,500 -> row $56,400, $190 x 29% = $55.10;
  // the table: 10% x 16,500 / 52 = $31.73 -> $32; the other reading: shaded $16,800 row, one child $24 -> $24
  const s = calc({ kids: 1, incY: 16500, incO: 40000 });
  is(s.lowInfo.belowFpg, false, '$16,500 is above $15,960'); is(s.amount, 32, 'table $32'); is(s.statAlt.amount, 24, 'other reading $24');
  // the 10% limit never raises: you $15,000, other $1,000,000: combined above $400,000 -> $620 x 1% (15/1015 = 1.48%) = $6.20 -> $6
  const t = calc({ kids: 1, incY: 15000, incO: 1000000 });
  is(t.lowInfo.applies, false, '10% not used when higher'); is(t.amount, 6, '$6.20 rounded down $6');
  // the table's line is $16,800; the guideline only changes the rounding (down below it, ch. 351, 7.5)
  is(calc({ kids: 1, incY: 15959.99, incO: 40000 }).lowInfo.kind, 'ten', 'below $15,960: 10%');
  is(calc({ kids: 1, incY: 15960, incO: 40000 }).lowInfo.kind, 'ten', '$15,960: still 10% (below $16,800)');
  is(calc({ kids: 1, incY: 15960, incO: 40000 }).lowInfo.statKind, 'ssr', '$15,960, other reading: the shaded row');
  is(calc({ kids: 1, incY: 16799.99, incO: 40000 }).lowInfo.kind, 'ten', "the table's 10% below $16,800");
  is(calc({ kids: 1, incY: 16800, incO: 40000 }).lowInfo.kind, 'ssr', '$16,800: the shaded first row');
  // the review's family, one child, other parent $14,000: $15,959 -> $30 (rounded down), $15,960 -> $31 (nearest)
  is(calc({ kids: 1, incY: 15959, incO: 14000 }).amount, 30, '$15,959: 10% rounded down $30');
  is(calc({ kids: 1, incY: 15960, incO: 14000 }).amount, 31, '$15,960: 10% rounded $31');
  // $22,800 as a cut-off (other reading): two children, $22,800 (shaded) -> reserve either way; $22,801 -> table only
  is(calc({ incY: 22800, incO: 40000 }).lowInfo.kind, 'ssr', '$22,800: reserve');
  is(calc({ incY: 22801, incO: 40000 }).lowInfo.kind, 'ssr', '$22,801: reserve (table)');
  is(calc({ incY: 22801, incO: 40000 }).lowInfo.statKind, null, '$22,801: no reserve in the other reading');
}
{ // zero incomes
  const a = calc({ incY: 0, incO: 0 });
  is(a.amount, 0, 'both $0 -> $0'); is(a.share, null, 'no shares'); n++; assert.ok(isFinite(a.monthly), 'no NaN');
  const b = calc({ incY: 0, incO: 50000 });
  is(b.amount, 0, 'paying parent $0 -> 10% of $0'); eq(b.share.O, 1, 'other parent 100%');
  const c = calc({ incY: 50000, incO: 0, kids: 1 });
  // combined $50,000 -> row $49,800 (200 away), one child $170 x 100% -> $170
  is(c.amount, 170, 'other parent $0: you pay the whole $170');
}
{ // above $400,000: you $500,000, other $100,000, two children: $457 x 2 = $914 x 83% (500/600 = 83.33%) = $758.62 -> $759, at least
  const r = calc({ incY: 500000, incO: 100000 });
  is(r.above, true, 'above the table'); is(r.line9, 914, '$400,000 row'); is(r.amount, 759, 'at least $759');
}
{ // shares rounded to whole percent; the unrounded figure: you $46,500, other $53,500, two children: $392 x 47% (46.5% half up)
  // = $184.24 -> $184; unrounded 46.5% x 392 = $182.28 -> $182
  const r = calc({ incY: 46500, incO: 53500 });
  is(r.amount, 184, 'whole-percent shares'); is(r.exactAlt.amount, 182, 'unrounded shares shown');
  eq(r.share.Y + r.share.O, 1, '47% + 53% = 100%');
  const h = calc({ incY: 50500, incO: 49500 });                   // 50.5% half up -> 51%, the other parent 49%
  eq(h.share.Y, 0.51, '51%'); eq(h.share.O, 0.49, '49%'); eq(h.line14a + h.line14b, h.line13, '14a + 14b = line 13');
  is(calc({ incY: 60000, incO: 40000 }).exactAlt, undefined, 'no alternative when equal');
}
{ // deductions (line 4): you $60,000 paying $10,000 spousal support to a former spouse; other $40,000. Line 5 $50,000;
  // combined $90,000 (a row), $184 x 2 = $368 x 56% (50/90 = 55.56%) = $206.08 -> $206
  const r = calc({ incY: 60000, incO: 40000, spY: 10000 });
  is(r.line5.Y, 50000, 'line 5'); is(r.amount, 206, '$206');
  // deductions bigger than income -> $0 income, flagged
  const s = calc({ incY: 5000, incO: 40000, csY: 9000 });
  is(s.line5.Y, 0, 'line 5 not below $0'); n++; assert.ok(s.flags.includes('negativeY'), 'flagged');
}
{ // other children at the paying parent's home (line 6): you $60,000 with one other child; one-child cell at your $60,000
  // (a row) = $199; x 52 = $10,348; line 7 = $49,652; combined $89,652 -> row $89,400 (252 away; $90,000 is 348 away);
  // $184 x 2 = $368 x 55% (49,652/89,652 = 55.38%) = $202.40 -> $202
  const r = calc({ incY: 60000, incO: 40000, okY: 1 });
  is(r.line6, 10348, 'line 6 = $199 x 52'); is(r.amount, 202, '$202');
  // other children at the home of the parent with the children: not counted (2007(3)(K) is a deviation factor)
  const s = calc({ incY: 60000, incO: 40000, okO: 2 });
  is(s.amount, 235, 'not counted'); n++; assert.ok(s.flags.includes('otherKidsNotCounted'), 'flagged');
}
{ // direct payments above the share: you $30,000, other $90,000, one child, you pay $200 a week insurance: combined
  // $120,000 (a row), one child $283; 25% x (283 + 200) = 120.75 - 200 = -79.25 -> $0
  const r = calc({ kids: 1, incY: 30000, incO: 90000, insY: 200 });
  is(r.amount, 0, '$0, not negative'); is(r.payer, null, 'no payer'); n++; assert.ok(r.flags.includes('negativeResult'), 'flagged');
}
{ // substantially equal care: you $60,000, other $40,000, two children. Line 15 = 60% x 392 = 235.20; line 16 = 588;
  // 17 = 40% x 588 = 235.20; 18 = 352.80; 19 = 117.60; line 20 = lower = 117.60 -> $118
  const r = calc({ incY: 60000, incO: 40000, care: 'E' });
  eq(r.line15, 235.2, 'line 15'); eq(r.line16, 588, 'line 16'); eq(r.line19, 117.6, 'line 19'); eq(r.line20, 117.6, 'line 20');
  is(r.amount, 118, '$118'); is(r.payer, 'Y', 'higher income pays');
  const s = calc({ incY: 40000, incO: 60000, care: 'E' });
  is(s.amount, 118, 'role swap'); is(s.payer, 'O', 'role swap payer');
  // line 21: the lower-income parent pays $30 insurance -> + 60% x 30 = 18 -> 135.60 -> $136; the higher-income parent pays
  // it -> - 40% x 30 = -12 -> 105.60 -> $106
  is(calc({ incY: 60000, incO: 40000, care: 'E', insO: 30 }).amount, 136, 'LIP pays: add HIP share');
  is(calc({ incY: 60000, incO: 40000, care: 'E', insY: 30 }).amount, 106, 'HIP pays: subtract LIP share');
  // (b) lower: you $90,000, other $10,000 -> line 15 = 90% x 392 = 352.80; line 19 = 588 x 80% = 470.40 -> $353
  is(calc({ incY: 90000, incO: 10000, care: 'E' }).amount, 353, 'line 15 lower than line 19');
  // equal incomes (2006(5)(D)): no support; the add-ons shared equally: you pay $50 insurance -> the other parent owes $25
  const e = calc({ incY: 50000, incO: 50000, care: 'E', insY: 50 });
  is(e.amount, 25, 'equal incomes: half the insurance'); is(e.payer, 'O', 'the other parent pays you');
  is(calc({ incY: 50000, incO: 50000, care: 'E' }).amount, 0, 'equal incomes, no add-ons: $0');
  // HIP paying more than line 20 for expenses -> $0, not negative
  const z = calc({ incY: 51000, incO: 49000, care: 'E', insY: 300 });
  is(z.amount, 0, 'line 22 below $0 -> $0'); n++; assert.ok(z.flags.includes('negativeResult'), 'flagged');
  // the low-income rule in (3)(b): higher income $16,000, lower $10,000, one child: combined $26,000 -> row $25,800, one
  // child $94; your share 62% (61.5% half up): (b) 62% x 94 = 58.28, limited by the table's 10% below $16,800 (10% x
  // 16,000 / 52 = 30.77) -> 30.77; (a) 94 x 1.5 x (62% - 38%) = 33.84; the lower = 30.77 -> $31. Without the low-income
  // rule in (b): the lower of 58.28 and 33.84 -> $34; with the other reading's reserve (shaded $16,800 row, $24) -> $24
  const l = calc({ kids: 1, incY: 16000, incO: 10000, care: 'E' });
  is(row(25800)[1], 94, '$25,800 one child $94'); is(l.amount, 31, 'equal care with the low-income rule $31');
  is(l.lowAlt.amount, 34, 'without it $34'); is(l.statAlt.amount, 24, 'other reading $24');
  // its own family for the page: $70,000 / $50,000, two children: combined $120,000 (a row), $210 x 2 = $420; 58% (58.33%);
  // (b) 58% x 420 = 243.60; (a) 420 x 1.5 x 16% = 100.80; lower -> $101
  is(calc({ incY: 70000, incO: 50000, care: 'E' }).amount, 101, 'equal care $70,000 / $50,000: $101');
}
// role swap, a mixed case
{
  const a = calc({ kids: 3, incY: 72000, incO: 31000, insO: 25, careY: 140, medY: 10, okY: 1, spO: 2000 });
  const b = calc({ kids: 3, incO: 72000, incY: 31000, insY: 25, careO: 140, medO: 10, okO: 1, spY: 2000, care: 'Y' });
  is(a.amount, b.amount, 'mixed role swap amount'); is(a.payer === 'Y' ? 'O' : a.payer === 'O' ? 'Y' : null, b.payer, 'mixed role swap payer');
}
// six children and the kids cap
is(calc({ kids: 6, incY: 60000, incO: 40000 }).line9, 104 * 6, 'six children: $104 x 6 at $100,200');
is(calc({ kids: 9, incY: 60000, incO: 40000 }).kids, 6, 'capped at six (more is a deviation criterion, 2007(3)(B))');
// missing income -> error, not NaN
is(calc({ incY: '', incO: 3000 }).error, 'income', 'empty income asks for input');
n++; assert.ok(isFinite(calc({ incY: 1e9, incO: 1e9, kids: 6 }).amount), '1e9 incomes give a finite amount');
// poverty guideline by date
is(me.fpgFor(new Date('2026-11-13')).amount, 15960, '2026 guideline');
is(me.fpgFor(new Date('2027-03-01')).amount, 15960, 'no later figure in the data: still the 2026 guideline');

console.log(`ok: ${n} checks passed`);
