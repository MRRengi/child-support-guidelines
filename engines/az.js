/* Arizona Child Support Guidelines (effective January 1, 2022, as revised September 21, 2022 by Arizona Supreme Court
   Administrative Order 2022-116), computed the way the official Arizona Child Support Calculator (Excel, v2.2.0) does:
   income shares rounded to 4 decimals, each share rounded to the cent (banker's rounding), the over-12 adjustment and the
   parenting time adjustment left unrounded, and the parenting time percentage applied to the basic obligation together
   with the over-12 adjustment (Guidelines V.D as revised). Two exceptions follow the guideline text instead, and the page
   shows the calculator's figure next to the result: (1) when the parent with more time pays (X.A.2.b), the self-support
   test caps the amount that parent pays, where the workbook tests that parent's own share (DefinedNames!B41-B44);
   (2) a negative result with 0 parenting time days, which the workbook leaves at $0. Step numbers are the guideline's Steps 1-12 (Section I.A).
   Parent A is "you", parent B is "the other parent". All amounts are monthly. Works in the browser and in node. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-az.js') : root.SKData.az;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // Strip floating-point noise (1134.1 * 0.5714 = 648.0247399999999 and the like) before any rounding decision by
  // keeping 15 significant digits, the precision Excel works with. Never round in two steps (0.354849797 must give .3548).
  function clean(v) { return v === 0 || !isFinite(v) ? v : Number(v.toPrecision(15)); }
  // Excel ROUND(v, 0) for amounts >= 0: half away from zero.
  function dollars(v) { return Math.round(clean(v)); }
  // The calculator's "bankers rounding (not native to Excel)" to the cent, DefinedNames!B28:
  // IF(AND(ISEVEN(x*100), MOD(x*100,1)<=0.5), ROUNDDOWN(x,2), ROUND(x,2)). Used for amounts >= 0.
  function bankers(v) {
    var c = clean(v * 100), t = Math.floor(c), f = c - t, half = Math.abs(f - 0.5) < 1e-9;
    if (t % 2 === 0 && (f < 0.5 || half)) return t / 100;
    return (f > 0.5 || half ? t + 1 : t) / 100;
  }
  // Excel ROUND(v, 4), DefinedNames!B26.
  function round4(v) { return Math.round(clean(v * 1e4)) / 1e4; }

  // III.A.1: use the schedule row closest to the combined income; exactly halfway, round up (III.A.1.a). The calculator
  // does this with MROUND(income, 50). Above $30,000 the $30,000 row applies (III.A.1.c); more than 6 children use the
  // 6-children column (III.A.1.b). Below $750 the calculator uses 0 (MinCAGI), although III.A.1's "closest" row would be $750.
  function schedule(income, kids) {
    var k = Math.min(Math.max(Math.round(kids) || 1, 1), 6);
    if (income < D.minIncome) return { amount: 0, below: true };
    var row = Math.floor(clean(income / 50) + 0.5) * 50;
    var above = income > D.maxIncome;
    if (row > D.maxIncome) row = D.maxIncome;
    return { amount: D.schedule[(row - D.minIncome) / 50][k], row: row, above: above };
  }

  // V.D Parenting Time Table: total parenting time days a year (rounded to a whole day, as the calculator does) -> %.
  function ptPercent(days) {
    var d = Math.round(Math.max(0, Number(days) || 0));
    for (var i = D.ptTable.length - 1; i >= 0; i--) if (d >= D.ptTable[i][0]) return D.ptTable[i][2];
    return 0;
  }

  // VIII.B: 80% of monthly full-time (40 hours a week) earnings at the state minimum wage.
  function ssrAmount(wage) { return D.ssrPct * (wage || D.minWage) * D.fullTimeHours * 52 / 12; }
  // II.A.4.b: full-time (40 hours a week) monthly pay at the minimum wage.
  function fullTimeMinWage(wage) { return (wage || D.minWage) * D.fullTimeHours * 52 / 12; }

  // VIII.C-D: test result = paying parent's adjusted income - reserve. The calculator orders nothing when the result is
  // under $1, otherwise no more than the result.
  function selfSupport(acsi, amount, ssr) {
    var test = acsi - ssr;
    if (test < 1) return { test: test, amount: 0, applied: amount > 0 ? 'zero' : null };
    if (test < amount) return { test: test, amount: test, applied: 'capped' };
    return { test: test, amount: amount, applied: null };
  }

  // II.B.2.d: deduction for other children who live primarily with the parent: the schedule amount for that many
  // children at the parent's own income (the calculator: VLOOKUP(MROUND(income, 50)), none below $750).
  function otherChildrenDeduction(income, otherKids) {
    var n = Math.min(Math.round(num(otherKids)), 6);
    if (!n || income < D.minIncome) return 0;
    return schedule(income, n).amount;
  }

  // II.B.2.f examples: when the self-support reserve leaves little or nothing for this case, the deduction for other
  // children is reduced so all the parent's children are treated equally: what is left above the reserve, divided by
  // the total number of children.
  function equitableShare(income, otherKids, kids, ssr) {
    var available = Math.max(0, income - ssr), total = num(otherKids) + num(kids);
    var perChild = total ? available / total : 0;
    return { available: available, perChild: perChild, otherDeduction: perChild * num(otherKids), thisCase: perChild * num(kids) };
  }

  /* i: { incA, incB: monthly Child Support Income (gross, II.A); maintA, maintB: court-ordered spousal maintenance paid;
          supportA, supportB: court-ordered child support actually paid for other children; otherA, otherB: number of
          other children living primarily with that parent; kids (1-6), older (children over 12);
          plan: 'A' (children mostly with you) | 'B' (mostly with the other parent) | 'equal' | 'third' (a third-party
          caregiver, XII.C); days: parenting time days a year of the parent with less time;
          insA/insB, careA/careB, eduA/eduB, extraA/extraB: monthly costs each parent pays (III.B.3-6);
          caregiverCosts: costs the third-party caregiver pays (XII.C); wage: hourly minimum wage for the reserve;
          ssrOff: true to leave out the self-support reserve test (the calculator's "Not Applied" box) } */
  function calc(i) {
    var kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 6);
    var older = Math.min(Math.round(num(i.older)), kids);
    var plan = i.plan === 'A' || i.plan === 'equal' || i.plan === 'third' ? i.plan : 'B';
    var r = { kids: kids, older: older, plan: plan, csi: { A: num(i.incA), B: num(i.incB) } };

    // Steps 1-2 (II.B): adjusted income.
    r.maint = { A: num(i.maintA), B: num(i.maintB) };
    r.support = { A: num(i.supportA), B: num(i.supportB) };
    r.otherKids = { A: Math.min(Math.round(num(i.otherA)), 6), B: Math.min(Math.round(num(i.otherB)), 6) };
    r.otherDed = { A: otherChildrenDeduction(r.csi.A, r.otherKids.A), B: otherChildrenDeduction(r.csi.B, r.otherKids.B) };
    r.adj = {}; r.clamped = {};
    ['A', 'B'].forEach(function (p) {
      var v = r.csi[p] - r.maint[p] - r.support[p] - r.otherDed[p];
      r.clamped[p] = v < 0;            // deductions larger than income: counted as $0 (the guidelines don't say)
      r.adj[p] = Math.max(0, v);
    });
    r.cacsi = r.adj.A + r.adj.B;
    if (r.cacsi <= 0) { r.error = 'income'; return r; }

    // Steps 3-5 (III): basic obligation, over-12 adjustment, added costs.
    r.sched = schedule(r.cacsi, kids);
    r.basic = r.sched.amount;
    r.over12 = older / kids * D.olderPct * r.basic;
    r.costs = {
      A: num(i.insA) + num(i.careA) + num(i.eduA) + num(i.extraA),
      B: num(i.insB) + num(i.careB) + num(i.eduB) + num(i.extraB),
      C: plan === 'third' ? num(i.caregiverCosts) : 0
    };
    r.combined = r.basic + r.over12 + r.costs.A + r.costs.B + r.costs.C;

    // Step 6 (IV): each parent's share.
    r.pct = { A: round4(r.adj.A / r.cacsi), B: round4(r.adj.B / r.cacsi) };
    r.share = { A: bankers(r.combined * r.pct.A), B: bankers(r.combined * r.pct.B) };

    // Step 7 (V.D): parenting time adjustment for the parent with less time; at .50 (equal time, or 164+ days) the
    // calculator gives it to both parents.
    r.pt = { A: 0, B: 0 };
    if (plan === 'third') {
      r.ptPct = 0;
    } else {
      r.ptPct = plan === 'equal' ? 0.5 : ptPercent(i.days);
      r.days = plan === 'equal' ? null : Math.max(0, Number(i.days) || 0);
      var adjAmt = (r.basic + r.over12) * r.ptPct;
      if (plan === 'equal' || r.ptPct === 0.5) { r.pt.A = adjAmt; r.pt.B = adjAmt; }
      else r.pt[plan === 'A' ? 'B' : 'A'] = adjAmt;
    }

    // Steps 8-9 (VI-VII): subtract the costs each parent pays directly.
    r.prop = { A: r.share.A - r.pt.A - r.costs.A, B: r.share.B - r.pt.B - r.costs.B };
    var ssr = r.ssr = ssrAmount(i.wage);

    if (plan === 'third') {
      // XII.C: both parents pay the caregiver their share.
      r.payer = 'both';
      r.each = {};
      ['A', 'B'].forEach(function (p) {
        var pre = Math.max(0, r.prop[p]);
        var t = i.ssrOff ? { amount: pre, applied: null, test: null } : selfSupport(r.adj[p], pre, ssr);
        var final = t.amount < D.clearinghouseFee ? 0 : dollars(t.amount);
        r.each[p] = { pre: pre, test: t.test, applied: t.applied, amount: t.amount, belowFee: t.amount > 0 && t.amount < D.clearinghouseFee, final: final };
      });
      return r;
    }

    // X.A.2: who pays.
    var payer = null, pre = 0;
    if (plan === 'equal') {
      if (r.prop.A > r.prop.B) { payer = 'A'; pre = r.prop.A; }
      else if (r.prop.B > r.prop.A) { payer = 'B'; pre = r.prop.B; }
    } else {
      var less = plan === 'A' ? 'B' : 'A', more = plan;
      if (r.prop[less] > 0) { payer = less; pre = r.prop[less]; }
      else if (r.prop[less] < 0) {
        // X.A.2.b.i: a negative result means the parent with more parenting time pays.
        payer = more; pre = -r.prop[less]; r.reversed = true;
        // The calculator leaves this case at $0 when the other parent has no parenting time (its Obligor formula
        // requires a parenting time percentage above 0); we follow the guideline text.
        r.noTimeReversed = r.ptPct === 0;
      }
    }
    r.payer = payer;
    r.pre = clean(pre);
    if (!payer || r.pre <= 0) { r.payer = null; r.amount = 0; r.final = 0; return r; }

    // Step 10 (VIII): self-support reserve test for the paying parent.
    if (i.ssrOff) { r.amount = r.pre; r.ssrApplied = null; }
    else {
      var t = selfSupport(r.adj[payer], r.pre, ssr);
      r.ssrTest = t.test; r.ssrApplied = t.applied; r.amount = t.amount;
    }
    // What the official calculator shows when the parent with more time pays: it tests that parent's own share
    // (share - costs they pay) against the reserve and subtracts the excess from the amount owed (DefinedNames!B41-B45).
    if (r.reversed && !i.ssrOff) {
      var own = r.prop[payer], st = selfSupport(r.adj[payer], 0, ssr).test, cut;
      if (st < 1) cut = own; else cut = st < own ? own - st : 0;
      var wb = r.pre - cut;
      r.workbook = r.noTimeReversed ? 0 : (wb < D.clearinghouseFee ? 0 : dollars(wb));
    }
    // Step 12 (X.A.4-5): nearest whole dollar; nothing under the Support Clearinghouse fee.
    r.belowFee = r.amount > 0 && r.amount < D.clearinghouseFee;
    r.final = r.belowFee ? 0 : dollars(r.amount);
    return r;
  }

  // V.F: when each parent has more than half the time with at least one child, two worksheets, netted.
  // i: same as calc, with kidsA / olderA (children living mostly with you), kidsB / olderB, daysA (your days with the
  // children who live with the other parent), daysB (the other parent's days with the children who live with you).
  function split(i) {
    var withA = Object.assign({}, i, { plan: 'A', kids: i.kidsA, older: i.olderA, days: i.daysB });
    var withB = Object.assign({}, i, { plan: 'B', kids: i.kidsB, older: i.olderB, days: i.daysA });
    var wa = calc(withA), wb = calc(withB);
    var owedByB = wa.payer === 'B' ? wa.final : (wa.payer === 'A' ? -wa.final : 0);
    var owedByA = wb.payer === 'A' ? wb.final : (wb.payer === 'B' ? -wb.final : 0);
    var net = owedByB - owedByA;
    return { withA: wa, withB: wb, payer: net > 0 ? 'B' : (net < 0 ? 'A' : null), final: Math.abs(net) };
  }

  // Small helpers for the guideline's other worked examples.
  // II.A.1.c and III.B.7: annualize amounts that change during the year: [[monthly amount, months], ...] -> per month.
  function annualize(parts) { return parts.reduce(function (s, p) { return s + p[0] * p[1]; }, 0) / 12; }
  // II.B.2.b example: spousal maintenance paid from taxable income, grossed up for the payer's tax rate.
  function grossUp(amount, taxRate) { return amount / (1 - taxRate); }
  // III.B.3.b.ii-iii: insurance cost for the children on the order.
  function insuranceByDependents(planCost, employeeOnly, dependents, childrenOnOrder) { return (planCost - employeeOnly) / dependents * childrenOnOrder; }
  function insuranceByPersons(planCost, persons, childrenOnOrder) { return planCost / persons * childrenOnOrder; }
  // V.C: parenting time days in one block of hours: 1 per 24 hours; a remainder of 12+ hours = 1, 6-11 = 1/2,
  // 3-5 = 1/4 (under 3 hours may count as 1/4 only if the parent pays routine costs such as meals: pass meals = true).
  function blockDays(hours, meals) {
    var d = Math.floor(hours / 24), rest = hours - d * 24;
    if (rest >= 12) d += 1; else if (rest >= 6) d += 0.5; else if (rest >= 3 || (rest > 0 && meals)) d += 0.25;
    return d;
  }

  var api = { calc: calc, split: split, schedule: schedule, ptPercent: ptPercent, ssrAmount: ssrAmount, fullTimeMinWage: fullTimeMinWage, selfSupport: selfSupport,
    otherChildrenDeduction: otherChildrenDeduction, equitableShare: equitableShare, bankers: bankers, round4: round4,
    annualize: annualize, grossUp: grossUp, insuranceByDependents: insuranceByDependents, insuranceByPersons: insuranceByPersons,
    blockDays: blockDays, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).az = api;
})(this);
