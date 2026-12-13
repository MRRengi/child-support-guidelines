/* Rhode Island child support guidelines: Family Court Administrative Order 2023-02 (effective July 1, 2023: the Schedule of
   Basic Child Support Obligations, the report on its use and Exhibits 1-9), with the worksheet instructions of AO 87-02 as
   consolidated in AO 2012-05, AO 2017-01, AO 2018-01 (shared placement) and the Child Support Guideline Worksheet FC-78
   (revised July 2023), under R.I. Gen. Laws 15-5-16.2. "Y" is you, "O" the other parent. Monthly amounts unless named
   weekly. Works in the browser and in node.
   Read exactly from the orders:
     - line 1 gross income; line 2 required deductions: (a) pre-existing child support actually paid, (b) health insurance
       premiums for these children or the medical cash contribution, (c) additional minor dependents: 50% of the schedule
       amount for those children at the combined gross income of both their parents (Exhibit 5), (d) each parent's share of
       the net work-related child care cost (Exhibit 6(b), step H); line 3 adjustments in the court's discretion; line 4
       adjusted gross income (AO 2012-05, IV.B.1-4);
     - line 6: "round the combined adjusted gross income upward to the next highest $50.00 increment" (AO 2023-02, quoting
       AO 87-02 IV(B)(6)); lines 7-10 as the worksheet;
     - medical cash contribution: 5% of the non-custodial parent's gross income when the children are on state medical
       assistance or covered by the custodial parent, then not more than the custodial parent's actual premium; it comes off
       the non-custodial parent's income and the custodial parent deducts the rest of the premium (AO 2012-05, IV.B.12;
       Exhibits 2-4);
     - split placement: AO 2012-05, IV.B.13(b) (Exhibit 7); shared placement (each parent at least 49% of the placement):
       AO 2018-01, the lower obligation subtracted from the higher (Exhibit 8);
     - above $40,000 a month combined: the ratio of combined income to $40,000 times the schedule's top amount (Exhibit 9;
       AO 2012-05, IV.B.17).
   Where the orders are silent, as the Family Court's own exhibits do: income shares to a tenth of a percent, then to a
   whole percent (this fits all of Exhibits 1-8),
   but exact shares above the schedule (Exhibit 9) and the ratio as a whole percent (Exhibit 9, "103%"; AO 2012-05's
   "1.11"); weekly = monthly / 4.3 rounded to the dollar (Exhibits 1-6); line 2d and the split-placement pro rata amounts
   rounded to the dollar (Exhibits 6(a) and 7). Our conventions: the paying parent's share is the one rounded (the higher
   earner's in shared placement), half up, and the other parent gets the rest; line 2d uses the shares of line 1
   gross income; a negative line 4 counts as $0; below the schedule (combined income $1,300 or less) no amount is given:
   AO 2012-05 leaves it to the court, "normally within a range of twenty dollars ($20.00) to fifty dollars ($50.00) monthly". */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ri.js') : root.SKData.ri;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function cnt(v, lo, hi) { v = Math.round(Number(v)); return isFinite(v) ? Math.min(Math.max(v, lo), hi) : lo; }
  function r2(x) { return Math.round(x * 100 + 1e-7) / 100; }
  function dollar(x) { return Math.floor(x + 0.5 + 1e-7); }
  // Share rounding as in the Family Court's Exhibits 1-8: to a tenth of a percent, then to a whole percent, half up both
  // times (Exhibit 5: 45.458% -> 45.5% -> 46%).
  function tenth(x) { return Math.floor(x * 1000 + 0.5 + 1e-9) / 10; }
  function pctHalfUp(x) { return Math.floor(tenth(x) + 0.5 + 1e-9); }   // whole percent

  /* Schedule amount (line 6) for a combined monthly income and number of children. */
  function sched(combined, kids) {
    var k = cnt(kids, 1, D.maxKids), c = Math.max(0, Number(combined) || 0);
    var row = Math.ceil(c / D.step - 1e-9) * D.step;
    if (row < D.first) return { below: true, row: row, kids: k };
    if (c > D.last) {
      var ratio = Math.round(c / D.last * 100 + 1e-9) / 100;
      return { above: true, ratio: ratio, top: D.amt[D.amt.length - 1][k - 1], amount: r2(ratio * D.amt[D.amt.length - 1][k - 1]), kids: k };
    }
    var i = (row - D.first) / D.step;
    return { row: row, kids: k, amount: D.amt[i][k - 1], shaded: row <= D.shadedTo[k - 1] };
  }

  /* Whole-percent shares, the given parent's share rounded (half up) and the other the rest. */
  function shares(a, total, first) {
    if (!(total > 0)) return null;
    var s = {}, other = first === 'Y' ? 'O' : 'Y';
    s[first] = pctHalfUp(a[first] / total) / 100;
    s[other] = Math.round((1 - s[first]) * 100) / 100;
    return s;
  }

  function calc(i) {
    var r = { flags: [] };
    if (i.incY === '' || i.incO === '' || i.incY === undefined || i.incO === undefined || !isFinite(Number(i.incY)) || !isFinite(Number(i.incO))) { r.error = 'income'; return r; }
    var place = ['Y', 'O', 'shared', 'split'].indexOf(i.place) >= 0 ? i.place : 'O';
    r.place = place;
    r.kids = cnt(i.kids, 1, D.maxKids);
    if (place === 'split') {                                     // i.kids: all the children; i.kidsY: those living with you
      if (r.kids < 2) { r.error = 'split'; return r; }
      r.kidsY = cnt(i.kidsY, 1, r.kids - 1); r.kidsO = r.kids - r.kidsY;
    }
    // sole placement: the non-custodial parent (ncp) pays; the children live with the custodial parent (cp)
    var ncp = place === 'O' ? 'Y' : place === 'Y' ? 'O' : null, cp = ncp ? (ncp === 'Y' ? 'O' : 'Y') : null;
    r.ncp = ncp; r.cp = cp;
    r.gross = { Y: num(i.incY), O: num(i.incO) };
    var G = r.gross, gT = G.Y + G.O;
    r.ded = { Y: {}, O: {} };

    // line 2a, 3
    ['Y', 'O'].forEach(function (p) { r.ded[p].ps = num(i['ps' + p]); r.ded[p].adj = num(i['adj' + p]); });

    // line 2c: additional minor dependents (Exhibit 5: 50% of the schedule amount at both parents' combined gross income)
    ['Y', 'O'].forEach(function (p) {
      var n = cnt(i['dep' + p], 0, D.maxKids), d = 0;
      if (n > 0) {
        var s = sched(G[p] + num(i['depInc' + p]), n);
        r.ded[p].depSched = s;
        d = s.below ? 0 : r2(s.amount * D.addlDepPct / 100);
        if (s.below) r.flags.push('depBelow' + p);
      }
      r.ded[p].depN = n; r.ded[p].dep = d;
    });

    // line 2d and line 7: work-related child care, net of the federal credit (split placement: not in the worksheet)
    r.care = place === 'split' ? 0 : num(i.care);
    if (place === 'split' && num(i.care)) r.flags.push('careSplit');
    r.grossShare = gT > 0 ? shares(G, gT, ncp || (G.Y >= G.O ? 'Y' : 'O')) : null;
    ['Y', 'O'].forEach(function (p) { r.ded[p].care = r.care && r.grossShare ? dollar(r.care * r.grossShare[p]) : 0; });
    if (r.care && !r.grossShare) r.flags.push('careNoIncome');

    // line 2b and line 12: health insurance and the medical cash contribution
    var med = ['Y', 'O', 'state'].indexOf(i.medWho) >= 0 ? i.medWho : 'none', cost = num(i.medCost);
    r.med = med; r.medCost = cost; r.cash = 0;
    ['Y', 'O'].forEach(function (p) { r.ded[p].med = 0; });
    if (med === 'Y' || med === 'O') {
      if (ncp && med === cp) {                                   // Exhibit 3: the custodial parent insures
        r.cash = r2(Math.min(G[ncp] * D.cashMedPct / 100, cost));
        r.ded[ncp].med = r.cash; r.ded[cp].med = r2(cost - r.cash);
        if (G[ncp] * D.cashMedPct / 100 > cost) r.flags.push('cashCapped');
      } else r.ded[med].med = cost;                              // Exhibit 4 (or either parent in shared or split placement)
    } else if (med === 'state') {
      if (ncp) { r.cash = r2(G[ncp] * D.cashMedPct / 100); r.ded[ncp].med = r.cash; }   // Exhibit 2
      else r.flags.push('stateNoNcp');
    }

    // split placement, AO 2012-05 IV.B.13(b), steps (b)-(c): pro rata share of the support for all the children
    r.split = null;
    if (place === 'split') {
      var all = sched(gT, r.kids);
      r.split = { all: all };
      if (!all.below) { r.split.Y = dollar(all.amount * r.kidsY / r.kids); r.split.O = dollar(all.amount * r.kidsO / r.kids); }
      else { r.split.Y = 0; r.split.O = 0; }
    }

    // line 4
    r.agi = {};
    ['Y', 'O'].forEach(function (p) {
      var d = r.ded[p];
      d.total = d.ps + d.med + d.dep + d.care + d.adj + (r.split ? r.split[p] : 0);
      r.agi[p] = Math.max(0, G[p] - d.total);
      if (G[p] - d.total < 0) r.flags.push('negative' + p);
    });
    r.combined = r.agi.Y + r.agi.O;

    // line 5
    var first = ncp || (r.agi.Y >= r.agi.O ? 'Y' : 'O');
    r.line6 = place === 'split' ? null : sched(r.combined, r.kids);
    r.exactShares = !!(r.line6 && r.line6.above) || (place === 'split' && r.combined > D.last);
    r.share = r.combined > 0 ? (r.exactShares ? { Y: r.agi.Y / r.combined, O: r.agi.O / r.combined } : shares(r.agi, r.combined, first)) : null;
    r.first = first;
    r.tenth = r.share && !r.exactShares ? tenth(r.agi[first] / r.combined) : null;
    r.halfPct = r.tenth !== null && Math.abs(r.tenth % 1 - 0.5) < 1e-9;      // the half-up step decided the share

    r.amount = null; r.payer = null;
    if (place === 'split') {
      // steps (g)-(i): each parent's share of the support for the children living with the other parent
      r.splitY = sched(r.combined, r.kidsO);        // you owe toward the children living with the other parent
      r.splitO = sched(r.combined, r.kidsY);
      if (r.splitY.below || r.splitO.below || !r.share) { r.below = true; }
      else {
        r.owe = { Y: r2(r.share.Y * r.splitY.amount), O: r2(r.share.O * r.splitO.amount) };
        r.monthly = r2(Math.abs(r.owe.Y - r.owe.O));
        r.payer = r.owe.Y > r.owe.O ? 'Y' : r.owe.O > r.owe.Y ? 'O' : null;
      }
    } else if (r.line6.below || !r.share) {
      r.below = true;
    } else {
      r.line7 = r.care;
      r.line8 = r2(r.line6.amount + r.line7);
      r.line9 = { Y: r2(r.share.Y * r.line8), O: r2(r.share.O * r.line8) };
      if (place === 'shared') {                                  // AO 2018-01, steps 4-6
        r.monthly = r2(Math.abs(r.line9.Y - r.line9.O));
        r.payer = r.line9.Y > r.line9.O ? 'Y' : r.line9.O > r.line9.Y ? 'O' : null;
      } else {
        r.monthly = r.line9[ncp];                                // line 10: the non-custodial parent's line 9
        r.payer = r.monthly > 0 ? ncp : null;
      }
      if (r.halfPct) {                                           // the table-lookup neighbour: the half percent taken down
        var lo = Math.floor(r.tenth) / 100;
        r.alt = { share: lo, monthly: place === 'shared' ? r2(Math.abs(2 * lo - 1) * r.line8) : r2(lo * r.line8) };
      }
      if (r.exactShares) {                                       // above the schedule: the share taken to a whole percent, as Exhibits 1-8 do
        var w = shares(r.agi, r.combined, first);
        var wm = place === 'shared' ? r2(Math.abs(w.Y - w.O) * r.line8) : r2(w[ncp] * r.line8);
        if (Math.abs(wm - r.monthly) >= 0.005) r.altWhole = { share: w[ncp || first], monthly: wm };
      }
    }
    if (r.flags.indexOf('negativeY') >= 0 || r.flags.indexOf('negativeO') >= 0) {
      ['Y', 'O'].forEach(function (p) {                         // child care alone larger than what is left of income
        var d = r.ded[p];
        if (d.care && G[p] - (d.total - d.care) >= 0 && G[p] - d.total < 0) r.flags.push('careExceeds' + p);
      });
    }
    r.belowFirstRow = !r.below && r.line6 && !r.line6.above && r.combined < D.first;   // $1,300.01-$1,349.99: row $1,350
    if (r.below) {
      r.flags.push('below');
      return r;
    }
    if (!(r.monthly > 0)) r.payer = null;
    r.cashPayer = r.cash > 0 ? ncp : null;
    r.weekly = r.monthly / D.weekly;                             // line 10 as a weekly figure (Exhibits 1-6: monthly / 4.3)
    r.line11 = dollar(r.weekly);
    r.line12 = r.cash ? dollar(r.cash / D.weekly) : 0;
    r.line13 = r.line11 + r.line12;
    r.monthlyRounded = dollar(r.monthly);                        // Exhibits 7-8 state shared and split orders per month
    r.amount = r2(r.monthly + r.cash);                           // monthly support plus the medical cash contribution
    if (r.line6 && r.line6.above) r.flags.push('above');
    if (r.line6 && r.line6.shaded) r.flags.push('shaded');
    return r;
  }

  var api = { calc: calc, sched: sched, shares: shares, dollar: dollar, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ri = api;
})(this);
