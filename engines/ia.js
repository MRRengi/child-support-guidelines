/* Iowa child support guidelines: Iowa Court Rules chapter 9, as amended by the Supreme Court's order of September 29, 2025
   (effective January 1, 2026), with the schedule row restored by the order of February 17, 2026. Worked as on the rule 9.14
   grids and the Form 1 worksheet: the Adjusted Net Monthly Income Calculation (lines A-L), the Basic Method (lines A-O, the
   child care add-on lines P-R and its grid a-t) or the Joint (Equally Shared) Physical Care Method (lines A-K).
   "Y" is you, "O" the other parent. All amounts are monthly. Works in the browser and in node.

   Taxes (rule 9.6, "guidelines method"): the parent may enter his or her own figures; otherwise we estimate them the way the
   state's Child Support Services (CSS) online estimator does (its runs of 2026-11-12, sources/iowa/official-calculator-runs/):
     - federal: 2026 income tax on the annual gross income minus the 2026 standard deduction for the filing status, with no
       credits (IRS Rev. Proc. 2025-32, as in calc.js). Rule 9.6 names only the filing status, the standard deduction and the
       exemptions; the court's Form 1 also has a line for the federal child tax credit, which the estimator doesn't subtract;
     - Iowa: the Department of Revenue's 2026 withholding formula: 3.8% of (annual gross minus $13,000, or $19,500 for head of
       household) minus $40 for each allowance (the parent, plus each mutual child for the custodial parent), not below $0 (a
       withholding approximation: the formula says its deduction "is not the same as the federal standard deduction");
     - Social Security 6.2% up to the 2026 wage base ($184,500, D.payroll) and Medicare 1.45%, with no additional Medicare tax
       and no self-employment tax (all income is taxed as wages, as the estimator does);
     - filing status: head of household for an unmarried custodial parent (both parents with joint physical care), single for
       an unmarried noncustodial parent, married filing separately for a married parent (rule 9.6(1)-(3));
     - each annual tax is rounded to the cent and divided by 12, rounded to the cent.
   Conventions where the rule is silent (stated on the page and next to the result):
     - the guideline amount of child support and cash medical support are rounded to the whole dollar, as the CSS estimator
       does; shares are not rounded;
     - an income with cents is read on the schedule (and the medical support table, and for the areas) rounded to the nearest
       dollar, as the estimator does (runs R01, R02, E28-E30);
     - with joint physical care (our choices; the estimator doesn't do joint care): each parent's $40 Iowa allowances for the
       children are split evenly (rule 9.6(5) leaves it to the decree); no cash medical support is computed; when both plans are
       at reasonable cost, the lower children's portion is used, on a tie the plan of the parent with the higher income share,
       and with equal shares too both plans count half (so the result doesn't depend on who is "you"); the line K offset is
       rounded to the dollar; SSI (rule 9.4, the noncustodial parent) isn't applied;
     - the child care add-on is rounded to the cent;
     - the basic method's guideline amount is never below $50 / $75 / $100 (one, two, three or more children), as the estimator
       does (runs F01, F02): rule 9.9 states that floor for the visitation credit, and the schedule starts there;
     - cash medical support above a preliminary net income of $30,000 uses the table's 5% (our reading; the table stops there). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ia.js') : root.SKData.ia;
  var C = isNode ? require('./calc.js') : root.SKCalc;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function c2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  function d0(x) { var s = x < 0 ? -1 : 1; return s * Math.floor(Math.abs(x) + 0.5 + 1e-9); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  function whole(x) { return Math.floor(Math.max(0, x) + 0.5 + 1e-9); }   // nearest dollar, as the CSS estimator reads the tables

  // Rule 9.26: the row whose range holds the income (rounded to the nearest dollar). Above $30,000 the top row, flagged.
  function schedule(inc, kids) {
    var k = kidsCol(kids), x = whole(inc), S = D.schedule;
    if (x > D.top) return { above: true, amount: S[S.length - 1][k + 1], lo: S[S.length - 1][0], hi: D.top, kids: k };
    for (var i = 0; i < S.length; i++) if (x <= S[i][1]) return { amount: S[i][k + 1], lo: S[i][0], hi: S[i][1], kids: k };
  }
  // Rule 9.12(4): percentage of gross income by preliminary net income. 0 to $1,250: Area A (null). Above $30,000: 5% (our reading).
  function medPct(prelim, kids) {
    var k = kidsCol(kids), x = whole(prelim), M = D.medical;
    if (x <= D.areaATop) return null;
    for (var i = 0; i < M.length; i++) if (x <= M[i][1]) return M[i][k + 1] / 100;
    return M[M.length - 1][k + 1] / 100;
  }
  function area(adjNet, kids) {
    var x = whole(adjNet);
    return x <= D.areaATop ? 'A' : (x <= D.areaBTop[kidsCol(kids)] ? 'B' : 'C');
  }

  // The CSS estimator's tax estimate (see the header).
  function taxes(grossMonthly, status, allowances) {
    var a = num(grossMonthly) * 12, std = C.STANDARD_DEDUCTION[2026][status];
    var fed = c2(C.federalTax(a - std, 2026, status));
    var st = c2(Math.max(0, (a - (status === 'hoh' ? D.iaTax.hoh : D.iaTax.single)) * D.iaTax.rate - D.iaTax.perAllowance * allowances));
    st = Math.max(0, st);
    if (a - (status === 'hoh' ? D.iaTax.hoh : D.iaTax.single) <= 0) st = 0;
    var fica = c2(Math.min(a, D.payroll.ssWageBase) * D.payroll.ssRate + a * D.payroll.medicareRate);
    return { fed: c2(fed / 12), state: c2(st / 12), fica: c2(fica / 12), annual: { fed: fed, state: st, fica: fica } };
  }

  /* i: { incY, incO (monthly gross income), kids (1-6), care: 'O' (the children live with the other parent: you are the
          noncustodial parent), 'Y' (they live with you) or 'joint' (joint, equally shared, physical care); nights (court-ordered
          overnights a year with the noncustodial parent); marY, marO (married to someone else); taxMode 'estimate' | 'enter',
          fedY, stateY, ficaY, fedO, stateO, ficaO (entered monthly taxes); spRecY, spPaidY, spRecO, spPaidO (spousal support,
          not taxable); licY, unionY, licO, unionO; hiOtherY, hiOtherO (the other children's portion of a premium, before the
          rule's one-half); priorY, priorO (support and cash medical support paid for other children under an order);
          qaddY, qaddO (qualified additional dependents); planY, planO: { single, family, others } or null (health insurance
          available for the children); care$ (monthly child care the custodial parent pays); ssi (the noncustodial parent's only
          income is SSI) } */
  function calc(i) {
    var P = ['Y', 'O'], kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 6), k = kidsCol(kids);
    var r = { kids: kids, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }
    var joint = i.care === 'joint';
    r.joint = joint;
    var ncp = joint ? null : (i.care === 'Y' ? 'O' : 'Y'), cp = joint ? null : (ncp === 'Y' ? 'O' : 'Y');
    r.ncp = ncp; r.cp = cp;
    r.p = {};
    P.forEach(function (p) {
      var o = { gross: num(i['inc' + p]) };
      var married = !!i['mar' + p];
      o.status = married ? 'mfs' : (joint || p === cp ? 'hoh' : 'single');
      o.allow = 1 + (joint ? kids / 2 : (p === cp ? kids : 0));
      if (i.taxMode === 'enter') { o.fed = num(i['fed' + p]); o.state = num(i['state' + p]); o.fica = num(i['fica' + p]); o.entered = true; }
      else { var t = taxes(o.gross, o.status, o.allow); o.fed = t.fed; o.state = t.state; o.fica = t.fica; }
      o.spRec = num(i['spRec' + p]); o.spPaid = num(i['spPaid' + p]);
      o.adjGross = o.gross + o.spRec - o.spPaid;                     // gross monthly income as rule 9.5(1)(a) adjusts it
      o.lic = num(i['lic' + p]); o.union = num(i['union' + p]);
      o.hiOther = c2(num(i['hiOther' + p]) / 2);                     // rule 9.5(2)(f): one-half
      o.prior = num(i['prior' + p]);
      var q = Math.min(Math.floor(num(i['qadd' + p])), 5);
      o.qaddN = q; o.qadd = q ? c2(Math.min(Math.max(0, o.adjGross) * D.qadd[q][0], D.qadd[q][1])) : 0;
      var raw = o.adjGross - o.fed - o.state - o.fica - o.lic - o.union - o.hiOther - o.prior - o.qadd;
      o.prelim = Math.max(0, c2(raw));
      if (raw < 0) r.flags.push('negative' + p);
      var pl = i['plan' + p];
      if (pl && num(pl.family) > 0) {
        var fam = num(pl.family), sg = num(pl.single), others = num(pl.others) || kids;
        o.plan = { family: fam, single: sg, cost: Math.max(0, fam - sg), others: others };
        o.plan.portion = c2(Math.max(0, fam - sg) / others * Math.min(kids, others));   // rule 9.14(5)(b)(1); (2) when single is 0
        var pct = medPct(o.prelim, k);
        o.plan.pct = pct;
        o.plan.limit = pct === null ? 0 : c2(Math.max(0, o.adjGross) * pct);
        o.plan.reasonable = o.plan.cost <= o.plan.limit + 1e-9;               // rule 9.12(2): "equal to or more than"
      }
      r.p[p] = o;
    });

    if (joint) { if (i.ssi) r.flags.push('ssiJoint'); return jointCalc(r, k); }

    var N = r.p[ncp], CP = r.p[cp];
    // Medical support (rule 9.12): insurance where available at reasonable cost, otherwise cash medical support.
    var nOk = N.plan && N.plan.reasonable, cOk = CP.plan && CP.plan.reasonable;
    r.hiBy = nOk ? ncp : (cOk ? cp : null);                          // as the CSS estimator does: the paying parent's plan first
    r.cash = 0;
    if (!r.hiBy) {
      var mp = medPct(N.prelim, k);
      if (mp === null) r.cashAreaA = true;
      else { r.cash = d0(Math.max(0, N.adjGross) * mp); if (whole(N.prelim) > D.top) r.flags.push('cashAbove'); }
    }
    N.adj = Math.max(0, c2(N.prelim - r.cash)); CP.adj = CP.prelim;
    r.combined = c2(N.adj + CP.adj);
    r.area = area(N.adj, k);
    r.share = r.combined > 0 ? { Y: r.p.Y.adj / r.combined, O: r.p.O.adj / r.combined } : null;
    if (i.ssi) { r.ssi = true; r.lineJ = 0; r.amount = 0; r.payer = null; r.rule = 'ssi'; return r; }

    r.lineD = r.area === 'C' ? null : schedule(N.adj, k);
    if (r.area !== 'A') { r.sched = schedule(r.combined, k); r.lineF = r.sched.amount * r.share[ncp]; }
    if (r.area === 'A') { r.lineG = r.lineD.amount; r.rule = 'A'; }
    else if (r.area === 'B') { r.lineG = Math.min(r.lineD.amount, r.lineF); r.rule = r.lineD.amount <= r.lineF ? 'B1' : 'B2'; }
    else { r.lineG = r.lineF; r.rule = 'C'; }
    r.above = !!(r.sched && r.sched.above);

    // Lines H-J: the children's portion of the premium (not in Area A, rule 9.14(5)(c)).
    r.lineI = 0;
    if (r.hiBy && r.area !== 'A') {
      var portion = r.p[r.hiBy].plan.portion;
      r.lineI = r.hiBy === cp ? portion * r.share[ncp] : -portion * r.share[cp];
    } else if (r.hiBy) r.flags.push('hiAreaA');
    r.lineJ = r.lineG + r.lineI;

    // Lines K-O: extraordinary visitation credit (rule 9.9).
    var nights = Math.min(Math.max(Math.floor(num(i.nights) + 1e-9), 0), 365);
    r.nights = nights; r.visitPct = 0;
    if (nights >= 183) r.flags.push('overHalf');
    for (var v = 0; v < D.visit.length; v++) if (nights >= D.visit[v][0] && nights <= D.visit[v][1]) r.visitPct = D.visit[v][2];
    var floor = D.visitFloor[k];
    r.floor = floor;
    r.support = r.lineJ;
    if (r.visitPct) {
      r.lineN = r.lineG * r.visitPct;
      r.lineO = Math.max(r.lineJ - r.lineN, floor);
      if (r.lineJ - r.lineN < floor && r.lineJ >= floor) r.flags.push('visitFloor');
      r.support = r.lineO;
    }
    if (r.lineJ < floor) { r.flags.push('cssFloor'); r.belowFloor = r.lineJ; r.support = floor; }
    r.support = d0(r.support);

    // Child care expense add-on (rule 9.11A).
    r.careAdd = 0;
    var care = num(i.careCost);
    if (care > 0) {
      r.careIn = care;
      if (r.area !== 'C') r.careNo = 'shaded';
      else {
        var cc = { a: care * 12 };
        cc.limit = D.careLimit[Math.min(kids, 2)];
        cc.creditApplies = CP.adjGross >= D.careThreshold[kids];
        cc.b = cc.creditApplies ? D.careCredit * Math.min(cc.a, cc.limit) : 0;
        cc.c = cc.a - cc.b; cc.d = cc.c / 12;
        cc.e = N.adj; cc.f = r.support; cc.g = Math.max(0, cc.e - cc.f);
        cc.h = CP.adj + cc.g;
        cc.i = cc.h > 0 ? cc.g / cc.h : 0;
        cc.j = cc.d * cc.i;
        cc.o = N.adjGross - N.fed - N.state - N.fica;               // gross less rule 9.5(2)(a)-(c)
        cc.p = cc.o * 0.5;
        cc.q = r.hiBy === ncp ? N.plan.family : 0;
        cc.r = r.cash; cc.s = r.support;
        cc.t = Math.max(0, cc.p - cc.q - cc.r - cc.s);
        r.careAdd = c2(Math.max(0, Math.min(cc.j, cc.t)));
        r.careCap = cc.t < cc.j;
        r.cc = cc;
      }
    }
    r.total = c2(r.support + r.careAdd);
    r.amount = r.total;
    r.payer = r.amount > 0 ? ncp : null;
    return r;
  }

  // Rule 9.14(3) grid, lines A-K.
  function jointCalc(r, k) {
    var Y = r.p.Y, O = r.p.O;
    Y.adj = Y.prelim; O.adj = O.prelim;
    r.combined = c2(Y.adj + O.adj);
    r.share = r.combined > 0 ? { Y: Y.adj / r.combined, O: O.adj / r.combined } : null;
    r.sched = schedule(r.combined, k);
    r.above = !!r.sched.above;
    r.lineE = {}; r.lineF = {}; r.lineG = {}; r.lineI = { Y: 0, O: 0 }; r.lineJ = {};
    ['Y', 'O'].forEach(function (p) {
      var s = r.share ? r.share[p] : 0;
      r.lineE[p] = r.sched.amount * s; r.lineF[p] = r.lineE[p] * 1.5; r.lineG[p] = r.lineF[p] * 0.5;
    });
    var yOk = Y.plan && Y.plan.reasonable, oOk = O.plan && O.plan.reasonable;
    if (yOk && oOk) {
      // Our convention, independent of who is "you": the lower children's portion; on a tie the plan of the parent with the
      // higher income share; with equal shares too, both plans count half.
      r.flags.push('bothPlans');
      var py = Y.plan.portion, po = O.plan.portion, sy = r.share ? r.share.Y : 0.5, so = r.share ? r.share.O : 0.5;
      if (py !== po) r.hiBy = py < po ? 'Y' : 'O';
      else if (Math.abs(sy - so) > 1e-12) { r.hiBy = sy > so ? 'Y' : 'O'; r.flags.push('planTieShare'); }
      else { r.hiBy = 'both'; r.flags.push('planTieAll'); }
    } else r.hiBy = yOk ? 'Y' : (oOk ? 'O' : null);
    var anyA = whole(Y.adj) <= D.areaATop || whole(O.adj) <= D.areaATop;
    if (r.hiBy && !anyA && r.share) {
      if (r.hiBy === 'both') { r.lineI.Y = O.plan.portion * 0.5 * r.share.Y; r.lineI.O = Y.plan.portion * 0.5 * r.share.O; }
      else { var other = r.hiBy === 'Y' ? 'O' : 'Y'; r.lineI[other] = r.p[r.hiBy].plan.portion * r.share[other]; }
    } else if (r.hiBy) r.flags.push('hiAreaA');
    if (!r.hiBy) r.flags.push('jointNoPlan');
    ['Y', 'O'].forEach(function (p) { r.lineJ[p] = r.lineG[p] + r.lineI[p]; });
    var diff = r.lineJ.Y - r.lineJ.O;
    r.amount = d0(Math.abs(diff));
    r.payer = r.amount > 0 ? (diff > 0 ? 'Y' : 'O') : null;
    r.support = r.amount; r.total = r.amount; r.cash = 0; r.careAdd = 0;
    return r;
  }

  var api = { calc: calc, schedule: schedule, medPct: medPct, area: area, taxes: taxes, c2: c2, d0: d0, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ia = api;
})(this);
