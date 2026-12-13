/* Wyoming presumptive child support: W.S. 20-2-303 (net income) and 20-2-304, with the tables of 20-2-304(a) as amended by
   Laws 2023, ch. 14 (effective July 1, 2023) and subsections (c) shared custody, (d) split custody and (f) self-support
   reserve as amended by Laws 2018, ch. 42. "Y" is you, "O" the other parent. All amounts are monthly. Works in the browser
   and in node.

   Net income (20-2-303(a)(iii)): income less personal income taxes, social security deductions, the cost of dependent
   health care coverage for all dependent children, actual payments under preexisting support orders for other children,
   other court-ordered support currently paid and mandatory pension deductions. Wyoming has no state income tax. The parent
   may enter income after income taxes, Social Security and Medicare, or gross income, from which we estimate them (our
   convention; the statute counts the taxes actually owed): 2026 federal income tax with the standard deduction, the parent
   the children live with (with shared custody, the parent with more nights; with split custody, each parent for the
   children with him or her) filing head of household and claiming those children for the child tax credit (the part that
   reduces tax, no refundable credits), the other parent single with no dependents; Social Security and Medicare on all
   income as wages (calc.js); each tax rounded to the cent a month.

   Conventions where the statute is silent, each as the Department of Family Services' online calculator does (its runs
   are in sources/wyoming/official-calculator-runs/ and tests/wy.test.js):
     - the table line is the one at or below the combined net income; below $1,000 the first line's formula (the line's
       percentage of the income); the table amount is kept to the cent;
     - income shares are not rounded;
     - shared custody: each parent's percentage of time is overnights / 365, rounded to two decimals of a percent; each
       parent's share of the 150% amount and each theoretical obligation are rounded to the cent before the difference;
     - split custody: the per-child amount and the obligations are not rounded; the difference is rounded to the cent;
     - the self-support reserve limits the parent who pays (W.S. 20-2-304(f) "obligor"; DIVCP 13 line 16 "the obligor or
       parent paying support") in all three formulas (DIVCP 13 Table D), down to $0 (the statute has no minimum order).
   Where the calculator departs from the statute, the statute is followed and the calculator's figure is returned too:
   r.calcCap (it caps a shared-custody amount owed by "Parent Two" at that parent's basic-formula share) and r.calcNoReserve
   (it applies the reserve only to "Parent Two", so a payer entered as "Parent One" gets no reserve in shared or split
   custody). The reserve figure, $1,330.00, is the one the Judicial Branch publishes as of January 13, 2026 (self-help
   forms page), equal to the 2026 poverty guideline for one person / 12. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-wy.js') : root.SKData.wy;
  var C = isNode ? require('./calc.js') : root.SKCalc;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function c2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  var other = function (p) { return p === 'Y' ? 'O' : 'Y'; };

  // W.S. 20-2-304(a): the line at or below the combined net income; amount = base + marginal % of the excess.
  function table(inc, kids) {
    var k = Math.min(Math.max(Math.round(kids) || 1, 1), D.maxTable), rows = D.rows[k], x = Math.max(0, inc), i = 0;
    for (var j = 0; j < rows.length; j++) if (x >= rows[j][0] - 1e-9) i = j;
    var r = rows[i];
    return { k: k, line: r[0], pct: r[1], base: r[2], marg: r[3], below: x < rows[0][0], top: i === rows.length - 1,
      amount: c2(r[2] + r[3] / 100 * (x - r[0])) };
  }

  // Gross -> after income taxes, Social Security and Medicare (see the header).
  function taxes(gross, status, kidsClaimed) {
    var a = num(gross) * 12;
    var fed = Math.max(0, C.federalIncomeTax(a, status, kidsClaimed, 2026, false));
    return { fed: c2(fed / 12), fica: c2(C.payrollTax(a) / 12), status: status, claimed: kidsClaimed };
  }

  /* i: { incY, incO (monthly), incomeMode 'gross' | 'net' (net: after income taxes, Social Security and Medicare),
          kids (children this order is for), care 'O' (the children live with the other parent), 'Y' (with you),
          'shared' (nightsY = overnights a year with you, of 365) or 'split' (splitY = children living with you),
          contrib (both parents contribute substantially to the children's expenses besides support; shared only),
          healthY/O (cost of health coverage for all dependent children), priorY/O (support paid under preexisting orders
          for other children), courtY/O (other court-ordered support currently paid), penY/O (mandatory pension) } */
  function calc(i) {
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    var kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 12);
    var r = { kids: kids, flags: [], ssr: D.ssr };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    var care = ['Y', 'O', 'shared', 'split'].indexOf(i.care) >= 0 ? i.care : 'O';
    r.careAsked = care;
    var nightsY = Math.min(Math.max(Math.round(num(i.nightsY)), 0), D.yearNights), nightsO = D.yearNights - nightsY;
    var splitY = Math.min(Math.max(Math.round(num(i.splitY)), 0), kids);
    var contrib = i.contrib === undefined ? true : !!i.contrib;
    var minN = Math.floor(D.yearNights * D.sharedOver / 100) + 1;   // "more than 25%": 92 of 365
    r.nights = { Y: nightsY, O: nightsO, min: minN };
    if (care === 'split' && (kids < 2 || splitY === 0 || splitY === kids)) {
      r.flags.push('splitNone'); care = splitY >= kids && kids >= 1 && splitY > 0 ? 'Y' : 'O';
    }
    if (care === 'shared') {
      var each = nightsY >= minN && nightsO >= minN;
      if (!each || !contrib) {
        r.flags.push(!each ? 'sharedUnder' : 'sharedNoContrib');
        care = nightsY > nightsO ? 'Y' : 'O';   // basic formula, with the parent who has the children more as custodian
      }
    }
    r.care = care;
    r.split = { Y: care === 'split' ? splitY : 0, O: care === 'split' ? kids - splitY : 0 };

    // Who claims the children in the tax estimate.
    var claim = { Y: 0, O: 0 };
    if (care === 'Y' || care === 'O') claim[care] = kids;
    else if (care === 'shared') claim[nightsY > nightsO ? 'Y' : 'O'] = kids;
    else { claim.Y = r.split.Y; claim.O = r.split.O; }

    r.p = {}; r.net = {};
    ['Y', 'O'].forEach(function (p) {
      var g = num(i['inc' + p]), q = { input: g };
      if (i.incomeMode === 'gross') {
        q.tax = taxes(g, claim[p] > 0 ? 'hoh' : 'single', claim[p]);
        q.afterTax = c2(g - q.tax.fed - q.tax.fica);
      } else q.afterTax = c2(g);
      q.health = num(i['health' + p]); q.prior = num(i['prior' + p]); q.court = num(i['court' + p]); q.pen = num(i['pen' + p]);
      var n = c2(q.afterTax - q.health - q.prior - q.court - q.pen);
      if (n < 0) { r.flags.push('negative' + p); n = 0; }
      q.net = n; r.net[p] = n; r.p[p] = q;
    });
    var comb = c2(r.net.Y + r.net.O);
    r.combined = comb;
    r.share = comb > 0 ? { Y: r.net.Y / comb, O: r.net.O / comb } : null;
    var T = table(comb, kids);
    r.table = T;
    r.amount = 0; r.payer = null;

    function reserve(payer, amt) {
      var room = c2(r.net[payer] - D.ssr);
      r.reserveRoom = room;
      if (room < amt - 1e-9) { r.reserve = true; return Math.max(0, room); }
      return amt;
    }

    if (care === 'Y' || care === 'O') {
      var ob = other(care);
      r.obligor = ob;
      r.basic = { share: r.share ? c2(T.amount * r.share[ob]) : 0 };
      r.pre = r.basic.share;
      r.amount = reserve(ob, r.basic.share);
      r.payer = r.amount > 0 ? ob : null;
    } else if (care === 'shared') {
      var pY = Math.round(nightsY / D.yearNights * 10000 + 1e-9) / 10000, pO = Math.round(nightsO / D.yearNights * 10000 + 1e-9) / 10000;
      var S = c2(T.amount * D.sharedMultiplier);
      var part = { Y: r.share ? c2(S * r.share.Y) : 0, O: r.share ? c2(S * r.share.O) : 0 };
      var th = { Y: c2(part.Y * pO), O: c2(part.O * pY) };
      r.shared = { pct: { Y: pY, O: pO }, total: S, part: part, th: th };
      var sp = th.Y > th.O ? 'Y' : (th.O > th.Y ? 'O' : null);
      r.obligor = sp;
      r.pre = sp ? c2(th[sp] - th[other(sp)]) : 0;
      r.amount = sp ? reserve(sp, r.pre) : 0;
      r.payer = r.amount > 0 ? sp : null;
      if (sp && r.share) {
        // The DFS calculator's cap: not more than the paying parent's basic-formula share (after the reserve).
        var bs = c2(T.amount * r.share[sp]), bsr = Math.min(bs, Math.max(0, c2(r.net[sp] - D.ssr)));
        r.basicShareOfPayer = bs;
        if (r.amount > bsr + 1e-9) r.calcCap = bsr;
      }
    } else {
      var per = T.amount / kids;
      var ob2 = { Y: r.share ? r.share.Y * r.split.O * per : 0, O: r.share ? r.share.O * r.split.Y * per : 0 };
      r.splitCalc = { perChild: per, ob: ob2 };
      var xp = ob2.Y > ob2.O + 1e-9 ? 'Y' : (ob2.O > ob2.Y + 1e-9 ? 'O' : null);
      r.obligor = xp;
      r.pre = xp ? c2(ob2[xp] - ob2[other(xp)]) : 0;
      r.amount = xp ? reserve(xp, r.pre) : 0;
      r.payer = r.amount > 0 ? xp : null;
    }
    // The DFS calculator applies the reserve only to the parent entered as providing support ("Parent Two"); with the paying
    // parent entered as the parent receiving support it shows the shared or split amount without the reserve (runs R1, R2).
    if (r.reserve && (care === 'shared' || care === 'split')) r.calcNoReserve = r.pre;
    r.amount = c2(r.amount);
    return r;
  }

  var api = { calc: calc, table: table, taxes: taxes, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).wy = api;
})(this);
