/* Wisconsin child support: the percentage standard of Wis. Admin. Code ch. DCF 150 (Register November 2024 No. 827, last
   changed January 1, 2024) with Appendix C for low-income payers (2026 federal poverty guidelines, effective March 1, 2026).
   Parent A is "you", parent B is "the other parent". All amounts are monthly. Works in the browser and in node.
   Rules: 150.035(2) percentages; 150.035(1) shared placement (both parents at least 25% or 92 days, x 150%, x the other
   parent's share of time, offset, the payer pays the lesser of that or the designated percentage); 150.04(1) serial family;
   150.04(3) split placement and 150.04(6)(b) split plus shared (pro rata percentages); 150.04(4) Appendix C; 150.04(5)
   high-income percentages; 150.03(5) the child's Social Security benefit.
   Conventions where the rule is silent (stated on the page next to the result):
     - Appendix C: the payer's income times the percentage of the first row whose "monthly income up to" is at or above it,
       as DCF's own low-income calculator does; the row's printed amount is shown beside it. Below the first row ($998) the
       court sets the amount (setByCourt; the standard percentage is kept only as a reference line).
     - Shared placement: when the user ticks the low- or high-income option, each parent whose income is in that range
       gets that rate in step 2 (150.02(9m) defines the designated percentage per parent; the rule's "may combine" is about
       the payer, but applying it only to the payer makes the result jump when the other parent's income moves); the
       "lesser of" comparison uses the payer's same designated amount. Below Appendix C's first row the standard rate is
       used and, for the payer, the headline is "Set by the court".
     - Split placement: pure split (150.04(3)) has no "lesser of" step; split plus shared (150.04(6)(b)4.) is capped at the
       150.035(2) amount for all the children and, with the low-income option, at the Appendix C amount.
     - The 25% test is met with 92 or more overnights (plus equivalent care) OR 25% of the total, reading the "or" literally;
       shares are used unrounded, as the DCF calculator does.
     - Pro rata percentages as printed in the notes (12.5, 9.67, 7.75, 6.8); 6 or more children, not printed: 34 / n
       rounded to two decimals. The high-income rule is not combined with split placement.
     - An earlier family's order is used as entered (the "higher of" test in 150.04(1)(b)3.a. is noted, not computed); an
       earlier family living with the parent gets the designated percentage of the income left at that point, as in the
       code's own example (2,550 x .25).
     - Money to the cent, half a cent up, at the end; intermediate values unrounded. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-wi.js') : root.SKData.wi;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function given(v) { return v !== undefined && v !== null && String(v).trim() !== '' && isFinite(Number(v)); }
  function r2(x) { var s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) * 100 + 0.5 + 1e-7) / 100; }
  function col(n) { return Math.min(Math.max(n, 1), 5) - 1; }
  var ROWS = D.appC.rows, FIRST = ROWS[0][0], LAST = ROWS[ROWS.length - 1][0];

  // The 150.035(2) standard: 17 / 25 / 29 / 31 / 34% of income.
  function standard(x, n) { return x * D.pct[col(n)] / 100; }

  // Appendix C row for an income: the first row whose "monthly income up to" is at or above it (null outside the table).
  function appCRow(x) {
    if (x < FIRST || x > LAST) return null;
    for (var i = 0; i < ROWS.length; i++) if (x <= ROWS[i][0]) return { index: i, upTo: ROWS[i][0], pcts: ROWS[i][1], amounts: ROWS[i][2] };
    return null;
  }

  // 150.04(5): 150.035(2) rates on the first $7,000, the middle rates up to $12,500, the top rates above.
  function highIncome(x, n) {
    var c = col(n), H = D.high;
    var t1 = Math.min(x, H.from) * D.pct[c] / 100;
    var t2 = Math.max(0, Math.min(x, H.to) - H.from) * H.mid[c] / 100;
    var t3 = Math.max(0, x - H.to) * H.top[c] / 100;
    return { tiers: [t1, t2, t3], amt: t1 + t2 + t3 };
  }

  // The designated amount for a parent's income (after earlier families) and a number of children.
  // kind: 'standard', 'low' (Appendix C), 'below' (under Appendix C's first row: standard shown, the court sets it), 'high'.
  function designated(x, n, o) {
    o = o || {};
    var c = col(n), P = D.pct[c];
    if (o.low) {
      if (x < FIRST) return { kind: 'below', amt: standard(x, n), pct: P };
      var row = appCRow(x);
      if (row && row.pcts[c] < P) return { kind: 'low', amt: x * row.pcts[c] / 100, pct: row.pcts[c], row: row, rowAmount: row.amounts[c] };
      if (row) return { kind: 'standard', amt: standard(x, n), pct: P, row: row, rowFull: true };
    }
    if (o.high && x > D.high.from) { var h = highIncome(x, n); return { kind: 'high', amt: h.amt, tiers: h.tiers, pct: P }; }
    return { kind: 'standard', amt: standard(x, n), pct: P };
  }

  // Pro rata percentage per child (150.04(3)(b) and (6)(b)1.): as printed for 2-5 children; 6+: 34 / n to two decimals.
  function proRata(n) {
    if (D.proRata[String(n)] !== undefined) return D.proRata[String(n)];
    if (n === 1) return D.pct[0];
    return Math.round(D.pct[4] / n * 100) / 100;
  }

  // 150.04(1): income left after earlier families, in the order the obligations were incurred.
  function serial(I, order, intact, first, o) {
    var s = { inc: I, order: order, intact: intact, first: first, intactAmt: 0, adj: I, steps: [] };
    if (order > 0 && intact > 0) {
      if (first === 'intact') {
        s.intactDes = designated(I, intact, o); s.intactAmt = s.intactDes.amt;
        var a1 = Math.max(0, I - s.intactAmt);
        s.steps = [['intact', s.intactAmt, a1], ['order', order, Math.max(0, a1 - order)]];
        s.adj = Math.max(0, a1 - order);
      } else {
        var b1 = Math.max(0, I - order);
        s.intactDes = designated(b1, intact, o); s.intactAmt = s.intactDes.amt;
        s.steps = [['order', order, b1], ['intact', s.intactAmt, Math.max(0, b1 - s.intactAmt)]];
        s.adj = Math.max(0, b1 - s.intactAmt);
      }
    } else if (order > 0) {
      s.steps = [['order', order, Math.max(0, I - order)]]; s.adj = Math.max(0, I - order);
    } else if (intact > 0) {
      s.intactDes = designated(I, intact, o); s.intactAmt = s.intactDes.amt;
      s.steps = [['intact', s.intactAmt, I - s.intactAmt]]; s.adj = I - s.intactAmt;
    }
    s.zeroed = (order > 0 || intact > 0) && I > 0 && s.adj <= 0 && order >= I;
    return s;
  }

  function calc(inp) {
    var o = { low: !!inp.low, high: !!inp.high };
    var kids = Math.min(Math.max(Math.round(Number(inp.kids)) || 1, 1), 10);
    var r = { kids: kids, opts: o, flags: [] };
    if (!given(inp.incA) || !given(inp.incB)) { r.error = 'income'; return r; }
    var nightsGiven = given(inp.nightsA);
    if (!nightsGiven) { r.error = 'nights'; return r; }
    var nightsA = Math.min(Math.max(Number(inp.nightsA), 0), 365);
    var eqA = Math.min(num(inp.eqA), 365), eqB = Math.min(num(inp.eqB), 365);

    // Earlier families (each parent), then each parent's income available for this order.
    r.ser = {
      A: serial(num(inp.incA), num(inp.orderA), Math.min(Math.round(num(inp.intactA)), 10), inp.firstA === 'intact' ? 'intact' : 'order', o),
      B: serial(num(inp.incB), num(inp.orderB), Math.min(Math.round(num(inp.intactB)), 10), inp.firstB === 'intact' ? 'intact' : 'order', o)
    };
    var adj = { A: r.ser.A.adj, B: r.ser.B.adj };
    r.adj = adj;

    // Placement: overnights or equivalent care / total overnights (may exceed 365 with equivalent care).
    var tA = nightsA + eqA, tB = 365 - nightsA + eqB, total = tA + tB;
    var shA = tA / total, shB = tB / total, S = D.shared;
    var meets = function (t, sh) { return t >= S.days || sh >= S.pct / 100 - 1e-12; };
    var pl = r.placement = { timeA: tA, timeB: tB, total: total, shareA: shA, shareB: shB, eq: eqA + eqB > 0,
      meetsA: meets(tA, shA), meetsB: meets(tB, shB) };
    pl.shared = pl.meetsA && pl.meetsB;
    pl.byDaysOnly = pl.shared && (shA < S.pct / 100 - 1e-12 || shB < S.pct / 100 - 1e-12);

    // Which formula: sole, shared, split (with or without shared children).
    var plan = inp.plan === 'split' && kids > 1 ? 'split' : 'same';
    var fullA = 0, fullB = 0, nS = kids;
    if (plan === 'split') {
      fullA = Math.min(Math.round(num(inp.fullA)), kids); fullB = Math.min(Math.round(num(inp.fullB)), kids);
      if (fullA + fullB > kids) { r.error = 'split'; return r; }
      nS = kids - fullA - fullB;
    }
    if (nS > 0 && !pl.shared) {
      // Children with a shared schedule that doesn't reach 25% each live mainly with the parent with more time.
      if (plan === 'split') r.flags.push('sharedNotMet');
      if (tA > tB) fullA += nS; else fullB += nS;
      nS = 0;
    }
    r.fullA = fullA; r.fullB = fullB; r.nShared = nS;
    var mode = nS === kids ? 'shared' : ((fullA === kids || fullB === kids) ? 'sole' : 'split');
    r.mode = mode;

    var special = function (d) { return d.kind === 'low' || d.kind === 'high'; };
    if (mode === 'sole') {
      var payer = fullB === kids ? 'A' : 'B', payee = payer === 'A' ? 'B' : 'A';
      r.payer = payer;
      r.des = designated(adj[payer], kids, o);
      var amt = r.des.amt;
      var ben = num(inp.benefit), to = inp.benefitTo === 'A' || inp.benefitTo === 'B' ? inp.benefitTo : null;
      if (ben > 0 && to) {
        r.benefit = { amount: ben, to: to };
        if (to === payee) { r.benefit.rule = 'subtract'; amt = Math.max(0, amt - ben); if (r.des.amt - ben < 0) r.flags.push('benefitCovers'); }
        else { r.benefit.rule = 'greater'; if (ben > amt) { amt = ben; r.flags.push('benefitGreater'); } }
      }
      r.amount = r2(amt);
      if (r.des.kind === 'below') r.setByCourt = true;
    } else if (mode === 'shared') {
      // 150.035(1)(b): each parent's income x that parent's designated percentage (150.02(9m): the applicable percentage
      // under 150.035(2) or, when the user ticks the option, 150.04(4) or (5)), x 150%, x the other parent's share of time.
      // Our reading: a parent whose income is in the low- or high-income range gets that rate whether or not they end up
      // paying, so the result never jumps when the other parent's income moves by a few dollars. 'below' counts as standard.
      var dA = designated(adj.A, kids, o), dB = designated(adj.B, kids, o);
      r.desA = dA; r.desB = dB;
      r.line2 = { A: dA.amt, B: dB.amt };
      r.line3 = { A: dA.amt * S.multiplier, B: dB.amt * S.multiplier };
      r.line4 = { A: r.line3.A * shB, B: r.line3.B * shA };
      var bn = num(inp.benefit), bto = inp.benefitTo === 'A' || inp.benefitTo === 'B' ? inp.benefitTo : null;
      if (bn > 0 && bto) {
        var otherShare = bto === 'A' ? shB : shA;
        r.benefit = { amount: bn, to: bto, share: otherShare, added: bn * otherShare, rule: 'shared' };
        r.line4[bto] += r.benefit.added;
      }
      if (special(dA) || special(dB)) r.special = { A: special(dA) ? dA.kind : null, B: special(dB) ? dB.kind : null };
      var diff = r.line4.A - r.line4.B;
      if (Math.abs(diff) < 0.005) { r.payer = null; r.offset = 0; r.amount = 0; }
      else {
        r.payer = diff > 0 ? 'A' : 'B';
        r.offset = Math.abs(diff);
        r.cap = r.line2[r.payer];
        r.capped = r.offset > r.cap + 1e-9;
        r.amount = r2(Math.min(r.offset, r.cap));
        if ((r.payer === 'A' ? dA : dB).kind === 'below') r.setByCourt = true;
      }
    } else {
      // 150.04(3) split placement, with 150.04(6)(b) for children in shared placement.
      var pr = proRata(kids);
      r.proRata = pr;
      r.splitPart = { A: adj.A * pr * fullB / 100, B: adj.B * pr * fullA / 100 };
      r.sharedPart = { A: 0, B: 0 };
      if (nS > 0) {
        r.sharedBase = { A: adj.A * pr * nS / 100, B: adj.B * pr * nS / 100 };
        r.sharedPart = { A: r.sharedBase.A * S.multiplier * shB, B: r.sharedBase.B * S.multiplier * shA };
      }
      r.total = { A: r.splitPart.A + r.sharedPart.A, B: r.splitPart.B + r.sharedPart.B };
      var df = r.total.A - r.total.B;
      if (Math.abs(df) < 0.005) { r.payer = null; r.offset = 0; r.amount = 0; }
      else {
        r.payer = df > 0 ? 'A' : 'B';
        r.offset = Math.abs(df);
        var amtS = r.offset, payInc = adj[r.payer], dLow = o.low ? designated(payInc, kids, { low: true }) : null;
        if (nS > 0) {
          // 150.04(6)(b)4.: "The payer shall pay the lesser of the amount determined under this subdivision or the amount
          // determined using the designated percentage" (150.035(2) percentage for all the children here) and, for a
          // low-income payer, "may be the lesser of the amount determined under this subdivision or under sub. (4)".
          r.des = designated(payInc, kids, {});
          r.cap = r.des.amt;
          r.capped = amtS > r.cap + 1e-9;
          amtS = Math.min(amtS, r.cap);
          if (dLow && dLow.kind === 'low' && dLow.amt < amtS - 1e-9) { r.lowCap = dLow; amtS = dLow.amt; r.flags.push('splitLow'); }
        }
        // Pure split placement (150.04(3)) has no "lesser of" step; the low- and high-income rules aren't combined with it here.
        if ((o.high && payInc > D.high.from) || (nS === 0 && dLow && dLow.kind === 'low')) r.flags.push('splitSpecial');
        if (dLow && dLow.kind === 'below') r.setByCourt = true;
        r.amount = r2(amtS);
      }
      if (num(inp.benefit) > 0) r.flags.push('benefitSplit');
    }
    // Variable costs, shared placement only: in proportion to each parent's share of physical placement.
    var vc = num(inp.variable);
    if (vc > 0 && (mode === 'shared' || nS > 0)) r.variable = { total: vc, A: r2(vc * shA), B: r2(vc - r2(vc * shA)) };
    else if (vc > 0) r.flags.push('variableSole');

    // Appendix C edition in force on the user's date: a note only when the table matters to this result (the low-income
    // option is on and the paying parent's income is in or below it).
    var payerInc = r.payer ? adj[r.payer] : null;
    if (inp.today && o.low && payerInc !== null && payerInc <= LAST) {
      if (inp.today >= D.appC.nextEdition) r.flags.push('appCStale');
      if (inp.today < D.appC.effective) r.flags.push('appCEarly');
    }
    return r;
  }

  var api = { data: D, calc: calc, designated: designated, appCRow: appCRow, highIncome: highIncome, proRata: proRata, serial: serial, r2: r2 };
  if (isNode) module.exports = api;
  else { root.SKCalc = root.SKCalc || {}; root.SKCalc.states = root.SKCalc.states || {}; root.SKCalc.states.wi = api; }
})(this);
