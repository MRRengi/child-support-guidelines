/* Washington State Child Support Schedule (chapter 26.19 RCW as amended by Laws of 2025 ch. 272, effective January 1, 2026):
   the economic table of RCW 26.19.020 and the lines of the WSCSS Worksheets 06/2026 with the Instructions 06/2026.
   Parent A is "you" (worksheet column 1), parent B is "the other parent" (column 2). All amounts are monthly.
   Works in the browser and in node.
   Conventions where the schedule is silent (stated on the page):
     - income shares (line 6) are rounded to three decimals (a tenth of a percent), as in every example in the instructions
       ("3000 / 6200 = .4839 = 48.4%", "1608 x .484 = $778.27"): the higher-income parent's share is rounded (a
       half-thousandth up) and the other parent gets 1 minus it, so the result doesn't depend on which parent is "you"
       (with equal incomes both are .500); this reproduces every official example;
     - money lines are rounded to the cent, half a cent up;
     - the table row comes from the whole dollars of line 4 ("Round down if the last two digits ... are 49 or less. Round up
       if ... 50 or more"), cents ignored;
     - line 8d rounds the per-child amount to the cent first, then multiplies, as the instructions' examples do
       ("1106 / 5 = 221.20 ... 221.20 x 2 = $442.40");
     - a net income below zero counts as zero; with combined net income of $0 the shares are 50/50 (the DSHS quick
       estimator uses 50/50 when both incomes are $0);
     - the transfer payment is the standard calculation (line 17) of the parent the user names as paying. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-wa.js') : root.SKData.wa;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // To the cent, half a cent up; the tolerance absorbs binary noise (778.265 stored as 778.26499...).
  function r2(x) { var s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) * 100 + 0.5 + 1e-7) / 100; }
  function r3(x) { return Math.floor(x * 1000 + 0.5 + 1e-9) / 1000; }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }

  // The economic table: per-child amount for the row "closest to" combined net income (49/50 rule on the last two digits).
  // Below $2,200 the table has no amount (null); above $50,000 the $50,000 row is the presumptive amount.
  function lookup(combined, kids) {
    var k = kidsCol(kids), c = Math.max(0, Number(combined) || 0), out = { kids: k, combined: c };
    if (c < D.firstRow) { out.below = true; return out; }
    var dollars = Math.floor(c + 1e-9), row = dollars - dollars % 100 + (dollars % 100 >= 50 ? 100 : 0);
    out.rounded = row !== dollars;
    if (row > D.lastRow) row = D.lastRow;
    out.above = c > D.lastRow;
    out.row = row;
    out.perChild = D.schedule[(row - D.firstRow) / D.step][k];
    return out;
  }

  // Line 8 and line 9 for one parent. net: line 3; line7: line 7 or null (combined under $2,200); other: the parent's other
  // biological or legal children. Returns the boxes that apply and line 9.
  function limits(net, line7, kids, other, combinedBelow) {
    var floor = D.minPerChild * kids, boxes = {}, cands = [];
    if (combinedBelow) { boxes.a = floor; cands.push(floor); }
    if (net < D.ssr) { boxes.b = floor; cands.push(floor); }
    else if (line7 !== null && r2(net - D.ssr) < line7) { boxes.c = Math.max(r2(net - D.ssr), floor); cands.push(boxes.c); }
    if (other > 0) { boxes.d = Math.max(r2(r2((net - D.ssr) / (kids + other)) * kids), floor); cands.push(boxes.d); }
    if (line7 !== null) cands.push(line7);
    var low = Math.min.apply(null, cands);
    return { boxes: boxes, line9: Math.max(low, floor), floored: low < floor };
  }

  var DED = ['tax', 'fica', 'state', 'dues', 'pension', 'vol', 'maint', 'biz'];   // lines 2a, 2b, 2c+2d, 2e, 2f, 2g, 2h, 2i
  var EXP = ['premium', 'uninsured', 'daycare', 'special'];                         // lines 10a, 10b, 11a, 11b-11d

  /* i: { incA, incB (gross monthly income, line 1g), taxA.. bizA / taxB.. bizB (deductions, lines 2a-2i), kids (1-5),
          payer ('A'|'B': the parent who makes the transfer payment), otherA, otherB (other biological or legal children),
          premium, uninsured, daycare, special with premiumBy.. specialBy ('A'|'B': who pays each) } */
  function calc(i) {
    var kids = kidsCol(i.kids), P = ['A', 'B'], floor = D.minPerChild * kids;
    var r = { kids: kids, floor: floor, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incA) || blank(i.incB)) { r.error = 'income'; return r; }
    r.payer = i.payer === 'B' ? 'B' : 'A';
    r.receiver = r.payer === 'A' ? 'B' : 'A';

    // Lines 1g-3: gross minus the deductions the parent actually pays. Voluntary retirement: up to $5,000 a year.
    r.gross = {}; r.ded = {}; r.line2j = {}; r.line3 = {}; r.volCapped = {};
    var volCap = r2(D.voluntaryRetirementPerYear / 12);
    P.forEach(function (p) {
      r.gross[p] = r2(num(i['inc' + p]));
      var d = {};
      DED.forEach(function (k) { d[k] = r2(num(i[k + p])); });
      if (d.vol > volCap) { r.volCapped[p] = d.vol; d.vol = volCap; }
      r.ded[p] = d;
      r.line2j[p] = r2(DED.reduce(function (s, k) { return s + d[k]; }, 0));
      var net = r2(r.gross[p] - r.line2j[p]);
      if (net < 0) r.flags.push('negative' + p);
      r.line3[p] = Math.max(0, net);
    });
    r.line4 = r2(r.line3.A + r.line3.B);

    // Line 6: shares to three decimals.
    if (r.line4 > 0) {
      var hi = r.line3.A >= r.line3.B ? 'A' : 'B', lo = hi === 'A' ? 'B' : 'A';
      r.line6 = {};
      r.line6[hi] = r3(r.line3[hi] / r.line4);
      r.line6[lo] = r3(1 - r.line6[hi]);
    } else { r.line6 = { A: 0.5, B: 0.5 }; r.flags.push('zeroCombined'); }

    // Line 5 and line 7.
    r.table = lookup(r.line4, kids);
    if (r.table.below) { r.line5 = null; r.line7 = null; }
    else {
      r.line5 = r.table.perChild * kids;
      r.line7 = { A: r2(r.line5 * r.line6.A), B: r2(r.line5 * r.line6.B) };
    }

    // Lines 8-9: low-income limitations.
    r.other = { A: Math.min(Math.floor(num(i.otherA)), 20), B: Math.min(Math.floor(num(i.otherB)), 20) };
    r.line8 = {}; r.line9 = {}; r.floored9 = {};
    P.forEach(function (p) {
      var L = limits(r.line3[p], r.line7 ? r.line7[p] : null, kids, r.other[p], !!r.table.below);
      r.line8[p] = L.boxes; r.line9[p] = L.line9; r.floored9[p] = L.floored;
    });

    // Lines 10-14: health care, daycare and special expenses, shared by line 6.
    r.exp = {}; r.paid = { A: 0, B: 0 };
    EXP.forEach(function (e) {
      var a = r2(num(i[e])), by = i[e + 'By'] === 'B' ? 'B' : 'A';
      r.exp[e] = { amount: a, by: by };
      r.paid[by] = r2(r.paid[by] + a);
    });
    r.line13 = r2(r.paid.A + r.paid.B);
    r.line14 = { A: r2(r.line13 * r.line6.A), B: r2(r.line13 * r.line6.B) };

    // Lines 15-17.
    r.line15 = {}; r.line16 = {}; r.line17 = {}; r.raw17 = {}; r.line18 = {};
    P.forEach(function (p) {
      r.line15[p] = r2(r.line9[p] + r.line14[p]);
      r.line16[p] = r.paid[p];
      r.raw17[p] = r2(r.line15[p] - r.line16[p]);
      r.line17[p] = Math.max(r.raw17[p], floor);
      r.line18[p] = r2(r.line3[p] * D.limitPct);
    });
    r.amount = r.line17[r.payer];
    r.over45 = r.amount > r.line18[r.payer];
    return r;
  }

  var api = { calc: calc, lookup: lookup, limits: limits, r2: r2, r3: r3, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).wa = api;
})(this);
