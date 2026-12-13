/* Arkansas child support guidelines: Arkansas Supreme Court Administrative Order No. 10 as revised October 6, 2022
   (2022 Ark. 185; required for orders entered after that date), with the Family Support Chart (income shares, since
   July 1, 2020) and the Child Support Worksheet, lines 1-13. "Y" is you, "O" the other parent. All amounts are monthly.
   Works in the browser and in node.
   Conventions where the Order is silent (stated on the page and next to the result):
     - an income between two chart rows uses the row at or below (an income under $1,100 the "1-1050" row), as the
       Administrative Office of the Courts' online calculator does ("incomes were to be rounded down to the previous chart
       row amounts", its script); the next row is named;
     - income shares are exact: Sec. VI.3 sets line 5 to two decimals but no precision for the shares, and the Order's own
       sample (incorporated by Sec. I) computes "66.66% of $469 is $312.67", which only exact thirds give (66.67%, as the
       court calculator rounds, gives 312.68); lines 5 and 10 to the cent; line 13 rounded down (VI.3). courtFigure() gives
       what the court calculator's script shows on the same inputs, so the page can name it when it differs;
     - the low-income (shaded area) test uses the payor's line 2 income ("Child Support Gross Income", after court-ordered
       support for other children and alimony to the other parent); a payor at $0 is under $900, so the $125 presumptive
       minimum applies (II.3: "less than $900.00");
     - a line below $0 counts as $0 (line 2 when deductions exceed income; line 13 when the payor's own add-on payments exceed
       his or her line 11);
     - six or more children use the "Six Children" column, as the court calculator's "6+" choice does;
     - approximately equal time: the higher line 2 income is the payor; Part II offset plus the payor's line 10 minus line 9,
       as the court calculator's joint worksheet does; equal incomes: the add-on adjustment is averaged over both parents;
       when the higher earner's own income is in the shaded area (the Order doesn't say how II.3 and V.2 combine), V.2's
       deduction is still made, as the court calculator's script does: its shaded test (income > 0 and
       <= the last shaded row), the chart at that income alone, each parent's share of it, smaller from larger, no add-ons;
       the "income alone, no deduction" reading of II.3 is returned as o.alt for its own line;
     - split custody: one worksheet per household (no add-ons), each line 13 rounded down, then the smaller is offset;
     - alimony between the parents (III.5, Spousal Support) is moved from the payer's income to the receiver's only when the alimony payer is
       the parent who pays child support (with equal time or split custody: the one who pays before the move). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ar.js') : root.SKData.ar;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function c2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  function down(x) { return Math.floor(x + 1e-9); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  function other(p) { return p === 'Y' ? 'O' : 'Y'; }

  /* The chart: row "1-1050" (stored as 1050), then 1,100 to 30,000 by $50. Row at or below; above $30,000 the highest amount
     (Sec. II). shaded: the cell is in the blue shaded area (computed on the payor's income alone). */
  function table(inc, kids) {
    var k = kidsCol(kids), x = Math.max(0, Number(inc) || 0), S = D.schedule, out = { kids: k, income: x };
    if (x > D.top) { out.above = true; out.row = D.top; out.amount = S[S.length - 1][k]; out.shaded = false; return out; }
    var j = x < D.first + D.step ? 0 : Math.min(Math.floor((x - D.first) / D.step + 1e-9), S.length - 1);
    out.row = S[j][0]; out.amount = S[j][k]; out.index = j;
    out.shaded = S[j][0] <= D.shadedTo[k];
    if (x > S[j][0] + 1e-9 && j + 1 < S.length) out.next = { row: S[j + 1][0], amount: S[j + 1][k] };
    return out;
  }

  // One worksheet (lines 2-13) for `kids` children, `p` paying. lines2 = { Y, O }; adds = { health, med, care } or null.
  function worksheet(lines2, kids, p, adds) {
    var q = other(p), w = { kids: kidsCol(kids), payor: p, payee: q };
    w.own = table(lines2[p], kids);                     // the chart at the payor's income alone
    if (w.own.shaded) {
      // II.3: computed using only the payor's income; health insurance, medical and child care not used.
      w.low = true; w.minimum = lines2[p] < D.ssr;
      w.line4 = w.own.amount; w.amount = w.own.amount; w.line13 = w.own.amount;
      return w;
    }
    w.combined = lines2.Y + lines2.O;
    w.sched = table(w.combined, kids);
    w.above = !!w.sched.above;
    w.line4 = w.sched.amount;
    w.share = { Y: lines2.Y / w.combined, O: lines2.O / w.combined };
    w.line5 = { Y: c2(w.share.Y * w.line4), O: c2(w.share.O * w.line4) };
    w.line9 = { Y: 0, O: 0 };
    if (adds) ['Y', 'O'].forEach(function (x) { w.line9[x] = adds.health[x] + adds.med[x] + adds.care[x]; });
    w.line9total = w.line9.Y + w.line9.O;
    w.line10 = { Y: c2(w.share.Y * w.line9total), O: c2(w.share.O * w.line9total) };
    w.line11 = { Y: c2(w.line5.Y + w.line10.Y), O: c2(w.line5.O + w.line10.O) };
    w.line12 = w.line9[p];
    w.raw13 = c2(w.line11[p] - w.line12);
    if (w.raw13 <= 0) { w.line13 = 0; w.negative = w.raw13 < 0; }
    else w.line13 = down(w.raw13);
    w.amount = w.line13;
    return w;
  }

  /* i: { incY, incO (monthly gross income), kids (1-6; 6 = six or more), arr ('O' children live with the other parent, so
          you pay; 'Y' they live with you; 'equal' approximately equal time; 'split' each parent has at least one child),
          kidsY, kidsO (split: children living with you / with the other parent), n141 (each parent has at least 141
          overnights a year), healthY/O, medY/O, careY/O (line 6-8 costs each parent pays), supY/O (line 1a: current support
          paid for other children under a previous court order), alim (alimony between the two parents), alimBy ('Y'|'O') } */
  function calc(i) {
    var r = { flags: [], arr: ['O', 'Y', 'equal', 'split'].indexOf(i.arr) >= 0 ? i.arr : 'O' };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    r.kids = kidsCol(i.kids);
    r.inc = { Y: num(i.incY), O: num(i.incO) };
    r.sup = { Y: num(i.supY), O: num(i.supO) };
    r.alim = num(i.alim); r.alimBy = i.alimBy === 'O' ? 'O' : 'Y';
    r.adds = { health: { Y: num(i.healthY), O: num(i.healthO) }, med: { Y: num(i.medY), O: num(i.medO) }, care: { Y: num(i.careY), O: num(i.careO) } };
    r.addTotal = ['health', 'med', 'care'].reduce(function (s, k) { return s + r.adds[k].Y + r.adds[k].O; }, 0);
    if (r.arr === 'split') {
      r.kidsY = Math.max(1, Math.round(num(i.kidsY)) || 1); r.kidsO = Math.max(1, Math.round(num(i.kidsO)) || 1);
      if (r.kidsY > D.maxKids || r.kidsO > D.maxKids) r.flags.push('splitSix');
    }

    var base = run(r, false);
    var csPayer = r.arr === 'O' ? 'Y' : r.arr === 'Y' ? 'O' : base.payer;
    r.alimApplied = r.alim > 0 && csPayer === r.alimBy;
    if (r.alim > 0 && !r.alimApplied) r.flags.push('alimNotApplied');
    var res = r.alimApplied ? run(r, true) : base;
    for (var k in res) r[k] = res[k];
    if (r.arr !== 'split' && (r.arr === 'O' || r.arr === 'Y') && i.n141) r.n141 = true;
    return r;
  }

  function run(r, shift) {
    var o = { line1: { Y: r.inc.Y, O: r.inc.O }, line1a: { Y: r.sup.Y, O: r.sup.O }, line1b: { Y: 0, O: 0 }, line2: {}, neg: [] };
    if (shift) { o.line1b[r.alimBy] = r.alim; o.line1[other(r.alimBy)] += r.alim; }
    ['Y', 'O'].forEach(function (p) {
      var raw = o.line1[p] - o.line1a[p] - o.line1b[p];
      o.line2[p] = Math.max(0, raw);
      if (raw < 0) o.neg.push(p);
    });
    var w;
    if (r.arr === 'O' || r.arr === 'Y') {
      w = worksheet(o.line2, r.kids, r.arr === 'O' ? 'Y' : 'O', r.adds);
      o.ws = w; o.payer = w.amount > 0 ? w.payor : null; o.amount = w.amount; o.payorRole = w.payor;
      o.court = courtFigure(o.line2, r.kids, false, w.payor, r.adds);
    } else if (r.arr === 'split') {
      o.wsYpays = worksheet(o.line2, r.kidsO, 'Y', null);    // the children living with the other parent
      o.wsOpays = worksheet(o.line2, r.kidsY, 'O', null);    // the children living with you
      var net = o.wsYpays.amount - o.wsOpays.amount;
      o.payer = net > 0 ? 'Y' : net < 0 ? 'O' : null; o.amount = Math.abs(net);
    } else {
      equal(r, o);
      if (o.higher) o.court = courtFigure(o.line2, r.kids, true, o.higher, r.adds);
    }
    return o;
  }

  /* Approximately equal time (Sec. V.2, 2022): Part II offset, then the Line 10 adjustment. */
  function equal(r, o) {
    var P = o.line2.Y > o.line2.O ? 'Y' : o.line2.O > o.line2.Y ? 'O' : null;
    o.higher = P;
    var e = { kids: r.kids };
    e.combined = o.line2.Y + o.line2.O;
    if (P) {
      var own = table(o.line2[P], r.kids), k = kidsCol(r.kids);
      // One reading of II.3 ("computed using only the payor parent's income"), shown on its own line: the shaded cell at the
      // higher earner's income alone, no offset. The court decides.
      if (own.shaded) o.alt = { amount: own.amount, row: own.row, minimum: o.line2[P] < D.ssr, payer: P };
      /* Headline: Section V.2's deduction is always made. In the shaded area, as the court's online calculator
         does (its script: "PayorIncome > 0.00 && PayorIncome <= minValues[numKids]" on the higher earner's column), line 4 is
         the chart at the higher earner's income alone, each parent's income share of it is line 5, the smaller is subtracted
         from the larger, and health insurance, medical costs and child care are not used (II.3). Shares exact, as everywhere. */
      if (o.line2[P] > 0 && o.line2[P] <= D.shadedTo[k]) {
        e.lowEq = true; e.own = own; e.minimum = o.line2[P] < D.ssr; e.payor = P;
        e.line4 = own.amount;
        e.share = { Y: o.line2.Y / e.combined, O: o.line2.O / e.combined };
        e.line5 = { Y: c2(e.share.Y * e.line4), O: c2(e.share.O * e.line4) };
        e.offset = c2(e.line5[P] - e.line5[other(P)]); e.adjust = 0; e.line9total = 0;
        e.net = P === 'Y' ? e.offset : -e.offset;
        o.ws = e; o.amount = down(e.offset); o.payer = o.amount > 0 ? P : null;
        return;
      }
    }
    if (e.combined <= 0) { o.ws = e; e.zero = true; o.payer = null; o.amount = 0; return; }
    e.sched = table(e.combined, r.kids); e.above = !!e.sched.above; e.line4 = e.sched.amount;
    e.share = { Y: o.line2.Y / e.combined, O: o.line2.O / e.combined };
    e.line5 = { Y: c2(e.share.Y * e.line4), O: c2(e.share.O * e.line4) };
    e.line9 = {};
    ['Y', 'O'].forEach(function (x) { e.line9[x] = r.adds.health[x] + r.adds.med[x] + r.adds.care[x]; });
    e.line9total = e.line9.Y + e.line9.O;
    e.line10 = { Y: c2(e.share.Y * e.line9total), O: c2(e.share.O * e.line9total) };
    var netY;     // positive: you pay
    if (P) {
      var Q = other(P);
      e.offset = c2(e.line5[P] - e.line5[Q]);
      e.adjust = c2(e.line10[P] - e.line9[P]);
      var net = c2(e.offset + e.adjust);
      netY = P === 'Y' ? net : -net;
    } else {
      e.offset = 0;
      e.adjust = c2(((e.line10.Y - e.line9.Y) - (e.line10.O - e.line9.O)) / 2);    // from your side
      netY = e.adjust;
    }
    e.net = netY;
    o.ws = e;
    o.payer = netY > 0 ? 'Y' : netY < 0 ? 'O' : null;
    o.amount = down(Math.abs(netY));
    if (o.amount === 0) o.payer = null;
  }

  /* What the Administrative Office of the Courts' online calculator shows on the same worksheet inputs (its script,
     sources/arkansas/aoc-calculator-childsupp-js-ia20260222125638.js, CalculateIt and GetChartAmount), for the page to
     name when it differs. Non-joint (payor p) or joint (P = the higher earner, in the script's payor column). The script:
     shaded test "PayorIncome > 0.00 && PayorIncome <= minValues[numKids]" (then the chart at the payor's income and the
     add-ons cleared); shares (x / combined * 100).toFixed(2) percent; lines 5 and 10 .toFixed(2); non-joint line 13
     Math.floor(parseInt(line 11 - line 12)); joint: (P5 - Q5) + (P10 - P9), Math.floor, the lower earner paying a negative
     total. Returns { amount, payer }. */
  function fx(x) { return Number(Number(x).toFixed(2)); }
  function courtFigure(lines2, kids, joint, p, adds) {
    var k = kidsCol(kids), q = other(p), payInc = lines2[p], combined = lines2.Y + lines2.O;
    var only = payInc > 0 && payInc <= D.shadedTo[k];
    var a = only ? { health: { Y: 0, O: 0 }, med: { Y: 0, O: 0 }, care: { Y: 0, O: 0 } } : adds;
    var chart = table(only ? payInc : combined, k).amount;
    var pct = {}, l5 = {}, l9 = {}, l10 = {};
    ['Y', 'O'].forEach(function (x) { pct[x] = combined !== 0 ? fx(lines2[x] / combined * 100) : 0; });
    ['Y', 'O'].forEach(function (x) { l9[x] = fx(a.health[x] + a.med[x] + a.care[x]); });
    var t9 = fx(l9.Y + l9.O);
    ['Y', 'O'].forEach(function (x) { l5[x] = fx(pct[x] / 100 * chart); l10[x] = fx(pct[x] / 100 * t9); });
    if (!joint) {
      var l11 = fx(l5[p] + l10[p]), v = Math.floor(parseInt(l11 - l9[p], 10));
      return { amount: Math.max(0, v), payer: v > 0 ? p : null, only: only };
    }
    var tot = fx(fx(l5[p] - l5[q]) + fx(l10[p] - l9[p]));
    var amt = Math.floor(Math.abs(tot));
    return { amount: amt, payer: amt === 0 ? null : tot >= 0 ? p : q, only: only };
  }

  var api = { calc: calc, courtFigure: courtFigure, table: table, worksheet: worksheet, c2: c2, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ar = api;
})(this);
