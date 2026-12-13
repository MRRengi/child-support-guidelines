/* Georgia child support guidelines, O.C.G.A. § 19-6-15 as amended by SB 454 (2024): the Basic Child Support Obligation
   table in force since July 1, 2024, and the Parenting Time Adjustment and Low-Income Adjustment in force since January 1, 2026.
   Follows the lines of the Georgia Child Support Worksheet as the Child Support Commission's official calculator (v2.1,
   released January 2, 2026) computes them, including its rounding, and as the Commission's guide "Changes to the Georgia
   Child Support Calculator, effective 01/01/2026" shows them (its two worked examples are in the tests).
   Read from the front-end builds main.e4a74d53 (archived April 2026) and main.56d6114c (live November 8, 2026): the lookup,
   share, PTA, self-employment, low-income and Line 16 code is the same in both after renaming. The live build only drops,
   on the printed worksheet, a guard that set both shares to 0.00 when an adjusted income was negative (now as on screen),
   and prints "X pays Y $0 a month" instead of "Even". Neither changes a result here (we floor a negative Line 2 at $0).
   Parent A is "you", parent B is "the other parent".
   All amounts are monthly. Works in the browser and in node.
   Two places where calculator v2.1 departs from the statute's wording are followed on purpose (the page says so):
   the low-income adjustment is applied before deviations ((b)(8) says "as changed by deviations"), and it applies when a
   parent's income equals the table column's last row ((i.1) says "less than the highest amount"). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ga.js') : root.SKData.ga;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function cents(x) { return Math.round(x * 100) / 100; }
  function fixed2(x) { return Number(Number(x).toFixed(2)); }       // the calculator's toFixed(2)
  function col(kids) { return Math.min(Math.max(Math.round(kids) || 1, 1), 6); }

  // Line 4, 19-6-15(b)(4): "the income bracket most closely matched". The calculator (function PC) uses the nearest $50 row,
  // an income $25 or more above a row going to the next row up; under $800 the $800 row, over $40,000 the $40,000 row
  // ((i)(2)(A): high-income parents get "the highest amount allowed by the basic child support obligation table").
  // More than 6 children: the 6-children column, as the calculator (the statute is silent).
  function bcso(agi, kids) {
    var k = col(kids), a = cents(Math.max(0, Number(agi) || 0)), row;
    var out = { below: false, above: false };
    if (a < 800) { row = 800; out.below = true; }
    else if (a > 40000) { row = 40000; out.above = true; }
    else row = Math.floor((a + 25) / 50 + 1e-9) * 50;
    out.row = row;
    out.amount = D.schedule[(row - 800) / 50][k];
    return out;
  }

  // Schedule B, 19-6-15(f)(5)(A): one-half of self-employment tax = 6.2% of self-employment income (the calculator caps the
  // monthly amount at $953.25) plus 1.45% for Medicare, each rounded to the cent as the calculator does.
  function seTax(se) {
    se = num(se);
    var oasdi = fixed2(0.062 * se), capped = oasdi > D.seCap;
    if (capped) oasdi = D.seCap;
    var medicare = fixed2(0.0145 * se);
    return { oasdi: oasdi, medicare: medicare, total: cents(oasdi + medicare), capped: capped };
  }

  // Schedule B line by line for one parent (calculator function OC): gross - SE tax - preexisting order paid - 75% of a
  // theoretical order for other qualified children (BCSO looked up on gross minus SE tax only, (f)(5)(C)).
  function adjusted(gross, se, pre, qk) {
    gross = num(gross);
    var r = { gross: gross, seIncome: Math.min(num(se), gross), pre: num(pre), qk: Math.min(Math.floor(num(qk)), 6) };
    r.seClamped = num(se) > gross;
    r.se = seTax(r.seIncome);
    r.afterSe = gross ? cents(gross - r.se.total) : 0;
    r.theo = 0; r.theoCredit = 0;
    if (r.qk > 0 && r.afterSe) {
      r.theo = bcso(r.afterSe, r.qk).amount;
      r.theoCredit = cents(D.theoreticalPct * r.theo);
    }
    var v = cents(r.afterSe - r.pre - r.theoCredit);
    r.negative = v < 0;
    r.value = Math.max(0, v);
    return r;
  }

  // 19-6-15(g)(2)(B), steps (i) to (viii): the noncustodial parent's parenting time adjustment, subtracted from that parent's
  // share on Line 6. Only court-ordered days count; the calculator computes it only when both parents have days (> 0).
  function pta(ncpDays, cpDays, ncpShare, cpShare) {
    if (!(ncpDays > 0 && cpDays > 0)) return { amount: 0 };
    var i = Math.pow(ncpDays, 2.5), ii = Math.pow(cpDays, 2.5);
    var iii = i * cpShare, iv = ii * ncpShare, v = iii - iv, vi = v / (i + ii);
    return { i: i, ii: ii, iii: iii, iv: iv, v: v, vi: vi, amount: vi + ncpShare };
  }

  // 19-6-15(i.1) and (p), as the calculator applies them (function xS) to a parent's Line 10 using that parent's Line 2 income:
  // no adjustment above the column's last row (at the last row it still applies); at or below $1,500 a percent of income;
  // otherwise the nearest table row, a tie going to the LOWER row. The obligation is the lesser of the two amounts.
  function lia(income, kids, amount) {
    var k = col(kids), max = D.liaMax[k - 1], out = { applies: false, inRange: false, amount: amount };
    income = Number(income) || 0;
    if (!income || !amount || income > max) return out;
    out.inRange = true; out.atMax = Math.abs(income - max) < 1e-9; out.max = max;
    var cap;
    if (income <= D.liaFloor) { out.pct = D.liaPct[k - 1]; cap = income * out.pct; }
    else {
      var best = null, diff = Infinity;
      D.lia.forEach(function (r) { var d = Math.abs(income - r[0]); if (d < diff) { diff = d; best = r; } });
      out.row = best[0]; cap = best[k];
      if (cap === null) return out;
    }
    out.cap = cap;
    if (amount > cap) { out.applies = true; out.amount = fixed2(cap); }
    return out;
  }

  // 19-6-15(i)(2)(I)(ii): special expenses above 7% of the BCSO may be considered as a deviation (CSC FAQ example).
  function specialExpenses(bcsoAmount, monthly) {
    var t = cents(0.07 * bcsoAmount);
    return { threshold: t, deviation: Math.max(0, cents(monthly - t)) };
  }
  // 19-6-15(h)(2): a family policy's premium divided by the persons covered, times the children of this case covered.
  function premiumForChildren(premium, covered, kidsInCase) { return cents(num(premium) / covered * kidsInCase); }

  /* i: { incA, incB (monthly gross), kids (1-6; 6 = six or more), daysA (court-ordered days a year with parent A, 0-365),
          seA, seB (self-employment income included in gross), preA, preB (preexisting order actually paid),
          qkA, qkB (other qualified children living with that parent, if the court allows the adjustment),
          health, healthBy, care, careBy ('A'|'B': who pays the children's premium / work-related child care),
          benefit, benefitBy (Social Security or VA benefit the children get on a parent's record) } */
  function calc(i) {
    var kids = col(num(i.kids) || 1), P = ['A', 'B'], r = { kids: kids };
    // A blank income box is not $0 (a parent with no income enters 0): ask for it instead.
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incA) || blank(i.incB)) { r.error = 'income'; return r; }
    r.adj = { A: adjusted(i.incA, i.seA, i.preA, i.qkA), B: adjusted(i.incB, i.seB, i.preB, i.qkB) };
    r.l2 = { A: r.adj.A.value, B: r.adj.B.value };
    r.combined = cents(r.l2.A + r.l2.B);
    if (r.combined <= 0) { r.error = 'zero'; return r; }
    if (i.daysA === '' || i.daysA === null || i.daysA === undefined || !isFinite(Number(i.daysA))) { r.error = 'days'; return r; }

    // Line 3: percent to 2 decimals. Line 4: the table. Line 5: each share to the cent.
    r.pct = { A: fixed2(100 * r.l2.A / r.combined), B: fixed2(100 * r.l2.B / r.combined) };
    r.table = bcso(r.combined, kids);
    r.l4 = r.table.amount;
    r.l5 = { A: cents(r.l4 * r.pct.A / 100), B: cents(r.l4 * r.pct.B / 100) };

    // Custodial parent, (a)(9): more than 50% of the time; with equal time, the parent who earns the lesser gross income.
    var dA = Math.min(Math.max(Number(i.daysA), 0), 365);
    r.equal = Math.abs(dA - 182.5) < 1e-9;
    var ncp;
    if (r.equal) {
      r.equalIncome = r.adj.A.gross === r.adj.B.gross;
      ncp = r.adj.A.gross > r.adj.B.gross ? 'A' : 'B';   // equal gross: the court decides; here you are custodial
    } else ncp = dA < 182.5 ? 'A' : 'B';
    var cp = ncp === 'A' ? 'B' : 'A';
    r.ncp = ncp; r.cp = cp;
    r.days = { A: dA, B: 365 - dA };
    r.ncpDays = r.days[ncp]; r.cpDays = r.days[cp];

    // Line 6: parenting time adjustment in the noncustodial parent's column.
    r.pt = pta(r.ncpDays, r.cpDays, r.l5[ncp], r.l5[cp]);
    r.l6 = { A: 0, B: 0 };
    r.l6[ncp] = -r.pt.amount;

    // Lines 7 to 10: the children's health insurance premium and work-related child care, split by Line 3 and credited to the
    // parent who pays them.
    var paid = { A: 0, B: 0 };
    paid[i.healthBy === 'B' ? 'B' : 'A'] += num(i.health);
    paid[i.careBy === 'B' ? 'B' : 'A'] += num(i.care);
    r.expenses = cents(paid.A + paid.B);
    r.l7 = {}; r.l8 = {}; r.l9 = {}; r.l10 = {}; r.lia = {}; r.l11 = {}; r.l16 = {};
    r.ben = { A: 0, B: 0 };
    r.ben[i.benefitBy === 'B' ? 'B' : 'A'] = num(i.benefit);
    P.forEach(function (p) {
      r.l7[p] = fixed2(r.pct[p] * r.expenses / 100);
      r.l8[p] = fixed2(r.l5[p] + r.l6[p] + r.l7[p]);
      r.l9[p] = fixed2(paid[p]);
      r.l10[p] = cents(r.l8[p] - r.l9[p]);
      // Line 11: low-income adjustment. Line 12 (deviations) is not estimated here, so Line 13 = Line 11.
      r.lia[p] = lia(r.l2[p], kids, r.l10[p]);
      r.l11[p] = r.lia[p].applies ? r.lia[p].amount : r.l10[p];
      // Lines 14 and 15: a Social Security or VA benefit paid to the children on that parent's record, if the amount is positive.
      var l13 = r.l11[p];
      r.l16[p] = l13 > 0 ? Math.max(0, cents(l13 - r.ben[p])) : l13;
    });

    // Who pays, (b)(9): the noncustodial parent's column decides; a negative amount means the custodial parent pays its
    // positive equivalent. Line 16 is rounded to a whole dollar (Math.round, as the calculator).
    var f = r.l16[ncp];
    r.benefitApplied = r.l11[ncp] > 0 && r.ben[ncp] > 0 ? Math.min(r.ben[ncp], r.l11[ncp]) : 0;
    r.payer = f > 0 ? ncp : f < 0 ? cp : null;
    r.amount = Math.round(Math.abs(f));
    if (!r.amount) r.payer = null;
    r.raw = Math.abs(f);
    r.liaUsed = r.lia[ncp];
    return r;
  }

  var api = { calc: calc, bcso: bcso, seTax: seTax, adjusted: adjusted, pta: pta, lia: lia, specialExpenses: specialExpenses,
    premiumForChildren: premiumForChildren, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ga = api;
})(this);
