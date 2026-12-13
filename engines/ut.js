/* Utah child support guidelines: Utah Code Title 81, Chapter 6 (renumbered from Title 78B, Chapter 12, effective September 1,
   2024, as amended), with the base combined child support obligation table of 81-6-304 and the low income table of 81-6-305, the tables for
   orders entered on or after January 1, 2023 (and, since January 1, 2025, for modifying older final orders too). Worked as on
   the courts' worksheets: sole physical custody (1928FA, 81-6-205), joint physical custody (1929FA, 81-6-206), split custody
   (1927FA, 81-6-207) and other children in a parent's home (1023FA, 81-6-202(7)). "Y" is you, "O" the other parent. Monthly.
   Works in the browser and in node.
   Where the statute is silent we do what the Office of Recovery Services' online calculator does (its 45 runs of 2026-11-12,
   sources/utah/official-calculator-runs/), and say so on the page:
     - each parent's percentage of the combined income is rounded to a tenth of a percent (the courts' instructions say a whole
       percent; the calculator uses tenths); on an exact .05 tie the calculator's only run (S24) rounded Parent 1's share,
       which was also the smaller one, up and gave Parent 2 the rest; we round the smaller share up (our convention), so the
       result doesn't depend on which parent is "you";
     - the same rounding for the split-custody percentage of children;
     - each line in dollars and cents, rounded half up to the cent; Line 7 / Line 10 rounded half up to the dollar;
     - in sole custody the parent's Line 6 is rounded to the dollar before it is compared with the low income table;
     - joint physical custody needs at least 111 overnights a year with each parent (the courts' instructions and the
       calculator); below that the sole custody worksheet applies.
   Our own conventions, stated next to the result: 182.5 entered = an equal parent-time schedule (81-6-206(7)); with equal
   adjusted incomes the law doesn't say which parent counts 183 overnights, so no payer is named. The other children
   worksheet takes the income of those children's other parent after his or her earlier-ordered alimony and support (form
   1023FA lines 2b-2c), one worksheet per parent here (the courts use one per other parent). Title 81, Chapter 6 as amended:
   2026 S.B. 257 (effective May 6, 2026) changed 81-6-203 (SSDI counts) and 81-6-209, and repealed 81-6-209.5. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ut.js') : root.SKData.ut;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function dollars(x) { return Math.floor(num(x) + 0.5 + 1e-9); }                // 81-6-204(10): rounded to the nearest dollar
  function centsToDollars(c) { var s = c < 0 ? -1 : 1; return s * Math.floor((Math.abs(c) + 50) / 100); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }

  // Shares in tenths of a percent (0-1000): the smaller rounded half up, the larger gets the rest.
  function shares(a, b) {
    var t = a + b;
    if (t <= 0) return [0, 0];
    if (a === b) return [500, 500];
    var small = Math.min(a, b), s = Math.floor(small * 1000 / t + 0.5 + 1e-9);
    return a < b ? [s, 1000 - s] : [1000 - s, s];
  }
  // dollars or cents times tenths of a percent, rounded half up (integer arithmetic, no float error)
  function pctOf(cents, tenths) { return Math.floor((cents * tenths + 500) / 1000); }

  /* 81-6-304: rows from $1,951 to $100,000. No amount listed (below $1,951, or the empty cells for more children at the low
     end): the base combined support obligation is $0 (81-6-204(4)). Above $100,000: the top row, flagged; the court may not
     order less than the highest level (81-6-204(8)). */
  function base(combined, kids) {
    var k = kidsCol(kids), x = dollars(combined), B = D.base;
    if (x > D.top) return { amount: B[B.length - 1][k + 1], above: true, row: B[B.length - 1] };
    for (var j = 0; j < B.length; j++) if (x >= B[j][0] && x <= B[j][1]) return { amount: B[j][k + 1] || 0, row: B[j], empty: B[j][k + 1] === null };
    return { amount: 0, below: true };
  }
  // 81-6-305: individual adjusted income $0 to $2,450; null where no amount is shown or above the table.
  function low(agi, kids) {
    var k = kidsCol(kids), x = dollars(agi), L = D.low;
    for (var j = 0; j < L.length; j++) if (x >= L[j][0] && x <= L[j][1]) return { amount: L[j][k + 1], row: L[j] };
    return { amount: null };
  }

  /* Sole custody Line 7 for one parent (81-6-205(2)-(5); 1021.5FA): Line 6 rounded to the dollar; below $2,451 of individual
     adjusted income the lesser of that and the low income table, or the low income table alone when the base combined
     obligation is $0; never below $30. */
  function soleLine7(agi, line6c, bcso, kids) {
    var l6 = centsToDollars(line6c), out = { line6: l6, lowAmount: null, rule: 'share' };
    if (dollars(agi) < D.lowTop + 1) {
      var t = low(agi, kids);
      out.lowAmount = t.amount;
      if (bcso === 0 && t.amount !== null) { out.value = t.amount; out.rule = 'lowOnly'; }
      else if (t.amount !== null && t.amount < l6) { out.value = t.amount; out.rule = 'low'; }
      else { out.value = l6; out.rule = t.amount === null ? 'lowBlank' : 'share'; }
    } else out.value = l6;
    if (out.value < D.minimum) { out.belowMin = out.value; out.value = D.minimum; out.rule = 'minimum'; }
    return out;
  }

  // The worksheet for a parent's other children living in that parent's home (81-6-202(7); form 1023FA, Line 7).
  function otherChildren(parentAgi, otherIncome, kids) {
    var a = dollars(parentAgi), o = dollars(otherIncome), b = base(a + o, kids), sh = shares(a, o);
    var l6 = pctOf(b.amount * 100, sh[0]), l7 = soleLine7(a, l6, b.amount, kids);
    return { agi: a, other: o, combined: a + o, bcso: b.amount, above: !!b.above, share: sh[0], line6: l6, line7: l7.value, rule: l7.rule };
  }

  /* i: { incY, incO (monthly gross income), kids (1-6; 6 = six or more), arr ('time' or 'split'), nightsY (overnights a year
     with you, 'time'; 182.5 = an equal parent-time schedule), kidsY (children living with you, 'split'), alY, alO (alimony
     previously ordered and paid), csY, csO (child support previously ordered for other children), ocY, ocO (that parent's
     other children living in his or her home), ocIncY, ocIncO (gross income of those children's other parent), careY, careO
     (work-related child care each pays), insY, insO (the children's portion of the health insurance premium each pays) } */
  function calc(i) {
    var P = ['Y', 'O'], kids = kidsCol(i.kids), r = { kids: kids, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    if (Math.round(num(i.kids)) > D.maxKids) r.flags.push('morethan6');

    r.gross = {}; r.al = {}; r.cs = {}; r.oc = {}; r.agi = {};
    P.forEach(function (p) {
      r.gross[p] = dollars(i['inc' + p]);
      r.al[p] = dollars(i['al' + p]);
      r.cs[p] = dollars(i['cs' + p]);
      var pre = Math.max(0, r.gross[p] - r.al[p] - r.cs[p]);
      var n = Math.min(Math.floor(num(i['oc' + p])), D.maxKids);
      r.oc[p] = n ? otherChildren(pre, i['ocInc' + p], n) : null;
      if (n) r.oc[p].kids = n;
      var raw = r.gross[p] - r.al[p] - r.cs[p] - (n ? r.oc[p].line7 : 0);
      r.agi[p] = Math.max(0, raw);
      if (raw < 0) r.flags.push('negative' + p);
    });
    r.combined = r.agi.Y + r.agi.O;
    var b = base(r.combined, kids);
    r.bcso = b.amount; r.above = !!b.above; r.row = b.row || null; r.belowTable = !!b.below || !!b.empty;
    var sh = shares(r.agi.Y, r.agi.O);
    r.share = r.combined > 0 ? { Y: sh[0], O: sh[1] } : null;           // tenths of a percent
    r.line6 = { Y: pctOf(r.bcso * 100, sh[0]), O: pctOf(r.bcso * 100, sh[1]) };   // cents

    if (i.arr === 'split') split(r, i);
    else time(r, i);
    addons(r, i);
    return r;
  }

  function time(r, i) {
    var nY = Math.min(Math.max(Number(i.nightsY) || 0, 0), 365);
    r.equalSchedule = nY === 182.5;
    if (nY % 1 && !r.equalSchedule) { r.flags.push('fracNights'); nY = Math.floor(nY); }
    r.nights = { Y: nY, O: 365 - nY };
    if (r.nights.Y < D.jointMin || r.nights.O < D.jointMin) sole(r, r.nights.Y < r.nights.O ? 'Y' : 'O');
    else joint(r);
  }

  // Sole physical custody: the parent without physical custody pays his or her Line 7 (81-6-205(7)).
  function sole(r, payer) {
    r.type = 'sole';
    r.line7 = {};
    ['Y', 'O'].forEach(function (p) { r.line7[p] = soleLine7(r.agi[p], r.line6[p], r.bcso, r.kids); });
    r.payer = payer; r.amount = r.line7[payer].value; r.rule = r.line7[payer].rule;
  }

  /* Joint physical custody (81-6-206): the parent with fewer overnights; his or her share, minus .0027 x the base combined
     obligation for each overnight over 110 and under 131, minus .0084 x it for each overnight over 130. A result below $0
     makes the other parent the obligor. No low income table and no $30 minimum (1020.5FA). */
  function joint(r) {
    r.type = 'joint';
    var lesser;
    if (r.equalSchedule) {
      // 81-6-206(7): the parent with the lower monthly adjusted gross income is considered 183 overnights.
      if (r.agi.Y === r.agi.O) { lesser = 'Y'; r.tieEqual = true; }
      else lesser = r.agi.Y > r.agi.O ? 'Y' : 'O';
      r.counted = {}; r.counted[lesser] = 182; r.counted[lesser === 'Y' ? 'O' : 'Y'] = 183;
    } else {
      lesser = r.nights.Y < r.nights.O ? 'Y' : 'O';
      r.counted = { Y: r.nights.Y, O: r.nights.O };
    }
    var n = r.counted[lesser], other = lesser === 'Y' ? 'O' : 'Y';
    r.lesser = lesser;
    r.f8 = (Math.min(n, 130) - 110) * D.joint1[2];                            // ten-thousandths: .0027 per overnight
    r.l8b = Math.floor((r.bcso * 100 * r.f8 + 5000) / 10000);
    r.l8c = r.line6[lesser] - r.l8b;
    r.f9 = n > 130 ? (n - 130) * D.joint2[1] : 0;                             // .0084 per overnight over 130
    r.l9b = Math.floor((r.bcso * 100 * r.f9 + 5000) / 10000);
    r.l9c = r.l8c - r.l9b;
    var last = r.f9 ? r.l9c : r.l8c;
    r.lastLine = last;
    var d = centsToDollars(last);
    r.amount = Math.abs(d);
    if (r.bcso === 0 || d === 0) { r.payer = null; r.amount = 0; }
    else r.payer = last > 0 ? lesser : other;
    r.reversed = last < 0 && r.amount > 0;
    if (r.tieEqual && r.amount) { r.payerUnknown = true; }
  }

  /* Split custody (81-6-207): each parent's share times the other parent's percentage of the children; the higher individual
     obligation minus the lower; no low income table and no minimum (1022.5FA). */
  function split(r, i) {
    r.type = 'split';
    var kY = Math.min(Math.max(Math.floor(num(i.kidsY)), 0), r.kids), kO = r.kids - kY;
    r.kidsLive = { Y: kY, O: kO };
    if (kY === 0 || kO === 0) r.flags.push('splitNotSplit');
    var pk = shares(kY, kO);
    r.kidShare = { Y: pk[0], O: pk[1] };
    r.ob = { Y: pctOf(r.line6.Y, pk[1]), O: pctOf(r.line6.O, pk[0]) };        // cents
    var diff = r.ob.Y - r.ob.O, d = centsToDollars(Math.abs(diff));
    r.amount = r.bcso === 0 ? 0 : d;
    r.payer = r.amount === 0 ? null : (diff > 0 ? 'Y' : 'O');
  }

  /* Child care (81-6-209(1): "each parent share equally the reasonable work-related child care expenses") and the children's
     portion of the health insurance premium (81-6-208(3)(d): "share equally the out-of-pocket costs of the premium"): each
     parent owes half of what the other pays. Shown with the base award as one monthly figure (our presentation; the order
     lists them separately). */
  function addons(r, i) {
    var c = function (v) { return Math.round(num(v) * 100); };
    r.care = { Y: c(i.careY), O: c(i.careO) }; r.ins = { Y: c(i.insY), O: c(i.insO) };
    var paidY = r.care.Y + r.ins.Y, paidO = r.care.O + r.ins.O;
    r.addonsTotal = paidY + paidO;
    // what you owe the other parent for the add-ons, in cents (half of the difference, rounded half up)
    var diff = paidO - paidY;
    r.addonNet = (diff < 0 ? -1 : 1) * Math.floor((Math.abs(diff) + 1) / 2);
    var baseSigned = r.payer === 'Y' ? r.amount * 100 : r.payer === 'O' ? -r.amount * 100 : 0;
    if (r.payerUnknown) baseSigned = 0;
    r.totalSigned = baseSigned + r.addonNet;                                  // cents, + = you pay
    if (r.addonsTotal) {
      r.total = Math.abs(r.totalSigned) / 100;
      r.totalPayer = r.totalSigned > 0 ? 'Y' : r.totalSigned < 0 ? 'O' : null;
    }
  }

  var api = { calc: calc, base: base, low: low, shares: shares, soleLine7: soleLine7, otherChildren: otherChildren, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ut = api;
})(this);
