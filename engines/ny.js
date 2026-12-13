/* New York child support guideline: the Child Support Standards Act, DRL 240(1-b) and FCA 413(1) (identical texts),
   with the combined parental income amount of SSL 111-i and the 2026 figures of the OTDA Child Support Standards Chart
   LDSS-4515 (Rev. 03/26, from March 1, 2026), following the court's Child Support Worksheet UD-8(3), Appendix G.
   Parent A is "you", parent B is "the other parent". All amounts are YEARLY, as in the statute and the worksheet; the
   monthly figure is the yearly amount divided by 12. Works in the browser and in node. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var C = isNode ? require('./calc.js') : root.SKCalc;
  var D = isNode ? require('./data-ny.js') : root.SKData.ny;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function blank(v) { return v === undefined || v === null || String(v).trim() === ''; }
  // The statute, the worksheets and the chart are silent on rounding (the chart's $100 rows never need it). Our
  // convention: work in exact amounts and round each dollar result half-up to the cent.
  var cents = C.cents;
  function kidsOf(v) { return Math.min(Math.max(Math.round(num(v)) || 1, 1), 5); }

  /* FICA for a parent who only knows gross wages: 6.2% Social Security up to the 2026 wage base and 1.45% Medicare,
     plus the 0.9% additional Medicare tax above $200,000 (SKCalc.payrollTax: IRS Topic 751, SSA 2026). DRL
     240(1-b)(b)(5)(vii)(H) deducts the FICA "actually paid", so an entered figure always wins. */
  function ficaEstimate(gross) { return cents(C.payrollTax(num(gross))); }

  /* DRL 240(1-b)(d) and the chart worksheet (LDSS-4515 p. 22, lines 3 to 7; UD-8(3) "Determine whether low income
     exemption applies"): the test is the paying parent's income minus their basic obligation.
     Less than the poverty guideline ($15,960): $25 a month ($300 a year). Less than the self-support reserve ($21,546)
     but not less than the poverty guideline: the greater of $50 a month ($600 a year) or income minus the reserve. */
  function lowIncome(income, basic) {
    var rest = cents(income - basic);
    if (rest < D.poverty) return { amount: D.minBelowPoverty, band: 'poverty', rest: rest };
    if (rest < D.ssr) return { amount: Math.max(D.minInReserve, cents(income - D.ssr)), band: 'reserve', rest: rest };
    return { amount: basic, band: null, rest: rest };
  }

  /* i: { incA, incB: yearly gross income (DRL 240(1-b)(b)(5)(i)-(vi)), kids (1-5; 5 = five or more),
          custodial: 'A'|'B' (the parent with the children the majority of the time; the other parent pays),
          ficaA, ficaB: FICA actually paid (blank = estimated from wages), localA, localB: New York City or Yonkers income
          tax actually paid, otherA, otherB: child support paid under an order for other children plus maintenance paid
          to a former spouse who is not the other parent, maintA, maintB: maintenance that parent pays the other parent
          in this case (deducted from the payer's income and added to the recipient's: (b)(5)(iii)(I) and (vii)(C)),
          care: yearly child care while the custodial parent works or studies ((c)(4)), health: yearly cost of the
          children's health insurance, healthBy: 'A'|'B'|'' (the parent who provides it; (c)(5)(ii)) }
     Returns the worksheet steps for both parents ({A, B}); r.total = the paying parent's yearly amount on combined income
     up to the cap, r.monthly = r.total / 12, and above the cap r.all = the same with the percentage on all income and
     r.range = { low, high (monthly), lowYear, highYear, allYear / allMonthly (the percentage on all income, like with like),
     limited (the low-income rules hold that figure below the capped one), excessIncome: combined income above the cap }
     (null at or under). */
  function calc(i) {
    var kids = kidsOf(i.kids), P = ['A', 'B'];
    var cp = i.custodial === 'A' ? 'A' : 'B', payer = cp === 'A' ? 'B' : 'A';
    var r = { kids: kids, pct: D.pct[String(kids)], custodial: cp, payer: payer };
    if (blank(i.incA) || blank(i.incB)) { r.error = 'income'; return r; }
    r.gross = { A: num(i.incA), B: num(i.incB) };
    r.ficaEst = { A: blank(i.ficaA), B: blank(i.ficaB) };
    r.fica = {}; r.local = {}; r.other = {}; r.maintPaid = {}; r.maintGot = {}; r.income = {};
    P.forEach(function (p) {
      var q = p === 'A' ? 'B' : 'A';
      r.fica[p] = r.ficaEst[p] ? ficaEstimate(r.gross[p]) : num(i['fica' + p]);
      r.local[p] = num(i['local' + p]);
      r.other[p] = num(i['other' + p]);
      r.maintPaid[p] = num(i['maint' + p]);
      r.maintGot[p] = num(i['maint' + q]);
    });
    P.forEach(function (p) {
      var inc = r.gross[p] + r.maintGot[p] - r.fica[p] - r.local[p] - r.other[p] - r.maintPaid[p];
      r.income[p] = Math.max(0, cents(inc));
    });
    var ncp = r.income[payer], X = cents(r.income.A + r.income.B);
    r.combined = X;
    r.share = { A: X > 0 ? r.income.A / X : 0, B: X > 0 ? r.income.B / X : 0 };
    var s = r.share[payer];
    // DRL 240(1-b)(c)(2): combined income up to the cap x the percentage, prorated by income share (UD-8(3) Lines 7, 8).
    r.above = X > D.cap;
    r.capBase = Math.min(X, D.cap);
    r.combinedObligation = cents(r.capBase * r.pct);
    r.basicCap = cents(r.capBase * r.pct * s);
    // (c)(3): above the cap the court decides, using the paragraph (f) factors "and/or the child support percentage".
    // The percentage on all income is shown for information only (UD-8(3) Lines 9 to 9c). Under the cap it is the same.
    r.basicAll = cents(X * r.pct * s);
    r.excess = cents(r.basicAll - r.basicCap);
    // Add-ons, each prorated by income share: child care for work or school ((c)(4)); health insurance: the paying
    // parent's share is added when the custodial parent provides it, the custodial parent's share is deducted when the
    // paying parent does ((c)(5)(ii)); uncovered health costs are stated as a percentage ((c)(5)(v)).
    r.care = cents(num(i.care) * s);
    r.healthCost = num(i.health);
    r.healthBy = i.healthBy === 'A' || i.healthBy === 'B' ? i.healthBy : '';
    r.health = !r.healthCost || !r.healthBy ? 0 : r.healthBy === cp ? cents(r.healthCost * s) : -cents(r.healthCost * r.share[cp]);
    r.addOns = cents(r.care + r.health);
    function finish(basic) {
      var o = lowIncome(ncp, basic);
      o.basic = basic;
      // UD-8(3): below the poverty line "Add on Expenses will not apply"; in the reserve band "the court has discretion
      // whether or not to award the mandatory add on expenses", so they are shown apart, not added.
      o.addOnsApply = o.band === null;
      var t = o.amount + (o.addOnsApply ? r.addOns : 0);
      o.negative = t < 0;   // our convention where the rule is silent: a health deduction never takes the total below $0
      o.total = Math.max(0, cents(t));
      o.withAddOns = o.band === 'reserve' ? Math.max(0, cents(o.amount + r.addOns)) : o.total;
      o.monthly = cents(o.total / 12);
      return o;
    }
    r.cap = finish(r.basicCap);
    r.all = r.above ? finish(r.basicAll) : r.cap;
    r.total = r.cap.total;
    r.monthly = r.cap.monthly;
    r.band = r.cap.band;
    // Above the cap the law fixes no single amount ((c)(3)): the headline is the amount on the first $193,000, labelled
    // so, and the short result (phone bar) shows the two figures as a range, never the lower one alone. The court is not
    // bound to this range ((c)(3) and (f)-(g)); it is only the two figures the calculator shows.
    // Like with like: if the capped figure includes the add-ons but the all-income figure falls in the reserve band (where
    // the court may still add them), the upper figure is the one with the add-ons. The low-income rules ((d)) can still
    // hold the all-income figure at or below the capped one (a low-earning payer facing a larger basic amount): then
    // there is no range (high = low) and r.range.limited says why.
    if (r.above) {
      var hiYear = r.cap.addOnsApply && !r.all.addOnsApply ? r.all.withAddOns : r.all.total;
      r.range = { low: r.monthly, lowYear: r.total, allYear: hiYear, allMonthly: cents(hiYear / 12),
                  limited: hiYear < r.total, excessIncome: cents(X - D.cap) };
      r.range.highYear = Math.max(hiYear, r.total); r.range.high = cents(r.range.highYear / 12);
    } else r.range = null;
    return r;
  }

  var api = { calc: calc, lowIncome: lowIncome, ficaEstimate: ficaEstimate, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ny = api;
})(this);
