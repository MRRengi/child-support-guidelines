/* Delaware child support: the Delaware Child Support Formula (the Melson Formula), Family Court Civil Rules 500-510 (as
   amended effective February 1, 2023), with the allowances in force from February 1, 2026 (Form 509 worksheet and Form
   509i instructions, Rev. 2/26). "Y" is you, "O" the other parent; monthly amounts, Lines 1-25 of Form 509. Works in the
   browser and in node.
   Read exactly from the Rules and the 2026 forms:
     - Line 1 gross income (wages, self-employment, other taxable income) plus nontaxable income; Line 2 adds 25% of the
       nontaxable income (Rule 501(n)); Line 3 subtracts 7% of documented self-employment income, only to the extent
       that wages plus self-employment income are within the Social Security wage base, $15,375 a month in 2026
       (Rule 502(b)(2)); income taxes are not deducted (502(b)(1));
     - Line 4 deductions (502(c)): mandatory retirement contributions in full and voluntary ones up to 5% of gross income
       including the mandatory; union dues, disability insurance, court-ordered alimony paid, health insurance not
       covering these children, employer-required expenses;
     - Line 5 the $1,600 self-support allowance (502(d)); Line 6 = Lines 1 + 2 - 3 - 4 - 5, not below 0; Line 8 = Line 6
       x 70% if the parent supports other children (502(e)), else 100%;
     - Line 9 each parent's share of the combined Line 8 (503(a)); Lines 10-11 the primary support allowance for the
       children living in each home, $420 a child plus $380 a home, a child in shared placement counting as one half
       in each home ($590 for one half) (503(b)(1), 503(d)); Line 12 child care, private school or other primary
       expenses, and 75% of health insurance premiums covering these children (50% if the parent supports other
       children) (503(b)(3)); Line 14 = share x total need;
     - Lines 15-18 SOLA (Rule 504): Line 8 minus Line 14, not below 0; when a parent's Line 15 is over $16,000 (ten times
       the allowance), 30% of the combined excess comes off each parent's Line 15; times 12% / 17% / 21% / +2% for the
       number of children; the combined SOLA divided by the number of children (Line 18B);
     - Line 19 = Line 14 + Line 18A; Line 20 retains the allowance and the per-child SOLA for the children in the
       parent's own home; Line 21 the parent's own primary expenses; Line 22 the parenting time adjustment, 10% (80-124
       overnights) or 30% (125-163) of the other parent's Line 20 (Rule 505(c)); Line 23 self-support protection, at
       most 50% of Line 8, or 35% with children in three or more households (506(b)); Line 24 = Line 19 - 20 - 21 - 22,
       not more than Line 23, not below 0;
     - minimum orders $160 for one child and $240 for two or more, not when the children are in shared or split
       placement, and possibly less for a disabled parent with income under the allowance (506(a)); the minimum stands
       even above the 50% limit ("Except incident to subsection (a)", 506(b));
     - shared placement (164 or more overnights in each home): no payment when the net amount is under $50 (503(d)(5));
     - Line 25 each parent's share of uncovered medical costs: the Line 9 share rounded to a multiple of 10% toward 50%,
       between 10% and 90% (507(b)(2)).
   "All values should be rounded to the nearest whole number" (502(a)): we round each line the way the Family Court's
   Excel calculator does (it rounds each input to the dollar, Line 9 to a whole percent, and each later line
   to the dollar, half up, after the line's own multiplication; Line 3 is kept to the cent until Line 8). Where the
   workbook departs from the Rules we follow the Rules: the minimum order (the workbook only flags it), the 5% limit on
   voluntary retirement contributions (it only flags) and the wage base for Line 3 (it measures it against the wrong
   cells). All arithmetic is in whole numbers (cents or halves), so there are no floating point surprises. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-de.js') : root.SKData.de;
  var P = ['Y', 'O'];

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function dollars(v) { return Math.floor(num(v) + 0.5); }                 // whole dollars, half up (the workbook's ROUND(...,0))
  // round(a * pct / 100) half up, a and pct whole numbers >= 0
  function pctOf(a, pct) { return Math.floor((2 * a * pct + 100) / 200); }
  function solaPct(k) { return k <= 0 ? 0 : k <= 3 ? D.sola[k - 1] : D.sola[2] + D.solaAdd * (k - 3); }
  function allowance(h) { return h <= 0 ? 0 : h * D.perHalf + D.perHousehold; }   // h = children in halves
  function band(n) { return n >= D.sharedNights ? 'shared' : n >= D.pta30From ? 30 : n > D.pta10From - 1 ? 10 : 0; }
  function cashMedical(pct) {                                              // Line 25, Rule 507(b)(2)
    var r = pct < 50 ? Math.ceil(pct / 10) * 10 : Math.floor(pct / 10) * 10;
    return Math.min(90, Math.max(10, r));
  }

  /* The worksheet, Lines 1-24, for a given placement. L = { h: {Y, O} children in halves in each home, k: number of
     children, pta: {Y: [n10, n30], O: [...]} children the parent has 80-124 / 125-163 overnights with }. */
  function worksheet(i, L) {
    var r = { flags: [], k: L.k, h: L.h };
    P.forEach(function (p) {
      var inc = dollars(i['inc' + p]), nt = dollars(i['nt' + p]), se = Math.min(dollars(i['se' + p]), inc);
      var line1 = inc + nt, line2 = pctOf(nt, D.nontaxPct);
      var seBaseLeft = Math.max(0, D.seBase - (inc - se));            // wages = gross income other than self-employment
      var seCounted = Math.min(se, seBaseLeft);
      var line3c = D.seRate * seCounted;                               // cents
      var penM = dollars(i['penM' + p]), penV = dollars(i['penV' + p]);
      var penCap = pctOf(line1, D.pensionCapPct);
      var penVok = Math.min(penV, Math.max(0, penCap - penM));
      var line4 = penM + penVok + dollars(i['ded' + p]);
      var line6c = Math.max(0, 100 * (line1 + line2 - line4 - D.ssa) - line3c);
      var f = i['ok' + p] ? D.otherKidsPct : 100;
      var line8 = Math.floor((2 * line6c * f + 10000) / 20000);
      r[p] = { inc: inc, nt: nt, se: se, seCounted: seCounted, line1: line1, line2: line2, line3: line3c / 100, penM: penM, penV: penV,
        penCap: penCap, penVok: penVok, ded: dollars(i['ded' + p]), line4: line4, line5: D.ssa, line6: line6c / 100, line7: f, line8: line8,
        care: dollars(i['care' + p]), school: dollars(i['school' + p]), insPaid: dollars(i['ins' + p]), hh: !!i['hh' + p], ok: !!i['ok' + p] };
      if (se > seBaseLeft) r.flags.push('seBase' + p);
      if (penV > penVok) r.flags.push('penCap' + p);
      if (100 * (line1 + line2 - line4) - line3c < 100 * D.ssa) r.flags.push('belowSSA' + p);
    });
    r.total8 = r.Y.line8 + r.O.line8;
    P.forEach(function (p) {
      var x = r[p];
      x.line9 = r.total8 === 0 ? 0 : Math.floor((200 * x.line8 + r.total8) / (2 * r.total8));
      x.line10h = L.h[p];
      x.line11 = allowance(L.h[p]);
      x.line12c = pctOf(x.insPaid, x.ok ? D.insPctOther : D.insPct);
      x.line13 = x.line11 + x.care + x.school + x.line12c;
    });
    r.total13 = r.Y.line13 + r.O.line13;
    P.forEach(function (p) {
      var x = r[p];
      x.line14 = L.exact && r.total8 ? Math.floor((2 * r.total13 * x.line8 + r.total8) / (2 * r.total8)) : pctOf(r.total13, x.line9);
      x.line15 = Math.max(0, x.line8 - x.line14);
      x.line16a = Math.max(0, x.line15 - D.hiaThreshold);
    });
    r.total16a = r.Y.line16a + r.O.line16a;
    r.line16b = Math.floor((2 * r.total16a * D.hiaPct + 100) / 200);
    r.line17 = solaPct(L.k);
    P.forEach(function (p) {
      var x = r[p], base = x.line15 - r.line16b;
      x.line18a = base > 0 ? pctOf(base, r.line17) : 0;
    });
    r.total18a = r.Y.line18a + r.O.line18a;
    r.line18b = L.k ? Math.floor((2 * r.total18a + L.k) / (2 * L.k)) : 0;
    P.forEach(function (p) {
      var x = r[p];
      x.line19 = x.line14 + x.line18a;
      x.line20 = Math.floor((x.line10h * r.line18b + 1) / 2) + x.line11;     // halves x per-child SOLA, half up
      x.line21 = x.care + x.school + x.line12c;
    });
    P.forEach(function (p) {
      var x = r[p], o = r[p === 'Y' ? 'O' : 'Y'], t = (L.pta && L.pta[p]) || [0, 0], hOther = L.h[p === 'Y' ? 'O' : 'Y'];
      var s = t[0] * D.pta10 + t[1] * D.pta30;
      x.line22a = hOther && s ? Math.floor((4 * s + hOther) / (2 * hOther)) : 0;   // average percent, to a whole percent
      x.line22b = pctOf(o.line20, x.line22a);
      x.line23b = x.hh ? D.ssp3 : D.ssp;
      x.line23c = pctOf(x.line8, x.line23b);
      x.line24raw = x.line19 - x.line20 - x.line21 - x.line22b;
      x.line24 = Math.max(0, Math.min(x.line24raw, x.line23c));
      x.ssp = x.line24raw > x.line23c;
      x.line25 = r.total8 === 0 ? 0 : cashMedical(x.line9);
    });
    return r;
  }

  function calc(i) {
    if (i.incY === '' || i.incO === '' || i.incY === undefined || i.incO === undefined || !isFinite(Number(i.incY)) || !isFinite(Number(i.incO))) return { error: 'income', flags: [] };
    var k = Math.min(6, Math.max(1, Math.floor(num(i.kids)) || 1));
    var place = ['O', 'Y', 'shared', 'split'].indexOf(i.place) >= 0 ? i.place : 'O';
    var L = { k: k, h: { Y: 0, O: 0 }, pta: { Y: [0, 0], O: [0, 0] } }, extra = [], nights = null, visitor = null;
    if (i.layout) {                                                          // full control (tests: the workbook's cells)
      var y = i.layout;
      k = L.k = (y.primY || 0) + (y.primO || 0) + (y.shared || 0);
      L.h = { Y: 2 * (y.primY || 0) + (y.shared || 0), O: 2 * (y.primO || 0) + (y.shared || 0) };
      L.pta = { Y: y.ptaY || [0, 0], O: y.ptaO || [0, 0] };
      place = y.shared === k ? 'shared' : (y.primY && y.primO) ? 'split' : y.primY ? 'Y' : y.primO ? 'O' : 'mixed';
      if (y.shared && y.shared !== k) place = 'mixed';
    } else if (place === 'split') {
      var kY = Math.floor(num(i.splitY));
      if (k < 2 || kY < 1 || kY > k - 1) return { error: 'split', flags: [] };
      L.h = { Y: 2 * kY, O: 2 * (k - kY) };
    } else if (place === 'shared') {
      L.h = { Y: k, O: k };
    } else {
      visitor = place === 'O' ? 'Y' : 'O';
      nights = Math.min(num(i.nights), 365);
      var b = band(nights);
      if (b === 'shared') {
        if (365 - nights < D.sharedNights) return { error: 'nights', flags: [], visitor: visitor, nights: nights };
        place = 'shared'; L.h = { Y: k, O: k }; extra.push('autoShared');
      } else {
        L.h[place] = 2 * k;
        if (b) L.pta[visitor] = b === 10 ? [k, 0] : [0, k];
      }
    }
    var r = worksheet(i, L);
    r.flags = r.flags.concat(extra);
    r.place = place; r.nights = nights; r.visitor = place === 'shared' ? null : visitor;
    r.min = k === 1 ? D.min1 : D.min2;
    var net = r.Y.line24 - r.O.line24;
    r.formula = Math.abs(net);
    r.formulaPayer = net > 0 ? 'Y' : net < 0 ? 'O' : null;
    r.amount = r.formula; r.payer = r.formulaPayer;
    if (place === 'O' || place === 'Y') {
      var N = place === 'O' ? 'Y' : 'O', R = place;
      r.nonres = N;
      if (r.formulaPayer === R) {
        // The parent the children live with can truly owe only through child care, school or insurance costs the other
        // parent pays (Line 12 in the other parent's column). Without them, a $1-$2 Line 24 for that parent is left over
        // from rounding the per-child SOLA (Line 18B); the Court's workbook then flags "Minimum Order Implicated".
        var alt = Object.assign({}, i); alt['care' + N] = 0; alt['school' + N] = 0; alt['ins' + N] = 0;
        var genuine = r[N].line21 > 0 && r[R].line24 > worksheet(alt, L)[R].line24;
        if (genuine) r.flags.push('resPays');                              // our reading: no minimum for the other parent then
        else {
          r.flags.push('roundRes'); r.wbRes = r[R].line24;
          r.formula = Math.max(0, r[N].line24 - r[R].line24); r.formulaPayer = r.formula ? N : null;
          r.amount = r.formula; r.payer = r.formulaPayer;
        }
      }
      if (r.flags.indexOf('resPays') < 0 && r.formula < r.min) {
        var actual = r[N].inc + r[N].nt;
        if (i['dis' + N] && actual < D.ssa) r.flags.push('disabledMin');
        else {
          if (i['dis' + N]) r.flags.push('disabledIncome');
          r.amount = r.min; r.payer = N; r.flags.push('min');
        }
      }
    } else if (place === 'shared') {
      if (r.formula > 0 && r.formula < D.deMinimis) { r.amount = 0; r.payer = null; r.flags.push('deMinimis'); }
    } else if (place === 'split') {
      if (r.formula > 0 && r.formula < D.deMinimis) r.flags.push('splitSmall');
      if (r.total8 && r.Y.line9 + r.O.line9 !== 100) {                  // shares rounded separately add to 99% or 101%
        var ex = worksheet(i, Object.assign({}, L, { exact: true })), en = ex.Y.line24 - ex.O.line24;
        var ea = Math.abs(en), ep = en > 0 ? 'Y' : en < 0 ? 'O' : null;
        if (ea !== r.amount || ep !== r.payer) r.exactShares = { amount: ea, payer: ep };
      }
    }
    if (r.payer && r[r.payer].ssp && r.flags.indexOf('min') < 0) r.flags.push('ssp');
    if (r.total16a > 0) r.flags.push('hia');
    return r;
  }

  var api = { calc: calc, worksheet: worksheet, band: band, cashMedical: cashMedical, allowance: allowance, solaPct: solaPct, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).de = api;
})(this);
