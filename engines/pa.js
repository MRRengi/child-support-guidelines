/* Pennsylvania child support guideline, Pa.R.Civ.P. 1910.16-1 to 1910.16-7 (231 Pa. Code ch. 1910), with the Basic Child
   Support Schedule and the $1,255 self-support reserve effective January 1, 2026 (Order of August 11, 2025, 55 Pa.B. 5978).
   Follows the lines of the 1910.16-4(a)(1) worksheet, Parts C to E (child support only; spousal support and alimony
   pendente lite are not calculated, except the helper used to test the rule's own examples).
   Parent A is "you", parent B is "the other parent". All amounts are monthly. Works in the browser and in node.

   Conventions where the rules are silent (each is said next to the result on the page):
   - Incomes between two $50 schedule rows: the nearest row, as the rule's own examples do ($1,795 -> $1,800 row,
     $2,910 -> $2,900, $2,177 -> $2,200). At exactly $25 past a row, the higher row.
   - Each parent's percentage of combined income (line 21) is rounded to a whole percent, as most examples in the rule
     comments do (1910.16-7(a) uses exact shares); dollar amounts are rounded to whole dollars, as the examples print them.
   - 182 or 183 of 365 overnights count as equally shared custody (1910.16-4(c)(2)); the formula then uses 50%.
   - Shaded area with more than six children: the six-children column. Unreimbursed medical: $250 per child is taken off
     the children's pooled yearly total (the rule says per person).
   - In the shaded area, the own-income amount is capped at income - $1,255 (see calc). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-pa.js') : root.SKData.pa;
  var ROWS = D.schedule, FIRST = ROWS[0][0], LAST = ROWS[ROWS.length - 1][0];
  // The default Pennsylvania rate in the PA Child Support Program's own estimator (entry form help): "Pennsylvania's tax
  // rate of 3.07 % (including both income withholding tax and unemployment tax)", and a 1.00% local rate unless another
  // is entered. Used only for the gross-pay estimate.
  var PA_TAX = 0.0307, LOCAL_DEFAULT = 1;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function whole(v) { return Math.floor(v + 0.5 + 1e-9); }            // round half up to whole dollars / percents
  function kidsOf(k) { return Math.max(1, Math.round(num(k)) || 1); }

  // Schedule cell for 1-6 children; more than six: BCSO(6) + [BCSO(6) - BCSO(5)] x (n - 6) (1910.16-4(b)).
  function cell(row, kids) {
    return kids <= 6 ? row[kids] : row[6] + (row[6] - row[5]) * (kids - 6);
  }
  function rowIndex(income) { return Math.min(Math.max(Math.floor((income - FIRST) / 50 + 0.5 + 1e-9), 0), ROWS.length - 1); }

  /* Basic child support obligation for a combined monthly net income (1910.16-3), or above $30,000 the preliminary formula
     of 1910.16-3.1(a)(2)(i): the $30,000 amount + a percentage of the income above $30,000.
     Returns { amount, row, exact, tie, neighbour: { row, amount } | null, below, over, base, pct }. */
  function schedule(income, kids) {
    var k = kidsOf(kids);
    income = num(income);
    if (income > D.overStart) {
      var over = function (c) { return D.overBase[c - 1] + D.overPct[c - 1] / 100 * (income - D.overStart); };
      // More than six: the six- and five-child amounts at this income, so the step grows with income too (1910.16-4(b)).
      var amt = k <= 6 ? over(k) : over(6) + (over(6) - over(5)) * (k - 6);
      return { amount: amt, over: true, base: D.overBase[Math.min(k, 6) - 1], pct: D.overPct[Math.min(k, 6) - 1] };
    }
    var i = rowIndex(income), row = ROWS[i];
    var exact = Math.abs(row[0] - income) < 1e-9, nb = null;
    if (!exact) {
      var j = income > row[0] ? i + 1 : i - 1;
      if (j >= 0 && j < ROWS.length) nb = { row: ROWS[j][0], amount: cell(ROWS[j], k) };
    }
    return { amount: cell(row, k), row: row[0], exact: exact, tie: Math.abs(income - row[0] + 25) < 1e-9,
             neighbour: nb, below: income < FIRST };
  }

  // 1910.16-2(e)(1)(ii): does the obligor's own income meet the number of children in the schedule's shaded area?
  // (Between rows: the nearest row, as above. More than six children: the six-children column.)
  function shaded(income, kids) {
    income = num(income);
    if (income > LAST) return false;
    return ROWS[rowIndex(income)][0] <= D.shadedTo[Math.min(kidsOf(kids), 6) - 1];
  }

  /* i: { netA, netB, kids, nightsA (overnights a year with A, 0-365),
          benefit, benefitTo ('A'|'B'), benefitFrom ('A'|'B')  child's Social Security retirement/disability benefit,
          careA, careB (child care each pays, after the federal child care credit), healthA, healthB (premium each pays,
          the part allocable under 1910.16-6(b)), medical (children's unreimbursed medical costs a year), medicalBy,
          otherA, otherB (basic child support each owes for children of another family, 1910.16-7) } */
  function calc(i) {
    var kids = kidsOf(i.kids);
    var net = { A: num(i.netA), B: num(i.netB) };
    var nightsA = Math.min(Math.max(Number(i.nightsA) || 0, 0), 365), nights = { A: nightsA, B: 365 - nightsA };
    var r = { kids: kids, net: net, nights: nights };
    if (net.A + net.B <= 0) { r.error = 'income'; return r; }
    // Obligor: the parent with fewer overnights; with equal overnights, the one with higher net income, not counting the
    // child's benefit (1910.16-4(c)(2)(i); 1910.16-2(b)(2)(i)(E)).
    r.equal = Math.abs(nights.A - nights.B) <= 1;
    var o = r.equal ? (net.A >= net.B ? 'A' : 'B') : (nights.A < nights.B ? 'A' : 'B'), e = o === 'A' ? 'B' : 'A';
    r.obligor = o; r.obligee = e;
    // Line 16: monthly net income, plus the child's benefit for the party who receives it (1910.16-2(b)(2)(i)(A)).
    var ben = num(i.benefit), l16 = { A: net.A, B: net.B };
    if (ben && (i.benefitTo === 'A' || i.benefitTo === 'B')) l16[i.benefitTo] += ben; else ben = 0;
    r.line16 = l16;
    r.line19 = l16.A + l16.B;
    var s = schedule(r.line19, kids);
    r.sched = s;
    r.line20 = s.amount;
    // Line 21, each party's percentage of combined income, as a whole percent (the examples' convention).
    r.exactPct = l16[o] / r.line19 * 100;
    r.line21 = whole(r.exactPct);
    r.line22 = whole(r.line20 * r.line21 / 100);
    // Line 23: the benefit is deducted only if the obligee receives it and the obligor's retirement or disability created it.
    r.line23 = ben && i.benefitTo === e && i.benefitFrom === o ? ben : 0;
    r.line24 = Math.max(0, r.line22 - r.line23);
    var formula = r.line24, exactFormula = Math.max(0, r.line20 * r.exactPct / 100 - r.line23);

    // Part D (1910.16-4(c)): 40% or more of the overnights with the obligor.
    var timePct = r.equal ? 50 : nights[o] / 365 * 100;
    r.timePct = timePct;
    r.shared = r.equal || nights[o] * 100 >= D.sharedPct * 365 - 1e-9;
    if (r.shared) {
      r.line25c = timePct - D.sharedBase;
      r.line25d = Math.max(0, r.line21 - r.line25c);
      r.line25e = whole(r.line20 * r.line25d / 100);
      var g = Math.max(0, r.line25e - r.line23);   // the worksheet doesn't say; we still deduct the line 23 benefit
      exactFormula = Math.max(0, r.line20 * Math.max(0, r.exactPct - r.line25c) / 100 - r.line23);
      // (c)(2)(iv): with equal custody the obligee may not end up with the larger share of combined income.
      if (r.equal) {
        var cap = Math.max(0, (l16[o] - l16[e]) / 2);
        if (l16[e] + g > l16[o] - g) { r.equalCap = cap; g = Math.min(g, cap); exactFormula = Math.min(exactFormula, cap); }
      }
      r.line25g = g;
      formula = g;
    }
    r.formula = formula;
    r.exactFormula = exactFormula;

    // Low income, 1910.16-2(e)(1)(ii): the lesser of the schedule at the obligor's income alone and the formula above.
    var basic = formula, own = l16[o];
    if (own <= D.ssr) {
      r.atSSR = true;   // (C): support only after considering actual resources and living expenses; no presumptive amount
    } else if (shaded(own, kids)) {
      // The shaded cells are round((row - 1,255) x 90%-95%), so the obligor keeps about the SSR at each row. Rounding up to the
      // nearest row could leave less (e.g. $1,260 -> $1,300 row, $41), so we cap the own-income amount at income - $1,255,
      // following the SSR's definition as "the minimum monthly net income reserved to the obligor" (1910.16-2(e)(1)(i)(A)).
      var so = schedule(own, kids), ownAmt = Math.min(so.amount, whole(own - D.ssr));
      r.lowIncome = { sched: so, amount: ownAmt, capped: ownAmt < so.amount, used: ownAmt < formula };
      basic = Math.min(ownAmt, formula);
    }
    // 1910.16-7: basic support for other families. Total over 50% of net income: the court may reduce proportionately
    // (b). The obligor must keep at least $1,255 (c)(2): reduce this family's 1910.16-4 amount proportionately.
    var other = num(o === 'A' ? i.otherA : i.otherB);
    r.otherIgnored = num(o === 'A' ? i.otherB : i.otherA);   // entered for the parent who doesn't pay: not used
    if (other) {
      var tot = formula + other;
      r.multi = { other: other, total: tot, over50: tot > own * D.multiFamilyPct / 100, left: own - tot };
      if (own - tot < D.ssr) {
        r.multi.reduced = Math.round(formula * Math.max(0, own - D.ssr) / tot * 100) / 100;
        if (r.multi.reduced < basic) { basic = r.multi.reduced; r.multi.used = true; }
      }
    }
    r.basic = basic;

    // Part E, 1910.16-6: additional expenses shared by income, without the child's benefit (1910.16-2(b)(2)(i)(D)).
    var sumNet = net.A + net.B;
    r.expPct = sumNet ? whole(net[o] / sumNet * 100) : 0;
    var exp = function (paidA, paidB) {
      var total = paidA + paidB, paidO = o === 'A' ? paidA : paidB;
      return { total: total, share: whole(total * r.expPct / 100), paidByObligor: paidO, net: whole(total * r.expPct / 100) - paidO };
    };
    var careA = num(i.careA), careB = num(i.careB), hA = num(i.healthA), hB = num(i.healthB);
    r.care = exp(careA, careB);
    r.health = exp(hA, hB);
    // (c)(1)(i): annual unreimbursed medical expenses in excess of $250 per person (here, per child), as a monthly amount.
    var medYear = num(i.medical), medOver = Math.max(0, medYear - D.medicalThreshold * kids) / 12;
    r.medicalYear = medYear;
    r.medical = exp(i.medicalBy === 'A' ? medOver : 0, i.medicalBy === 'A' ? 0 : medOver);
    r.line26f = r.care.net + r.health.net + r.medical.net;
    r.hasExpenses = !!(r.care.total || r.health.total || r.medical.total);
    var total = (r.atSSR ? 0 : basic) + r.line26f;
    r.credit = total < 0;
    r.amount = Math.max(0, total);
    // Health insurance "reasonable cost" to the obligor: no more than 5% of the obligor's net income (1910.16-6(b)(3)).
    // ... and, added to basic support plus the obligor's other additional expenses, no more than 50% of it (1910.16-6(b)(3)(i)).
    if (r.health.total) {
      r.healthOver5 = r.health.share > own * D.healthReasonablePct / 100;
      r.healthOver50 = (r.atSSR ? 0 : basic) + Math.max(0, r.care.net) + Math.max(0, r.medical.net) + r.health.share > own * 0.5;
    }
    r.over = !!s.over;
    return r;
  }

  /* Spousal support or APL, 1910.16-4(a)(1) Part B: obligor 33% (25% with children) of net income after other support,
     minus obligee 40% (30%); not below zero; then the SSR rule of 1910.16-2(e)(1)(iii). Used only to test the examples. */
  function spousal(obligorNet, obligeeNet, withChildren, otherSupport) {
    var avail = num(obligorNet) - num(otherSupport);
    var f = Math.max(0, avail * (withChildren ? 0.25 : 0.33) - num(obligeeNet) * (withChildren ? 0.30 : 0.40));
    return { formula: f, capped: Math.max(0, Math.min(f, num(obligorNet) - D.ssr)) };
  }

  /* 1910.16-7: each family's basic support by the 1910.16-4 formula only (no shaded-area rule, no add-ons), the 50% test,
     and the proportional reduction that leaves the obligor $1,255. families: [{ otherNet, kids }]. */
  function multiFamily(obligorNet, families) {
    var own = num(obligorNet);
    var amounts = families.map(function (f) {
      var s = schedule(own + num(f.otherNet), f.kids), pct = whole(own / (own + num(f.otherNet)) * 100);
      return whole(s.amount * pct / 100);
    });
    var total = amounts.reduce(function (a, b) { return a + b; }, 0);
    var out = { amounts: amounts, total: total, over50: total > own * D.multiFamilyPct / 100, left: own - total };
    if (own - total < D.ssr) out.reduced = amounts.map(function (a) { return a * Math.max(0, own - D.ssr) / total; });
    return out;
  }

  // 1910.16-4(d)(2): the average of each child's percentage of overnights with a party; 40% or more -> subdivision (c).
  function averageTime(pcts) {
    var avg = pcts.reduce(function (a, b) { return a + b; }, 0) / pcts.length;
    return { average: avg, reduction: avg >= D.sharedPct };
  }

  // 1910.16-6(b)(2)(ii): premium per person x persons not owed support is excluded; the rest is allocated.
  function premiumAllocable(premium, covered, excluded) {
    var per = num(premium) / Math.max(1, num(covered));
    return { perPerson: per, excluded: per * num(excluded), allocable: num(premium) - per * num(excluded) };
  }

  // Gross-pay estimate only: Pennsylvania income tax at the estimator's default 3.07% and a local earned income tax.
  function paTaxes(grossMonthly, localPct) {
    var g = num(grossMonthly), l = localPct === undefined || localPct === '' ? LOCAL_DEFAULT : num(localPct);
    return { state: g * PA_TAX, local: g * l / 100 };
  }

  var api = { calc: calc, schedule: schedule, shaded: shaded, spousal: spousal, multiFamily: multiFamily,
    averageTime: averageTime, premiumAllocable: premiumAllocable, paTaxes: paTaxes, PA_TAX: PA_TAX, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).pa = api;
})(this);
