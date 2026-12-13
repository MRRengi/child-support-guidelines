/* Maine child support guidelines: 19-A M.R.S. sections 2001-2012 (chapter 63, current through October 1, 2026; no
   amendment since 2023) and the Department of Health and Human Services' Child Support Table, 10-144 C.M.R. ch. 351,
   Chapter 6 (effective February 13, 2023). Weekly amounts from annual gross incomes. "Y" is you, "O" the other parent.
   Works in the browser and in node.
   Read exactly from the law:
     - basic support entitlement: the table row "closest to the parents' combined annual gross income", the dollar figure
       for the total number of children "multiplied by the number of children" (2006(1)); add work-related child care for
       children under 12, the children's health insurance premium and predictable extraordinary medical expenses (2006(3))
       to get the total basic support obligation, divided "in proportion to their respective gross incomes" (2006(4));
     - gross income leaves out a preexisting spousal support obligation to a former spouse who is not the child's parent and
       preexisting child support (2001(5)(E)); other children living with the parent who does not have primary residential
       care: a theoretical obligation for them from that parent's income alone comes off his or her income (2006(5)(A));
     - over $400,000 combined the table "is not applicable", but each child's weekly amount is presumed to be not less than
       the $400,000 row (2006(5)(B));
     - low income (2006(5)(C)), on the paying parent's gross income as 2001(5)(E) defines it (after preexisting support
       paid for others, worksheet line 5): below the federal poverty guideline the weekly obligation "may not exceed 10%"
       of weekly gross income; if that income "is in the self-support reserve" of the table, the amount listed there times
       the number of children is the obligation, plus his or her share of the add-ons; "This paragraph does not apply if
       its application would result in a greater support obligation", so the lower figure is used. The table is the one
       the Department adopts by rule (2001(3), (9); 2011): "10% when below $16,800" (its first row; nothing added,
       worksheet instructions) and the shaded cells as printed (up to $20,400 for one child, $39,600 for six). Reading the
       10% sentence as the only 10% line and the sentence "a self-support reserve for obligors earning $22,800 or less per
       year" as a cut-off gives the other figure, shown with the result, as is the rule's "shall be 10%" (ch. 351, 7.2)
       below the guideline;
     - substantially equal care (2006(5)(D), (D-1)): the basic entitlement x 1.5, split by income; the higher-income parent
       pays the lower of the difference and the presumptive obligation "under the support guidelines as though the other
       party provided primary residential care" (the low-income rule applies to it: our reading); add-ons shared by income
       (settled as each parent's share of what the other pays: our reading);
     - rounding (10-144 C.M.R. ch. 351, 7.5): "rounded off to the nearest whole dollar, with the exception of amounts for
       obligors with an income falling below the federal poverty level, which shall be rounded down".
   From the court's Child Support Worksheet (FM-040, Rev. 08/16, at the Department's address), where the statute is silent:
     - deductions for support already paid apply to both parents (lines 4-5); the other-children amount is read from the
       table at the paying parent's line 5 income (line 6);
     - below the poverty guideline the 10% limit includes everything ("No additional amounts such as health insurance,
       child care, or extraordinary medical expenses should be added to this total");
     - the paying parent's own payments for insurance, child care and extraordinary medical expenses come off (line 14b);
     - with substantially equal care the higher-income parent is shown as the non-primary care provider.
   Our conventions where neither says (stated next to the result):
     - the paying parent's share as a whole percent, half up, the other parent's the rest, as in the Department's 2022
       guidelines review example ("$16,000 divided by $30,000 equals 53%"); the unrounded figure is shown when it differs;
     - a combined income exactly halfway between two rows uses the higher row; the paying parent's own income from
       $16,800 up is placed in the closest row for the reserve test;
     - the other-children amount is a weekly table figure, so it is multiplied by 52 before it comes off annual income. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-me.js') : root.SKData.me;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  var T = D.table, LAST = T.length - 1;

  /* The row closest to an annual income; a tie (exactly halfway) goes to the higher row (our convention). */
  function rowOf(x) {
    x = num(x);
    if (x <= T[0][0]) return { i: 0, exact: x === T[0][0], below: x < T[0][0] };
    if (x >= T[LAST][0]) return { i: LAST, exact: x === T[LAST][0], above: x > T[LAST][0] };
    var lo = 0, hi = LAST;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (T[mid][0] <= x) lo = mid; else hi = mid; }
    if (T[lo][0] === x) return { i: lo, exact: true };
    var dLo = x - T[lo][0], dHi = T[hi][0] - x;
    return { i: dHi <= dLo ? hi : lo, other: dHi <= dLo ? lo : hi, tie: dLo === dHi };
  }
  function cell(i, k) { return T[i][k]; }
  function shaded(i, k) { return T[i][0] <= D.lastShaded[k - 1]; }

  // The poverty guideline for one person "for the year in which the obligation is being set" (ch. 351, 7.3(A)): the
  // latest year in the data that has started on the date used.
  function fpgFor(date) {
    var y = (date instanceof Date ? date : new Date()).getFullYear(), best = null;
    Object.keys(D.fpg).forEach(function (k) { if (Number(k) <= y && (best === null || Number(k) > best)) best = Number(k); });
    if (best === null) best = Math.min.apply(null, Object.keys(D.fpg).map(Number));
    return { year: best, amount: D.fpg[String(best)] };
  }
  function roundAmount(x, down) {
    x = Math.max(0, x);
    return down ? Math.floor(x + 1e-7) : Math.floor(x + 0.5 + 1e-9);
  }

  function core(i, exact) {
    var r = { flags: [] };
    if (i.incY === '' || i.incO === '' || i.incY === undefined || i.incO === undefined || !isFinite(Number(i.incY)) || !isFinite(Number(i.incO))) { r.error = 'income'; return r; }
    var k = kidsCol(i.kids), care = i.care === 'Y' || i.care === 'E' ? i.care : 'O';
    r.kids = k; r.care = care;
    r.fpg = fpgFor(i.date);
    r.gross = { Y: num(i.incY), O: num(i.incO) };
    r.line4 = {}; r.line5 = {}; r.paid = {}; r.ins = {}; r.cc = {}; r.med = {};
    ['Y', 'O'].forEach(function (p) {
      var sp = num(i['sp' + p]), cs = num(i['cs' + p]);
      r.line4[p] = { sp: sp, cs: cs, total: sp + cs };
      r.line5[p] = Math.max(0, r.gross[p] - sp - cs);
      if (r.gross[p] - sp - cs < 0) r.flags.push('negative' + p);
      r.ins[p] = num(i['ins' + p]); r.cc[p] = num(i['care' + p]); r.med[p] = num(i['med' + p]);
      r.paid[p] = r.ins[p] + r.cc[p] + r.med[p];
    });
    // the parent shown as the non-primary care provider; with substantially equal care, the higher income (FM-040 line 1a)
    var ncp = care === 'O' ? 'Y' : care === 'Y' ? 'O' : (r.line5.Y > r.line5.O ? 'Y' : r.line5.O > r.line5.Y ? 'O' : null);
    r.ncp = ncp;
    r.line6 = 0;
    var ok = ncp ? Math.min(Math.round(num(i['ok' + ncp])), D.maxKids) : 0;
    if (ok > 0) {
      var orow = rowOf(r.line5[ncp]);
      r.other = { kids: ok, row: T[orow.i][0], perChild: cell(orow.i, ok), weekly: cell(orow.i, ok) * ok };
      r.line6 = r.other.weekly * 52;
    }
    var okOther = ncp ? num(i['ok' + (ncp === 'Y' ? 'O' : 'Y')]) : num(i.okY) + num(i.okO);
    if (okOther > 0) r.flags.push('otherKidsNotCounted');
    r.line7 = { Y: r.line5.Y, O: r.line5.O };
    if (ncp) { r.line7[ncp] = Math.max(0, r.line5[ncp] - r.line6); if (r.line5[ncp] - r.line6 < 0) r.flags.push('line6Exceeds'); }
    r.combined = r.line7.Y + r.line7.O;
    // Shares: the paying parent's share as a whole percent (half up), the other parent's the rest, so they add up to 100%.
    // The paying parent is the non-primary care provider, or with substantially equal care the higher income.
    var sharer = care === 'E' ? (r.line7.Y > r.line7.O ? 'Y' : r.line7.O > r.line7.Y ? 'O' : null) : ncp;
    if (r.combined > 0) {
      if (exact) r.share = { Y: r.line7.Y / r.combined, O: r.line7.O / r.combined };
      else if (!sharer) r.share = { Y: 0.5, O: 0.5 };
      else {
        var sp1 = Math.round(100 * r.line7[sharer] / r.combined + 1e-9) / 100;
        r.share = {}; r.share[sharer] = sp1; r.share[sharer === 'Y' ? 'O' : 'Y'] = Math.round((1 - sp1) * 100) / 100;
      }
    } else r.share = null;
    var row = rowOf(r.combined);
    r.row = { income: T[row.i][0], other: row.other !== undefined ? T[row.other][0] : null, tie: !!row.tie, below: !!row.below };
    r.perChild = cell(row.i, k);
    if (row.other !== undefined) r.row.otherPerChild = cell(row.other, k);
    r.above = r.combined > D.top;
    r.line9 = r.perChild * k;
    r.addons = { ins: r.ins.Y + r.ins.O, cc: r.cc.Y + r.cc.O, med: r.med.Y + r.med.O };
    r.addonsTotal = r.addons.ins + r.addons.cc + r.addons.med;
    r.line13 = r.line9 + r.addonsTotal;

    /* Low income (2006(5)(C)) for parent p, on his or her gross income as the statute defines it: after preexisting
       support paid for others (2001(5)(E); worksheet line 5), before the other-children adjustment (line 6).
       kind, the adopted table: 10% below $16,800, its first row (and always below the poverty guideline), and the shaded cells as printed (up to $39,600 for six
       children). statKind, the statute's descriptive sentences read as cut-offs: 10% below the poverty guideline, the
       shaded cells only up to $22,800 a year; shown as the other figure. Both only ever lower support. */
    var low = function (p) {
      var g = r.line5[p], gr = rowOf(g), o = { gross: g, belowFpg: g < r.fpg.amount, cap: D.lowPct * g / 52,
        row: T[gr.i][0], perChild: cell(gr.i, k), shadedRow: shaded(gr.i, k) };
      o.basic = o.perChild * k;
      o.kind = g < D.firstRow || o.belowFpg ? 'ten' : (o.shadedRow ? 'ssr' : null);
      o.statKind = o.belowFpg ? 'ten' : (g <= D.ssrLimit && o.shadedRow ? 'ssr' : null);
      return o;
    };
    // the obligation under one low-income reading: kind 'ten' = the 10% limit, nothing added; 'ssr' = shaded amount plus
    // the paying parent's share of the add-ons, less what he or she pays directly; the lower of that and the full worksheet
    var lowApply = function (kind, L, normal, payer) {
      if (kind === 'ten') return Math.min(normal, L.cap);
      if (kind === 'ssr' && r.share) return Math.min(normal, L.basic + r.share[payer] * r.addonsTotal - r.paid[payer]);
      return normal;
    };

    if (care !== 'E') {
      var cp = ncp === 'Y' ? 'O' : 'Y';
      r.payerRole = ncp; r.cp = cp;
      var L = r.lowInfo = low(ncp);
      if (!r.share) {
        r.normal = 0; r.flags.push('noShares');
      } else {
        r.line14a = r.share[cp] * r.line13;
        r.line14b = r.share[ncp] * r.line13;
        r.credit = r.paid[ncp];
        r.normal = r.line14b - r.credit;
      }
      if (L.kind === 'ssr' && r.share) L.total = L.basic + r.share[ncp] * r.addonsTotal - r.credit;
      var chosen = lowApply(L.kind, L, r.normal, ncp);
      L.applies = chosen < r.normal - 1e-9;
      if (chosen < 0) r.flags.push('negativeResult');
      r.raw = chosen;
      r.amount = roundAmount(chosen, L.belowFpg);
      r.payer = r.amount > 0 ? ncp : null;
      // the statute's sentences read as cut-offs (10% below the poverty guideline; reserve up to $22,800), when they give
      // another amount
      if (L.statKind !== L.kind) {
        var sa = roundAmount(lowApply(L.statKind, L, r.normal, ncp), L.belowFpg);
        if (sa !== r.amount) r.statAlt = { amount: sa, kind: L.statKind };
      }
      // the rule's wording, ch. 351, 7.2: below the guideline the obligation "shall be 10%"
      if (L.kind === 'ten' && L.belowFpg && r.normal < L.cap - 1e-9) {
        var ra = roundAmount(L.cap, true);
        if (ra !== r.amount) r.ruleAlt = { amount: ra };
      }
    } else {
      // Substantially equal care, 2006(5)(D) and (D-1)
      var hip = r.line7.Y > r.line7.O ? 'Y' : r.line7.O > r.line7.Y ? 'O' : null;
      r.hip = hip;
      if (hip && ncp && hip !== ncp) r.flags.push('hipSwap');
      if (!r.share) {
        r.amount = 0; r.payer = null; r.flags.push('noShares');
      } else if (!hip) {
        // (D): equal incomes, no parental support obligation; the add-ons are shared equally (each parent's half of what
        // the other pays: our reading)
        r.line20 = 0;
        var t = r.share.Y * r.paid.O - r.share.O * r.paid.Y;
        r.line21 = t;
        r.amount = roundAmount(Math.abs(t), false);
        r.payer = r.amount > 0 ? (t > 0 ? 'Y' : 'O') : null;
      } else {
        var lip = hip === 'Y' ? 'O' : 'Y';
        r.lip = lip;
        var L2 = r.lowInfo = low(hip);
        r.line15plain = r.share[hip] * r.line9;                 // (3)(b) the payor's share of the basic entitlement
        // (3)(b) is "the presumptive parental support obligation ... under the support guidelines as though the other party
        // provided primary residential care", so the low-income rule applies to it (our reading), on the basic entitlement only
        var capOf = function (kind) { return kind === 'ten' ? L2.cap : kind === 'ssr' ? L2.basic : Infinity; };
        r.line15 = Math.min(r.line15plain, capOf(L2.kind));
        r.line16 = r.line9 * D.enhanced;                        // (1) enhanced support entitlement
        r.line17 = r.share[lip] * r.line16;                     // (2) each parent's share of it
        r.line18 = r.share[hip] * r.line16;
        r.line19 = r.line18 - r.line17;                         // (3)(a) the difference
        r.line20 = Math.min(r.line15, r.line19);                // the lower
        r.line21 = -r.share[lip] * r.paid[hip] + r.share[hip] * r.paid[lip];   // (4) add-ons by income (our reading)
        r.line22 = r.line20 + r.line21;
        if (r.line22 < 0) r.flags.push('negativeResult');
        r.raw = r.line22;
        r.amount = roundAmount(r.line22, L2.belowFpg);
        r.payer = r.amount > 0 ? hip : null;
        if (r.line15 < r.line15plain - 1e-9) {
          var alt = roundAmount(Math.min(r.line15plain, r.line19) + r.line21, L2.belowFpg);
          if (alt !== r.amount) r.lowAlt = { line15: r.line15plain, amount: alt };
        }
        if (L2.statKind !== L2.kind) {
          var sa2 = roundAmount(Math.min(r.line15plain, capOf(L2.statKind), r.line19) + r.line21, L2.belowFpg);
          if (sa2 !== r.amount) r.statAlt = { amount: Math.max(0, sa2), kind: L2.statKind };
        }
      }
    }
    r.monthly = r.amount * 52 / 12;
    return r;
  }

  function calc(i) {
    var r = core(i, false);
    if (!r.error) {
      var e = core(i, true);
      if (e.amount !== r.amount || e.payer !== r.payer) r.exactAlt = { amount: e.amount, payer: e.payer };
    }
    return r;
  }

  // Tests only: run fn with another table (the table in force before February 13, 2023, for the worked examples printed on
  // it), with no shaded cells and no first-row limit, then put the current table back.
  function withTable(rows, fn) {
    var keep = [T, LAST, D.lastShaded, D.firstRow];
    T = rows; LAST = rows.length - 1; D.lastShaded = [0, 0, 0, 0, 0, 0]; D.firstRow = 0;
    try { return fn(); } finally { T = keep[0]; LAST = keep[1]; D.lastShaded = keep[2]; D.firstRow = keep[3]; }
  }

  var api = { calc: calc, rowOf: rowOf, fpgFor: fpgFor, roundAmount: roundAmount, withTable: withTable, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).me = api;
})(this);
