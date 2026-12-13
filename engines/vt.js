/* Vermont child support guideline: 15 V.S.A. sections 653-659 (Vermont Statutes Online with the actions of the 2025
   session; the Legislature's list of acts affecting the statutes in 2025-2026 shows none for these sections) and the Office
   of Child Support's guideline tables, revised January 2, 2024: the yellow Sole or Split Custody and pink Shared Custody
   tax conversion tables and the blue Table of Intact Family Expenditures. Monthly amounts. "Y" is you, "O" the other parent.
   Works in the browser and in node.
   Read exactly from the law and the Office of Child Support's worksheet instructions (yellow, pink and green pages):
     - available income (653(1)): gross income less the self-employment and spousal support adjustment (green worksheet,
       line 1a), turned into after-tax income with the yellow table (custodial parent: the column for the number of
       children; noncustodial parent: the far right column) or, with shared custody, the pink table (line 3); less
       preexisting child support actually paid (3a), the children's health insurance premium (3b) and the additional
       adjustment (3c) = line 4;
     - additional dependents (656a): the blue table amount for them at that parent's line 4 income comes off (line 4a);
     - the blue table amount at the combined line 5 income for the number of children (654; line 7), plus child care and
       extraordinary medical and educational expenses (653(9)), divided in proportion to available income (656(a));
     - self-support reserve (653(7)): 120% of the HHS poverty guideline for one person, $1,596 a month from February 2,
       2026 (the Office of Child Support's figure); income available for support = line 4 minus the reserve; the paying
       parent pays the smaller of the two (656(c)); with line 4 below the reserve or below the blue table's lowest income
       the court sets a nominal amount using its discretion (656(b)), so no figure is given;
     - above the blue table's top row the court uses its discretion (656(d));
     - shared custody (657(a), (b), (d)): each parent keeps the children overnight 30% or more of the year: the pink table,
       line 7 x 1.5, the pink worksheet lines 12-18; from 25% to under 30% the Partial Shared Costs Table adds its factor
       times line 13; the smaller of line 15, line 17 and Parent B's obligation without the shared custody adjustment (the
       worksheet's note; 657(c)); a negative line 15: Parent A pays its absolute value or $50, whichever is greater;
     - split custody (657(e)): a theoretical amount for each parent for the children in the other's custody, on two yellow
       worksheets, offset.
   Where the law and the instructions are silent, as the state's calculator does (childsupportcalculator.ahs.state.vt.us,
   run 2026-11-15): shares unrounded; amounts to the cent; the reserve also limits Parent A when Parent A pays. Our
   conventions (stated next to the result): a table row is found by the income in whole cents (the printed ranges skip the
   fractions of a cent); a share of the year is overnights / 365; above the yellow or pink table, after-tax income
   continues at the last row's rate (derived). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-vt.js') : root.SKData.vt;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function cents(x) { return Math.round(x * 100 + 1e-7) / 100; }

  /* The row of a table ([lower, upper, values...]) whose range holds the income, in whole cents. below: under the first
     row; above: past the last row (the last row is returned). */
  function find(rows, x) {
    x = Math.floor(num(x) * 100 + 1e-6) / 100;
    var last = rows[rows.length - 1];
    if (x < rows[0][0]) return { row: null, below: true };
    if (x > last[1]) return { row: last, above: true };
    var lo = 0, hi = rows.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (rows[mid][0] <= x) lo = mid; else hi = mid - 1; }
    return { row: rows[lo] };
  }

  function ssrFor(date) {
    var iso = (date instanceof Date ? date : new Date()).toISOString().slice(0, 10), best = D.ssr[0];
    D.ssr.forEach(function (s) { if (s.from <= iso) best = s; });
    return best;
  }

  /* Green worksheet, Section One: the self-employment adjustment (lines F, M or R); line 3c adds the FICA rate on it. */
  function seAdj(gross, se) {
    se = Math.min(num(se), num(gross));
    if (!se) return 0;
    var wages = num(gross) - se;
    return Math.max(0, Math.min(se, D.maxFicaWages - wages)) * D.fica;
  }

  // the shared costs factor for Parent B's share of the year, in percent (Partial Shared Costs Table)
  function partialPct(p) {
    var f = 0;
    D.partial.forEach(function (row) { if (p >= row[0] && p < row[1]) f = row[2]; });
    return f;
  }

  /* One parent's lines 1-5. table: 'cp' (yellow, custodial column), 'ncp' (yellow, far right) or 'shared' (pink). */
  function parentLines(i, p, table, kids) {
    var o = { gross: num(i['inc' + p]) };
    o.se = Math.min(num(i['se' + p]), o.gross);
    o.seAdj = seAdj(o.gross, o.se);
    o.spousal = num(i['sp' + p]);
    o.line1a = o.seAdj + o.spousal;
    o.line2 = Math.max(0, o.gross - o.line1a);
    var t = table === 'shared' ? D.shared : D.sole, f = find(t, o.line2);
    var col = table === 'ncp' ? 8 : 1 + kids;
    o.taxRow = f.row; o.taxAbove = !!f.above;
    o.line3 = f.row[col];
    if (f.above) {
      // above the conversion table: the last row's figure plus the last step's rate on the excess (derived)
      var prev = t[t.length - 2];
      o.taxStep = (f.row[col] - prev[col]) / (f.row[0] - prev[0]);
      o.line3 = i.holdTop ? f.row[col] : f.row[col] + o.taxStep * (o.line2 - f.row[0]);
    }
    o.cs = num(i['cs' + p]); o.hi = num(i['hi' + p]);
    o.line3c = o.seAdj * D.fica + Math.min(o.spousal, D.maxFicaWages) * D.fica;   // green worksheet, Section Four
    o.line4 = o.line3 - o.cs - o.hi - o.line3c;
    o.deps = Math.min(Math.round(num(i['dep' + p])), 6);
    o.line4a = 0;
    if (o.deps > 0) {
      var g = find(D.intact, o.line4);
      o.depBelow = !!g.below; o.depAbove = !!g.above;
      if (g.row) { o.depRow = g.row; o.line4a = g.row[1 + o.deps]; }
    }
    o.line5 = o.line4 - o.line4a;
    o.cc = num(i['cc' + p]); o.med = num(i['med' + p]); o.edu = num(i['edu' + p]);
    o.exp = o.cc + o.med + o.edu;
    return o;
  }

  // lines 5-7 for a pair of parents; factor 1.5 with shared custody (line 8); tableKids: the prorated reading for split
  function common(w, k, factor, tableKids) {
    // a line 5 below $0 counts as $0, for the combined income and the shares alike (our reading; the worksheet has no
    // negative income). w.raw: the state's calculator's way, which keeps the negative figure in both (the other figure)
    var a = w.raw ? w.P.Y.line5 : Math.max(0, w.P.Y.line5), b = w.raw ? w.P.O.line5 : Math.max(0, w.P.O.line5);
    w.combined = a + b;
    w.share = a + b > 0 ? { Y: a / (a + b), O: b / (a + b) } : null;
    var f = find(D.intact, Math.max(0, w.combined));
    w.gBelow = !!f.below; w.above = !!f.above; w.gRow = f.row;
    w.line7 = f.row ? (tableKids ? f.row[1 + tableKids] * k / tableKids : f.row[1 + k]) : 0;
    w.line7x = w.line7 * factor;
    w.exp = w.P.Y.exp + w.P.O.exp;
    w.total = w.line7x + w.exp;                      // combined family expenditures (yellow line 8, pink line 10)
  }

  // the noncustodial parent's ability to pay: line 4 minus the reserve (656(b), (c))
  function ability(line4, ssr) {
    var a = { line11: line4 - ssr };
    a.nominal = !(a.line11 > 0) || line4 < D.intact[0][0];
    return a;
  }

  /* A yellow (sole or split) worksheet: custodial parent c, noncustodial parent n, k children. */
  function yellow(i, c, n, k, ssr, tableKids) {
    var w = { cp: c, ncp: n, kids: k, P: {}, ssr: ssr, raw: !!i.rawNeg };
    w.P[c] = parentLines(i, c, 'cp', k);
    w.P[n] = parentLines(i, n, 'ncp', k);
    common(w, k, 1, tableKids);
    w.line9 = { Y: w.share ? w.share.Y * w.total : 0, O: w.share ? w.share.O * w.total : 0 };
    var ab = ability(w.P[n].line4, ssr);
    w.line11 = ab.line11; w.nominal = ab.nominal;
    w.line12 = w.nominal ? null : Math.min(w.line9[n], w.line11);
    w.reserveLimits = !w.nominal && w.line11 < w.line9[n];
    return w;
  }

  function valid(i) {
    return !(i.incY === '' || i.incO === '' || i.incY === undefined || i.incO === undefined || !isFinite(Number(i.incY)) || !isFinite(Number(i.incO)));
  }

  function core(i) {
    var r = { flags: [] };
    if (!valid(i)) { r.error = 'income'; return r; }
    r.ssrInfo = ssrFor(i.date);
    var ssr = r.ssrInfo.amount, kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 6);
    r.kids = kids;

    if (i.split) {
      if (kids < 2) { r.error = 'split'; return r; }
      // split custody (657(e)): kidsY live with you, the rest with the other parent
      var kY = Math.min(Math.max(Math.round(num(i.kidsY)) || 1, 1), kids - 1);
      r.mode = 'split'; r.kidsY = kY; r.kidsO = kids - kY;
      var w1 = yellow(i, 'Y', 'O', kY, ssr), w2 = yellow(i, 'O', 'Y', kids - kY, ssr);   // w1: the other parent owes for yours
      r.sheets = [w1, w2];
      r.oOwes = w1.nominal ? 0 : w1.line12; r.yOwes = w2.nominal ? 0 : w2.line12;
      r.nominal = w1.nominal || w2.nominal; r.above = w1.above || w2.above;
      var d = r.oOwes - r.yOwes;
      r.amount = cents(Math.abs(d)); r.payer = r.amount > 0 ? (d > 0 ? 'O' : 'Y') : null;
      // the statute's "prorating the obligations among all children in the household", read as the blue table amount for
      // all the children divided among them: shown as the other figure when it differs
      var p1 = yellow(i, 'Y', 'O', kY, ssr, kids), p2 = yellow(i, 'O', 'Y', kids - kY, ssr, kids);
      var pd = (p1.nominal ? 0 : p1.line12) - (p2.nominal ? 0 : p2.line12), pa = cents(Math.abs(pd));
      var pp = pa > 0 ? (pd > 0 ? 'O' : 'Y') : null;
      if (pa !== r.amount || pp !== r.payer) r.prorateAlt = { amount: pa, payer: pp };
      return r;
    }

    var nights = Math.min(num(i.nightsY), 365);
    r.nightsY = nights; r.pctY = Math.round(nights / 365 * 1e11) / 1e9; r.pctO = Math.round((100 - r.pctY) * 1e9) / 1e9;   // percent, to 1e-9
    var minPct = Math.min(r.pctY, r.pctO);
    if (minPct < 25) {
      // sole custody: one parent has the children over 75% of the nights (657(d); yellow instructions)
      var cp = r.pctY > r.pctO ? 'Y' : 'O', ncp = cp === 'Y' ? 'O' : 'Y';
      r.mode = 'sole'; r.cp = cp; r.ncp = ncp;
      var w = yellow(i, cp, ncp, kids, ssr);
      r.sheet = w; r.nominal = w.nominal; r.above = w.above;
      r.amount = w.nominal ? null : cents(Math.max(0, w.line12));
      r.payer = r.amount > 0 ? ncp : null;
      if (r.nominal) r.nominalPayer = ncp;
      return r;
    }

    // shared custody: the pink worksheet. Parent A has the children more of the time; at exactly 50% each, the parent with
    // the lower monthly gross income (pink instructions)
    r.mode = 'shared';
    var A = r.pctY > r.pctO ? 'Y' : r.pctO > r.pctY ? 'O' : (num(i.incY) <= num(i.incO) ? 'Y' : 'O'), B = A === 'Y' ? 'O' : 'Y';
    var pB = B === 'Y' ? r.pctY : r.pctO;
    var s = { P: { Y: parentLines(i, 'Y', 'shared', kids), O: parentLines(i, 'O', 'shared', kids) }, ssr: ssr, A: A, B: B, pB: pB, raw: !!i.rawNeg };
    common(s, kids, D.sharedFactor);
    r.sheet = s; r.above = s.above; r.partial = pB < 30; r.A = A; r.B = B;
    if (!s.share) { r.amount = 0; r.payer = null; r.flags.push('noShares'); return r; }
    s.line11 = { Y: s.share.Y * s.total, O: s.share.O * s.total };
    s.line12 = s.P[B].exp;                                    // expenditure adjustment: Parent B's line 9
    s.line13 = s.line7x * pB / 100;                           // credit for time with Parent B
    s.factor = r.partial ? partialPct(pB) : 0;
    s.line14 = s.line13 * s.factor;                           // adjustment for shared costs
    s.line15 = s.line11[B] - s.line12 - s.line13 + s.line14;  // adjusted shared custody support obligation
    // the worksheet's note: Parent B's obligation without the shared custody adjustment (657(c))
    s.noAdj = { Y: s.share.Y * (s.line7 + s.exp) - s.P.Y.exp, O: s.share.O * (s.line7 + s.exp) - s.P.O.exp };
    var payer, owed;
    if (s.line15 > 1e-9) { payer = B; owed = s.line15; }
    else if (s.line15 < -1e-9) {
      payer = A; owed = -s.line15;
      if (owed < D.sharedMinimum) { s.minimumUsed = true; s.minimumFrom = owed; owed = D.sharedMinimum; }
    } else { r.amount = 0; r.payer = null; return r; }
    r.rawPayer = payer;
    var ab = ability(s.P[payer].line4, ssr);
    s.line17 = ab.line11;
    if (ab.nominal) { r.nominal = true; r.nominalPayer = payer; r.amount = null; r.payer = null; return r; }
    var pay = owed, limit = null;
    if (s.line17 < pay) { pay = s.line17; limit = 'reserve'; }
    // the worksheet's note compares Parent B's amount only (when Parent A pays, the instructions give the $50 rule instead)
    if (payer === B) { var cap = Math.max(0, s.noAdj[B]); if (cap < pay - 1e-9) { pay = cap; limit = 'noAdj'; } }
    s.limit = limit; s.owed = owed;
    r.amount = cents(Math.max(0, pay)); r.payer = r.amount > 0 ? payer : null;
    return r;
  }

  function sheetsOf(r) { return r.sheets || (r.sheet ? [r.sheet] : []); }
  function same(a, b) { return a.amount === b.amount && a.payer === b.payer && !!a.nominal === !!b.nominal; }

  /* The estimate, plus the other figures shown next to it: rawAlt, the state's calculator's way with a negative available
     income; holdAlt, after-tax income held at the tax table's last row instead of the derived continuation. */
  function calc(i) {
    var r = core(i);
    if (r.error) return r;
    var neg = sheetsOf(r).some(function (w) { return w.P.Y.line5 < 0 || w.P.O.line5 < 0; });
    if (neg) {
      var a = core(Object.assign({}, i, { rawNeg: true }));
      r.negIncome = true;
      // with a negative combined income the calculator finds no table row and shows "DBC": no figure
      var noRow = sheetsOf(a).some(function (w) { return w.gBelow; });
      if (noRow) r.rawAlt = { noFigure: true };
      else if (!same(a, r)) r.rawAlt = { amount: a.amount, payer: a.payer, nominal: !!a.nominal };
    }
    var above = sheetsOf(r).some(function (w) { return w.P.Y.taxAbove || w.P.O.taxAbove; });
    if (above) {
      var h = core(Object.assign({}, i, { holdTop: true }));
      r.taxAbove = true;
      if (!same(h, r)) r.holdAlt = { amount: h.amount, payer: h.payer, nominal: !!h.nominal };
    }
    return r;
  }

  /* Tests only: run fn with other tables (the editions before January 2, 2024, for the example printed on them). */
  function withTables(t, fn) {
    var keep = { sole: D.sole, intact: D.intact };
    if (t.sole) D.sole = t.sole; if (t.intact) D.intact = t.intact;
    try { return fn(); } finally { D.sole = keep.sole; D.intact = keep.intact; }
  }

  var api = { calc: calc, find: find, ssrFor: ssrFor, seAdj: seAdj, partialPct: partialPct, withTables: withTables, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).vt = api;
})(this);
