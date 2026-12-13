/* South Carolina Child Support Guidelines, S.C. Code Ann. Regs. 114-4710 to 114-4750 (SCSR 48-2 Doc. No. 5145; implementation
   date January 1, 2024, State Register effective February 23, 2024), with the Schedule of Basic Support Obligations and
   Worksheets A (sole custody), B (split custody) and C (shared parenting) of the DSS booklet, 2024 Edition (Form 2819 updated
   1/2024), incorporated by Reg. 114-4750. Parent A is "you", parent B "the other parent". All amounts are monthly. Browser and node.
   Conventions where the guidelines are silent (stated on the page next to the result):
     - between rows (114-4720 A.10 only "encourage[s]" the court to "extrapolate upwardly"): the nearest $50 row, an income
       exactly $25 past a row staying on that row, as the DSS online calculator does;
       an income of $750 or less uses the $750 row;
     - income shares rounded to a tenth of a percent (half-up), as the DSS calculator does (note 55) (Worksheet B line 15 unrounded, see split());
     - the obligated parent on Worksheet A is the parent with fewer overnights;
     - the self-support reserve rule (114-4720 A.11, "must be calculated using the obligor's income only"): the headline is
       the full Worksheet A line 11, as the DSS calculator shows (note 53); when the obligor's line 4 income, looked up for
       the number of children, lands in a shaded cell (an income of $750 or less: the first row, shaded in every column),
       r.a.ssr is set and r.a.ssrAmount holds the obligor-only cell for the page;
     - the other-children credit (line 3b) is one lookup at the parent's line 1 gross income for the number of those children;
     - the child care tax-credit adjustment (114-4720 A.14) applies to child care paid by the primary residential parent (the
       parent with more overnights; in split custody each parent for their own children) whose line 1 gross income is above
       the threshold for the number of children in this order (split: living with that parent); the cap follows the number of
       children in paid care;
     - the graduated case (110-127 overnights) uses the regulation's "divided by the difference between 128 and 110" (÷ 18),
       as the DSS calculator does (note 54), applied to the totals (Worksheet A line 11 and Worksheet C line 18, signed from
       the Worksheet A obligor's side); r.gradPrinted holds the figure with the factors printed on Worksheet C's reverse.
       Worksheet A at 109 and full Worksheet C from 128, as the regulation says (the DSS tool differs at those two points);
     - a negative Worksheet A line 11, or an adjusted income below zero, counts as $0;
     - money lines are rounded to the cent, half-up. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-sc.js') : root.SKData.sc;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function r2(x) { var s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) * 100 + 0.5 + 1e-7) / 100; }
  // A share to a tenth of a percent, half-up (0.20635 -> 0.206), as the DSS calculator shows it.
  function sh3(x) { return Math.floor(x * 1000 + 0.5 + 1e-7) / 1000; }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }

  // The schedule. Rows $750 to $40,000 by $50. Between rows: the nearest row; exactly $25 past a row stays on that row (as the
  // DSS calculator does). $750 or less: the first row. Above $40,000 the court decides case by case (114-4710 A.3): the top
  // row, above: true. out.other = the other row around the income [row, amount], shown as a table-lookup note.
  function schedule(inc, kids) {
    var S = D.schedule, k = kidsCol(kids), a = Math.max(0, Number(inc) || 0), out = { kids: k }, idx;
    if (a <= D.first + 1e-9) { idx = 0; out.first = true; out.under = a < D.first - 1e-9; }
    else if (a > D.top + 1e-9) { idx = S.length - 1; out.above = true; }
    else {
      var x = (a - D.first) / D.step;
      idx = Math.min(Math.max(Math.ceil(x - 0.5 - 1e-9), 0), S.length - 1);
      out.between = Math.abs(S[idx][0] - a) > 1e-9;
      if (out.between) {
        var o = S[idx][0] < a ? idx + 1 : idx - 1;
        out.other = [S[o][0], S[o][k]]; out.otherHigher = o > idx;
      }
    }
    out.row = S[idx][0]; out.amount = S[idx][k]; out.shaded = D.shaded[idx].charAt(k - 1) === '1';
    return out;
  }
  // Worksheet C reverse: the printed overnight factor for 110-128 overnights.
  function factor(n) { var f = D.factors[String(n)]; return f === undefined ? null : f; }

  /* i: { incA, incB (monthly gross income), kids (1-6), plan ('time' | 'split'), nights (overnights a year with you, 0-365;
          plan 'time'), kidsA (children living with you; plan 'split'), priorA, priorB (other alimony or child support paid
          under an earlier order), otherA, otherB (other natural or adopted children living in that parent's home),
          alimCase, alimCaseBy (alimony in this action and who pays it: 'A'|'B'),
          care, careBy, careKids (work-related child care per month, who pays it, children in paid care: 1 | 2 = two or more, never more than the children in this order; in split custody never more
          than the children living with the parent who pays it),
          health, healthBy, medical, medicalBy (children's health insurance premium and extraordinary medical, and who pays) } */
  function calc(i) {
    var P = ['A', 'B'], kids = kidsCol(i.kids), r = { kids: kids, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incA) || blank(i.incB)) { r.error = 'income'; return r; }
    r.plan = i.plan === 'split' ? 'split' : 'time';
    if (r.plan === 'split') {
      if (kids < 2) { r.error = 'splitKids'; return r; }
      var kA = Math.floor(num(i.kidsA)) || 1;
      kA = Math.min(Math.max(kA, 1), kids - 1);
      r.kidsWith = { A: kA, B: kids - kA };
    } else {
      if (blank(i.nights) || !isFinite(Number(i.nights))) { r.error = 'nights'; return r; }
      var nA = Math.min(Math.max(Math.round(Number(i.nights)), 0), D.daysInYear);
      r.nights = { A: nA, B: D.daysInYear - nA };
    }

    // Lines 1-4.
    var caseAmt = r2(num(i.alimCase)), caseBy = i.alimCaseBy === 'B' ? 'B' : 'A';
    r.line1 = {}; r.line2 = {}; r.line3a = {}; r.line3b = {}; r.other = {}; r.creditSched = {}; r.line4 = {};
    P.forEach(function (p) {
      r.line1[p] = r2(num(i['inc' + p]));
      r.line2[p] = caseAmt ? (p === caseBy ? -caseAmt : caseAmt) : 0;
      r.line3a[p] = r2(num(i['prior' + p]));
      r.other[p] = Math.min(Math.floor(num(i['other' + p])), D.maxKids);
      r.line3b[p] = 0;
      if (r.other[p] && r.plan === 'time') {
        r.creditSched[p] = schedule(r.line1[p], r.other[p]);
        r.line3b[p] = r2(r.creditSched[p].amount * D.otherPct);
      }
      var raw = r2(r.line1[p] + r.line2[p] - r.line3a[p] - r.line3b[p]);
      r.line4[p] = Math.max(0, raw);
      if (raw < 0) r.flags.push('negative' + p);
    });
    r.combined = r2(r.line4.A + r.line4.B);
    r.share = r.combined > 0 ? { A: sh3(r.line4.A / r.combined), B: sh3(r.line4.B / r.combined) } : null;

    // Add-ons (Worksheet A line 6, B lines 5-7, C line 14) and who pays them.
    var careBy = i.careBy === 'B' ? 'B' : 'A';
    var careKids = Number(i.careKids) >= 2 && (r.plan === 'split' ? r.kidsWith[careBy] : kids) >= 2 ? 2 : 1;
    r.care = { amount: r2(num(i.care)), by: careBy, kidsInCare: careKids, credit: 0, adjusted: r2(num(i.care)) };
    var prpFor = r.plan === 'split' ? careBy : (r.nights.A > r.nights.B ? 'A' : 'B');
    var thrKids = r.plan === 'split' ? r.kidsWith[careBy] : kids;
    r.care.thresholdKids = thrKids; r.care.threshold = D.careThresholds[Math.min(thrKids, 6) - 1]; r.care.prp = careBy === prpFor;
    if (r.care.amount && r.care.prp && r.line1[careBy] > r.care.threshold) {
      r.care.credit = Math.min(r2(r.care.amount * D.careRate), careKids >= 2 ? D.careCapTwo : D.careCapOne);
      r.care.adjusted = r2(r.care.amount - r.care.credit);
    }
    r.health = { amount: r2(num(i.health)), by: i.healthBy === 'B' ? 'B' : 'A' };
    r.medical = { amount: r2(num(i.medical)), by: i.medicalBy === 'B' ? 'B' : 'A' };
    r.adj = { A: 0, B: 0 };
    [[r.care.adjusted, careBy], [r.health.amount, r.health.by], [r.medical.amount, r.medical.by]].forEach(function (x) { r.adj[x[1]] = r2(r.adj[x[1]] + x[0]); });
    r.adjTotal = r2(r.adj.A + r.adj.B);

    if (r.plan === 'split') return split(r);

    var X = r.nights.A < r.nights.B ? 'A' : 'B', Y = X === 'A' ? 'B' : 'A', m = r.nights[X];
    r.obligor = X; r.custodian = Y;
    r.mode = m <= D.sharedOver ? 'A' : (m <= D.gradTo ? 'grad' : 'C');
    // Below the schedule (114-4710 A.2): case by case, "ordinarily ... no less than $100.00 per month".
    // Our convention for the payer: the parent with fewer overnights; when both have more than 109 (shared custody), no payer
    // is named, as in split custody.
    if (r.combined < D.belowCombined - 1e-9) { r.below = true; r.payer = m > D.sharedOver ? null : X; r.amount = D.belowMin; return r; }

    function wsA() {
      var o = { ncp: X, cp: Y };
      o.sched = schedule(r.combined, kids); o.line5 = o.sched.amount;
      o.line6C = r.adjTotal; o.line7 = r2(o.line5 + o.line6C);
      o.line9 = { A: r2(o.line7 * r.share.A), B: r2(o.line7 * r.share.B) };
      o.line10 = r.adj[X]; o.line11 = r2(o.line9[X] - o.line10);
      o.ssrSched = schedule(r.line4[X], kids);
      o.signed = o.line11;
      if (o.ssrSched.shaded) { o.ssr = true; o.ssrAmount = o.ssrSched.amount; }
      return o;
    }
    function wsC() {
      var o = {};
      o.sched = schedule(r.combined, kids); o.line6 = o.sched.amount; o.line7 = r2(o.line6 * D.sharedMultiplier);
      o.line8 = {}; o.line10 = {}; o.line11 = {}; o.line12 = {}; o.line15 = {}; o.line16 = {}; o.line17 = {};
      P.forEach(function (p) {
        o.line8[p] = r2(o.line7 * r.share[p]);
        o.line10[p] = r.nights[p] / D.daysInYear;
        o.line11[p] = r2(o.line8[p] * o.line10[p]);
        o.line12[p] = r2(o.line8[p] - o.line11[p]);
      });
      o.line13 = { A: Math.max(0, r2(o.line12.A - o.line12.B)), B: Math.max(0, r2(o.line12.B - o.line12.A)) };
      o.line14C = r.adjTotal;
      P.forEach(function (p) {
        o.line15[p] = r2(o.line14C * r.share[p]);
        o.line16[p] = Math.max(0, r2(o.line15[p] - r.adj[p]));
        o.line17[p] = r2(o.line13[p] + o.line16[p]);
      });
      o.line18 = { A: Math.max(0, r2(o.line17.A - o.line17.B)), B: Math.max(0, r2(o.line17.B - o.line17.A)) };
      o.signed = r2(o.line18[X] - o.line18[Y]);     // + = the Worksheet A obligor pays
      return o;
    }
    function settle(signed) {
      r.payer = signed > 0.004 ? X : (signed < -0.004 ? Y : null);
      r.amount = Math.abs(signed);
    }

    if (r.mode === 'A') {
      r.a = wsA(); r.sched = r.a.sched;
      if (r.a.line11 < 0) { r.negative11 = true; r.payer = null; r.amount = 0; }
      else settle(r.a.line11);
    } else if (r.mode === 'C') {
      r.c = wsC(); r.sched = r.c.sched; settle(r.c.signed);
      // Worksheet C has no shaded-area step; flag when the paying parent's own income looks up to a shaded cell.
      if (r.payer) r.cShaded = schedule(r.line4[r.payer], kids).shaded;
    } else {
      r.a = wsA(); r.c = wsC(); r.sched = r.c.sched;
      r.diff = r2(r.a.signed - r.c.signed);
      r.gradNum = m - D.sharedOver;                       // overnights more than 109, ÷ (128 - 110)
      r.gradAdj = r2(r.diff * r.gradNum / (128 - 110));
      r.grad = r2(r.a.signed - r.gradAdj);
      settle(r.grad);
      r.factor = factor(m);                               // printed on Worksheet C's reverse
      var pr = r2(r.a.signed - r2(r.diff * r.factor));
      r.gradPrinted = { payer: pr > 0.004 ? X : (pr < -0.004 ? Y : null), amount: Math.abs(pr) };
    }
    r.above = !!r.sched.above;
    return r;
  }

  // Worksheet B, split custody: a column for each parent's obligation for the children living with the other parent.
  function split(r) {
    // Below $750 combined: case by case, ordinarily at least $100 (114-4710 A.2); Worksheet B gives no payer, so none is named.
    if (r.combined < D.belowCombined - 1e-9) { r.below = true; r.payer = null; r.amount = D.belowMin; return r; }
    var P = ['A', 'B'];
    r.b = {};
    P.forEach(function (p) {
      var q = p === 'A' ? 'B' : 'A', o = {};
      o.sched10 = schedule(r.line4[p], r.kidsWith[p] + r.other[p]);
      o.line10 = r2(o.sched10.amount * D.otherPct);
      o.line11 = r2(r.line4[p] - o.line10);
      o.sched12 = r.other[q] ? schedule(r.line4[q], r.other[q]) : null;
      o.line12 = o.sched12 ? r2(o.sched12.amount * D.otherPct) : 0;
      o.line13 = r2(r.line4[q] - o.line12);
      // Our convention: a line below zero counts as $0 (the worksheet is silent).
      if (o.line11 < 0) { o.line11 = 0; r.flags.push('neg11' + p); }
      if (o.line13 < 0) { o.line13 = 0; r.flags.push('neg13' + p); }
      o.line14 = r2(o.line13 + o.line11);
      // Line 15 is kept unrounded: rounded to 0.1% it gives $392.07 for the official split run (DSS $391.38), unrounded $391.33.
      o.line15 = o.line14 > 0 ? o.line11 / o.line14 : 0;
      o.sched16 = schedule(o.line14, r.kidsWith[q]); o.line16 = o.sched16.amount;
      o.line17 = r.adjTotal; o.line18 = r2(o.line16 + o.line17);
      o.line19 = r2(o.line18 * o.line15); o.line20 = r.adj[p]; o.line21 = r2(o.line19 - o.line20);
      if (o.sched16.above) r.above = true;
      // Worksheet B has no shaded-area step; flag when this parent's own income, for the children in the other home, is shaded.
      if (schedule(r.line4[p], r.kidsWith[q]).shaded) r.bShaded = true;
      r.b[p] = o;
    });
    var d = r2(r.b.A.line21 - r.b.B.line21);
    r.payer = d > 0.004 ? 'A' : (d < -0.004 ? 'B' : null);
    r.amount = Math.abs(d);
    r.above = !!r.above;
    return r;
  }

  var api = { calc: calc, schedule: schedule, factor: factor, r2: r2, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).sc = api;
})(this);
