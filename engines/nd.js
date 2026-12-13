/* North Dakota child support guidelines: N.D. Admin. Code ch. 75-02-04.1 (as amended effective July 1, 2023; the schedule
   of section 75-02-04.1-10 as amended effective January 1, 2019). "Y" is you, "O" the other parent. All amounts are
   monthly. Works in the browser and in node.

   The guidelines are obligor-only: the amount comes from the schedule for the paying parent's (the obligor's) monthly net
   income and the number of children (-10); the other parent's income matters only where each parent is an obligor
   (split custody, -03; equal residential responsibility, -08.2).

   Net income (-01(6)): gross income less a hypothetical federal income tax (single filer, standard deduction, "tax tables
   for a single individual for the most recent year published by the internal revenue service"), a hypothetical state tax
   of 11% of that federal figure, FICA and Medicare, the part of health insurance premiums for the children, the children's
   continuing medical expenses, required union dues and licence fees, required retirement contributions and required
   employee expenses. A parent may enter gross wages (we work the hypothetical taxes) or net income as the guidelines
   define it. The tax steps follow the North Dakota Department of Health and Human Services' Guidelines Calculator
   workbook (Rates and Schedule 1 sheets): the 2025 IRS figures it carries (standard deduction $15,750; 2025 single
   brackets; Social Security 6.2% to $176,100; Medicare 1.45%, 0.9% more over $200,000), the IRS tax-table method below
   $100,000 of taxable income (the tax on the middle of the $25 or $50 row, rounded to the dollar), each tax rounded to the
   whole dollar a year, net monthly income = annual net / 12 rounded to the dollar (-02(4), -02(6)). Above $100,000 of
   taxable income we use the IRS rate schedule exactly (the IRS tax table ends there; the workbook keeps the midpoint up to
   $103,350, a difference of a few dollars a year). All income is treated as wages.

   Rounding: -02(4) monetary results to the whole dollar (50 cents up); -02(5) the obligor's monthly net income to the
   nearest $100 ($50 up) before the schedule is read, so no row lies between two steps.

   Multiple families (-06, -06.1): for a parent who also supports children living with him or her who are not the other
   parent's, or owes support to other families: (3) hypothetical amounts from the schedule for the children in the home
   and for each family, each on full net income; (4) the amount for this case on net income reduced by the other amounts,
   never below $1 ((4)(c)); (5) the presumed amount is half of (3) + (4). As the Department's workbook does (Schedule C), the
   reduction in (4) starts from the dollar net income (Worksheet line 7), while the (3) amounts are read on the $100 row.
   Read with -02(5) ("In applying the child support guidelines, an obligor's monthly net income ... must be rounded"), the
   net income would be rounded to its $100 row before the reduction; that reading is returned as r.altRowFirst where it
   differs (the court decides). The workbook leaves out the $1 floor of (4)(c); where that changes the figure, the
   workbook's amount is returned as r.calcNoFloor.

   Extended parenting time (-08.1): court-ordered overnights with the obligor over 100 a year: per child, the amount /
   number of children x (365 - .32 x overnights) / 365, totalled. The rule is silent on decimals; as the Department's
   workbook does (Schedule D): the per-child amount to the cent, .32 x overnights to the whole night, the fraction to two
   decimals, each child's adjusted amount cut to the cent, the total rounded to the dollar. Not with equal residential
   responsibility (-08.1(3)).

   Split custody (-03) and equal residential responsibility (-08.2): an obligation for each parent (for the children living
   with the other parent; with equal residential responsibility, for all the children), the lesser subtracted from the
   greater. With split custody, each parent's extended parenting time with the children living with the other parent is
   applied to that parent's amount before the offset (the Department's Informational Communication IC-CO-00-09). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-nd.js') : root.SKData.nd;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function d0(x) { return x < 0 ? -Math.round(-x - 1e-9) : Math.round(x + 1e-9); }            // whole dollars, 50 cents up
  function c2(x) { return Math.round(x * 100 + 1e-7) / 100; }
  function trunc2(x) { return Math.floor(x * 100 + 1e-7) / 100; }
  var other = function (p) { return p === 'Y' ? 'O' : 'Y'; };
  var T = D.tax;

  // -02(5): nearest $100 ($50 up); the schedule starts with "800 or less" and ends with "25000 or more".
  function row(net) {
    var r = Math.floor((num(net) + 50) / 100 + 1e-9) * 100;
    return Math.min(Math.max(r, D.rows[0][0]), D.top);
  }
  function schedule(net, kids) {
    var k = Math.round(num(kids));
    if (k < 1) return { amount: 0, row: row(net), k: 0 };
    var r = row(net), col = Math.min(k, D.maxKids), line = D.rows[(r - D.rows[0][0]) / D.step];
    return { amount: line[col], row: r, k: k, col: col, low: r === D.rows[0][0], top: r === D.top };
  }

  // Hypothetical federal income tax on taxable income (single): IRS tax table below $100,000 (midpoint of the row).
  function bracketTax(x) {
    var owed = 0, lower = 0;
    for (var i = 0; i < T.brackets.length; i++) {
      var up = T.brackets[i][0] === null ? Infinity : T.brackets[i][0];
      if (x <= lower) break;
      owed += (Math.min(x, up) - lower) * T.brackets[i][1];
      lower = up;
    }
    return owed;
  }
  function midpoint(t) {
    if (t <= 0) return 0;
    if (t < 5) return 2.5;
    if (t < 15) return 10;
    if (t < 25) return 20;
    if (t < 3000) return Math.floor(t / 25 + 1e-9) * 25 + 12.5;
    return Math.floor(t / 50 + 1e-9) * 50 + 25;
  }
  function fedTax(taxable) {
    if (taxable <= 0) return 0;
    return d0(bracketTax(taxable < T.tableBelow ? midpoint(taxable) : taxable));
  }
  function fica(w) {
    return d0(Math.min(w, T.ssBase) * T.ssRate + w * T.medRate + Math.max(0, w - T.addlOver) * T.addlRate);
  }

  /* Monthly net income of one parent. q: { inc (monthly), mode 'gross'|'net', ins, med, dues, ret, emp (monthly) } */
  function netIncome(q) {
    var g = num(q.inc), r = { input: g, mode: q.mode === 'gross' ? 'gross' : 'net' };
    if (r.mode === 'net') { r.net = d0(g); return r; }
    var a = g * 12;
    r.annual = a;
    r.taxable = a > 0 ? Math.max(0, a - T.std) : 0;
    r.fed = fedTax(r.taxable);
    r.state = d0(r.fed * T.stateRate);
    r.fica = fica(a);
    r.ded = { ins: num(q.ins), med: num(q.med), dues: num(q.dues), ret: num(q.ret), emp: num(q.emp) };
    var dedYear = (r.ded.ins + r.ded.med + r.ded.dues + r.ded.ret + r.ded.emp) * 12;
    var n = a - r.fed - r.state - r.fica - dedYear;
    if (n < 0) { r.negative = true; n = 0; }
    r.netAnnual = n;
    r.net = d0(n / 12);
    return r;
  }

  /* One parent's obligation for `kids` children of this case, with -06.1 when there are other children.
     mf: { home: children living with this parent who are not the other parent's, fam: [children in each other family] } */
  function obligation(net, kids, mf, ext) {
    var o = { net: net, kids: kids, base: schedule(net, kids) };
    o.amount = o.base.amount;
    var fams = (mf && mf.fam || []).map(function (x) { return Math.round(num(x)); }).filter(function (x) { return x > 0; });
    var home = Math.round(num(mf && mf.home));
    if (kids > 0 && (fams.length || home > 0)) {
      var m = { home: home, fams: fams };
      m.homeCost = home > 0 ? schedule(net, home).amount : 0;                    // -06, on full net income
      m.famAmts = fams.map(function (k) { return schedule(net, k).amount; });   // -06.1(3)
      m.step3 = o.base.amount;
      m.reduced = Math.max(0, net - m.homeCost - m.famAmts.reduce(function (s, x) { return s + x; }, 0));
      m.s4 = schedule(m.reduced, kids);
      m.step4 = Math.max(1, m.s4.amount);                                         // (4)(c) "less than one dollar ... one dollar"
      m.amount = d0((m.step3 + m.step4) / 2);                                     // (5)(a)
      var noFloor = d0((m.step3 + m.s4.amount) / 2);
      if (noFloor !== m.amount) m.calcNoFloor = noFloor;
      // The other reading of -02(5): net income rounded to its $100 row before the (4)(a) reduction.
      var alt = Math.max(0, row(net) - m.homeCost - m.famAmts.reduce(function (s, x) { return s + x; }, 0));
      var altAmt = d0((m.step3 + Math.max(1, schedule(alt, kids).amount)) / 2);
      if (altAmt !== m.amount) { m.altRowFirst = altAmt; m.altReduced = alt; }
      o.mf = m;
      o.amount = m.amount;
    }
    if (ext && kids > 0) {
      var n = Math.round(num(ext.nights));
      if (n > D.ext.over) {
        var e = { nights: n, before: o.amount };
        e.perChild = c2(o.amount / kids);                                      // (2)(b)
        e.nightsX = d0(n * D.ext.factor);                                       // (2)(c), whole nights as the workbook
        e.frac = Math.round((D.ext.days - e.nightsX) / D.ext.days * 100 + 1e-9) / 100;   // (2)(d), two decimals
        e.each = trunc2(e.perChild * e.frac);                                   // (2)(e), cut to the cent
        e.exact = o.amount * (D.ext.days - n * D.ext.factor) / D.ext.days;
        e.amount = d0(e.each * kids);                                           // (2)(f)
        o.ext = e;
        o.amount = e.amount;
      }
    }
    return o;
  }
  // The same extended parenting time steps applied to another amount (for the alternative figures).
  function extOf(o, a) { return o.ext ? d0(trunc2(c2(a / o.kids) * o.ext.frac) * o.kids) : a; }

  /* i: { incY, incO, mode 'gross'|'net', kids, care 'O' (children live with the other parent) | 'Y' (with you) | 'equal'
          (court-ordered equal residential responsibility) | 'split' (splitY of the children live with you),
          nightsY (care 'O': court-ordered overnights a year with you), nightsO (care 'Y': with the other parent),
          insY/O, medY/O, duesY/O, retY/O, empY/O (gross mode), homeY/O, fam1Y/O, fam2Y/O } */
  function calc(i) {
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    var kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 12);
    var r = { kids: kids, flags: [] };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    var care = ['O', 'Y', 'equal', 'split'].indexOf(i.care) >= 0 ? i.care : 'O';
    var splitY = Math.min(Math.max(Math.round(num(i.splitY)), 0), kids);
    if (care === 'split' && (kids < 2 || splitY === 0 || splitY === kids)) {
      r.flags.push('splitNone'); care = splitY >= kids && splitY > 0 ? 'Y' : 'O';
    }
    r.care = care;
    r.p = {}; r.net = {};
    ['Y', 'O'].forEach(function (p) {
      var q = netIncome({ inc: i['inc' + p], mode: i.mode, ins: i['ins' + p], med: i['med' + p], dues: i['dues' + p], ret: i['ret' + p], emp: i['emp' + p] });
      if (q.negative) r.flags.push('negative' + p);
      r.p[p] = { income: q }; r.net[p] = q.net;
    });
    var mf = function (p) { return { home: i['home' + p], fam: [i['fam1' + p], i['fam2' + p]] }; };
    r.amount = 0; r.payer = null;
    if (care === 'O' || care === 'Y') {
      var ob = other(care);
      var nights = Math.min(Math.round(num(i['nights' + ob])), D.ext.maxNights);
      if (num(i['nights' + ob]) > D.ext.maxNights) r.flags.push('nightsCapped');
      r.obligor = ob;
      r.nights = nights;
      var o = obligation(r.net[ob], kids, mf(ob), { nights: nights });
      r.p[ob].ob = o;
      r.amount = o.amount;
      r.payer = r.amount > 0 ? ob : null;
    } else {
      var count = care === 'equal' ? { Y: kids, O: kids } : { Y: kids - splitY, O: splitY };   // what each parent owes for
      r.split = { Y: splitY, O: kids - splitY };
      ['Y', 'O'].forEach(function (p) {
        var nn = care === 'split' ? Math.min(Math.round(num(i['nights' + p])), D.ext.maxNights) : 0;
        if (care === 'split' && num(i['nights' + p]) > D.ext.maxNights) r.flags.push('nightsCapped');
        r.p[p].ob = obligation(r.net[p], count[p], mf(p), care === 'split' ? { nights: nn } : null);
      });
      var aY = r.p.Y.ob.amount, aO = r.p.O.ob.amount;
      r.offset = { Y: aY, O: aO };
      r.obligor = aY > aO ? 'Y' : aO > aY ? 'O' : null;
      r.amount = Math.abs(aY - aO);
      r.payer = r.amount > 0 ? r.obligor : null;
    }
    // Alternative figures: the workbook's (no $1 floor of -06.1(4)(c)) and the row-first reading of -02(5).
    var pick = function (key) {
      var any = ['Y', 'O'].some(function (p) { var o = r.p[p].ob; return o && o.mf && o.mf[key] !== undefined; });
      if (!any) return undefined;
      var one = function (p) {
        var o = r.p[p].ob; if (!o) return 0;
        var a = o.mf && o.mf[key] !== undefined ? o.mf[key] : (o.mf ? o.mf.amount : o.base.amount);
        return extOf(o, a);
      };
      var v, payer;
      if (care === 'O' || care === 'Y') { v = one(r.obligor); payer = v > 0 ? r.obligor : null; }
      else { var dd = one('Y') - one('O'); v = Math.abs(dd); payer = dd > 0 ? 'Y' : dd < 0 ? 'O' : null; }
      return v === r.amount && payer === r.payer ? undefined : { amount: v, payer: payer };
    };
    var nf = pick('calcNoFloor'); if (nf !== undefined) { r.calcNoFloor = nf.amount; r.calcNoFloorPayer = nf.payer; }
    var rf = pick('altRowFirst'); if (rf !== undefined) { r.altRowFirst = rf.amount; r.altRowFirstPayer = rf.payer; }
    return r;
  }

  var api = { calc: calc, schedule: schedule, row: row, netIncome: netIncome, obligation: obligation, fedTax: fedTax, fica: fica, data: D };
  if (isNode) module.exports = api;
  else ((root.SKCalc = root.SKCalc || {}).states = root.SKCalc.states || {}).nd = api;
})(this);
