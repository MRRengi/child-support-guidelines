/* California statewide uniform guideline, Cal. Fam. Code §4055 (as repealed and re-added by SB 343, Stats. 2023, ch. 213,
   operative September 1, 2024), with add-ons apportioned under §4061. Parent A is "you", parent B is "the other parent".
   All amounts are monthly. Works in the browser and in node. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;

  // Low-income adjustment threshold: full-time state minimum wage (Lab. Code §1182.12) x 40 x 52 / 12, as published by
  // the Judicial Council ("LIA Threshold Amount" table, courts.ca.gov): 2026 $2,929 ($16.90 an hour).
  var LIA_2026 = 2929;
  // §4055(b)(4): multipliers for 1-10 children.
  var MULT = [1, 1.6, 2, 2.3, 2.5, 2.625, 2.75, 2.813, 2.844, 2.86];

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }

  // §4055(b)(3): the K fraction by total net disposable income per month.
  function kFraction(tn) {
    if (tn <= 2900) return 0.165 + tn / 82857;
    if (tn <= 5000) return 0.131 + tn / 42149;
    if (tn <= 10000) return 0.25;
    if (tn <= 15000) return 0.10 + 1499 / tn;
    return 0.12 + 1200 / tn;
  }

  /* i: { netA, netB (monthly net disposable income), kids (1-10), timeA (your % of time, 0-100),
          care, careBy ('A'|'B'), uninsured, uninsuredBy ('A'|'B') } */
  function calc(i) {
    var A = num(i.netA), B = num(i.netB), kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 10);
    var timeA = Math.min(Math.max(Number(i.timeA) || 0, 0), 100) / 100;
    var r = { kids: kids, A: A, B: B, timeA: timeA };
    if (A + B <= 0) { r.error = 'income'; return r; }
    // §4055(b)(1): HN = high earner's net, H% = high earner's share of time, TN = total.
    var highIsA = A >= B;
    var HN = highIsA ? A : B, H = highIsA ? timeA : 1 - timeA, TN = A + B;
    r.highIsA = highIsA; r.HN = HN; r.H = H; r.TN = TN;
    r.kFraction = kFraction(TN);
    r.timeFactor = H <= 0.5 ? 1 + H : 2 - H;
    r.K = r.timeFactor * r.kFraction;
    r.cs1 = r.K * (HN - H * TN);
    r.multiplier = MULT[kids - 1];
    var cs = r.cs1 * r.multiplier;
    // §4055(b)(5): positive -> high earner pays; negative -> low earner pays the absolute value.
    r.raw = Math.abs(cs);
    r.payer = Math.abs(cs) < 0.005 ? null : (cs > 0 ? (highIsA ? 'A' : 'B') : (highIsA ? 'B' : 'A'));
    r.basic = r.raw;
    // §4055(b)(7): obligor's net disposable income below the threshold -> rebuttable presumption of the low-income
    // adjustment; the reduction is "no greater than" CS x (T - net) / T. The court picks the amount in that range; we show the
    // largest adjustment as the headline and the whole range, which §4055(c) requires a computer program to display.
    if (r.payer) {
      var ob = r.payer === 'A' ? A : B;
      if (ob < LIA_2026) {
        r.lia = { threshold: LIA_2026, net: ob, maxReduction: r.raw * (LIA_2026 - ob) / LIA_2026 };
        r.lia.low = r.raw - r.lia.maxReduction;
        r.basic = r.lia.low;
      }
      // §4057(b)(5): for an obligor who qualifies for the adjustment, an amount still over 50% of their net disposable
      // income is a listed rebuttal factor (the court may lower it by no more than the excess).
      r.obNet = ob;
    }
    // §4061(a), (b)(2), (d): add-ons in proportion to net disposable income, the paying parent's reduced by basic support.
    var care = num(i.care), unins = num(i.uninsured), addl = care + unins;
    r.addons = { care: care, uninsured: unins, total: addl };
    if (addl > 0) {
      var adjA = A - (r.payer === 'A' ? r.basic : 0), adjB = B - (r.payer === 'B' ? r.basic : 0);
      adjA = Math.max(0, adjA); adjB = Math.max(0, adjB);
      var sum = adjA + adjB, sA = sum > 0 ? adjA / sum : 0.5;
      var paid = { A: 0, B: 0 };
      paid[i.careBy === 'B' ? 'B' : 'A'] += care;
      paid[i.uninsuredBy === 'B' ? 'B' : 'A'] += unins;
      r.addons.shareA = sA; r.addons.shareB = 1 - sA;
      r.addons.owedA = addl * sA - paid.A;   // positive: A owes B for costs B paid
      r.addons.paid = paid;
    }
    // §4057(b)(5) check: basic support plus the paying parent's share of the add-ons, against 50% of their net disposable income.
    if (r.lia) {
      var share = addl > 0 ? (r.payer === 'A' ? r.addons.shareA : r.addons.shareB) * addl : 0;
      r.overHalf = r.basic + share > 0.5 * r.obNet;
    }
    // Net monthly transfer from the payer, including add-on reimbursements.
    var transfer = (r.payer === 'A' ? r.basic : (r.payer === 'B' ? -r.basic : 0)) + (addl > 0 ? r.addons.owedA : 0);
    r.total = Math.abs(transfer);
    r.totalPayer = Math.abs(transfer) < 0.005 ? null : (transfer > 0 ? 'A' : 'B');
    return r;
  }

  var api = { calc: calc, kFraction: kFraction, MULT: MULT, LIA_2026: LIA_2026 };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ca = api;
})(this);
