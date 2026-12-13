/* South Dakota child support guidelines: SDCL 25-7-6.2 (the support obligation schedule as amended by SL 2022, ch 80,
   in force since July 1, 2022) and 25-7-6.3 to 25-7-6.29, worked on the lines of the Department of Social Services'
   Child Support Obligation Worksheet (SE481A) and, for shared parenting, its Shared Parenting Child Support Obligation
   Worksheet. "Y" is you, "O" the other parent. Monthly amounts. Works in the browser and in node.
   Read exactly from the law:
     - net income = gross income less (1) income tax "for a single taxpayer and a monthly payroll period", (2) Social
       Security and Medicare "for an employee or a self-employed taxpayer", (3) retirement contributions "not exceeding
       ten percent of gross income", (4) unreimbursed employee business expenses, (5) "payments made on other support and
       maintenance orders" (25-7-6.7). Income tax from the DSS table "For Single Persons with 1 Withholding Allowance -
       Wages Paid in 2026" printed with the worksheet;
     - the schedule amount for the combined net income, split in proportion to net income; the noncustodial parent pays
       his or her share (25-7-6.2);
     - the self-support reserve: "If the obligation using only the noncustodial parent's monthly net income is an
       obligation within the emboldened areas of the schedule", the lesser of that amount and the share (25-7-6.2). So it
       only lowers the amount, and only in the bold cells;
     - health insurance for the child: apportioned by income; the payer is credited (worksheet line 9, 25-7-6.16);
     - above $30,000 of combined net income: "an appropriate level" set by the court, no formula (25-7-6.9);
     - abatement for 6 or more nights in a month, 38% to 66% of the basic obligation, steps (1)-(4), never more than the
       cross credit (25-7-6.14); shared parenting cross credit for 180 or more nights a year in each home: x 1.5, shares,
       each parent's obligation x the other parent's share of the 365 nights, offset (25-7-6.27; shared worksheet
       lines 1-18); split custody: each parent's obligation for the children living with the other, offset (25-7-6.23).
   Where the law is silent we do what the DSS online calculator does (34 runs of 2026-11-15 in sources/south-dakota/), and
   the page says so:
     - each deduction rounded to the whole dollar, half up; shares as whole percentages rounded half to even (62.5% -> 62,
       37.5% -> 38); every amount rounded to the dollar, half up (300.5 -> 301).
   Where the calculator departs from the law we follow the law and the page shows the calculator's figure:
     - it compares the own-income amount even outside the bold cells (the statute: only "within the emboldened areas");
     - it caps Social Security at the 2024 wage base and leaves out the 0.9% Additional Medicare tax (we use the figures in
       force: $184,500 a year in 2026, $192,300 from 2027; 0.9% over $200,000 a year);
     - it doesn't limit retirement contributions to 10% of gross income;
     - one cell of its table (1,901-1,950, five children) is 1,036; the statute prints 1039.
   Our readings and conventions (stated next to the result):
     - above the DSS tax table ($30,020 a month) income tax by the same IRS Pub. 15-T (2026) method on the actual wage
       (the table equals that method at each $20 bracket's midpoint); self-employed: 12.4% (to the wage base) and 2.9% (and
       0.9%) on 92.35% of net earnings, as on Schedule SE, income tax from the same table;
     - a combined income with cents is rounded to the nearest dollar for the schedule row ("the category ... closest", DSS);
     - child care (25-7-6.18, not on the DSS worksheet): the custodial parent's cost less the 25% federal credit when it is
       available, and the paying parent's cost, shared by income like line 9;
     - abatement "annualized and subtracted from the monthly" obligation: the yearly abatement spread over 12 months, used
       as computed; the statute's limit (no more than the 25-7-6.27 cross credit) has no stated measure for a plan that
       doesn't meet 6.27, so the figure with our measure (the reduction the 6.27 formula would give for the same nights, not
       below 0) is shown as the other reading;
     - gross incomes in whole dollars and the paying parent's own net income without cents for line 7, as the DSS
       calculator does;
     - cross credit: shares whole percentages, each line to the dollar, night percentages unrounded. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-sd.js') : root.SKData.sd;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  // To the dollar, half up (the DSS calculator: Medicare 72.5 -> 73, a share of 300.5 -> 301).
  function dollars(x) { return x < 0 ? -dollars(-x) : Math.floor(x + 0.5 + 1e-7); }
  var LAST = D.sched.length - 1;

  // Whole percentage of a in a + b (a, b >= 0, a + b > 0), half to even, in exact integer cents (the DSS calculator).
  function pct(a, b) {
    var x = Math.round(a * 100), c = x + Math.round(b * 100);
    var q = Math.floor(100 * x / c), rem = 100 * x - q * c;
    if (2 * rem > c || (2 * rem === c && q % 2 === 1)) q += 1;
    return q;
  }

  // Schedule row for an income: "0-950", "951-1,000", ..., "29,951-30,000"; cents rounded to the nearest dollar.
  function rowOf(x) {
    var c = dollars(num(x));
    if (c <= D.sched[0][1]) return 0;
    return Math.min(Math.ceil((c - D.sched[0][1]) / D.step), LAST);
  }
  function cell(i, k) { return D.sched[i][1 + k]; }
  function isBold(i, k) { return D.sched[i][1] <= D.boldTop[k - 1]; }

  function wageBase(date) {
    var d = date instanceof Date && !isNaN(date) ? date.toISOString().slice(0, 10) : '2026-01-01', b = D.ssWageBase[0][1];
    D.ssWageBase.forEach(function (e) { if (d >= e[0]) b = e[1]; });
    return b;
  }

  // Monthly income tax: the DSS 2026 table below $30,020; above it, IRS Pub. 15-T (2026) on the actual wage.
  function incomeTax(g) {
    if (g < D.fitTop) return D.fitAmt[g < D.fitFirstTop ? 0 : 1 + Math.floor((g - D.fitFirstTop) / D.fitStep)];
    var w = g * 12 - D.pub15t.subtract, s = D.pub15t.single;
    for (var i = s.length - 1; i >= 0; i--) if (w >= s[i][0]) return dollars((s[i][2] + (w - s[i][0]) * s[i][3]) / 12);
    return 0;
  }

  function netIncome(g, o) {
    g = Math.floor(num(g)); o = o || {};          // whole dollars, as the DSS calculator takes gross income (parseInt)
    var base = wageBase(o.date) / 12, addl = D.addlThreshold / 12, d = { gross: g, fit: incomeTax(g) };
    if (o.se) {
      var e = g * D.seFactor;
      d.ss = e * 12 < D.seMinimum ? 0 : dollars(D.seSSRate * Math.min(e, base));
      d.med = e * 12 < D.seMinimum ? 0 : dollars(D.seMedRate * e + D.addlRate * Math.max(0, e - addl));
    } else {
      d.ss = dollars(D.ssRate * Math.min(g, base));
      d.med = dollars(D.medRate * g + D.addlRate * Math.max(0, g - addl));
    }
    var ret = num(o.ret);
    d.ret = Math.min(ret, g * D.retirementPct / 100);
    d.retCapped = ret > d.ret + 1e-9;
    d.other = num(o.other);
    var n = g - d.fit - d.ss - d.med - d.ret - d.other;
    d.negative = n < -1e-9;
    d.net = Math.max(0, Math.round(n * 100) / 100);
    return d;
  }

  // Worksheet lines 3-8 for one paying parent (n) and the other (c): k children.
  function basic(netN, netC, k) {
    var C = netN + netC, w = { combined: C, kids: k };
    if (C > D.top) { w.above = true; w.topCell = cell(LAST, k); w.pctN = pct(netN, netC); w.topShare = dollars(w.topCell * w.pctN / 100); return w; }
    w.row = rowOf(C); w.total = cell(w.row, k);
    if (C > 0) { w.pctN = pct(netN, netC); w.pctC = 100 - w.pctN; w.share = dollars(w.total * w.pctN / 100); w.shareC = dollars(w.total * w.pctC / 100); }
    else { w.pctN = w.pctC = null; w.share = 0; w.shareC = 0; }
    var r = rowOf(Math.floor(netN));           // cents dropped, as the DSS calculator works in whole dollars
    w.own = { row: r, amount: cell(r, k), bold: isBold(r, k) };
    w.line8 = w.own.bold ? Math.min(w.share, w.own.amount) : w.share;
    w.ssrUsed = w.own.bold && w.own.amount < w.share;
    // what the DSS calculator shows: the lesser figure even outside the bold cells
    if (!w.own.bold && w.own.amount < w.share) w.calcAlt = w.own.amount;
    return w;
  }

  // 25-7-6.27 with the paying parent's nights a year; returns lines 6-11 (positive line11: n pays).
  function crossCredit(netN, netC, k, nightsN) {
    var C = netN + netC, x = { nightsN: nightsN };
    if (C > D.top || C <= 0) { x.none = true; return x; }
    x.total = cell(rowOf(C), k); x.pctN = pct(netN, netC); x.pctC = 100 - x.pctN;
    x.line6 = x.total * D.sharedFactor;
    x.line7N = dollars(x.line6 * x.pctN / 100); x.line7C = dollars(x.line6 * x.pctC / 100);
    x.line10N = dollars(x.line7N * (365 - nightsN) / 365); x.line10C = dollars(x.line7C * nightsN / 365);
    x.line11 = x.line10N - x.line10C;
    return x;
  }

  function calc(i) {
    i = i || {};
    var r = { flags: [] }, date = i.date instanceof Date ? i.date : new Date('2026-11-15T12:00:00Z');
    if (i.incY === '' || i.incO === '' || i.incY === undefined || i.incO === undefined || i.incY === null || i.incO === null) { r.error = 'income'; return r; }
    r.ded = { Y: netIncome(i.incY, { se: !!i.seY, ret: i.retY, other: i.othY, date: date }), O: netIncome(i.incO, { se: !!i.seO, ret: i.retO, other: i.othO, date: date }) };
    r.net = { Y: r.ded.Y.net, O: r.ded.O.net };
    r.wageBase = wageBase(date);
    ['Y', 'O'].forEach(function (p) { if (r.ded[p].negative) r.flags.push('negative' + p); if (r.ded[p].retCapped) r.flags.push('retCapped' + p); });
    r.combined = r.net.Y + r.net.O;
    r.mode = i.lives === 'S' ? 'split' : 'primary';

    if (r.mode === 'split') {
      var kY = Math.min(Math.max(Math.round(num(i.kidsY)), 0), D.maxKids), kO = Math.min(Math.max(Math.round(num(i.kidsO)), 0), D.maxKids);
      r.kidsY = kY; r.kidsO = kO;
      if (!kY || !kO) { r.error = 'split'; return r; }
      r.wY = basic(r.net.Y, r.net.O, kO);   // you pay for the children living with the other parent
      r.wO = basic(r.net.O, r.net.Y, kY);   // the other parent pays for the children living with you
      if (r.wY.above) { r.above = true; r.amount = null; r.payer = null; return r; }
      var diff = r.wY.line8 - r.wO.line8;
      r.amount = Math.abs(diff); r.payer = diff > 0 ? 'Y' : diff < 0 ? 'O' : null;
      if (r.wY.calcAlt !== undefined || r.wO.calcAlt !== undefined) {
        var a = (r.wY.calcAlt !== undefined ? r.wY.calcAlt : r.wY.line8) - (r.wO.calcAlt !== undefined ? r.wO.calcAlt : r.wO.line8);
        r.calcAlt = { amount: Math.abs(a), payer: a > 0 ? 'Y' : a < 0 ? 'O' : null };
      }
      return r;
    }

    var k = kidsCol(i.kids), n = i.lives === 'Y' ? 'O' : 'Y', c = n === 'Y' ? 'O' : 'Y';
    r.kids = k; r.ncp = n; r.cp = c;
    var w = r.w = basic(r.net[n], r.net[c], k);
    var ins = { Y: num(i.insY), O: num(i.insO) }, cc = { Y: num(i.ccY), O: num(i.ccO) };
    r.limit8 = { Y: dollars(r.net.Y * D.insurancePct / 100), O: dollars(r.net.O * D.insurancePct / 100) };
    var nights = Math.min(Math.max(num(i.nights), 0), 365);
    r.nights = nights;
    if (w.above) { r.above = true; r.amount = null; r.payer = null; return r; }

    // Lines 9-11 and child care
    var noShares = w.pctN === null;
    if (noShares && (ins.Y || ins.O || cc.Y || cc.O)) r.flags.push('noSharesAddons');
    r.line9 = { credit: noShares ? 0 : dollars(ins[n] * w.pctC / 100), add: noShares ? 0 : dollars(ins[c] * w.pctN / 100) };
    var credit = i.ccCredit ? D.childCareCreditPct / 100 : 0;
    r.care = { netC: cc[c] * (1 - credit), creditPct: credit * 100 };
    r.care.add = noShares ? 0 : dollars(r.care.netC * w.pctN / 100);
    r.care.credit = noShares ? 0 : dollars(cc[n] * w.pctC / 100);
    r.line11 = w.line8 - r.line9.credit + r.line9.add + r.care.add - r.care.credit;
    r.primaryAmount = Math.max(0, r.line11);
    if (r.line11 < 0) r.flags.push('negativeResult');

    // Abatement (25-7-6.14): only outside the cross credit
    var shared = nights >= D.sharedNights && 365 - nights >= D.sharedNights;
    var abPct = num(i.abPct), abNights = Math.min(num(i.abNights), nights);
    if (num(i.abNights) > nights) r.flags.push('abNightsClamped');
    r.amount = r.primaryAmount; r.payer = r.amount > 0 ? n : null;
    if (abPct && abNights && shared) r.flags.push('abWithCross');
    if (abPct && abNights && abNights < D.abatementNights && !shared) r.flags.push('abTooFew');
    if (abPct && abNights >= D.abatementNights && !shared) {
      var used = Math.min(Math.max(abPct, D.abatementPct[0]), D.abatementPct[1]);
      if (used !== abPct) r.flags.push('abPctClamped');
      var ab = dollars(w.line8 * abNights / 365 * used / 100);
      var cx = crossCredit(r.net[n], r.net[c], k, nights);
      var limit = cx.none ? 0 : Math.max(0, w.line8 - cx.line11);
      // Headline: the abatement as 25-7-6.14 steps (1)-(4) compute it. The cross-credit limit's measure isn't stated;
      // our measure is shown as the other reading (r.abatement.capped) when it is lower.
      r.abatement = { pct: used, nights: abNights, amount: ab, limit: limit, applied: ab, cross: cx };
      r.amount = Math.max(0, r.line11 - ab);
      r.abatement.capped = Math.max(0, r.line11 - Math.min(ab, limit));
      r.payer = r.amount > 0 ? n : null;
    }

    // Cross credit (25-7-6.27): 180 or more nights a year in each home
    if (shared) {
      var x = r.cross = crossCredit(r.net[n], r.net[c], k, nights);
      if (x.none) { r.amount = 0; r.payer = null; r.flags.push('noSharesCross'); }
      else {
        // the federal credit only on the costs of the parent the children mainly live with (25-7-6.18: "available to the custodial parent")
        var paid = {}; paid[n] = ins[n] + cc[n]; paid[c] = ins[c] + cc[c] * (1 - credit);
        var tot = paid.Y + paid.O;
        x.addTotal = tot;
        x.line14N = dollars(tot * x.pctN / 100); x.line14C = dollars(tot * x.pctC / 100);
        x.line15N = Math.max(0, x.line14N - paid[n]); x.line15C = Math.max(0, x.line14C - paid[c]);
        x.line16 = x.line15N - x.line15C;
        x.line18 = x.line11 + x.line16;
        r.amount = Math.abs(x.line18); r.payer = x.line18 > 0 ? n : x.line18 < 0 ? c : null;
      }
    }
    // 25-7-6.10(2): over 50% of the obligor's net income, including insurance and child care, is presumed a hardship
    var obligor = r.payer;
    if (obligor && r.amount > r.net[obligor] * D.hardshipPct / 100 + 1e-9) r.flags.push('hardship');
    // The DSS calculator's figure where it differs from the law (its lesser-amount rule outside the bold cells)
    if (w.calcAlt !== undefined && !shared) r.calcAlt = Math.max(0, w.calcAlt - r.line9.credit + r.line9.add + r.care.add - r.care.credit);
    return r;
  }

  var api = { calc: calc, netIncome: netIncome, incomeTax: incomeTax, basic: basic, crossCredit: crossCredit, pct: pct, rowOf: rowOf, dollars: dollars, wageBase: wageBase, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).sd = api;
})(this);
