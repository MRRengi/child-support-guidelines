/* District of Columbia child support guideline: D.C. Code § 16-916.01 with the Schedule of Basic Child Support Obligations
   (Appendix I, D.C. Law 16-138, in effect since April 1, 2007; last amended by D.C. Law 21-107, 2016) and the self-support
   reserve published in the D.C. Register (Vol 72/11): $20,815 a year from April 1, 2025. "Y" is you, "O" the other parent.
   The guideline works with yearly amounts; the page may enter monthly amounts (x 12). Works in the browser and in node.

   Steps (Worksheet A, sole custody; Worksheet B, shared):
     (d) adjusted gross income = gross income (+ SSDI derivative benefits paid to the children through the parent, (d)(9))
         - 1/2 of self-employment Social Security and Medicare tax - alimony paid to the other parent + alimony received
         - support paid under other orders - 75% of the schedule amount for the parent's other children at home (using only
           that parent's income);
     (f) schedule row at the combined income, "rounded up to the next higher amount"; each parent's share; the parent the
         child does not live with pays his or her share; (i)-(k) health insurance, extraordinary medical and child care
         costs paid by either parent are shared by income, and what the paying parent paid is credited (Worksheet A line 9);
     (n) the obligation with the additions is not more than 35% of the paying parent's adjusted gross income; (l) SSDI is
         then subtracted (our reading of the order; the other order is returned as r.altSsdiFirst); a benefit at least as
         large as the obligation sets the order at $0, with no $75 presumption (as the OAG calculator shows, run R50);
     (m) low-income adjustment, last: income above the reserve; under $900 a year, (g) applies: a presumption of $75 a
         month, which the court can lower to $0 or raise; otherwise the lesser of the obligation and the income above the
         reserve;
     (q) shared custody (35% or more of the time with each parent): schedule x 1.5, each parent's share times the other
         parent's time, the difference; not more than the sole custody amount (q)(1)(G);
     (h) above $240,000 combined: the guideline isn't presumptive; the amount at $240,000 is the least the court orders.
   Conventions where the law is silent, each as the Office of the Attorney General's Guideline Calculator does (56 saved runs,
   tests/dc.test.js): income shares and time shares are whole percents (round half to even); the monthly amount is the yearly
   one / 12 rounded to the dollar (half to even); a sole custody result below $0 after the credit for costs the paying parent
   paid (or after SSDI) is $0; the income for the other-children deduction is the parent's income after the other (d)
   adjustments; a negative adjusted gross income counts as $0 (our convention; the calculator shows the negative figure but
   reaches the same result). Where the calculator departs from the statute, the statute is followed and the calculator's
   figure is returned too: r.calcNoCap (it shows the 35% limit (n) only as a note). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-dc.js') : root.SKData.dc;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function c2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  // Round half to even (the OAG calculator's rounding), with a guard for binary fractions.
  function even(v) {
    var r = Math.round(v * 1e6) / 1e6, f = Math.floor(r);
    if (Math.abs(r - f - 0.5) < 1e-7) return f % 2 === 0 ? f : f + 1;
    return Math.round(r);
  }
  var other = function (p) { return p === 'Y' ? 'O' : 'Y'; };

  // Appendix I: the row at or above the income ("rounded up to the next higher amount"); above $240,000 the top row.
  function schedule(inc, kids) {
    var k = Math.min(Math.max(Math.round(kids) || 1, 1), D.maxKids), rows = D.rows, x = Math.max(0, inc);
    var i = 0;
    while (i < rows.length - 1 && rows[i][0] < x - 1e-9) i++;
    return { k: k, row: rows[i][0], amount: rows[i][k], above: x > D.top + 1e-9, exact: Math.abs(rows[i][0] - x) < 1e-9,
      below: x < D.first - 1e-9 };
  }

  /* i: { annual (true: every amount is yearly; otherwise monthly, x 12), incY/O (gross income), seY/O (Social Security and
          Medicare tax due on self-employment income), alimYO (alimony you pay the other parent), alimOY (alimony the other
          parent pays you), alimRecY/O (alimony received from someone else), csY/O (support paid under other orders),
          kidsHomeY/O (other children living with the parent whom he or she must support), ssdiY/O (SSDI derivative
          benefits paid to the children of this case through the parent), healthY/O (cost of adding the children to health
          insurance), medY/O (extraordinary medical costs), careY/O (child care for work or school), each as paid by that
          parent; kids; care 'O' (the children live with the other parent), 'Y' (with you) or 'shared' (nightsY = days a
          year with you, of 365); exactShares (true: unrounded income shares, for the page's other figure) } */
  function calc(i) {
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    var per = i.annual ? 1 : 12;
    var kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 12);
    var r = { kids: kids, flags: [], ssr: D.ssr.annual, per: per };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    var care = ['Y', 'O', 'shared'].indexOf(i.care) >= 0 ? i.care : 'O';
    r.careAsked = care;
    var daysY = Math.min(Math.max(Math.round(num(i.nightsY)), 0), 365), daysO = 365 - daysY;
    var minDays = Math.ceil(365 * D.sharedPct / 100 - 1e-9);   // 35% of 365 = 127.75: 128 days
    r.days = { Y: daysY, O: daysO, min: minDays };
    if (care === 'shared' && (daysY < minDays || daysO < minDays)) {
      r.flags.push('sharedUnder');
      care = daysY > daysO ? 'Y' : 'O';     // (q)(2): sole custody, with the parent who has the child more
    }
    r.care = care;

    var a = function (k) { return num(i[k]) * per; };
    r.p = {}; r.agi = {};
    var alim = { Y: { paid: a('alimYO'), recOther: a('alimRecY') }, O: { paid: a('alimOY'), recOther: a('alimRecO') } };
    ['Y', 'O'].forEach(function (p) {
      var q = { gross: a('inc' + p), ssdi: a('ssdi' + p), seHalf: a('se' + p) / 2, alimPaid: alim[p].paid,
        alimRec: alim[other(p)].paid + alim[p].recOther, cs: a('cs' + p), kidsHome: Math.min(Math.round(num(i['kidsHome' + p])), 20),
        health: a('health' + p), med: a('med' + p), care: a('care' + p) };
      q.beforeKids = q.gross + q.ssdi - q.seHalf - q.alimPaid + q.alimRec - q.cs;
      q.kidsDed = 0;
      if (q.kidsHome > 0) {
        // (d)(5): the schedule amount for the other children, "using only the income of the parent", times 75%.
        q.kidsRow = schedule(Math.max(0, q.beforeKids), q.kidsHome);
        q.kidsDed = q.kidsRow.amount * D.otherKids;
      }
      var g = q.beforeKids - q.kidsDed;
      if (g < 0) { r.flags.push('negative' + p); q.agiRaw = g; g = 0; }
      q.agi = g; r.agi[p] = g;
      q.paid = q.health + q.med + q.care;
      r.p[p] = q;
    });
    var comb = r.agi.Y + r.agi.O;
    r.combined = comb;
    var S = schedule(comb, kids);
    r.schedule = S;
    if (comb > 0) {
      r.shareExact = { Y: r.agi.Y / comb, O: r.agi.O / comb };
      r.share = i.exactShares ? r.shareExact : { Y: even(r.shareExact.Y * 100) / 100, O: even(r.shareExact.O * 100) / 100 };
    } else r.share = null;
    var sh = r.share || { Y: 0, O: 0 };
    var T = r.p.Y.paid + r.p.O.paid;
    r.expenses = T;
    r.amount = 0; r.payer = null; r.obligor = null;

    function soleOf(ob) {       // Worksheet A lines 5-10 for this paying parent
      var basic = S.amount * sh[ob], add = T * sh[ob], line10 = basic + add - r.p[ob].paid;
      return { basic: basic, add: add, credit: r.p[ob].paid, line8: basic + add, line10: line10 };
    }

    var obl;
    if (care === 'Y' || care === 'O') {
      var ob = other(care);
      r.obligor = ob;
      r.sole = soleOf(ob);
      obl = r.sole.line10;
      if (obl < 0) { r.flags.push('creditOver'); r.creditOver = -obl; obl = 0; }
    } else {
      var adj = S.amount * D.sharedMult;
      var t = { Y: even(daysY / 365 * 100) / 100, O: even(daysO / 365 * 100) / 100 };
      var part = { Y: adj * sh.Y, O: adj * sh.O };
      var kept = { Y: part.Y * t.Y, O: part.O * t.O };
      var owe = { Y: part.Y - kept.Y, O: part.O - kept.O };
      var exShare = { Y: Math.max(0, T * sh.Y - r.p.Y.paid), O: Math.max(0, T * sh.O - r.p.O.paid) };
      var total = { Y: owe.Y + exShare.Y, O: owe.O + exShare.O };   // Worksheet B line 16
      r.shared = { adjusted: adj, time: t, part: part, kept: kept, owe: owe, exShare: exShare, total: total };
      var sp = total.Y > total.O + 1e-9 ? 'Y' : (total.O > total.Y + 1e-9 ? 'O' : null);
      r.obligor = sp;
      obl = sp ? total[sp] - total[other(sp)] : 0;
      r.shared.diff = obl;
      if (sp) {
        // (q)(1)(G): not more than this parent's amount if the other parent had sole custody.
        var so = soleOf(sp);
        r.shared.soleCap = Math.max(0, so.line10);
        if (obl > r.shared.soleCap + 1e-9) { r.flags.push('sharedCap'); obl = r.shared.soleCap; }
      }
    }
    var ob2 = r.obligor;
    r.pre = obl;                                  // the (f)/(q) obligation with the additions
    if (ob2) {
      var ssdi = r.p[ob2].ssdi, cap = D.cap * r.agi[ob2], avail = r.agi[ob2] - D.ssr.annual;
      r.cap35 = cap; r.avail = avail;
      // (n), (l) and (m) from the (f)-(k) obligation. order: 'capFirst' (headline: (n) limits "the child support obligation,
      // including additions for health insurance premiums, extraordinary medical expenses, and child care expenses", and
      // (l)(1) then subtracts the benefit from that obligation to set "the order"), 'ssdiFirst' (the other reading),
      // 'noCap' (the OAG calculator, which only notes the 35% limit).
      var tail = function (order) {
        var o = { flags: [] }, x = obl;
        var doCap = function () { if (x > cap + 1e-9) { o.flags.push('cap35'); x = cap; } };
        var doSsdi = function () {
          if (ssdi > 0) {
            o.ssdiCredit = Math.min(ssdi, x);
            if (ssdi >= x - 1e-9) o.ssdiOver = true;   // (l)(1): "greater than the child support obligation ... set at zero"
            x = Math.max(0, x - ssdi);
          }
        };
        if (order === 'capFirst') { doCap(); o.afterCap = x; doSsdi(); }
        else { doSsdi(); if (order === 'ssdiFirst') doCap(); o.afterCap = x; }
        o.beforeLow = x;
        if (o.ssdiOver) { o.yearly = 0; o.monthly = 0; return o; }   // the order is $0: no $75 presumption (OAG run R50)
        if (avail < D.minAvail) {
          // (m)(2) -> (g): presumption of $75 a month, rebuttable down to $0 or up.
          o.low = 'g'; o.formulaMonthly = c2(x / 12); o.yearly = D.minMonthly * 12; o.monthly = D.minMonthly;
        } else {
          if (avail < x - 1e-9) { o.low = 'm'; o.lowFrom = x; x = avail; }
          o.yearly = x; o.monthly = even(x / 12);
        }
        return o;
      };
      var h = tail('capFirst');
      r.flags = r.flags.concat(h.flags);
      if (h.ssdiOver) r.flags.push('ssdiOver');
      if (ssdi > 0) r.ssdiCredit = h.ssdiCredit;
      r.afterCap = h.afterCap; r.beforeLow = h.beforeLow;
      r.low = h.low; r.formulaMonthly = h.formulaMonthly; r.lowFrom = h.lowFrom;
      r.yearly = h.yearly; r.monthly = h.monthly;
      if (h.flags.indexOf('cap35') >= 0 && ssdi > 0) {
        var alt = tail('ssdiFirst');
        if (alt.monthly !== r.monthly) r.altSsdiFirst = alt.monthly;
      }
      var nc = tail('noCap');
      if (obl > cap + 1e-9 && nc.monthly !== r.monthly) r.calcNoCap = nc.monthly;
    } else { r.yearly = 0; r.monthly = 0; }
    if (r.calcNoCap !== undefined && r.calcNoCap === r.monthly) delete r.calcNoCap;
    if (S.above) r.flags.push('above');
    r.amount = r.monthly;
    r.payer = r.amount > 0 ? ob2 : null;
    return r;
  }

  var api = { calc: calc, schedule: schedule, even: even, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).dc = api;
})(this);
