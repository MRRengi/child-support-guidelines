/* Alabama child support guidelines, Ala. R. Jud. Admin. 32 as amended effective June 1, 2023 (order of March 3, 2023), with
   the Schedule of Basic Child-Support Obligations, the self-support reserve and Form CS-42 adopted effective May 1, 2022
   (order of January 14, 2022). Follows the lines of Form CS-42 (Rev. 5/2022) and, for court-ordered shared 50% physical
   custody, Form CS-42-S (Effective 6/2023), worked the way the AOC's own Excel versions of the two forms work them.
   Parent A is "you" (the Plaintiff column of the forms), parent B "the other parent" (Defendant). All amounts are monthly.
   Works in the browser and in node.
   Rule 32(C)(3): "All dollar amounts ... shall be rounded to the nearest dollar, and all percentages shall be rounded to the
   nearest one percent." Halves are rounded away from zero, as Excel's ROUND does in the AOC worksheets.
   Conventions where the Rule and the forms are silent (stated on the page and next to the result):
     - Line 3 at an exact half percent: the AOC worksheets round one column and give the other column the rest (CS-42 rounds
       the Plaintiff's share, CS-42-S the Defendant's); we do the same with you in the Plaintiff column;
     - CS-42 Line 8: the Plaintiff's share is rounded and the Defendant's is Line 7 minus it (as in the AOC worksheet);
     - deductions larger than a parent's income leave that parent's Line 2 at $0;
     - both incomes $0: the shares can't be divided; the result is $0 (the paying parent has no income, so no share of Line 7);
     - the imputed obligation for other children (B)(6) uses the same halfway rule as Line 4; above $30,000 it uses the top row;
     - benefits paid to the children on the paying parent's record (B)(9) are credited against that parent's recommended order,
       not below $0;
     - more people on a health plan than the form asks about: the children's part is cost / people x children, never less
       people than these children. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-al.js') : root.SKData.al;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // Nearest dollar, halves away from zero (Excel ROUND); the tolerance absorbs binary noise.
  function rd(x) { var s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) + 0.5 + 1e-9); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  // Whole percent of a/c for whole-dollar a and c > 0, halves up, in integer arithmetic. tie: exactly x.5%.
  function pct(a, c) { return { p: Math.floor((200 * a + c) / (2 * c)), tie: (200 * a) % c === 0 && ((200 * a) / c) % 2 === 1 }; }

  /* The schedule. Rows: "0-250", then $300 to $30,000 by $50. Rule 32(C)(1): "the lower value shall be used if the combined
     adjusted gross income falls less than halfway between the amounts shown in the schedule. Where the combined adjusted gross
     income falls halfway or more than halfway between two amounts, the higher value shall be used." Above $30,000: "The court
     may use its discretion"; the Comments say the amount "should not be extrapolated". */
  function schedule(inc, kids) {
    var S = D.schedule, k = kidsCol(kids), c = Math.max(0, rd(Number(inc) || 0)), out = { kids: k, income: c };
    if (c > D.top) { out.above = true; out.row = D.top; out.amount = S[S.length - 1][k]; return out; }
    var lower = Math.floor(c / D.step) * D.step, label = c - lower >= D.step / 2 ? lower + D.step : lower;
    if (label <= D.firstRowTop) label = 0;            // the "0-250" row
    var idx = label === 0 ? 0 : (label - S[1][0]) / D.step + 1, r = S[idx];
    out.row = label; out.amount = r[k]; out.label = label === 0 ? '0-250' : String(label);
    if (label !== 0 && c !== label) {                 // between two rows: name both
      var loL = c < label ? label - D.step : label, hiL = loL + D.step;
      if (loL <= D.firstRowTop) loL = 0;
      var lo = S[loL === 0 ? 0 : (loL - S[1][0]) / D.step + 1], hi = S[(hiL - S[1][0]) / D.step + 1];
      out.between = { lo: loL, loAmt: lo[k], hi: hiL, hiAmt: hi[k], took: label === hiL ? 'hi' : 'lo' };
    } else if (label === 0 && c > D.firstRowTop) {
      out.between = { lo: 0, loAmt: S[0][k], hi: S[1][0], hiAmt: S[1][k], took: 'lo' };
    }
    return out;
  }

  /* i: { incA, incB (monthly gross income), kids (1-6), custody ('B': the children live with the other parent, so you are
          the obligor; 'A': they live with you; 'shared': court-ordered shared 50% physical custody, Form CS-42-S),
          preA, preB (child support actually paid under an order for other children), otherA, otherB (other children the
          parent supports at home without an order: the imputed preexisting obligation), alimA, alimB (preexisting periodic
          alimony actually paid to a former spouse), careA, careB (work-related child care each pays), healthA, healthB
          (health-care-coverage cost each pays), peopleA, peopleB (people that coverage covers; blank: the cost is for these
          children only), benA, benB (benefits the children receive on that parent's earnings record) } */
  function calc(i) {
    var kids = kidsCol(i.kids), P = ['A', 'B'], shared = i.custody === 'shared';
    var r = { kids: kids, shared: shared, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incA) || blank(i.incB)) { r.error = 'income'; return r; }

    // Lines 1, 1a, 1b, 2.
    r.line1 = {}; r.pre = {}; r.imputed = {}; r.other = {}; r.line1a = {}; r.line1b = {}; r.line2 = {};
    P.forEach(function (p) {
      r.line1[p] = rd(num(i['inc' + p]));
      r.pre[p] = rd(num(i['pre' + p]));
      var n = Math.min(Math.floor(num(i['other' + p])), D.maxKids);
      r.other[p] = n;
      r.imputed[p] = 0;
      if (n) {
        var s = schedule(Math.min(r.line1[p], D.top), n);
        r.imputed[p] = s.amount;
        if (r.line1[p] > D.top) r.flags.push('imputedTop' + p);
      }
      r.line1a[p] = r.pre[p] + r.imputed[p];
      r.line1b[p] = rd(num(i['alim' + p]));
      var raw = r.line1[p] - r.line1a[p] - r.line1b[p];
      r.line2[p] = Math.max(0, raw);
      if (raw < 0) r.flags.push('negative' + p);
    });
    r.combined = r.line2.A + r.line2.B;

    // Line 3: whole percents; CS-42 rounds the Plaintiff column, CS-42-S the Defendant column (AOC worksheets).
    if (r.combined > 0) {
      if (shared) { var b = pct(r.line2.B, r.combined); r.line3 = { B: b.p, A: 100 - b.p }; r.tie = b.tie; }
      else { var a = pct(r.line2.A, r.combined); r.line3 = { A: a.p, B: 100 - a.p }; r.tie = a.tie; }
    } else r.line3 = null;

    // Line 4.
    r.sched = schedule(r.combined, kids);
    r.above = !!r.sched.above;
    r.line4 = r.sched.amount;

    // Costs: work-related child care and the children's part of the health-care-coverage cost ((B)(7)(e)).
    r.care = {}; r.health = {}; r.healthPlan = {};
    P.forEach(function (p) {
      r.care[p] = rd(num(i['care' + p]));
      var cost = rd(num(i['health' + p])), people = Math.floor(num(i['people' + p]));
      r.healthPlan[p] = { cost: cost, people: people };
      if (!cost) r.health[p] = 0;
      else if (!people) r.health[p] = cost;
      else {
        if (people < kids) { r.flags.push('people' + p); people = kids; r.healthPlan[p].people = kids; }
        r.health[p] = rd(cost / people * kids);
      }
    });
    r.costs = { A: r.care.A + r.health.A, B: r.care.B + r.health.B };
    r.costsCombined = r.costs.A + r.costs.B;
    r.ben = { A: rd(num(i.benA)), B: rd(num(i.benB)) };

    if (shared) shareCalc(r); else soleCalc(r, i.custody === 'A' ? 'B' : 'A');
    return r;
  }

  // Form CS-42 (Rev. 5/2022) with the self-support reserve (Rule 32(C)(5)). o: the obligor (the noncustodial parent).
  function soleCalc(r, o) {
    r.payer = o;
    r.line5 = r.care; r.line6 = r.health;
    r.line7 = r.line4 + r.costsCombined;
    if (!r.line3) {
      // Both Line 2 amounts are $0: Line 3 can't be divided. The paying parent has no income, so no share of Line 7 (our reading).
      r.zero = true; r.line13 = 0; r.amount = 0; return;
    }
    var a8 = rd(r.line3.A * r.line7 / 100);
    r.line8 = { A: a8, B: r.line7 - a8 };
    r.line9 = r.costs;
    r.line10 = { A: Math.max(0, r.line8.A - r.line9.A), B: Math.max(0, r.line8.B - r.line9.B) };
    if (r.line8.A - r.line9.A < 0 || r.line8.B - r.line9.B < 0) r.flags.push('line10zero');
    r.line11 = Math.max(0, r.line2[o] - D.ssr);
    r.line12raw = rd(D.availPct * r.line11);
    r.line12 = Math.max(r.line12raw, D.minLine12);
    r.line13 = Math.min(r.line10[o], r.line12);
    r.ssrLimited = r.line12 < r.line10[o];
    r.minimum = r.ssrLimited && r.line12raw < D.minLine12;
    finish(r, o, r.line13);
  }

  // Form CS-42-S (Effective 6/2023), Rule 32(C)(7): no self-support reserve, no $50 minimum, no zero-dollar order ((C)(7)(e)).
  function shareCalc(r) {
    r.line5 = rd(D.spcaMult * r.line4);
    r.line6 = r.care; r.line7 = r.health; r.line8 = r.costs;
    r.line9 = r.line5 + r.costsCombined;
    if (!r.line3) { r.zero = true; r.payer = null; r.amount = 0; return; }
    r.line10 = { A: rd(r.line3.A * r.line9 / 100), B: rd(r.line3.B * r.line9 / 100) };
    r.line11 = r.costs;
    var c = rd(D.spcaCredit * r.line5);
    r.line12 = { A: c, B: c };
    r.line13 = { A: r.line10.A - r.line11.A - r.line12.A, B: r.line10.B - r.line11.B - r.line12.B };
    // Line 14: "Higher of amounts in Line 13 placed in column of parent with higher amount." (equal: the Defendant column, as the AOC worksheet)
    var o = r.line13.A > r.line13.B ? 'A' : 'B', hi = r.line13[o];
    if (hi <= 0) { r.payer = null; r.line14 = 0; r.amount = 0; if (hi < 0) r.flags.push('bothNegative'); return; }
    r.payer = o; r.line14 = hi;
    finish(r, o, hi);
  }

  function finish(r, o, amt) {
    r.amount = amt;
    if (r.ben[o] > 0) {
      // (B)(9)(a): "If the children's obligor-based benefit exceeds the total support amount, then no additional support amount
      // should be ordered"; otherwise "the difference ... becomes the ordered child-support obligation".
      r.benCredit = Math.min(r.ben[o], amt);
      r.amount = Math.max(0, amt - r.ben[o]);
    }
  }

  var api = { calc: calc, schedule: schedule, rd: rd, pct: pct, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).al = api;
})(this);
