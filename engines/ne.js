/* Nebraska child support guidelines: Neb. Ct. R. ch. 4, art. 2 (§§ 4-201 to 4-222), Table 1 as amended January 29, 2025, and
   the § 4-218 basic subsistence limitation as amended January 28, 2026 ($1,330, effective January 1, 2026). Worked as on the
   court's worksheets: Worksheet 1 (basic net income and support), Worksheet 2 (split custody), Worksheet 3 (joint physical
   custody), Worksheet 4 (amounts as the number of children falls) and Worksheet 6 (imputed child care tax credit).
   "Y" is you, "O" the other parent. All amounts are monthly. Works in the browser and in node.

   Taxes (§ 4-205(A), "Standard deductions applicable to the number of exemptions provided by law will be used to establish the
   amount of federal and state income taxes"): the parent may enter his or her own figures or the net income itself; otherwise
   we estimate them (our reading of § 4-205(A); there is no official state calculator to follow):
     - federal: 2026 income tax on annual gross income minus the 2026 standard deduction for the filing status (calc.js, IRS
       Rev. Proc. 2025-32); the federal personal exemption is $0; no credits (the rule names only standard deductions and
       exemptions);
     - Nebraska: the 2026 estimated income tax rate schedule on annual gross income minus the 2026 Nebraska standard deduction,
       minus the $176 personal exemption credit for the parent and each child he or she claims, not below $0 (Department of
       Revenue, Form 1040N-ES 2026);
     - Social Security and Medicare (calc.js payrollTax: 6.2% up to $184,500, 1.45%, 0.9% over $200,000), all income as wages;
     - filing status and exemptions: head of household with the children for the parent they live with, single with none for
       the other parent (with joint custody, the parent with more days; split custody, each parent for the children with him or
       her; with joint custody one parent always has more days, 365 being odd); the parent can choose another status and number
       of children claimed;
     - each annual tax is rounded to the cent and divided by 12, rounded to the cent.
   Conventions where the guidelines are silent (stated on the page and next to the result):
     - Table 1 is read at the row at or below the combined income (rows every $50 from $500); below $500, the $500 row;
     - shares (line 6) are not rounded; line amounts are kept to the cent; the final amounts are rounded to the whole dollar
       (§ 4-221 "in all instances");
     - § 4-218 with § 4-209: when the obligor's support, child care and health insurance obligation would leave less than $1,330
       of net income, the support is cut to what leaves $1,330 (support first, then child care); the cut stops at the § 4-209
       minimum (the greater of $50 or 10% of the obligor's net income: "except minimum support may be ordered"), but the
       minimum never raises the amount above what it was before the cut (the Worksheet 1 line 10 amount, or the Worksheet 2 / 3
       difference); the health insurance premium the obligor pays counts toward that obligation and is credited as on line 11;
     - above $20,000 of combined net income, the § 4-203(C) amount "the court may use" ($20,000 amount plus 10-14% of the excess,
       our reading that the 13% and 14% for five and six children are of the excess too) and, separately, the least the
       guidelines allow (the amount at $20,000);
     - child care: the cost the parent receiving support pays, less the Worksheet 6 imputed tax credit, times the obligor's line 6
       share (the most § 4-214 allows); the Worksheet 6 cap for two or more children is $100 as in § 4-214 (Worksheet 6 line 6
       prints $125, its own example uses $100);
     - a negative line 12 (a premium credit larger than the share) gives $0 (our reading). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ne.js') : root.SKData.ne;
  var C = isNode ? require('./calc.js') : root.SKCalc;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function c2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  function d0(x) { var s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) + 0.5 + 1e-9); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  var P = ['Y', 'O'];
  var other = function (p) { return p === 'Y' ? 'O' : 'Y'; };

  // Table 1: the row at or below the combined income (our convention); above $20,000, § 4-203(C).
  function table(inc, kids) {
    var k = kidsCol(kids), T = D.table, x = Math.max(0, inc);
    if (x > D.top) {
      var base = T[T.length - 1][k];
      return { above: true, base: base, extra: c2((x - D.top) * D.aboveRates[k]), amount: c2(base + (x - D.top) * D.aboveRates[k]), row: D.top, kids: k };
    }
    var i = Math.max(0, Math.floor((x - D.first) / D.step + 1e-9));
    if (x < D.first) i = 0;
    var r = T[i], nx = T[i + 1];
    return { amount: r[k], row: r[0], next: nx ? { row: nx[0], amount: nx[k] } : null, exact: x === r[0], below: x < D.first, kids: k };
  }

  function neTax(taxable, status) {
    var b = D.neTax.brackets[status === 'hoh' ? 'hoh' : (status === 'mfs' ? 'mfs' : 'single')], owed = 0, lo = 0, x = Math.max(0, taxable);
    for (var i = 0; i < b.length; i++) {
      var top = b[i][0] === null ? Infinity : b[i][0];
      if (x > lo) owed += (Math.min(x, top) - lo) * b[i][1];
      lo = top;
    }
    return owed;
  }
  // § 4-205(A)-(B) estimate (see the header).
  function taxes(grossMonthly, status, exemptions) {
    var a = num(grossMonthly) * 12;
    var fed = c2(C.federalTax(a - C.STANDARD_DEDUCTION[2026][status], 2026, status));
    var st = c2(Math.max(0, neTax(a - D.neTax.std[status], status) - D.neTax.exemptionCredit * exemptions));
    var fica = c2(C.payrollTax(a));
    return { fed: c2(fed / 12), state: c2(st / 12), fica: c2(fica / 12), annual: { fed: fed, state: st, fica: fica } };
  }

  // § 4-209 minimum and § 4-218 limitation for one obligor (see the header). S: support obligation including his or her
  // share of the premium (line 10); prem: the premium he or she pays (line 11 credit); care: child care share.
  function limit(net, S, prem, care) {
    var o = { min: Math.max(D.minFlat, D.minPct * net), allowed: Math.max(0, net - D.ssr), S: S, care: care };
    o.applies = net - (S + care) < D.ssr - 1e-9;
    if (o.applies) {
      // The cut stops at the § 4-209 minimum but never goes above the amount before the cut (our reading).
      var cut = Math.min(S, o.allowed), floor = Math.min(o.min, S);
      o.S = Math.max(cut, floor);
      if (floor > cut) o.minUsed = true;
      o.care = Math.max(0, Math.min(care, o.allowed - o.S));
    }
    o.minAbove = o.min > o.S + 1e-9 && o.applies;   // the § 4-209 figure is above the amount shown
    o.cash = o.S - prem;
    if (o.cash < 0) { o.negative = true; o.cash = 0; }
    return o;
  }

  // Worksheet 6 and § 4-214: net child care and the obligor's share.
  function childCare(cost, kids, payerGross, share) {
    var k = Math.min(Math.round(num(kids)) || 1, 6), c = { cost: num(cost) };
    if (!c.cost) return null;
    c.threshold = D.careThreshold[k];
    c.atThreshold = payerGross === c.threshold;
    c.creditApplies = payerGross > c.threshold;   // § 4-214 "above"; Worksheet 6 asks "less than" (our reading: the rule)
    var cc = D.careCredit[k === 1 ? 1 : 2];
    c.credit = c.creditApplies ? c2(Math.min(c.cost * cc[0], cc[1])) : 0;
    c.net = c2(c.cost - c.credit);
    c.share = share;
    c.amount = c.net * share;
    return c;
  }

  /* i: { incY, incO (monthly), incomeMode 'gross' | 'net' (net: incY/incO are line 3), kids (1-6), care: 'O' (the children live
          with the other parent), 'Y' (with you), 'joint' (joint physical custody: daysY = days a year with you) or 'split'
          (splitY = children living with you); taxMode 'estimate' | 'enter' with fedY, stateY, ficaY, fedO, stateO, ficaO;
          statusY/statusO 'auto' | 'single' | 'hoh' | 'mfs'; depsY/depsO (children claimed, blank = automatic);
          retMandY/O (mandatory retirement), retVolY/O (voluntary, when no mandatory plan), priorY/O (support previously ordered
          for other children), otherY/O (regular support for other children allowed by the court), ownHealthY/O (the parent's
          own health insurance); premY/premO (the increased cost of health insurance for these children, paid by each parent);
          careCost (child care paid by the parent who receives support) } */
  function calc(i) {
    var kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 6), k = kidsCol(kids);
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    var r = { kids: kids, flags: [], p: {} };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    var care = i.care === 'Y' || i.care === 'joint' || i.care === 'split' ? i.care : 'O';
    r.care = care;
    var daysY = Math.min(Math.max(Math.round(num(i.daysY)), 0), 365), daysO = 365 - daysY;
    var splitY = Math.min(Math.max(Math.round(num(i.splitY)), 0), kids);
    if (care === 'split' && (splitY === 0 || splitY === kids)) { r.flags.push('splitNone'); care = splitY === kids ? 'Y' : 'O'; r.care = care; }
    r.days = { Y: daysY, O: daysO }; r.split = { Y: splitY, O: kids - splitY };

    // Who claims the children for the tax estimate (our convention, see the header).
    var auto = {};
    if (care === 'O' || care === 'Y') { auto[care] = ['hoh', kids]; auto[other(care)] = ['single', 0]; }
    else if (care === 'joint') {
      var more = daysY > daysO ? 'Y' : 'O';   // 365 is odd, so one parent always has more days
      auto[more] = ['hoh', kids]; auto[other(more)] = ['single', 0];
    } else { P.forEach(function (p) { auto[p] = r.split[p] ? ['hoh', r.split[p]] : ['single', 0]; }); }

    P.forEach(function (p) {
      var o = { gross: num(i['inc' + p]) }, st = i['status' + p];
      o.status = st === 'single' || st === 'hoh' || st === 'mfs' ? st : auto[p][0];
      o.deps = blank(i['deps' + p]) ? auto[p][1] : Math.min(Math.round(num(i['deps' + p])), 20);
      if (i.incomeMode === 'net') { o.netEntered = true; o.net = c2(num(i['inc' + p])); o.deduct = 0; r.p[p] = o; return; }
      if (i.taxMode === 'enter') { o.fed = num(i['fed' + p]); o.state = num(i['state' + p]); o.fica = num(i['fica' + p]); o.entered = true; }
      else { var t = taxes(o.gross, o.status, 1 + o.deps); o.fed = t.fed; o.state = t.state; o.fica = t.fica; }
      var mand = num(i['retMand' + p]), vol = num(i['retVol' + p]);
      o.retire = mand > 0 ? mand : Math.min(vol, c2(D.retirePct * o.gross));
      if (!mand && vol > o.retire + 1e-9) o.retireCapped = true;
      o.prior = num(i['prior' + p]); o.otherKids = num(i['other' + p]);
      var oh = num(i['ownHealth' + p]);
      o.ownHealth = Math.min(oh, c2(D.ownHealthPct * o.gross));
      if (oh > o.ownHealth + 1e-9) o.ownHealthCapped = true;
      o.deduct = c2(o.fed + o.state + o.fica + o.retire + o.prior + o.otherKids + o.ownHealth);
      var raw = o.gross - o.deduct;
      o.net = Math.max(0, c2(raw));
      if (raw < 0) r.flags.push('negative' + p);
      r.p[p] = o;
    });
    r.combined = c2(r.p.Y.net + r.p.O.net);
    r.share = r.combined > 0 ? { Y: r.p.Y.net / r.combined, O: r.p.O.net / r.combined } : null;
    r.prem = { Y: num(i.premY), O: num(i.premO) };
    r.t = table(r.combined, k);
    r.above = !!r.t.above;

    var core = function (line7) {
      if (care === 'joint') {
        var mn = Math.min(daysY, daysO);
        var w3 = ws3(r, line7, daysY, daysO);
        if (mn > D.jointOver) { w3.ws = 3; return w3; }
        var nc = daysY < daysO ? 'Y' : 'O';
        var w1 = ws1(r, line7, nc, i.careCost, kids);
        w1.ws = 1; w1.ncp = nc;
        if (mn >= D.jointLo) { w1.alt3 = w3; w1.flags.push('jointDiscretion'); } else w1.flags.push('jointUnder');
        return w1;
      }
      if (care === 'split') { var w2 = ws2(r, line7, kids, splitY); w2.ws = 2; return w2; }
      var w = ws1(r, line7, care === 'Y' ? 'O' : 'Y', i.careCost, kids); w.ws = 1; return w;
    };
    var res = core(r.t.amount);
    for (var key in res) if (key !== 'flags') r[key] = res[key];
    r.flags = r.flags.concat(res.flags);
    if (r.above) { var fl = core(r.t.base); r.floor = fl.amount; r.floorPayer = fl.payer; }

    // Worksheet 4 (§ 4-208): the amount for each smaller number of children, sole custody only.
    if (r.ws === 1 && care !== 'joint' && kids > 1) {
      r.ws4 = [];
      for (var j = kids - 1; j >= 1; j--) { var tj = table(r.combined, j); r.ws4.push([j, ws1(r, tj.amount, r.ncp, i.careCost, j).amount]); }
    }
    return r;
  }

  // Worksheet 1, lines 7-12, then § 4-214 child care and §§ 4-209 / 4-218.
  function ws1(r, line7, ncp, careCost, kids) {
    var o = { flags: [], ncp: ncp, cp: other(ncp), line7: line7 };
    o.line8 = c2(r.prem.Y + r.prem.O);
    o.line9 = c2(line7 + o.line8);
    o.line10 = {}; o.line12 = {};
    P.forEach(function (p) {
      o.line10[p] = r.share ? c2(o.line9 * r.share[p]) : (p === ncp ? null : 0);
      o.line12[p] = o.line10[p] === null ? null : c2(o.line10[p] - r.prem[p]);
    });
    var N = r.p[ncp], S = o.line10[ncp] === null ? 0 : o.line10[ncp];
    o.cc = r.share ? childCare(careCost, kids, r.p[o.cp].gross || r.p[o.cp].net, r.share[ncp]) : null;
    if (!r.share && num(careCost)) o.flags.push('careNoShare');
    var L = limit(N.net, S, r.prem[ncp], o.cc ? o.cc.amount : 0);
    o.lim = L;
    o.support = d0(L.cash);
    o.careAdd = o.cc ? d0(L.care) : 0;
    o.amount = o.support + o.careAdd;
    o.payer = o.amount > 0 ? ncp : null;
    if (L.negative && !L.applies) o.flags.push('premiumOver');
    return o;
  }

  // Worksheet 3 (§ 4-212): lines 1-16.
  function ws3(r, line7, dY, dO) {
    var o = { flags: [], line2: line7, line3: c2(line7 * D.jointFactor), line4: {}, line6: { Y: dY / 365, O: dO / 365 } };
    P.forEach(function (p) { o.line4[p] = r.share ? c2(o.line3 * r.share[p]) : 0; });
    o.line7 = c2(o.line4.O * o.line6.Y);   // the other parent's obligation to you
    o.line8 = c2(o.line4.Y * o.line6.O);   // your obligation to the other parent
    var diff = o.line8 - o.line7;
    o.basicPayer = Math.abs(diff) > 1e-9 ? (diff > 0 ? 'Y' : 'O') : null;
    o.line9 = c2(Math.abs(diff));
    o.line11 = c2(r.prem.Y + r.prem.O);
    o.line12 = {}; o.line14 = {};
    P.forEach(function (p) {
      o.line12[p] = r.share ? c2(o.line11 * r.share[p]) : 0;
      o.line14[p] = Math.max(0, c2(o.line12[p] - r.prem[p]));
    });
    // Lines 15-16: the parent owing basic support; premium owed by either parent offsets or adds.
    var net = (o.basicPayer === 'Y' ? o.line9 : -o.line9) + o.line14.Y - o.line14.O;   // + : you pay
    o.payer = Math.abs(net) > 1e-9 ? (net > 0 ? 'Y' : 'O') : null;
    o.line16 = c2(Math.abs(net));
    if (o.payer && o.basicPayer && o.payer !== o.basicPayer) o.flags.push('premiumFlips');
    if (o.payer) {
      var L = limit(r.p[o.payer].net, o.line16, 0, 0);
      o.lim = L; o.support = d0(L.cash);
    } else o.support = 0;
    o.careAdd = 0; o.amount = o.support;
    if (!o.amount) o.payer = null;
    return o;
  }

  // Worksheet 2 (§ 4-211): lines 1-11.
  function ws2(r, line7, kids, nY) {
    var o = { flags: [], perChild: c2(line7 / kids), nWith: { Y: nY, O: kids - nY } };
    o.owes = {};   // what each parent owes for the children living with the other parent
    P.forEach(function (p) { o.owes[p] = r.share ? c2(o.perChild * r.share[p] * o.nWith[other(p)]) : 0; });
    var diff = o.owes.Y - o.owes.O;
    o.basicPayer = Math.abs(diff) > 1e-9 ? (diff > 0 ? 'Y' : 'O') : null;
    o.line4 = c2(Math.abs(diff));
    o.line6 = c2(r.prem.Y + r.prem.O);
    o.line7 = {}; o.line9 = {};
    P.forEach(function (p) { o.line7[p] = r.share ? c2(o.line6 * r.share[p]) : 0; o.line9[p] = Math.max(0, c2(o.line7[p] - r.prem[p])); });
    var net = (o.basicPayer === 'Y' ? o.line4 : -o.line4) + o.line9.Y - o.line9.O;
    o.payer = Math.abs(net) > 1e-9 ? (net > 0 ? 'Y' : 'O') : null;
    o.line11 = c2(Math.abs(net));
    if (o.payer) { var L = limit(r.p[o.payer].net, o.line11, 0, 0); o.lim = L; o.support = d0(L.cash); } else o.support = 0;
    o.careAdd = 0; o.amount = o.support;
    if (!o.amount) o.payer = null;
    return o;
  }

  var api = { calc: calc, table: table, taxes: taxes, neTax: neTax, limit: limit, childCare: childCare, c2: c2, d0: d0, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ne = api;
})(this);
