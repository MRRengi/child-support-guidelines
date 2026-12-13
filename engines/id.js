/* Idaho child support guidelines: Idaho Rules of Family Law Procedure Rule 120 (the Idaho Child Support Guidelines), as amended
   by the Supreme Court's order of June 3, 2025, effective July 1, 2025 (the schedule itself has not changed since the $440,000
   cap of July 1, 2019). Worked as on the court's Form 6 (Standard Child Support Worksheet: one parent has 25% or less of the
   overnights) and Form 7 (Shared, Split, or Mixed Custody Worksheet). "Y" is you, "O" the other parent. Results per month.
   Works in the browser and in node.
   The schedule (Rule 120(i)(1)) is a set of yearly brackets: e.g. one child, 18% of the first $10,000 of combined Guidelines
   Income, 17% of the next $10,000, ... 5% of the next $290,000 (to $440,000). "The amounts are rounded off to the nearest
   dollar": each full bracket uses its printed monthly amount and the part of a bracket uses its monthly amount rounded to the
   dollar, then they are added, exactly as the rule's own example does ($217 + $208 + $192 + $92 = $709 for $35,000 and two
   children). The last printed row of each table is the total for the first $150,000 (not a bracket amount); from $150,000 up
   that printed total is used, plus the top bracket (the four-child row's "next $20,000" must be $290,000 to reach $440,000:
   our reading). Split custody follows the rule's 120(i)(6) wording and example (x 1.5 for one child in each home), not Form 7
   line 6's shorter wording. Each parent's share is exact (the example: $709 x 25,000/35,000 = $506.43, "$506 per month").
   Our conventions where Rule 120 and the forms are silent, stated next to the result: the support figure (Form 6 line 5 /
   Form 7 line 10) is rounded to the dollar, as in that example; the share of overnights is overnights / 365 unrounded (Form 7
   line 7); the $50 per child presumption is applied on the standard worksheet only (the rule doesn't say whether it applies
   after the shared or split custody offset, so there the figure is shown and the court decides); the other-children deduction
   (120(f)(4)) is worked on the parent's income after the 120(f)(1)-(3) deductions; tax table incomes above $600,000 use the
   table's last row; unless chosen, the tax tables are "single, has custody" for the parent with more overnights (both in split
   custody) and "single, does not have custody" for the other; equal tax benefits: the parent receiving support claims. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-id.js') : root.SKData.id;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function round(x) { return Math.floor(x + 0.5 + 1e-9); }                     // half up, for amounts >= 0
  function cents(x) { return x < 0 ? -round(-x * 100) : round(x * 100); }       // dollars -> whole cents
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }

  /* Basic child support obligation per month for a combined Guidelines Income per year (120(i)(1)). Above $440,000 only the
     first $440,000 is counted (120(i)(7)); the flag says so. parts: [from, to, rate, monthly, full] for each bracket used. */
  function basic(yearIncome, kids) {
    var col = String(kidsCol(kids)), B = D.brackets[col], left = Math.min(num(yearIncome), D.top), from = 0, total = 0, parts = [], j0 = 0;
    // From $150,000 up, the total the rule prints for the first $150,000 (its last row: 1,258 / 1,883 / 2,300 / 2,592 / 2,883)
    // governs; for four and five children it is $1 below the sum of the printed monthly amounts (2,593 / 2,884).
    if (left >= 150000 - 1e-9) {
      total = D.total150[col]; parts.push([0, 150000, null, total, true, 'printed']);
      from = 150000; left -= 150000; j0 = 10;
    }
    for (var j = j0; j < B.length && left > 1e-9; j++) {
      var w = B[j][0], rate = B[j][1], full = left >= w - 1e-9;
      var amt = full && B[j][2] !== null ? B[j][2] : round(rate * Math.min(left, w) / 1200);
      parts.push([from, from + Math.min(left, w), rate, amt, full]);
      total += amt; from += w; left -= w;
    }
    return { monthly: total, parts: parts, above: num(yearIncome) > D.top };
  }

  // Federal and Idaho income tax benefit per exemption (120(g)(3)): sum of the first n child columns for a yearly income.
  function taxBenefit(table, yearIncome, n) {
    var T = D.tax[table], x = num(yearIncome), out = { amount: 0, row: null, below: false, above: false };
    n = Math.min(Math.max(Math.floor(num(n)), 0), 5);
    if (!T || n === 0) return out;
    if (x <= D.taxFrom) { out.below = true; return out; }
    var r = null;
    for (var j = 0; j < T.length; j++) if (x > T[j][0] && x <= T[j][1]) { r = T[j]; break; }
    if (!r) { r = T[T.length - 1]; out.above = true; }
    out.row = r;
    for (var c = 0; c < n; c++) out.amount += r[2 + c];
    return out;
  }

  /* i: { per ('year' or 'month': income and deductions), incY, incO (gross income), kids (1-6; 6 = six or more), arr ('time'
     or 'split'), nightsY (overnights a year with you, 'time'), kidsY (children living with you, 'split'), dedY, dedO (child
     support and spousal maintenance a parent pays, 120(f)(1)-(3)), ocY, ocO (that parent's other children living in his or
     her home, 120(f)(4)), careY, careO (work-related child care paid per month), insY, insO (health insurance premium for
     the children paid per month), taxKids (children under 17 for the tax benefit; 0 = not included), taxY, taxO (the tax
     table for each parent), claim ('auto', 'Y' or 'O': who claims the children) } */
  function calc(i) {
    var P = ['Y', 'O'], kidsIn = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 6), r = { kids: kidsIn, col: kidsCol(kidsIn), flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    if (i.arr !== 'split' && blank(i.nightsY)) { r.error = 'nights'; return r; }
    if (kidsIn > D.maxKids) r.flags.push('morethan5');
    var k = i.per === 'month' ? 12 : 1;
    r.per = i.per === 'month' ? 'month' : 'year';
    r.gross = {}; r.ded = {}; r.oc = {}; r.g = {};
    P.forEach(function (p) {
      r.gross[p] = num(i['inc' + p]) * k;                                        // per year
      r.ded[p] = num(i['ded' + p]) * k;
      var pre = Math.max(0, r.gross[p] - r.ded[p]);
      var nOc = Math.min(Math.floor(num(i['oc' + p])), 6);
      if (nOc) {
        var b = basic(pre, nOc);                                                 // 120(f)(4): that parent's income only
        r.oc[p] = { kids: nOc, income: pre, monthly: b.monthly, above: b.above };
      } else r.oc[p] = null;
      var raw = r.gross[p] - r.ded[p] - (nOc ? r.oc[p].monthly * 12 : 0);
      r.g[p] = Math.max(0, raw);                                                 // Guidelines Income per year
      if (raw < 0) r.flags.push('negative' + p);
    });
    r.combined = r.g.Y + r.g.O;
    var b = basic(r.combined, r.col);
    r.basic = b.monthly; r.parts = b.parts; r.above = b.above;
    r.share = r.combined > 0 ? { Y: r.g.Y / r.combined, O: r.g.O / r.combined } : null;
    r.line4 = { Y: r.share ? cents(r.share.Y * r.basic) : 0, O: r.share ? cents(r.share.O * r.basic) : 0 };   // cents

    if (i.arr === 'split') split(r, i); else time(r, i);
    addons(r, i);
    tax(r, i);
    total(r);
    return r;
  }

  function time(r, i) {
    var nY = Math.min(Math.max(Math.floor(Number(i.nightsY) || 0), 0), 365);
    if (Number(i.nightsY) % 1) r.flags.push('fracNights');
    r.nights = { Y: nY, O: 365 - nY };
    r.pct = { Y: nY / 365, O: (365 - nY) / 365 };
    // 120(i)(3)(B): 25% or less of the overnights -> the standard worksheet; 120(i)(4)(A): more than 25% with each -> shared.
    if (r.pct.Y <= D.sharedPct / 100) standard(r, 'Y');
    else if (r.pct.O <= D.sharedPct / 100) standard(r, 'O');
    else shared(r);
  }

  /* Form 6: the parent with 25% or less of the overnights pays his or her line 4 (line 5), rounded to the dollar; the rebuttable
     presumption of at least $50 a month per child (120(c)(4)). */
  function standard(r, payer) {
    r.type = 'standard';
    r.payer = payer;
    r.formula = round(r.line4[payer] / 100);
    r.minimum = D.minimumPerChild * r.kids;
    if (r.formula < r.minimum) { r.amount = r.minimum; r.rule = 'minimum'; }
    else { r.amount = r.formula; r.rule = 'share'; }
  }

  /* Form 7, shared physical custody (120(i)(4)(B)): basic x 1.5, times each parent's share, times the share of overnights the
     child spends with the other parent; offset; never more than that parent's standard amount (all children with the other
     parent). */
  function shared(r) {
    r.type = 'shared';
    r.ob = {
      Y: cents(r.share ? r.share.Y * r.basic * D.multiplier * r.pct.O : 0),
      O: cents(r.share ? r.share.O * r.basic * D.multiplier * r.pct.Y : 0)
    };
    offset(r);
    if (r.payer && r.nights[r.payer] > 182.5) r.flags.push('payerMajority');
  }

  /* Form 7, split custody (120(i)(6)): the basic obligation divided by the number of children; for each pair of children in
     different homes the child's amount is multiplied by 1.5, the other children count once; each parent owes his or her share
     for the children living with the other parent; offset; never more than the standard amount. */
  function split(r, i) {
    r.type = 'split';
    var kY = Math.min(Math.max(Math.floor(num(i.kidsY)), 0), r.kids), kO = r.kids - kY;
    r.kidsLive = { Y: kY, O: kO };
    if (kY === 0 || kO === 0) {                                                 // not split: all children in one home
      r.flags.push('splitNotSplit');
      r.nights = { Y: kY ? 365 : 0, O: kY ? 0 : 365 };
      standard(r, kY ? 'O' : 'Y');
      return;
    }
    r.pairs = Math.min(kY, kO);
    r.units = { Y: kO + 0.5 * r.pairs, O: kY + 0.5 * r.pairs };                  // children with the other parent, 1.5 for paired ones
    r.perChild = { Y: r.line4.Y / 100 / r.kids, O: r.line4.O / 100 / r.kids };   // Form 7 line 5
    r.ob = { Y: cents(r.perChild.Y * r.units.Y), O: cents(r.perChild.O * r.units.O) };
    offset(r);
  }

  function offset(r) {
    var diff = r.ob.Y - r.ob.O;
    r.payer = diff > 0 ? 'Y' : diff < 0 ? 'O' : null;
    r.diff = Math.abs(diff);                                                     // cents
    r.capped = false;
    var owed = r.diff;
    if (r.payer && owed > r.line4[r.payer]) { owed = r.line4[r.payer]; r.capped = true; }
    r.formula = round(owed / 100);
    if (r.formula === 0) r.payer = null;
    r.amount = r.formula;
    r.minimum = D.minimumPerChild * r.kids;
    r.rule = 'offset';
  }

  // Child care (120(g)(1)) and the children's health insurance premiums (120(g)(4)): shared in proportion to Guidelines Income.
  function addons(r, i) {
    var c = function (v) { return cents(num(v)); };
    r.care = { Y: c(i.careY), O: c(i.careO) }; r.ins = { Y: c(i.insY), O: c(i.insO) };
    var paidY = r.care.Y + r.ins.Y, paidO = r.care.O + r.ins.O;
    r.addonsTotal = paidY + paidO;
    r.addonNet = 0;
    if (!r.addonsTotal) return;
    if (!r.share) { r.flags.push('addonsNoShares'); return; }
    // what you owe the other parent: your share of what the other parent pays, minus the other parent's share of what you pay
    r.addonNet = cents(paidO / 100 * r.share.Y) - cents(paidY / 100 * r.share.O);
  }

  /* Tax benefit (120(g)(3); Form 6 line 6c): the exemptions go to the parent with the greater benefit from the tables (unless
     the parents agree); the other parent gets his or her income share of that benefit, per month. */
  function tax(r, i) {
    r.taxNet = 0;
    var n = Math.min(Math.floor(num(i.taxKids)), r.kids);
    if (!n) return;
    r.taxKids = Math.min(n, 5);
    if (n > 5) r.flags.push('taxMore5');
    // Table for each parent: as chosen, or (default 'auto') single, with custody for the parent with more overnights (both
    // in split custody, where each parent has a child) and without custody for the other.
    var most = r.type === 'split' ? null : (r.nights.Y > r.nights.O ? 'Y' : 'O');
    r.taxTab = {}; r.taxTabAuto = {}; r.taxTabOdd = [];
    ['Y', 'O'].forEach(function (p) {
      var t = i['tax' + p], custody = r.type === 'split' || most === p;
      if (!D.tax[t]) { t = custody ? 'singleCustody' : 'singleNoCustody'; r.taxTabAuto[p] = true; }
      else if ((t === 'singleCustody') !== custody && t !== 'remarried') r.taxTabOdd.push(p);
      r.taxTab[p] = t;
    });
    r.taxB = { Y: taxBenefit(r.taxTab.Y, r.g.Y, r.taxKids), O: taxBenefit(r.taxTab.O, r.g.O, r.taxKids) };
    var claim = i.claim === 'Y' || i.claim === 'O' ? i.claim : null;
    r.claimAgreed = !!claim;
    if (!claim) {
      if (r.taxB.Y.amount > r.taxB.O.amount) claim = 'Y';
      else if (r.taxB.O.amount > r.taxB.Y.amount) claim = 'O';
      else if (r.payer) { claim = r.payer === 'Y' ? 'O' : 'Y'; r.claimTie = true; }   // equal benefit: the parent receiving support (our convention)
      else { r.claimTie = true; r.flags.push('taxNoClaimant'); return; }
    }
    r.claimant = claim;
    var other = claim === 'Y' ? 'O' : 'Y';
    r.taxMonthly = cents(r.taxB[claim].amount / 12) / 100;
    if (!r.share) { r.flags.push('taxNoShares'); return; }
    var owed = cents(r.taxB[claim].amount / 12 * r.share[other]);              // the claimant owes the other parent this
    r.taxOwed = owed;
    r.taxNet = claim === 'Y' ? owed : -owed;                                    // + = you pay
  }

  function total(r) {
    var baseSigned = r.payer === 'Y' ? r.amount * 100 : r.payer === 'O' ? -r.amount * 100 : 0;
    r.totalSigned = baseSigned + r.addonNet + r.taxNet;                          // cents, + = you pay
    r.hasExtras = !!(r.addonNet || r.taxNet || r.addonsTotal || r.taxB);
    r.total = Math.abs(r.totalSigned) / 100;
    r.totalPayer = r.totalSigned > 0 ? 'Y' : r.totalSigned < 0 ? 'O' : null;
  }

  var api = { calc: calc, basic: basic, taxBenefit: taxBenefit, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).id = api;
})(this);
